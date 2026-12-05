import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { createWorker } from 'tesseract.js';
import engData from '@tesseract.js-data/eng';
import { Jimp } from 'jimp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const FEE_PER_MEMBER = 100;

app.use(cors());
app.use(express.json({ limit: '5mb' }));

const EVENTS_FILE = path.join(__dirname, 'data', 'events.json');
const REGISTRATIONS_FILE = path.join(__dirname, 'data', 'registrations.json');
const PAYMENT_CONFIG_FILE = path.join(__dirname, 'data', 'payment-config.json');
const ADMIN_AUTH_FILE = path.join(__dirname, 'data', 'admin-auth.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const DEFAULT_PAYMENT_CONFIG = {
  upiId: '',
  qrCodeUrl: '',
  feePerMember: FEE_PER_MEMBER,
};
const DEFAULT_ADMIN_AUTH = {
  algorithm: 'scrypt',
  salt: 'fc04c1ebc52a5618bc69891c373d012c',
  hash: 'f82e83b3fece8f2ce52099465dbb7cbceb20486b99d6319d8851739398377d40997b7eb69650b1aa9ebccf2338297571a2434a706f24a6e97c8e4e53c7786bc7',
  sessionSecret: crypto.randomBytes(32).toString('hex'),
};

await fs.mkdir(UPLOADS_DIR, { recursive: true });
await readDataSafeInit();

async function readDataSafeInit() {
  try {
    await fs.access(ADMIN_AUTH_FILE);
  } catch {
    await fs.writeFile(ADMIN_AUTH_FILE, JSON.stringify(DEFAULT_ADMIN_AUTH, null, 2), 'utf-8');
  }
}

