import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  deriveEventSheetSchema,
  formatTeamTypeLabel as formatSchemaTeamLabel,
} from './eventSheetSchema.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));

const EVENTS_FILE = path.join(__dirname, 'data', 'events.json');
const REGISTRATIONS_FILE = path.join(__dirname, 'data', 'registrations.json');
const ADMIN_AUTH_FILE = path.join(__dirname, 'data', 'admin-auth.json');
const EXPORTS_DIR = path.join(__dirname, 'data', 'exports');
const EXPORTS_MANIFEST_FILE = path.join(EXPORTS_DIR, 'manifest.json');
const DEFAULT_ADMIN_AUTH = {
  algorithm: 'scrypt',
  salt: 'fc04c1ebc52a5618bc69891c373d012c',
  hash: 'f82e83b3fece8f2ce52099465dbb7cbceb20486b99d6319d8851739398377d40997b7eb69650b1aa9ebccf2338297571a2434a706f24a6e97c8e4e53c7786bc7',
  sessionSecret: crypto.randomBytes(32).toString('hex'),
};

await readDataSafeInit();

async function readDataSafeInit() {
  try {
    await fs.access(ADMIN_AUTH_FILE);
  } catch {
    await fs.writeFile(ADMIN_AUTH_FILE, JSON.stringify(DEFAULT_ADMIN_AUTH, null, 2), 'utf-8');
  }
  await fs.mkdir(EXPORTS_DIR, { recursive: true });
}

async function safeUnlinkExport(filename) {
  if (!filename || typeof filename !== 'string') return;
  const safeName = path.basename(filename);
  if (safeName === '.' || safeName === '..' || safeName === 'manifest.json') return;
  try {
    await fs.unlink(path.join(EXPORTS_DIR, safeName));
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error(`Failed to remove stale export file "${safeName}":`, err);
    }
  }
}