function parseCookies(cookieHeader = '') {
  const out = {};
  for (const part of String(cookieHeader || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

function verifyAdminPasscode(inputPasscode, authRecord) {
  if (!authRecord?.salt || !authRecord?.hash) return false;
  const candidate = String(inputPasscode || '');
  if (!candidate) return false;
  const derived = crypto.scryptSync(candidate, authRecord.salt, 64);
  const stored = Buffer.from(authRecord.hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function createAdminSessionToken(sessionSecret) {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + 12 * 60 * 60 * 1000,
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminSessionToken(token, sessionSecret) {
  if (!token || !sessionSecret || typeof token !== 'string') return false;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;
  const payload = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return parsed?.role === 'admin' && Number(parsed.exp) > Date.now();
  } catch {
    return false;
  }
}

function extractAdminToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies.midas_admin_session || '';
}

async function isAdminAuthenticated(req) {
  const authRecord = await readData(ADMIN_AUTH_FILE, DEFAULT_ADMIN_AUTH);
  const token = extractAdminToken(req);
  return verifyAdminSessionToken(token, authRecord.sessionSecret);
}

async function requireAdminAuth(req, res, next) {
  try {
    if (await isAdminAuthenticated(req)) {
      return next();
    }
    return res.status(401).json({ success: false, message: 'Administrator authentication required' });
  } catch (err) {
    console.error('Auth verification error:', err);
    return res.status(500).json({ success: false, message: 'Authentication check failed' });
  }
}

app.use(
  '/api/uploads',
  (req, res, next) => {
    if (path.basename(req.path).startsWith('qr-')) return next();
    return requireAdminAuth(req, res, next);
  },
  express.static(UPLOADS_DIR)
);

// Helper to read JSON
async function readData(filePath, defaultData = []) {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === 'ENOENT') {
      await fs.writeFile(filePath, JSON.stringify(defaultData, null, 2));
      return defaultData;
    }
    throw err;
  }
}

// Helper to write JSON
async function writeData(filePath, data) {
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

// Generate unique ticket ID
function generateTicketId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let randomPart = '';
  for (let i = 0; i < 4; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `MIDAS-2027-${randomPart}`;
}

function inferStudyLevel(yearOrRole = '', explicitLevel = '') {
  const level = String(explicitLevel || '').trim().toUpperCase();
  if (level === 'UG' || level === 'PG' || level === 'RESEARCH') {
    return level === 'RESEARCH' ? 'Research' : level;
  }
  const text = String(yearOrRole || '').toLowerCase();
  if (text.includes('pg') || text.includes('postgraduate')) return 'PG';
  if (text.includes('ug') || text.includes('undergraduate')) return 'UG';
  if (text.includes('research') || text.includes('ph.d') || text.includes('phd')) return 'Research';
  return '';
}

function isTeamEventType(teamType = '') {
  const t = String(teamType || '').trim().toLowerCase();
  if (!t || t === 'individual' || t === 'individual only' || t === 'solo' || t === '1') {
    return false;
  }
  if (t.includes('team') || t.includes('duo') || t.includes('group')) {
    return true;
  }
  const nums = t.match(/\d+/g);
  return nums ? nums.some((n) => Number(n) > 1) : false;
}

function formatTeamTypeLabel(teamType = '') {
  const raw = String(teamType || '').trim();
  if (!raw) return 'Individual';
  if (/^\d+$/.test(raw)) {
    const n = Number(raw);
    return n > 1 ? `Team of ${n}` : 'Individual';
  }
  return raw;
}

function escapeCsvCell(value, { isPhone = false } = {}) {
  let str = value === null || value === undefined ? '' : String(value);
  str = str.replace(/\r?\n/g, ' ');
  // Prevent Excel from treating +91... phone numbers or =/@ formulas as spreadsheet formulas
  if (isPhone && /^[+\-=]/.test(str)) {
    str = ` ${str}`;
  } else if (/^[=@]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function csvRow(cells) {
  return cells.map((cell) => (cell && typeof cell === 'object' && 'value' in cell
    ? escapeCsvCell(cell.value, cell)
    : escapeCsvCell(cell))).join(',');
}

function normalizeGender(value = '') {
  const g = String(value || '').trim().toUpperCase();
  if (g === 'M' || g === 'MALE') return 'M';
  if (g === 'F' || g === 'FEMALE') return 'F';
  return '';
}

function resolvePaymentStatus(reg = {}) {
  if (reg.paymentStatus) return reg.paymentStatus;
  if (reg.transactionId || reg.paymentScreenshotUrl) return 'Pending Verification';
  return 'Not Recorded';
}

function escapeHtml(value = '') {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseImageDataUrl(dataUrl, label = 'Image') {
  if (!dataUrl || typeof dataUrl !== 'string') {
    throw new Error(`${label} is required`);
  }
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) {
    throw new Error(`Invalid ${label.toLowerCase()} format. Upload JPG, PNG, or WEBP.`);
  }
  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
  if (buffer.length === 0) {
    throw new Error(`${label} file is empty.`);
  }
  if (buffer.length > 2 * 1024 * 1024) {
    throw new Error(`${label} exceeds maximum compressed size (2 MB).`);
  }
  return { ext, buffer };
}

async function writeUploadBuffer(buffer, ext, prefix = 'pay') {
  const filename = `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${ext}`;
  await fs.writeFile(path.join(UPLOADS_DIR, filename), buffer);
  return `/api/uploads/${filename}`;
}

function normalizeAlnum(value = '') {
  return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function normalizeOcrHomoglyphs(value = '') {
  return String(value || '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
    .replace(/Z/g, '2')
    .replace(/S/g, '5')
    .replace(/B/g, '8');
}

function doesOcrTextMatchTxn(ocrText, cleanTxn) {
  const cleanOcr = normalizeAlnum(ocrText);
  if (!cleanOcr || !cleanTxn) return false;
  if (cleanOcr.includes(cleanTxn)) return true;
  return normalizeOcrHomoglyphs(cleanOcr).includes(normalizeOcrHomoglyphs(cleanTxn));
}

let ocrWorkerPromise = null;
let ocrQueue = Promise.resolve();

async function getOcrWorker() {
  if (!ocrWorkerPromise) {
    ocrWorkerPromise = createWorker('eng', 1, {
      langPath: engData.langPath,
      gzip: engData.gzip,
      cacheMethod: 'none',
    }).catch((err) => {
      ocrWorkerPromise = null;
      throw err;
    });
  }
  return ocrWorkerPromise;
}

async function recognizeBufferText(buffer) {
  const worker = await getOcrWorker();
  const { data } = await worker.recognize(buffer);
  return data?.text || '';
}

function verifyTransactionIdInScreenshot(imageBuffer, transactionId) {
  const cleanTxn = normalizeAlnum(transactionId);

  const runTask = async () => {
    const candidateBuffers = [];

    try {
      const img = await Jimp.read(imageBuffer);
      if (img.width < 1000) {
        img.resize({ w: 1000 });
      }
      img.greyscale().contrast(0.3);
      candidateBuffers.push(await img.getBuffer('image/png'));

      const inverted = img.clone().invert();
      candidateBuffers.push(await inverted.getBuffer('image/png'));
    } catch {
      // Fallback to raw image buffer (e.g. if format unsupported by Jimp)
    }
    candidateBuffers.push(imageBuffer);

    let combinedOcrText = '';
    for (const buf of candidateBuffers) {
      try {
        const text = await recognizeBufferText(buf);
        if (text) {
          combinedOcrText += `\n${text}`;
        }
        if (doesOcrTextMatchTxn(text, cleanTxn) || doesOcrTextMatchTxn(combinedOcrText, cleanTxn)) {
          return {
            matched: true,
            hasReadableText: true,
          };
        }
      } catch (err) {
        // Reset worker on internal OCR error so subsequent registrations remain healthy
        if (ocrWorkerPromise) {
          const prev = ocrWorkerPromise;
          ocrWorkerPromise = null;
          prev.then((w) => w.terminate().catch(() => {})).catch(() => {});
        }
        console.error('OCR pass error:', err.message);
      }
    }

    const readableChars = normalizeAlnum(combinedOcrText).length;
    return {
      matched: false,
      hasReadableText: readableChars >= 6,
    };
  };

  const resultPromise = ocrQueue.then(runTask, runTask);
  ocrQueue = resultPromise.catch(() => {});
  return resultPromise;
}

function resolveEventFeeInfo(ev = {}, fallbackFee = FEE_PER_MEMBER) {
  const rawFee = ev.registrationFee;
  const amount =
    rawFee !== undefined && rawFee !== '' && !Number.isNaN(Number(rawFee))
      ? Math.max(0, Number(rawFee))
      : fallbackFee;
  const feeType = ev.feeType === 'flat' ? 'flat' : 'per_member';
  return { amount, feeType };
}

function computeRegistrationPaymentAmount(selectedEvents = [], memberCount = 1, fallbackFee = FEE_PER_MEMBER) {
  if (!Array.isArray(selectedEvents) || selectedEvents.length === 0) {
    return memberCount * fallbackFee;
  }
  return selectedEvents.reduce((sum, ev) => {
    const { amount, feeType } = resolveEventFeeInfo(ev, fallbackFee);
    return sum + (feeType === 'flat' ? amount : amount * memberCount);
  }, 0);
}

async function buildExportDataset({ search, eventId }) {
  const registrations = await readData(REGISTRATIONS_FILE, []);
  const events = await readData(EVENTS_FILE, []);
  const eventObjMap = Object.fromEntries(events.map((e) => [e.id, e]));

  let filtered = [...registrations];
  let filterScopeLabel = 'All Events';

  if (eventId && eventId !== 'all') {
    filtered = filtered.filter((r) => Array.isArray(r.events) && r.events.includes(eventId));
    const matchedEvent = eventObjMap[eventId];
    if (matchedEvent) {
      filterScopeLabel = `Event 0${matchedEvent.eventNumber}: ${matchedEvent.name}`;
    }
  }

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter(
      (r) =>
        (r.fullName || '').toLowerCase().includes(q) ||
        (r.email || '').toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q) ||
        (r.college || '').toLowerCase().includes(q) ||
        (r.department || '').toLowerCase().includes(q) ||
        (r.yearOrRole || '').toLowerCase().includes(q) ||
        (r.gender || '').toLowerCase().includes(q) ||
        (r.ticketId || '').toLowerCase().includes(q) ||
        (r.transactionId || '').toLowerCase().includes(q) ||
        resolvePaymentStatus(r).toLowerCase().includes(q) ||
        (r.teamName && r.teamName.toLowerCase().includes(q)) ||
        (Array.isArray(r.teamMembers) && r.teamMembers.some((m) => m.toLowerCase().includes(q)))
    );
    filterScopeLabel = `${filterScopeLabel} (Search: "${search.trim()}")`;
  }

  const uniqueColleges = new Set(
    filtered.map((r) => (r.college || '').trim().toLowerCase()).filter(Boolean)
  );
  let ugCount = 0;
  let pgCount = 0;
  let maleCount = 0;
  let femaleCount = 0;
  let teamRegCount = 0;
  let totalHeadcount = 0;
  let verifiedPayments = 0;
  let pendingPayments = 0;
  let rejectedPayments = 0;
  let totalExpectedFees = 0;
  let verifiedFees = 0;
  const eventCounts = {};

  const rows = filtered.map((r, idx) => {
    const lvl = inferStudyLevel(r.yearOrRole, r.studyLevel);
    if (lvl === 'UG') ugCount += 1;
    else if (lvl === 'PG') pgCount += 1;

    const gender = normalizeGender(r.gender);
    if (gender === 'M') maleCount += 1;
    else if (gender === 'F') femaleCount += 1;

    const regEvents = (r.events || []).map((id) => eventObjMap[id]).filter(Boolean);
    const teammatesList = Array.isArray(r.teamMembers) ? r.teamMembers.filter(Boolean) : [];
    const teamSize = 1 + teammatesList.length;
    totalHeadcount += teamSize;

    const hasTeam =
      Boolean((r.teamName || '').trim()) ||
      teammatesList.length > 0 ||
      regEvents.some((ev) => isTeamEventType(ev.teamType));
    if (hasTeam) teamRegCount += 1;

    const payStatus = resolvePaymentStatus(r);
    const hasRecordedFee = r.paymentAmount !== undefined && r.paymentAmount !== null;
    const amount = hasRecordedFee ? Number(r.paymentAmount) : teamSize * FEE_PER_MEMBER;
    if (payStatus === 'Verified') {
      verifiedPayments += 1;
      verifiedFees += amount;
      totalExpectedFees += amount;
    } else if (payStatus === 'Pending Verification') {
      pendingPayments += 1;
      totalExpectedFees += amount;
    } else if (payStatus === 'Rejected') {
      rejectedPayments += 1;
    } else if (payStatus !== 'Free / Exempt') {
      totalExpectedFees += hasRecordedFee ? amount : 0;
    }

    for (const evId of r.events || []) {
      eventCounts[evId] = (eventCounts[evId] || 0) + 1;
    }

    const regDateObj = r.registeredAt ? new Date(r.registeredAt) : null;
    const regDate = regDateObj
      ? regDateObj.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '—';
    const regTime = regDateObj
      ? regDateObj.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
      : '—';

    return {
      sNo: idx + 1,
      ticketId: r.ticketId || '—',
      fullName: r.fullName || '—',
      gender: gender || '—',
      email: r.email || '—',
      phone: r.phone || '—',
      college: r.college || '—',
      studyLevel: lvl || '—',
      yearOrRole: r.yearOrRole || '—',
      department: r.department || '—',
      eventsCount: (r.events || []).length,
      eventNames: (r.events || []).map((id) => (eventObjMap[id] ? eventObjMap[id].name : id)).join(' | ') || '—',
      participationType: hasTeam ? 'Team' : 'Individual',
      teamName: r.teamName || '—',
      teammates: teammatesList.length > 0 ? teammatesList.join(' | ') : '—',
      teamSize,
      feeDisplay:
        payStatus === 'Free / Exempt'
          ? '₹0 (Free)'
          : hasRecordedFee
          ? `₹${amount}`
          : payStatus === 'Not Recorded'
          ? '—'
          : `₹${amount}`,
      rawAmount: hasRecordedFee ? amount : payStatus === 'Not Recorded' ? 0 : amount,
      transactionId: r.transactionId || '—',
      ocrStatus: r.ocrVerified ? 'Matched' : r.transactionId ? 'Manual' : '—',
      paymentStatus: payStatus,
      screenshotStatus: r.paymentScreenshotUrl ? 'Uploaded' : '—',
      regDate,
      regTime,
      status: r.status || 'Confirmed',
    };
  });

  const eventSummary = events.map((ev) => {
    const count = eventCounts[ev.id] || 0;
    const max = Number(ev.maxSeats) || 50;
    const left = Math.max(0, max - count);
    const pct = Math.min(100, Math.round((count / max) * 100));
    const evStatus = count >= max ? 'Sold Out' : pct >= 80 ? 'Filling Fast' : 'Open';
    return {
      eventNumber: `0${ev.eventNumber}`,
      name: ev.name,
      category: ev.category,
      teamFormat: formatTeamTypeLabel(ev.teamType),
      schedule: `${ev.date || 'March 2027'} · ${ev.time || '10:00 AM'}`,
      venue: ev.venue || 'KASC Campus, Coimbatore',
      registered: count,
      maxSeats: max,
      seatsLeft: left,
      fillPct: `${pct}%`,
      status: evStatus,
    };
  });

  const now = new Date();
  const filenameSlug =
    eventId && eventId !== 'all' && eventObjMap[eventId]
      ? `-${eventObjMap[eventId].name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`
      : '';

  return {
    rows,
    eventSummary,
    filterScopeLabel,
    filenameSlug,
    isoDate: now.toISOString().slice(0, 10),
    generatedDateStr: now.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    generatedTimeStr: now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }),
    summary: {
      totalRegistrations: filtered.length,
      totalHeadcount,
      uniqueColleges: uniqueColleges.size,
      maleCount,
      femaleCount,
      ugCount,
      pgCount,
      teamRegCount,
      individualCount: filtered.length - teamRegCount,
      verifiedPayments,
      pendingPayments,
      rejectedPayments,
      verifiedFees,
      totalExpectedFees,
    },
  };
}

// ----------------- API ROUTES -----------------

// 0a. Admin Authentication (Salted scrypt-hashed passcode)
app.post('/api/admin/login', async (req, res) => {
  try {
    const { passcode } = req.body || {};
    const authRecord = await readData(ADMIN_AUTH_FILE, DEFAULT_ADMIN_AUTH);

    if (!verifyAdminPasscode(passcode, authRecord)) {
      return res.status(401).json({ success: false, message: 'Invalid administrator passcode.' });
    }

    const token = createAdminSessionToken(authRecord.sessionSecret);
    res.setHeader(
      'Set-Cookie',
      `midas_admin_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${12 * 60 * 60}`
    );
    res.json({ success: true, token });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ success: false, message: 'Failed to authenticate administrator' });
  }
});

app.get('/api/admin/session', async (req, res) => {
  try {
    const authenticated = await isAdminAuthenticated(req);
    if (!authenticated) {
      return res.status(401).json({ success: false, authenticated: false });
    }
    res.json({ success: true, authenticated: true });
  } catch {
    res.status(401).json({ success: false, authenticated: false });
  }
});

app.post('/api/admin/logout', (req, res) => {
  res.setHeader('Set-Cookie', 'midas_admin_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
  res.json({ success: true });
});

// 0. Payment Configuration (UPI ID & QR — blank until organizer sets them)
app.get('/api/payment-config', async (req, res) => {
  try {
    const config = await readData(PAYMENT_CONFIG_FILE, DEFAULT_PAYMENT_CONFIG);
    res.json({
      success: true,
      config: {
        upiId: (config.upiId || '').trim(),
        qrCodeUrl: config.qrCodeUrl || '',
        feePerMember: Number(config.feePerMember) || FEE_PER_MEMBER,
      },
    });
  } catch (error) {
    console.error('Error fetching payment config:', error);
    res.status(500).json({ success: false, message: 'Failed to load payment settings' });
  }
});

app.put('/api/payment-config', requireAdminAuth, async (req, res) => {
  try {
    const current = await readData(PAYMENT_CONFIG_FILE, DEFAULT_PAYMENT_CONFIG);
    const { upiId, qrCodeDataUrl, clearQr, feePerMember } = req.body || {};

    let nextQrCodeUrl = current.qrCodeUrl || '';
    if (clearQr) {
      if (nextQrCodeUrl.startsWith('/api/uploads/')) {
        await fs.unlink(path.join(UPLOADS_DIR, path.basename(nextQrCodeUrl))).catch(() => {});
      }
      nextQrCodeUrl = '';
    } else if (qrCodeDataUrl) {
      const { ext, buffer } = parseImageDataUrl(qrCodeDataUrl, 'QR code image');
      if (nextQrCodeUrl.startsWith('/api/uploads/')) {
        await fs.unlink(path.join(UPLOADS_DIR, path.basename(nextQrCodeUrl))).catch(() => {});
      }
      nextQrCodeUrl = await writeUploadBuffer(buffer, ext, 'qr');
    }

    const updated = {
      upiId: upiId !== undefined ? String(upiId).trim() : (current.upiId || ''),
      qrCodeUrl: nextQrCodeUrl,
      feePerMember: Number(feePerMember) > 0 ? Number(feePerMember) : (Number(current.feePerMember) || FEE_PER_MEMBER),
    };

    await writeData(PAYMENT_CONFIG_FILE, updated);
    res.json({
      success: true,
      message: 'Payment settings updated successfully',
      config: updated,
    });
  } catch (error) {
    console.error('Error updating payment config:', error);
    res.status(400).json({ success: false, message: error.message || 'Failed to update payment settings' });
  }
});

// 1. GET /api/events - Get all 7 events with live counts
app.get('/api/events', async (req, res) => {
  try {
    const events = await readData(EVENTS_FILE, []);
    const registrations = await readData(REGISTRATIONS_FILE, []);
    const paymentConfig = await readData(PAYMENT_CONFIG_FILE, DEFAULT_PAYMENT_CONFIG);
    const fallbackFee = Number(paymentConfig.feePerMember) || FEE_PER_MEMBER;

    // Calculate registration counts
    const eventCounts = {};
    for (const reg of registrations) {
      if (Array.isArray(reg.events)) {
        for (const evId of reg.events) {
          eventCounts[evId] = (eventCounts[evId] || 0) + 1;
        }
      }
    }

    const eventsWithCounts = events.map((ev) => {
      const registeredCount = eventCounts[ev.id] || 0;
      const maxSeats = Number(ev.maxSeats) || 50;
      const availableSeats = Math.max(0, maxSeats - registeredCount);
      const fillPercentage = Math.min(100, Math.round((registeredCount / maxSeats) * 100));
      const feeInfo = resolveEventFeeInfo(ev, fallbackFee);

      return {
        ...ev,
        registrationFee: feeInfo.amount,
        feeType: feeInfo.feeType,
        registeredCount,
        availableSeats,
        fillPercentage,
        isFull: registeredCount >= maxSeats,
      };
    });

    res.json({ success: true, events: eventsWithCounts });
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch events' });
  }
});

// 2. GET /api/events/:id - Get single event
app.get('/api/events/:id', async (req, res) => {
  try {
    const events = await readData(EVENTS_FILE, []);
    const event = events.find((e) => e.id === req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const registrations = await readData(REGISTRATIONS_FILE, []);
    const paymentConfig = await readData(PAYMENT_CONFIG_FILE, DEFAULT_PAYMENT_CONFIG);
    const fallbackFee = Number(paymentConfig.feePerMember) || FEE_PER_MEMBER;
    const feeInfo = resolveEventFeeInfo(event, fallbackFee);
    const eventRegistrations = registrations.filter(
      (r) => Array.isArray(r.events) && r.events.includes(event.id)
    );

    res.json({
      success: true,
      event: {
        ...event,
        registrationFee: feeInfo.amount,
        feeType: feeInfo.feeType,
        registeredCount: eventRegistrations.length,
        registrations: eventRegistrations,
      },
    });
  } catch (error) {
    console.error('Error fetching event details:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch event details' });
  }
});

// 3. PUT /api/events/:id - Update event details (Allows admin to edit when given event list)
app.put('/api/events/:id', requireAdminAuth, async (req, res) => {
  try {
    const events = await readData(EVENTS_FILE, []);
    const index = events.findIndex((e) => e.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const rawFee = req.body.registrationFee;
    const normalizedFee =
      rawFee !== undefined && rawFee !== '' && !Number.isNaN(Number(rawFee))
        ? Math.max(0, Number(rawFee))
        : events[index].registrationFee;

    const updated = {
      ...events[index],
      ...req.body,
      ...(normalizedFee !== undefined ? { registrationFee: normalizedFee } : {}),
      ...(req.body.feeType !== undefined
        ? { feeType: req.body.feeType === 'flat' ? 'flat' : 'per_member' }
        : {}),
      id: events[index].id, // preserve id
      eventNumber: events[index].eventNumber, // preserve number
    };

    events[index] = updated;
    await writeData(EVENTS_FILE, events);

    res.json({
      success: true,
      message: `Event #${updated.eventNumber} "${updated.name}" updated successfully`,
      event: updated,
    });
  } catch (error) {
    console.error('Error updating event:', error);
    res.status(500).json({ success: false, message: 'Failed to update event' });
  }
});

// 3b. POST /api/events - Create new event
app.post('/api/events', requireAdminAuth, async (req, res) => {
  try {
    const events = await readData(EVENTS_FILE, []);
    const paymentConfig = await readData(PAYMENT_CONFIG_FILE, DEFAULT_PAYMENT_CONFIG);
    const fallbackFee = Number(paymentConfig.feePerMember) || FEE_PER_MEMBER;
    const rawFee = req.body.registrationFee;
    const normalizedFee =
      rawFee !== undefined && rawFee !== '' && !Number.isNaN(Number(rawFee))
        ? Math.max(0, Number(rawFee))
        : fallbackFee;
    const nextNumber = events.length > 0 ? Math.max(...events.map((e) => Number(e.eventNumber) || 0)) + 1 : 1;
    const newEvent = {
      id: `event-${Date.now()}`,
      eventNumber: nextNumber,
      name: req.body.name || `Event ${nextNumber}`,
      category: req.body.category || 'General',
      tagline: req.body.tagline || '',
      description: req.body.description || '',
      date: req.body.date || 'March 2027',
      time: req.body.time || '10:00 AM',
      venue: req.body.venue || 'KASC Campus, Coimbatore',
      teamType: req.body.teamType || 'Individual',
      maxSeats: Number(req.body.maxSeats) || 50,
      registrationFee: normalizedFee,
      feeType: req.body.feeType === 'flat' ? 'flat' : 'per_member',
      prizePool: req.body.prizePool || 'Trophies + Certificates',
      rules: Array.isArray(req.body.rules) ? req.body.rules : [],
      coordinatorName: req.body.coordinatorName || '',
      coordinatorContact: req.body.coordinatorContact || '',
    };
    events.push(newEvent);
    await writeData(EVENTS_FILE, events);
    res.status(201).json({ success: true, message: 'Event added successfully', event: newEvent });
  } catch (error) {
    console.error('Error adding event:', error);
    res.status(500).json({ success: false, message: 'Failed to add event' });
  }
});

// 3c. DELETE /api/events/:id - Delete event
app.delete('/api/events/:id', requireAdminAuth, async (req, res) => {
  try {
    const events = await readData(EVENTS_FILE, []);
    const index = events.findIndex((e) => e.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }
    const removed = events.splice(index, 1)[0];
    await writeData(EVENTS_FILE, events);
    res.json({ success: true, message: `Event "${removed.name}" deleted successfully` });
  } catch (error) {
    console.error('Error deleting event:', error);
    res.status(500).json({ success: false, message: 'Failed to delete event' });
  }
});

// 4. POST /api/register - Register attendee for events
app.post('/api/register', async (req, res) => {
  try {
    const {
      fullName,
      gender,
      email,
      phone,
      college,
      studyLevel,
      yearOrRole,
      department,
      events: selectedEventIds,
      teamName,
      teamMembers,
      transactionId,
      paymentScreenshot,
      acceptedRules,
    } = req.body;

    const normalizedGender = normalizeGender(gender);

    // Validation
    if (!fullName || !fullName.trim()) {
      return res.status(400).json({ success: false, message: 'Name is required' });
    }
    if (!normalizedGender) {
      return res.status(400).json({ success: false, message: 'Please select Gender (M / F)' });
    }
    if (!email || !email.includes('@')) {
      return res.status(400).json({ success: false, message: 'Valid email address is required' });
    }
    if (!phone || !phone.trim()) {
      return res.status(400).json({ success: false, message: 'Phone number is required' });
    }
    if (!yearOrRole || !yearOrRole.trim()) {
      return res.status(400).json({ success: false, message: 'Year of study (UG / PG) is required' });
    }
    if (!department || !department.trim()) {
      return res.status(400).json({ success: false, message: 'Department is required' });
    }
    if (!college || !college.trim()) {
      return res.status(400).json({ success: false, message: 'College/University name is required' });
    }
    if (!Array.isArray(selectedEventIds) || selectedEventIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Please select at least one event' });
    }
    if (!acceptedRules) {
      return res.status(400).json({ success: false, message: 'Please accept the declaration and event rules' });
    }

    const events = await readData(EVENTS_FILE, []);
    const registrations = await readData(REGISTRATIONS_FILE, []);
    const paymentConfig = await readData(PAYMENT_CONFIG_FILE, DEFAULT_PAYMENT_CONFIG);
    const fallbackFee = Number(paymentConfig.feePerMember) || FEE_PER_MEMBER;

    // Validate event IDs
    const validEvents = events.filter((e) => selectedEventIds.includes(e.id));
    if (validEvents.length !== selectedEventIds.length) {
      return res.status(400).json({ success: false, message: 'One or more selected events are invalid' });
    }

    // Check for duplicate registration for the same event with same email
    const normalizedEmail = email.trim().toLowerCase();
    const existingRegistration = registrations.find(
      (r) => r.email.trim().toLowerCase() === normalizedEmail
    );

    if (existingRegistration) {
      const alreadyRegistered = selectedEventIds.filter((evId) =>
        existingRegistration.events.includes(evId)
      );
      if (alreadyRegistered.length > 0) {
        const conflictEvents = events
          .filter((e) => alreadyRegistered.includes(e.id))
          .map((e) => e.name)
          .join(', ');
        return res.status(400).json({
          success: false,
          message: `This email is already registered for: ${conflictEvents}. You can register for different events.`,
        });
      }
    }

    // Check seat capacity
    const eventCounts = {};
    for (const reg of registrations) {
      for (const evId of reg.events) {
        eventCounts[evId] = (eventCounts[evId] || 0) + 1;
      }
    }

    for (const ev of validEvents) {
      const currentCount = eventCounts[ev.id] || 0;
      if (currentCount >= ev.maxSeats) {
        return res.status(400).json({
          success: false,
          message: `Registration for "${ev.name}" is already full (${ev.maxSeats} seats reached).`,
        });
      }
    }

    const normalizedTeamMembers = Array.isArray(teamMembers)
      ? teamMembers.flatMap((m) => String(m || '').split(',')).map((m) => m.trim()).filter(Boolean)
      : typeof teamMembers === 'string'
      ? teamMembers.split(',').map((m) => m.trim()).filter(Boolean)
      : [];

    const memberCount = 1 + normalizedTeamMembers.length;
    const paymentAmount = computeRegistrationPaymentAmount(validEvents, memberCount, fallbackFee);

    let paymentScreenshotUrl = '';
    let ocrVerified = false;
    let ocrVerifiedAt = null;
    let finalTxnId = '';
    let paymentStatus = 'Free / Exempt';

    if (paymentAmount > 0) {
      const cleanTxn = normalizeAlnum(transactionId);
      if (!cleanTxn || cleanTxn.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Transaction ID / UTR number must be at least 6 alphanumeric characters',
        });
      }
      if (!paymentScreenshot) {
        return res.status(400).json({ success: false, message: 'Payment screenshot upload is required' });
      }

      let parsedImage;
      try {
        parsedImage = parseImageDataUrl(paymentScreenshot, 'Payment screenshot');
      } catch (imgErr) {
        return res.status(400).json({ success: false, message: imgErr.message });
      }

      // Verify Transaction ID / UTR matches the uploaded payment screenshot
      const ocrResult = await verifyTransactionIdInScreenshot(parsedImage.buffer, transactionId);
      if (!ocrResult.matched) {
        return res.status(400).json({
          success: false,
          message: ocrResult.hasReadableText
            ? `Transaction ID / UTR (${transactionId.trim()}) does not match the uploaded payment screenshot. Please check your UTR number and upload a clear screenshot.`
            : 'Could not read the Transaction ID / UTR from the uploaded payment screenshot. Please upload a clearer, uncropped screenshot showing the Transaction ID.',
        });
      }

      paymentScreenshotUrl = await writeUploadBuffer(parsedImage.buffer, parsedImage.ext, 'pay');
      ocrVerified = true;
      ocrVerifiedAt = new Date().toISOString();
      finalTxnId = transactionId.trim();
      paymentStatus = 'Pending Verification';
    }

    // Create registration record
    const newRegistration = {
      id: `reg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      ticketId: generateTicketId(),
      fullName: fullName.trim(),
      gender: normalizedGender,
      email: normalizedEmail,
      phone: phone.trim(),
      college: college.trim(),
      studyLevel: inferStudyLevel(yearOrRole, studyLevel),
      yearOrRole: yearOrRole.trim(),
      department: department.trim(),
      events: selectedEventIds,
      teamName: (teamName || '').trim(),
      teamMembers: normalizedTeamMembers,
      feePerMember: fallbackFee,
      paymentAmount,
      transactionId: finalTxnId,
      paymentScreenshotUrl,
      ocrVerified,
      ...(ocrVerifiedAt ? { ocrVerifiedAt } : {}),
      paymentStatus,
      acceptedRules: true,
      registeredAt: new Date().toISOString(),
      status: 'Confirmed',
    };

    registrations.unshift(newRegistration);
    await writeData(REGISTRATIONS_FILE, registrations);

    res.status(201).json({
      success: true,
      message: 'Registration confirmed for Midas Touch 2027!',
      registration: newRegistration,
      registeredEvents: validEvents.map((e) => ({
        id: e.id,
        eventNumber: e.eventNumber,
        name: e.name,
        category: e.category,
        date: e.date,
        time: e.time,
        venue: e.venue,
        teamType: e.teamType,
        prizePool: e.prizePool,
        coordinatorName: e.coordinatorName,
        coordinatorContact: e.coordinatorContact,
      })),
    });
  } catch (error) {
    console.error('Error creating registration:', error);
    res.status(500).json({ success: false, message: 'Server error during registration' });
  }
});

// 5. GET /api/registrations - Admin query registrations with filters
app.get('/api/registrations', requireAdminAuth, async (req, res) => {
  try {
    const { search, eventId } = req.query;
    const registrations = await readData(REGISTRATIONS_FILE, []);
    const events = await readData(EVENTS_FILE, []);
    const eventsMap = Object.fromEntries(events.map((e) => [e.id, e]));

    let filtered = [...registrations];

    if (eventId && eventId !== 'all') {
      filtered = filtered.filter((r) => Array.isArray(r.events) && r.events.includes(eventId));
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (r) =>
          (r.fullName || '').toLowerCase().includes(q) ||
          (r.email || '').toLowerCase().includes(q) ||
          (r.phone || '').toLowerCase().includes(q) ||
          (r.college || '').toLowerCase().includes(q) ||
          (r.department || '').toLowerCase().includes(q) ||
          (r.yearOrRole || '').toLowerCase().includes(q) ||
          (r.gender || '').toLowerCase().includes(q) ||
          (r.ticketId || '').toLowerCase().includes(q) ||
          (r.transactionId || '').toLowerCase().includes(q) ||
          resolvePaymentStatus(r).toLowerCase().includes(q) ||
          (r.teamName && r.teamName.toLowerCase().includes(q)) ||
          (Array.isArray(r.teamMembers) && r.teamMembers.some((m) => m.toLowerCase().includes(q)))
      );
    }

    // Attach event objects for easy display
    const enriched = filtered.map((r) => ({
      ...r,
      studyLevel: inferStudyLevel(r.yearOrRole, r.studyLevel),
      paymentStatus: resolvePaymentStatus(r),
      eventDetails: (r.events || []).map((id) => eventsMap[id]).filter(Boolean),
    }));

    res.json({
      success: true,
      total: enriched.length,
      registrations: enriched,
    });
  } catch (error) {
    console.error('Error fetching registrations:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch registrations' });
  }
});

// 5b. PATCH /api/registrations/:id/payment - Admin verify/reject payment status
app.patch('/api/registrations/:id/payment', requireAdminAuth, async (req, res) => {
  try {
    const allowedStatuses = ['Pending Verification', 'Verified', 'Rejected'];
    const { paymentStatus } = req.body;
    if (!allowedStatuses.includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment status. Expected Verified, Pending Verification, or Rejected.',
      });
    }

    const registrations = await readData(REGISTRATIONS_FILE, []);
    const index = registrations.findIndex((r) => r.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Registration record not found' });
    }

    registrations[index] = {
      ...registrations[index],
      paymentStatus,
      paymentUpdatedAt: new Date().toISOString(),
    };
    await writeData(REGISTRATIONS_FILE, registrations);

    res.json({
      success: true,
      message: `Payment marked as ${paymentStatus}`,
      registration: registrations[index],
    });
  } catch (error) {
    console.error('Error updating payment status:', error);
    res.status(500).json({ success: false, message: 'Failed to update payment status' });
  }
});

// 6. DELETE /api/registrations/:id - Admin cancel/delete registration
app.delete('/api/registrations/:id', requireAdminAuth, async (req, res) => {
  try {
    const registrations = await readData(REGISTRATIONS_FILE, []);
    const index = registrations.findIndex((r) => r.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Registration record not found' });
    }

    const removed = registrations.splice(index, 1)[0];
    await writeData(REGISTRATIONS_FILE, registrations);

    if (removed.paymentScreenshotUrl && removed.paymentScreenshotUrl.startsWith('/api/uploads/')) {
      const file = path.basename(removed.paymentScreenshotUrl);
      await fs.unlink(path.join(UPLOADS_DIR, file)).catch(() => {});
    }

    res.json({
      success: true,
      message: `Registration for ${removed.fullName} (${removed.ticketId}) removed`,
    });
  } catch (error) {
    console.error('Error deleting registration:', error);
    res.status(500).json({ success: false, message: 'Failed to delete registration' });
  }
});

// 7. GET /api/stats - Dashboard analytics & event breakdown
app.get('/api/stats', requireAdminAuth, async (req, res) => {
  try {
    const events = await readData(EVENTS_FILE, []);
    const registrations = await readData(REGISTRATIONS_FILE, []);

    // Total participants (unique emails)
    const uniqueEmails = new Set(registrations.map((r) => r.email.toLowerCase()));
    const uniqueColleges = new Set(registrations.map((r) => r.college.trim().toLowerCase()));

    let verifiedPayments = 0;
    let pendingPayments = 0;
    let verifiedAmount = 0;
    for (const reg of registrations) {
      const ps = resolvePaymentStatus(reg);
      const amt = Number(reg.paymentAmount) || 0;
      if (ps === 'Verified') {
        verifiedPayments += 1;
        verifiedAmount += amt;
      } else if (ps === 'Pending Verification') {
        pendingPayments += 1;
      }
    }

    // Event counts
    const eventCounts = {};
    for (const reg of registrations) {
      for (const evId of reg.events) {
        eventCounts[evId] = (eventCounts[evId] || 0) + 1;
      }
    }

    let totalCapacity = 0;
    let totalSeatsFilled = 0;

    const eventBreakdown = events.map((ev) => {
      const count = eventCounts[ev.id] || 0;
      const max = Number(ev.maxSeats) || 50;
      totalCapacity += max;
      totalSeatsFilled += count;
      const pct = Math.min(100, Math.round((count / max) * 100));

      let status = 'Open';
      if (count >= max) {
        status = 'Sold Out';
      } else if (pct >= 80) {
        status = 'Filling Fast';
      }

      return {
        id: ev.id,
        eventNumber: ev.eventNumber,
        name: ev.name,
        category: ev.category,
        venue: ev.venue,
        date: ev.date,
        time: ev.time,
        prizePool: ev.prizePool,
        maxSeats: max,
        registeredCount: count,
        availableSeats: Math.max(0, max - count),
        fillPercentage: pct,
        status,
      };
    });

    // Find most popular event
    const sortedByPopularity = [...eventBreakdown].sort(
      (a, b) => b.registeredCount - a.registeredCount
    );
    const topEvent = sortedByPopularity[0] || null;

    // Recent 5 registrations
    const recentRegistrations = registrations.slice(0, 5);

    res.json({
      success: true,
      stats: {
        totalRegistrations: registrations.length,
        uniqueParticipants: uniqueEmails.size,
        uniqueColleges: uniqueColleges.size,
        verifiedPayments,
        pendingPayments,
        verifiedAmount,
        totalEvents: events.length,
        totalCapacity,
        totalSeatsFilled,
        overallFillPercentage: totalCapacity ? Math.round((totalSeatsFilled / totalCapacity) * 100) : 0,
        topEvent,
        eventBreakdown,
        recentRegistrations,
      },
    });
  } catch (error) {
    console.error('Error computing stats:', error);
    res.status(500).json({ success: false, message: 'Failed to compute dashboard stats' });
  }
});

// 8. GET /api/export - Export registrations as a clean, well-organized CSV
app.get('/api/export', requireAdminAuth, async (req, res) => {
  try {
    const dataset = await buildExportDataset(req.query);
    const { rows, eventSummary, filterScopeLabel, filenameSlug, isoDate, generatedDateStr, generatedTimeStr, summary } = dataset;

    const lines = [];

    // 1. Report Title Banner
    lines.push(csvRow(["═══ MIDAS TOUCH '27 — OFFICIAL DELEGATE REGISTRATION & PAYMENT REPORT ═══"]));
    lines.push(csvRow(['Kongunadu Arts and Science College (Autonomous), Coimbatore – 641 029, Tamil Nadu, India']));
    lines.push(
      csvRow([
        'Generated Date',
        generatedDateStr,
        'Generated Time',
        generatedTimeStr,
        'Filter Scope',
        filterScopeLabel,
        'Records Exported',
        summary.totalRegistrations,
      ])
    );
    lines.push('');

    // 2. Executive & Payment Summary Block
    lines.push(csvRow(['── EXECUTIVE & PAYMENT SUMMARY ──']));
    lines.push(
      csvRow([
        'Total Registrations',
        'Total Participants',
        'Unique Colleges',
        'Male (M)',
        'Female (F)',
        'UG Delegates',
        'PG Delegates',
        'Verified Payments',
        'Pending Verification',
        'Rejected',
        'Verified Fees (INR)',
        'Total Fee Value (INR)',
      ])
    );
    lines.push(
      csvRow([
        summary.totalRegistrations,
        summary.totalHeadcount,
        summary.uniqueColleges,
        summary.maleCount,
        summary.femaleCount,
        summary.ugCount,
        summary.pgCount,
        summary.verifiedPayments,
        summary.pendingPayments,
        summary.rejectedPayments,
        `₹${summary.verifiedFees}`,
        `₹${summary.totalExpectedFees}`,
      ])
    );
    lines.push('');

    // 3. Event-Wise Breakdown Block
    if (eventSummary.length > 0) {
      lines.push(csvRow(['── EVENT-WISE CAPACITY & REGISTRATION SUMMARY ──']));
      lines.push(
        csvRow([
          'Event No.',
          'Event Name',
          'Category',
          'Team Format',
          'Schedule',
          'Venue',
          'Registered',
          'Max Seats',
          'Seats Left',
          'Fill %',
          'Status',
        ])
      );

      for (const ev of eventSummary) {
        lines.push(
          csvRow([
            ev.eventNumber,
            ev.name,
            ev.category,
            ev.teamFormat,
            ev.schedule,
            ev.venue,
            ev.registered,
            ev.maxSeats,
            ev.seatsLeft,
            ev.fillPct,
            ev.status,
          ])
        );
      }
      lines.push('');
    }

    // 4. Main Delegate & Payment Roster Table
    lines.push(csvRow(['── REGISTERED DELEGATES & PAYMENT ROSTER ──']));
    lines.push(
      csvRow([
        'S.No',
        'Pass ID',
        'Delegate Name',
        'Gender (M/F)',
        'Email Address',
        'Phone / WhatsApp',
        'College / Institution',
        'Program (UG / PG)',
        'Year of Study',
        'Department',
        'Events Count',
        'Registered Events',
        'Participation Type',
        'Team Name',
        'Teammate Names',
        'Total Team Size',
        'Fee Amount (INR)',
        'Transaction ID / UTR',
        'Screenshot UTR Check',
        'Payment Status',
        'Payment Screenshot',
        'Registration Date',
        'Registration Time',
        'Registration Status',
      ])
    );

    if (rows.length === 0) {
      lines.push(csvRow(['—', 'No registrations found for the selected filter.']));
    } else {
      for (const r of rows) {
        lines.push(
          csvRow([
            r.sNo,
            r.ticketId,
            r.fullName,
            r.gender,
            r.email,
            { value: r.phone, isPhone: true },
            r.college,
            r.studyLevel,
            r.yearOrRole,
            r.department,
            r.eventsCount,
            r.eventNames,
            r.participationType,
            r.teamName,
            r.teammates,
            r.teamSize,
            r.feeDisplay,
            r.transactionId,
            r.ocrStatus,
            r.paymentStatus,
            r.screenshotStatus,
            r.regDate,
            r.regTime,
            r.status,
          ])
        );
      }
    }

    // UTF-8 BOM + CRLF for crisp rendering in Microsoft Excel and Google Sheets
    const csvContent = `\uFEFF${lines.join('\r\n')}`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Midas-Touch-27-Registrations${filenameSlug}-${isoDate}.csv"`
    );
    res.send(csvContent);
  } catch (error) {
    console.error('Error generating CSV export:', error);
    res.status(500).json({ success: false, message: 'Failed to export CSV' });
  }
});

// 8b. GET /api/export/excel - Styled crimson-and-gold Excel (.xls) workbook report
app.get('/api/export/excel', requireAdminAuth, async (req, res) => {
  try {
    const dataset = await buildExportDataset(req.query);
    const { rows, eventSummary, filterScopeLabel, filenameSlug, isoDate, generatedDateStr, generatedTimeStr, summary } = dataset;

    const paymentBadgeStyle = (status) => {
      if (status === 'Verified') return 'background:#DCFCE7;color:#166534;font-weight:700;';
      if (status === 'Pending Verification') return 'background:#FEF3C7;color:#92400E;font-weight:700;';
      if (status === 'Rejected') return 'background:#FEE2E2;color:#991B1B;font-weight:700;';
      return 'background:#F3F4F6;color:#4B5563;font-weight:600;';
    };

    const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; color: #241914; }
    table { border-collapse: collapse; margin-bottom: 18px; }
    th, td { border: 1px solid #C8B58D; padding: 7px 10px; font-size: 11pt; vertical-align: middle; }
    .banner { background: #7A1620; color: #FAF1DC; font-size: 16pt; font-weight: 700; text-align: left; padding: 12px 14px; border: 1px solid #C9A24A; }
    .subbanner { background: #EFE3CA; color: #3C2B1E; font-size: 10.5pt; font-weight: 600; }
    .section-title { background: #1B2D59; color: #F5EEDB; font-size: 11.5pt; font-weight: 700; padding: 8px 10px; }
    .th-gold { background: #C9A24A; color: #1C1108; font-weight: 700; text-align: left; }
    .th-crimson { background: #7A1620; color: #FAF1DC; font-weight: 700; text-align: left; white-space: nowrap; }
    .row-even { background: #FFFFFF; }
    .row-odd { background: #FAF4E6; }
    .num { text-align: center; }
    .money { text-align: right; font-weight: 700; color: #7A1620; }
    .text-cell { mso-number-format: "\\@"; }
  </style>
</head>
<body>
  <table>
    <tr><td colspan="24" class="banner">MIDAS TOUCH '27 — OFFICIAL DELEGATE REGISTRATION &amp; PAYMENT REPORT</td></tr>
    <tr><td colspan="24" class="subbanner">Kongunadu Arts and Science College (Autonomous), Coimbatore – 641 029 &nbsp;|&nbsp; Generated: ${escapeHtml(generatedDateStr)} ${escapeHtml(generatedTimeStr)} &nbsp;|&nbsp; Scope: ${escapeHtml(filterScopeLabel)}</td></tr>
  </table>

  <table>
    <tr><td colspan="12" class="section-title">EXECUTIVE &amp; PAYMENT SUMMARY</td></tr>
    <tr>
      <th class="th-gold">Total Registrations</th>
      <th class="th-gold">Total Participants</th>
      <th class="th-gold">Unique Colleges</th>
      <th class="th-gold">Male (M)</th>
      <th class="th-gold">Female (F)</th>
      <th class="th-gold">UG Delegates</th>
      <th class="th-gold">PG Delegates</th>
      <th class="th-gold">Verified Payments</th>
      <th class="th-gold">Pending Verification</th>
      <th class="th-gold">Rejected</th>
      <th class="th-gold">Verified Fees</th>
      <th class="th-gold">Total Fee Value</th>
    </tr>
    <tr class="row-odd">
      <td class="num"><b>${summary.totalRegistrations}</b></td>
      <td class="num"><b>${summary.totalHeadcount}</b></td>
      <td class="num"><b>${summary.uniqueColleges}</b></td>
      <td class="num">${summary.maleCount}</td>
      <td class="num">${summary.femaleCount}</td>
      <td class="num">${summary.ugCount}</td>
      <td class="num">${summary.pgCount}</td>
      <td class="num" style="color:#166534;font-weight:700;">${summary.verifiedPayments}</td>
      <td class="num" style="color:#92400E;font-weight:700;">${summary.pendingPayments}</td>
      <td class="num" style="color:#991B1B;font-weight:700;">${summary.rejectedPayments}</td>
      <td class="money">₹${summary.verifiedFees}</td>
      <td class="money">₹${summary.totalExpectedFees}</td>
    </tr>
  </table>

  ${eventSummary.length > 0 ? `<table>
    <tr><td colspan="11" class="section-title">EVENT-WISE CAPACITY SUMMARY</td></tr>
    <tr>
      <th class="th-gold">Event No.</th>
      <th class="th-gold">Event Name</th>
      <th class="th-gold">Category</th>
      <th class="th-gold">Team Format</th>
      <th class="th-gold">Schedule</th>
      <th class="th-gold">Venue</th>
      <th class="th-gold">Registered</th>
      <th class="th-gold">Max Seats</th>
      <th class="th-gold">Seats Left</th>
      <th class="th-gold">Fill %</th>
      <th class="th-gold">Status</th>
    </tr>
    ${eventSummary.map((ev, i) => `<tr class="${i % 2 === 0 ? 'row-even' : 'row-odd'}">
      <td class="num">${escapeHtml(ev.eventNumber)}</td>
      <td><b>${escapeHtml(ev.name)}</b></td>
      <td>${escapeHtml(ev.category)}</td>
      <td>${escapeHtml(ev.teamFormat)}</td>
      <td>${escapeHtml(ev.schedule)}</td>
      <td>${escapeHtml(ev.venue)}</td>
      <td class="num">${ev.registered}</td>
      <td class="num">${ev.maxSeats}</td>
      <td class="num">${ev.seatsLeft}</td>
      <td class="num">${escapeHtml(ev.fillPct)}</td>
      <td class="num"><b>${escapeHtml(ev.status)}</b></td>
    </tr>`).join('')}
  </table>` : ''}

  <table>
    <tr><td colspan="24" class="section-title">REGISTERED DELEGATES &amp; PAYMENT ROSTER (${rows.length})</td></tr>
    <tr>
      <th class="th-crimson">S.No</th>
      <th class="th-crimson">Pass ID</th>
      <th class="th-crimson">Delegate Name</th>
      <th class="th-crimson">Gender (M/F)</th>
      <th class="th-crimson">Email Address</th>
      <th class="th-crimson">Phone / WhatsApp</th>
      <th class="th-crimson">College / Institution</th>
      <th class="th-crimson">Program (UG/PG)</th>
      <th class="th-crimson">Year of Study</th>
      <th class="th-crimson">Department</th>
      <th class="th-crimson">Events Count</th>
      <th class="th-crimson">Registered Events</th>
      <th class="th-crimson">Participation Type</th>
      <th class="th-crimson">Team Name</th>
      <th class="th-crimson">Teammate Names</th>
      <th class="th-crimson">Team Size</th>
      <th class="th-crimson">Fee Amount</th>
      <th class="th-crimson">Transaction ID / UTR</th>
      <th class="th-crimson">Screenshot UTR Check</th>
      <th class="th-crimson">Payment Status</th>
      <th class="th-crimson">Payment Screenshot</th>
      <th class="th-crimson">Reg. Date</th>
      <th class="th-crimson">Reg. Time</th>
      <th class="th-crimson">Reg. Status</th>
    </tr>
    ${rows.length === 0
      ? `<tr><td colspan="24" class="num">No registrations found for the selected filter.</td></tr>`
      : rows.map((r, i) => `<tr class="${i % 2 === 0 ? 'row-even' : 'row-odd'}">
          <td class="num">${r.sNo}</td>
          <td class="text-cell"><b>${escapeHtml(r.ticketId)}</b></td>
          <td><b>${escapeHtml(r.fullName)}</b></td>
          <td class="num">${escapeHtml(r.gender)}</td>
          <td>${escapeHtml(r.email)}</td>
          <td class="text-cell">${escapeHtml(r.phone)}</td>
          <td>${escapeHtml(r.college)}</td>
          <td class="num">${escapeHtml(r.studyLevel)}</td>
          <td>${escapeHtml(r.yearOrRole)}</td>
          <td>${escapeHtml(r.department)}</td>
          <td class="num">${r.eventsCount}</td>
          <td>${escapeHtml(r.eventNames)}</td>
          <td class="num">${escapeHtml(r.participationType)}</td>
          <td>${escapeHtml(r.teamName)}</td>
          <td>${escapeHtml(r.teammates)}</td>
          <td class="num">${r.teamSize}</td>
          <td class="money">${escapeHtml(r.feeDisplay)}</td>
          <td class="text-cell">${escapeHtml(r.transactionId)}</td>
          <td class="num">${escapeHtml(r.ocrStatus)}</td>
          <td class="num" style="${paymentBadgeStyle(r.paymentStatus)}">${escapeHtml(r.paymentStatus)}</td>
          <td class="num">${escapeHtml(r.screenshotStatus)}</td>
          <td>${escapeHtml(r.regDate)}</td>
          <td>${escapeHtml(r.regTime)}</td>
          <td class="num">${escapeHtml(r.status)}</td>
        </tr>`).join('')}
  </table>
</body>
</html>`;

    res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Midas-Touch-27-Report${filenameSlug}-${isoDate}.xls"`
    );
    res.send(`\uFEFF${html}`);
  } catch (error) {
    console.error('Error generating Excel report:', error);
    res.status(500).json({ success: false, message: 'Failed to export Excel report' });
  }
});

// Serve static frontend in production
const distPath = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(distPath));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(distPath, 'index.html'), (err) => {
    if (err) {
      res.status(200).send('Midas Touch API Server is running. Frontend dev server is at http://localhost:3000');
    }
  });
});

app.listen(PORT, () => {
  console.log(`✨ Midas Touch Server listening on http://localhost:${PORT}`);
});