async function readExportsManifest() {
  try {
    const raw = await fs.readFile(EXPORTS_MANIFEST_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    if (err.code === 'ENOENT') return {};
    return {};
  }
}

async function writeExportsManifest(manifest) {
  await fs.mkdir(EXPORTS_DIR, { recursive: true });
  await fs.writeFile(EXPORTS_MANIFEST_FILE, JSON.stringify(manifest, null, 2), 'utf-8');
}

function buildEventExportSheetMeta(event, manifestEntry = null, includeCollege = false) {
  const schema = deriveEventSheetSchema(event, { includeCollege });
  return {
    slug: schema.slug,
    csvFilename: manifestEntry?.csvFilename || schema.csvFilename,
    excelFilename: manifestEntry?.excelFilename || schema.excelFilename,
    detectedTags: schema.detectedTags,
    customColumns: schema.customColumns.map((c) => ({
      key: c.key,
      label: c.label,
      source: c.source,
    })),
    columnLabels: schema.columns.map((c) => c.label),
    totalColumns: schema.columns.length,
    updatedAt: manifestEntry?.updatedAt || null,
    csvUrl: `/api/events/${encodeURIComponent(event.id)}/export/csv`,
    excelUrl: `/api/events/${encodeURIComponent(event.id)}/export/excel`,
  };
}

function buildSingleEventExportPayload(event, registrations) {
  const eventRegs = registrations.filter(
    (r) => Array.isArray(r.events) && r.events.includes(event.id)
  );
  const includeCollege = eventRegs.some((r) => String(r.college || '').trim().length > 0);
  const schema = deriveEventSheetSchema(event, { includeCollege });

  let maleCount = 0;
  let femaleCount = 0;
  let ugCount = 0;
  let pgCount = 0;
  let totalHeadcount = 0;

  const formattedRows = eventRegs.map((r, idx) => {
    const gender = normalizeGender(r.gender);
    if (gender === 'M') maleCount += 1;
    else if (gender === 'F') femaleCount += 1;

    const studyLevel = inferStudyLevel(r.yearOrRole, r.studyLevel);
    if (studyLevel === 'UG') ugCount += 1;
    else if (studyLevel === 'PG') pgCount += 1;

    const teammatesList = Array.isArray(r.teamMembers) ? r.teamMembers.filter(Boolean) : [];
    const teamSize = 1 + teammatesList.length;
    totalHeadcount += teamSize;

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
      studyLevel: studyLevel || '—',
      yearOrRole: r.yearOrRole || '—',
      department: r.department || '—',
      teamName: r.teamName || '—',
      teammates: teammatesList.length > 0 ? teammatesList.join(' | ') : '—',
      teamSize,
      regDate,
      regTime,
      status: r.status || 'Confirmed',
    };
  });

  const maxSeats = Number(event.maxSeats) || 50;
  const registered = formattedRows.length;
  const seatsLeft = Math.max(0, maxSeats - registered);
  const fillPctNum = Math.min(100, Math.round((registered / maxSeats) * 100));
  const eventStatus = registered >= maxSeats ? 'Sold Out' : fillPctNum >= 80 ? 'Filling Fast' : 'Open';
  const now = new Date();
  const generatedAt = now.toISOString();
  const generatedDateStr = now.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const generatedTimeStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const eventNumStr = String(Number(event.eventNumber) || 1).padStart(2, '0');
  const teamFormatLabel = formatSchemaTeamLabel(event.teamType);
  const rulesText = Array.isArray(event.rules) && event.rules.length > 0
    ? event.rules.join(' | ')
    : 'Not specified';
  const coordinatorDisplay =
    [event.coordinatorName, event.coordinatorContact].filter(Boolean).join(' — ') || 'Not specified';
  const customColLabels = schema.customColumns.map((c) => c.label);
  const tailoredNote =
    schema.detectedTags.length > 0
      ? `${schema.detectedTags.join(', ')}${customColLabels.length ? ` (Added: ${customColLabels.join(', ')})` : ''}`
      : 'Standard delegate & event-day check-in sheet';

  // ---- Build CSV ----
  const csvLines = [];
  csvLines.push(csvRow([`═══ MIDAS TOUCH '27 — EVENT ${eventNumStr}: ${event.name} ═══`]));
  csvLines.push(csvRow(['Kongunadu Arts and Science College (Autonomous), Coimbatore – 641 029']));
  csvLines.push('');
  csvLines.push(csvRow(['── EVENT DETAILS & DESCRIPTION ──']));
  csvLines.push(csvRow(['Event No.', eventNumStr, 'Event Name', event.name, 'Category', event.category || 'General']));
  csvLines.push(csvRow(['Tagline', event.tagline || '—', 'Team Format', teamFormatLabel, 'Status', eventStatus]));
  csvLines.push(csvRow(['Description', event.description || 'No description provided yet.']));
  csvLines.push(csvRow(['Schedule', `${event.date || 'March 2027'} · ${event.time || '10:00 AM'}`, 'Venue', event.venue || 'KASC Campus, Coimbatore', 'Awards', event.prizePool || 'Trophies + Certificates']));
  csvLines.push(csvRow(['Rules & Guidelines', rulesText]));
  csvLines.push(csvRow(['Coordinator', coordinatorDisplay, 'Last Synced', `${generatedDateStr} ${generatedTimeStr}`]));
  csvLines.push(csvRow(['Tailored Sheet Columns', tailoredNote]));
  csvLines.push('');
  csvLines.push(csvRow(['── EVENT REGISTRATION SUMMARY ──']));
  csvLines.push(csvRow(['Registered', 'Total Headcount', 'Max Seats', 'Seats Left', 'Fill %', 'Male (M)', 'Female (F)', 'UG', 'PG']));
  csvLines.push(csvRow([registered, totalHeadcount, maxSeats, seatsLeft, `${fillPctNum}%`, maleCount, femaleCount, ugCount, pgCount]));
  csvLines.push('');
  csvLines.push(csvRow([`── ${String(event.name || 'EVENT').toUpperCase()} — DELEGATE & EVENT-DAY ROSTER ──`]));
  csvLines.push(csvRow(schema.columns.map((c) => c.label)));

  if (formattedRows.length === 0) {
    const emptyCells = schema.columns.map((_, i) =>
      i === 0 ? '—' : i === 2 ? 'No registrations yet — ready for event-day entries.' : ''
    );
    csvLines.push(csvRow(emptyCells));
  } else {
    for (const r of formattedRows) {
      csvLines.push(
        csvRow(
          schema.columns.map((col) => {
            if (col.isBlank) return '';
            const val = r[col.key] ?? '';
            return col.isPhone ? { value: val, isPhone: true } : val;
          })
        )
      );
    }
  }
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;

  // ---- Build Styled Excel (.xls) ----
  const colCount = schema.columns.length;
  const headerClassForGroup = (group) => {
    if (group === 'team') return 'th-navy';
    if (group === 'custom') return 'th-emerald';
    if (group === 'organizer') return 'th-gold';
    return 'th-crimson';
  };

  const excelHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; color: #241914; }
    table { border-collapse: collapse; margin-bottom: 16px; }
    th, td { border: 1px solid #C8B58D; padding: 7px 10px; font-size: 11pt; vertical-align: middle; }
    .banner { background: #7A1620; color: #FAF1DC; font-size: 15pt; font-weight: 700; text-align: left; padding: 12px 14px; border: 1px solid #C9A24A; }
    .subbanner { background: #EFE3CA; color: #3C2B1E; font-size: 10.5pt; font-weight: 600; }
    .section-title { background: #1B2D59; color: #F5EEDB; font-size: 11pt; font-weight: 700; padding: 7px 10px; }
    .meta-key { background: #F5ECDA; color: #3C2B1E; font-weight: 700; width: 150px; }
    .meta-val { background: #FFFFFF; color: #241914; }
    .th-crimson { background: #7A1620; color: #FAF1DC; font-weight: 700; white-space: nowrap; }
    .th-navy { background: #1B2D59; color: #F5EEDB; font-weight: 700; white-space: nowrap; }
    .th-emerald { background: #1F5A45; color: #F0FBF6; font-weight: 700; white-space: nowrap; }
    .th-gold { background: #C9A24A; color: #1C1108; font-weight: 700; white-space: nowrap; }
    .row-even { background: #FFFFFF; }
    .row-odd { background: #FAF4E6; }
    .num { text-align: center; }
    .text-cell { mso-number-format: "\\@"; }
    .legend-note { font-size: 9.5pt; color: #5C4B3B; background: #FAF4E6; }
  </style>
</head>
<body>
  <table>
    <tr><td colspan="${colCount}" class="banner">MIDAS TOUCH '27 — EVENT ${escapeHtml(eventNumStr)}: ${escapeHtml(event.name)}</td></tr>
    <tr><td colspan="${colCount}" class="subbanner">Kongunadu Arts and Science College (Autonomous), Coimbatore – 641 029 &nbsp;|&nbsp; Category: ${escapeHtml(event.category || 'General')} &nbsp;|&nbsp; Last Synced: ${escapeHtml(generatedDateStr)} ${escapeHtml(generatedTimeStr)}</td></tr>
  </table>

  <table>
    <tr><td colspan="6" class="section-title">EVENT PROFILE &amp; DESCRIPTION</td></tr>
    <tr>
      <td class="meta-key">Event Name</td>
      <td class="meta-val"><b>${escapeHtml(event.name)}</b></td>
      <td class="meta-key">Category</td>
      <td class="meta-val">${escapeHtml(event.category || 'General')}</td>
      <td class="meta-key">Team Format</td>
      <td class="meta-val">${escapeHtml(teamFormatLabel)}</td>
    </tr>
    <tr>
      <td class="meta-key">Tagline</td>
      <td class="meta-val" colspan="3">${escapeHtml(event.tagline || '—')}</td>
      <td class="meta-key">Status</td>
      <td class="meta-val"><b>${escapeHtml(eventStatus)}</b></td>
    </tr>
    <tr>
      <td class="meta-key">Description</td>
      <td class="meta-val" colspan="5">${escapeHtml(event.description || 'No description provided yet.')}</td>
    </tr>
    <tr>
      <td class="meta-key">Schedule</td>
      <td class="meta-val">${escapeHtml(`${event.date || 'March 2027'} · ${event.time || '10:00 AM'}`)}</td>
      <td class="meta-key">Venue</td>
      <td class="meta-val">${escapeHtml(event.venue || 'KASC Campus, Coimbatore')}</td>
      <td class="meta-key">Awards</td>
      <td class="meta-val">${escapeHtml(event.prizePool || 'Trophies + Certificates')}</td>
    </tr>
    <tr>
      <td class="meta-key">Rules &amp; Guidelines</td>
      <td class="meta-val" colspan="5">${escapeHtml(rulesText)}</td>
    </tr>
    <tr>
      <td class="meta-key">Coordinator</td>
      <td class="meta-val" colspan="2">${escapeHtml(coordinatorDisplay)}</td>
      <td class="meta-key">Tailored Sheet Fields</td>
      <td class="meta-val" colspan="2">${escapeHtml(tailoredNote)}</td>
    </tr>
  </table>

  <table>
    <tr><td colspan="9" class="section-title">REGISTRATION &amp; CAPACITY SUMMARY</td></tr>
    <tr>
      <th class="th-gold">Registered</th>
      <th class="th-gold">Total Headcount</th>
      <th class="th-gold">Max Seats</th>
      <th class="th-gold">Seats Left</th>
      <th class="th-gold">Fill %</th>
      <th class="th-gold">Male (M)</th>
      <th class="th-gold">Female (F)</th>
      <th class="th-gold">UG</th>
      <th class="th-gold">PG</th>
    </tr>
    <tr class="row-odd">
      <td class="num"><b>${registered}</b></td>
      <td class="num"><b>${totalHeadcount}</b></td>
      <td class="num">${maxSeats}</td>
      <td class="num">${seatsLeft}</td>
      <td class="num">${fillPctNum}%</td>
      <td class="num">${maleCount}</td>
      <td class="num">${femaleCount}</td>
      <td class="num">${ugCount}</td>
      <td class="num">${pgCount}</td>
    </tr>
  </table>

  <table>
    <tr><td colspan="${colCount}" class="section-title">EVENT-SPECIFIC ROSTER (${registered} REGISTERED) — COLOR KEY: CRIMSON = DELEGATE &nbsp;|&nbsp; NAVY = TEAM &nbsp;|&nbsp; EMERALD = DESCRIPTION-BASED &nbsp;|&nbsp; GOLD = EVENT-DAY JUDGING</td></tr>
    <tr>
      ${schema.columns
        .map((col) => `<th class="${headerClassForGroup(col.group)}">${escapeHtml(col.label)}</th>`)
        .join('')}
    </tr>
    ${formattedRows.length === 0
      ? `<tr class="row-even"><td colspan="${colCount}" class="legend-note">No registrations yet — columns are tailored from the event description and ready for incoming delegates and event-day judging.</td></tr>`
      : formattedRows
          .map(
            (r, i) => `<tr class="${i % 2 === 0 ? 'row-even' : 'row-odd'}">${schema.columns
              .map((col) => {
                if (col.isBlank) return `<td></td>`;
                const rawVal = r[col.key] ?? '';
                const classes = [];
                if (col.isCenter) classes.push('num');
                if (col.isText) classes.push('text-cell');
                const clsAttr = classes.length ? ` class="${classes.join(' ')}"` : '';
                const text = col.key === 'fullName' || col.key === 'ticketId'
                  ? `<b>${escapeHtml(rawVal)}</b>`
                  : escapeHtml(rawVal);
                return `<td${clsAttr}>${text}</td>`;
              })
              .join('')}</tr>`
          )
          .join('')}
  </table>
</body>
</html>`;

  return {
    schema,
    eventRegs,
    summary: { registered, totalHeadcount, maxSeats, seatsLeft, fillPct: fillPctNum, status: eventStatus },
    csvContent,
    excelContent: `\uFEFF${excelHtml}`,
    generatedAt,
  };
}

async function syncEventExportFiles(eventId) {
  const events = await readData(EVENTS_FILE, []);
  const event = events.find((e) => e.id === eventId);
  if (!event) return null;

  const registrations = await readData(REGISTRATIONS_FILE, []);
  const payload = buildSingleEventExportPayload(event, registrations);
  const { schema, csvContent, excelContent, generatedAt } = payload;

  await fs.mkdir(EXPORTS_DIR, { recursive: true });
  const manifest = await readExportsManifest();
  const prev = manifest[event.id];

  // Clean up old files if event was renamed and slug changed
  if (prev?.csvFilename && prev.csvFilename !== schema.csvFilename) {
    await safeUnlinkExport(prev.csvFilename);
  }
  if (prev?.excelFilename && prev.excelFilename !== schema.excelFilename) {
    await safeUnlinkExport(prev.excelFilename);
  }

  await fs.writeFile(path.join(EXPORTS_DIR, schema.csvFilename), csvContent, 'utf-8');
  await fs.writeFile(path.join(EXPORTS_DIR, schema.excelFilename), excelContent, 'utf-8');

  manifest[event.id] = {
    eventId: event.id,
    eventNumber: event.eventNumber,
    eventName: event.name,
    csvFilename: schema.csvFilename,
    excelFilename: schema.excelFilename,
    detectedTags: schema.detectedTags,
    customColumnCount: schema.customColumns.length,
    columnLabels: schema.columns.map((c) => c.label),
    updatedAt: generatedAt,
  };
  await writeExportsManifest(manifest);

  return {
    ...payload,
    exportSheet: buildEventExportSheetMeta(
      event,
      manifest[event.id],
      payload.eventRegs.some((r) => String(r.college || '').trim().length > 0)
    ),
  };
}

async function removeEventExportFiles(eventId) {
  const manifest = await readExportsManifest();
  const entry = manifest[eventId];
  if (entry) {
    await safeUnlinkExport(entry.csvFilename);
    await safeUnlinkExport(entry.excelFilename);
    delete manifest[eventId];
    await writeExportsManifest(manifest);
  }
}

async function syncAllEventExportFiles() {
  try {
    const events = await readData(EVENTS_FILE, []);
    const activeIds = new Set(events.map((e) => e.id));
    for (const ev of events) {
      await syncEventExportFiles(ev.id);
    }
    const manifest = await readExportsManifest();
    let changed = false;
    for (const id of Object.keys(manifest)) {
      if (!activeIds.has(id)) {
        await safeUnlinkExport(manifest[id]?.csvFilename);
        await safeUnlinkExport(manifest[id]?.excelFilename);
        delete manifest[id];
        changed = true;
      }
    }
    if (changed) await writeExportsManifest(manifest);
  } catch (err) {
    console.error('Failed to sync per-event export files:', err);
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

function escapeHtml(value = '') {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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

// 1. GET /api/events - Get all events with live counts
app.get('/api/events', async (req, res) => {
  try {
    const events = await readData(EVENTS_FILE, []);
    const registrations = await readData(REGISTRATIONS_FILE, []);
    const manifest = await readExportsManifest();

    // Calculate registration counts
    const eventCounts = {};
    const eventHasCollege = {};
    for (const reg of registrations) {
      const hasCol = String(reg.college || '').trim().length > 0;
      if (Array.isArray(reg.events)) {
        for (const evId of reg.events) {
          eventCounts[evId] = (eventCounts[evId] || 0) + 1;
          if (hasCol) eventHasCollege[evId] = true;
        }
      }
    }

    const eventsWithCounts = events.map((ev) => {
      const { registrationFee: _fee, feeType: _feeType, ...eventRest } = ev;
      const registeredCount = eventCounts[ev.id] || 0;
      const maxSeats = Number(ev.maxSeats) || 50;
      const availableSeats = Math.max(0, maxSeats - registeredCount);
      const fillPercentage = Math.min(100, Math.round((registeredCount / maxSeats) * 100));

      return {
        ...eventRest,
        registeredCount,
        availableSeats,
        fillPercentage,
        isFull: registeredCount >= maxSeats,
        exportSheet: buildEventExportSheetMeta(ev, manifest[ev.id] || null, Boolean(eventHasCollege[ev.id])),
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
    const { registrationFee: _fee, feeType: _feeType, ...eventRest } = event;
    const eventRegistrations = registrations.filter(
      (r) => Array.isArray(r.events) && r.events.includes(event.id)
    );

    res.json({
      success: true,
      event: {
        ...eventRest,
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

    const {
      registrationFee: _oldFee,
      feeType: _oldFeeType,
      registeredCount: _oldCount,
      availableSeats: _oldAvail,
      fillPercentage: _oldPct,
      isFull: _oldFull,
      exportSheet: _oldSheet,
      ...existingEvent
    } = events[index];
    const {
      registrationFee: _reqFee,
      feeType: _reqFeeType,
      registeredCount: _reqCount,
      availableSeats: _reqAvail,
      fillPercentage: _reqPct,
      isFull: _reqFull,
      exportSheet: _reqSheet,
      ...bodyRest
    } = req.body || {};

    const nextName =
      bodyRest.name !== undefined ? String(bodyRest.name).trim() : existingEvent.name;
    if (!nextName) {
      return res.status(400).json({ success: false, message: 'Event name is required' });
    }

    const nextMaxSeats =
      bodyRest.maxSeats !== undefined
        ? Math.min(5000, Math.max(1, Math.round(Number(bodyRest.maxSeats) || 50)))
        : existingEvent.maxSeats;

    const updated = {
      ...existingEvent,
      ...bodyRest,
      name: nextName,
      category:
        bodyRest.category !== undefined
          ? String(bodyRest.category).trim() || 'General'
          : existingEvent.category,
      maxSeats: nextMaxSeats,
      rules:
        bodyRest.rules !== undefined
          ? Array.isArray(bodyRest.rules)
            ? bodyRest.rules.map((r) => String(r || '').trim()).filter(Boolean)
            : existingEvent.rules
          : existingEvent.rules,
      id: events[index].id, // preserve id
      eventNumber: events[index].eventNumber, // preserve number
    };

    events[index] = updated;
    await writeData(EVENTS_FILE, events);
    const synced = await syncEventExportFiles(updated.id);

    res.json({
      success: true,
      message: `Event #${updated.eventNumber} "${updated.name}" updated and its CSV/Excel sheet refreshed.`,
      event: updated,
      exportSheet: synced?.exportSheet || null,
    });
  } catch (error) {
    console.error('Error updating event:', error);
    res.status(500).json({ success: false, message: 'Failed to update event' });
  }
});

// 3b. POST /api/events - Create new event & auto-generate dedicated CSV + Excel sheets
app.post('/api/events', requireAdminAuth, async (req, res) => {
  try {
    const rawName = String(req.body?.name || '').trim();
    if (!rawName) {
      return res.status(400).json({ success: false, message: 'Event name is required' });
    }

    const events = await readData(EVENTS_FILE, []);
    const nextNumber = events.length > 0 ? Math.max(...events.map((e) => Number(e.eventNumber) || 0)) + 1 : 1;
    const newEvent = {
      id: `event-${Date.now()}`,
      eventNumber: nextNumber,
      name: rawName,
      category: String(req.body?.category || '').trim() || 'General',
      tagline: String(req.body?.tagline || '').trim(),
      description: String(req.body?.description || '').trim(),
      date: String(req.body?.date || '').trim() || 'March 2027',
      time: String(req.body?.time || '').trim() || '10:00 AM',
      venue: String(req.body?.venue || '').trim() || 'KASC Campus, Coimbatore',
      teamType: String(req.body?.teamType || '').trim() || 'Individual',
      maxSeats: Math.min(5000, Math.max(1, Math.round(Number(req.body?.maxSeats) || 50))),
      prizePool: String(req.body?.prizePool || '').trim() || 'Trophies + Certificates',
      rules: Array.isArray(req.body?.rules)
        ? req.body.rules.map((r) => String(r || '').trim()).filter(Boolean)
        : [],
      coordinatorName: String(req.body?.coordinatorName || '').trim(),
      coordinatorContact: String(req.body?.coordinatorContact || '').trim(),
    };
    events.push(newEvent);
    await writeData(EVENTS_FILE, events);
    const synced = await syncEventExportFiles(newEvent.id);

    res.status(201).json({
      success: true,
      message: `Event "${newEvent.name}" created with tailored CSV & Excel sheets.`,
      event: newEvent,
      exportSheet: synced?.exportSheet || null,
    });
  } catch (error) {
    console.error('Error adding event:', error);
    res.status(500).json({ success: false, message: 'Failed to add event' });
  }
});

// 3c. DELETE /api/events/:id - Delete unnecessary event, unlink from registrations, and remove export files
app.delete('/api/events/:id', requireAdminAuth, async (req, res) => {
  try {
    const events = await readData(EVENTS_FILE, []);
    const index = events.findIndex((e) => e.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }
    const removed = events.splice(index, 1)[0];
    await writeData(EVENTS_FILE, events);

    // Clean deleted event ID from registration records so counts never drift
    const registrations = await readData(REGISTRATIONS_FILE, []);
    let affectedRegistrations = 0;
    const cleanedRegistrations = registrations.map((r) => {
      if (!Array.isArray(r.events) || !r.events.includes(removed.id)) return r;
      affectedRegistrations += 1;
      return { ...r, events: r.events.filter((id) => id !== removed.id) };
    });
    if (affectedRegistrations > 0) {
      await writeData(REGISTRATIONS_FILE, cleanedRegistrations);
    }

    await removeEventExportFiles(removed.id);

    res.json({
      success: true,
      message:
        affectedRegistrations > 0
          ? `Event "${removed.name}" deleted (${affectedRegistrations} registration${affectedRegistrations === 1 ? '' : 's'} updated).`
          : `Event "${removed.name}" deleted and its export sheets removed.`,
      affectedRegistrations,
      deletedEventId: removed.id,
    });
  } catch (error) {
    console.error('Error deleting event:', error);
    res.status(500).json({ success: false, message: 'Failed to delete event' });
  }
});

// 3d. GET /api/events/:id/export/csv - Download dedicated CSV sheet for a single event
app.get('/api/events/:id/export/csv', requireAdminAuth, async (req, res) => {
  try {
    const synced = await syncEventExportFiles(req.params.id);
    if (!synced) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${synced.schema.csvFilename}"`);
    res.send(synced.csvContent);
  } catch (error) {
    console.error('Error exporting single event CSV:', error);
    res.status(500).json({ success: false, message: 'Failed to export event CSV sheet' });
  }
});

// 3e. GET /api/events/:id/export/excel - Download dedicated styled Excel (.xls) sheet for a single event
app.get('/api/events/:id/export/excel', requireAdminAuth, async (req, res) => {
  try {
    const synced = await syncEventExportFiles(req.params.id);
    if (!synced) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }
    res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${synced.schema.excelFilename}"`);
    res.send(synced.excelContent);
  } catch (error) {
    console.error('Error exporting single event Excel:', error);
    res.status(500).json({ success: false, message: 'Failed to export event Excel sheet' });
  }
});

// 3f. GET /api/exports/index - Inventory of auto-generated per-event CSV & Excel files on disk
app.get('/api/exports/index', requireAdminAuth, async (req, res) => {
  try {
    const events = await readData(EVENTS_FILE, []);
    const registrations = await readData(REGISTRATIONS_FILE, []);
    const manifest = await readExportsManifest();

    const sheets = await Promise.all(
      events.map(async (ev) => {
        const hasCollege = registrations.some(
          (r) => Array.isArray(r.events) && r.events.includes(ev.id) && String(r.college || '').trim().length > 0
        );
        const meta = buildEventExportSheetMeta(ev, manifest[ev.id] || null, hasCollege);
        let csvSizeBytes = 0;
        let excelSizeBytes = 0;
        let csvExists = false;
        let excelExists = false;

        try {
          const st = await fs.stat(path.join(EXPORTS_DIR, path.basename(meta.csvFilename)));
          csvSizeBytes = st.size;
          csvExists = true;
        } catch {
          csvExists = false;
        }
        try {
          const st = await fs.stat(path.join(EXPORTS_DIR, path.basename(meta.excelFilename)));
          excelSizeBytes = st.size;
          excelExists = true;
        } catch {
          excelExists = false;
        }

        return {
          eventId: ev.id,
          eventNumber: ev.eventNumber,
          eventName: ev.name,
          category: ev.category,
          description: ev.description || '',
          teamType: ev.teamType || 'Individual',
          registeredCount: registrations.filter(
            (r) => Array.isArray(r.events) && r.events.includes(ev.id)
          ).length,
          maxSeats: Number(ev.maxSeats) || 50,
          ...meta,
          csvExists,
          excelExists,
          csvSizeBytes,
          excelSizeBytes,
        };
      })
    );

    res.json({ success: true, sheets });
  } catch (error) {
    console.error('Error listing export sheets:', error);
    res.status(500).json({ success: false, message: 'Failed to list per-event export sheets' });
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
    if (!Array.isArray(selectedEventIds) || selectedEventIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Please select at least one event' });
    }
    if (!acceptedRules) {
      return res.status(400).json({ success: false, message: 'Please accept the declaration and event rules' });
    }

    const events = await readData(EVENTS_FILE, []);
    const registrations = await readData(REGISTRATIONS_FILE, []);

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

    // Create registration record
    const newRegistration = {
      id: `reg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      ticketId: generateTicketId(),
      fullName: fullName.trim(),
      gender: normalizedGender,
      email: normalizedEmail,
      phone: phone.trim(),
      college: typeof college === 'string' ? college.trim() : '',
      studyLevel: inferStudyLevel(yearOrRole, studyLevel),
      yearOrRole: yearOrRole.trim(),
      department: department.trim(),
      events: selectedEventIds,
      teamName: (teamName || '').trim(),
      teamMembers: normalizedTeamMembers,
      acceptedRules: true,
      registeredAt: new Date().toISOString(),
      status: 'Confirmed',
    };

    registrations.unshift(newRegistration);
    await writeData(REGISTRATIONS_FILE, registrations);

    // Refresh per-event CSV & Excel files for each registered event
    for (const evId of new Set(selectedEventIds)) {
      await syncEventExportFiles(evId);
    }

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
          (r.teamName && r.teamName.toLowerCase().includes(q)) ||
          (Array.isArray(r.teamMembers) && r.teamMembers.some((m) => m.toLowerCase().includes(q)))
      );
    }

    // Attach event objects for easy display
    const enriched = filtered.map((r) => ({
      ...r,
      studyLevel: inferStudyLevel(r.yearOrRole, r.studyLevel),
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

    // Refresh per-event CSV & Excel files for affected events
    for (const evId of new Set(Array.isArray(removed.events) ? removed.events : [])) {
      await syncEventExportFiles(evId);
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
    const uniqueColleges = new Set(
      registrations.map((r) => (r.college || '').trim().toLowerCase()).filter(Boolean)
    );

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
    lines.push(csvRow(["═══ MIDAS TOUCH '27 — OFFICIAL DELEGATE REGISTRATION REPORT ═══"]));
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

    // 2. Executive Summary Block
    lines.push(csvRow(['── EXECUTIVE SUMMARY ──']));
    lines.push(
      csvRow([
        'Total Registrations',
        'Total Participants',
        'Unique Colleges',
        'Male (M)',
        'Female (F)',
        'UG Delegates',
        'PG Delegates',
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

    // 4. Main Delegate Roster Table
    lines.push(csvRow(['── REGISTERED DELEGATES ROSTER ──']));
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
    .text-cell { mso-number-format: "\\@"; }
  </style>
</head>
<body>
  <table>
    <tr><td colspan="19" class="banner">MIDAS TOUCH '27 — OFFICIAL DELEGATE REGISTRATION REPORT</td></tr>
    <tr><td colspan="19" class="subbanner">Kongunadu Arts and Science College (Autonomous), Coimbatore – 641 029 &nbsp;|&nbsp; Generated: ${escapeHtml(generatedDateStr)} ${escapeHtml(generatedTimeStr)} &nbsp;|&nbsp; Scope: ${escapeHtml(filterScopeLabel)}</td></tr>
  </table>

  <table>
    <tr><td colspan="7" class="section-title">EXECUTIVE SUMMARY</td></tr>
    <tr>
      <th class="th-gold">Total Registrations</th>
      <th class="th-gold">Total Participants</th>
      <th class="th-gold">Unique Colleges</th>
      <th class="th-gold">Male (M)</th>
      <th class="th-gold">Female (F)</th>
      <th class="th-gold">UG Delegates</th>
      <th class="th-gold">PG Delegates</th>
    </tr>
    <tr class="row-odd">
      <td class="num"><b>${summary.totalRegistrations}</b></td>
      <td class="num"><b>${summary.totalHeadcount}</b></td>
      <td class="num"><b>${summary.uniqueColleges}</b></td>
      <td class="num">${summary.maleCount}</td>
      <td class="num">${summary.femaleCount}</td>
      <td class="num">${summary.ugCount}</td>
      <td class="num">${summary.pgCount}</td>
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
    <tr><td colspan="19" class="section-title">REGISTERED DELEGATES ROSTER (${rows.length})</td></tr>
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
      <th class="th-crimson">Reg. Date</th>
      <th class="th-crimson">Reg. Time</th>
      <th class="th-crimson">Reg. Status</th>
    </tr>
    ${rows.length === 0
      ? `<tr><td colspan="19" class="num">No registrations found for the selected filter.</td></tr>`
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

app.listen(PORT, async () => {
  await syncAllEventExportFiles();
  console.log(`✨ Midas Touch Server listening on http://localhost:${PORT}`);
});

