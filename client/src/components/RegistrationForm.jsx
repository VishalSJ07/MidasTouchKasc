import React, { useState, useEffect, useRef } from 'react';
import {
  Check,
  AlertCircle,
  Loader2,
  Users,
  Plus,
  Trash2,
  CreditCard,
  Copy,
  UploadCloud,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import QRCode from 'qrcode';
import { motion, AnimatePresence } from 'framer-motion';

const DEFAULT_FEE_PER_MEMBER = 100;

const FIELD_TARGET_IDS = {
  alert: { scrollId: 'reg-alert', focusId: '' },
  fullName: { scrollId: 'reg-fullName', focusId: 'reg-fullName' },
  gender: { scrollId: 'reg-gender-group', focusId: 'reg-gender-M' },
  email: { scrollId: 'reg-email', focusId: 'reg-email' },
  phone: { scrollId: 'reg-phone', focusId: 'reg-phone' },
  yearOrRole: { scrollId: 'reg-year', focusId: 'reg-year' },
  department: { scrollId: 'reg-department', focusId: 'reg-department' },
  college: { scrollId: 'reg-college', focusId: 'reg-college' },
  selectedEvents: { scrollId: 'reg-events-group', focusId: 'reg-events-first' },
  teammates: { scrollId: 'reg-teammate-0', focusId: 'reg-teammate-0' },
  transactionId: { scrollId: 'reg-transactionId', focusId: 'reg-transactionId' },
  paymentScreenshot: {
    scrollId: 'reg-paymentScreenshot-box',
    focusId: 'reg-paymentScreenshot-dropzone',
  },
  acceptedRules: { scrollId: 'reg-acceptedRules-box', focusId: 'reg-acceptedRules' },
};

const ERROR_MESSAGE_FIELD_MATCHERS = [
  [/transaction|utr/i, 'transactionId'],
  [/screenshot|payment proof|upload.*image/i, 'paymentScreenshot'],
  [/email/i, 'email'],
  [/phone/i, 'phone'],
  [/gender/i, 'gender'],
  [/department/i, 'department'],
  [/teammate|team/i, 'teammates'],
  [/event|seat|full/i, 'selectedEvents'],
  [/rule|accept/i, 'acceptedRules'],
  [/college|institution/i, 'college'],
  [/year|study/i, 'yearOrRole'],
  [/name/i, 'fullName'],
];

function inferErrorFieldFromMessage(message = '') {
  for (const [pattern, field] of ERROR_MESSAGE_FIELD_MATCHERS) {
    if (pattern.test(message)) return field;
  }
  return 'alert';
}

function compressPaymentImage(file) {
  return new Promise((resolve, reject) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      reject(new Error('Please upload a JPG, PNG, or WEBP image.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const originalDataUrl = reader.result;
      // Keep crisp small JPG/PNG images under 900 KB as-is; always convert WEBP to JPEG for universal OCR support
      if (file.type !== 'image/webp' && file.size <= 900 * 1024) {
        resolve({
          dataUrl: originalDataUrl,
          sizeKb: Math.max(1, Math.round(file.size / 1024)),
        });
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxDim = 1400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let compressed = canvas.toDataURL('image/jpeg', 0.88);
        for (const quality of [0.75, 0.62, 0.5, 0.38]) {
          if (compressed.length * 0.75 <= 950 * 1024) break;
          compressed = canvas.toDataURL('image/jpeg', quality);
        }

        const approxBytes = Math.round((compressed.split(',')[1]?.length || 0) * 0.75);
        resolve({
          dataUrl: compressed,
          sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
        });
      };
      img.src = originalDataUrl;
    };
    reader.readAsDataURL(file);
  });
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

function isStrictTeamEvent(teamType = '') {
  const t = String(teamType || '').trim().toLowerCase();
  return isTeamEventType(t) && !t.includes('individual') && !t.includes('solo');
}

function getMaxTeamSize(teamType = '') {
  const t = String(teamType || '').trim().toLowerCase();
  if (t.includes('duo')) return 2;
  const nums = t.match(/\d+/g);
  if (nums && nums.length > 0) {
    return Math.max(...nums.map(Number));
  }
  return null;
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

function inferStudyLevel(yearOrRole = '') {
  const t = String(yearOrRole || '').toLowerCase();
  if (t.includes('pg') || t.includes('postgraduate')) return 'PG';
  if (t.includes('ug') || t.includes('undergraduate')) return 'UG';
  if (t.includes('research')) return 'Research';
  return '';
}

function WaxSealStamp() {
  return (
    <motion.svg
      whileHover={{ rotate: -8, scale: 1.06 }}
      transition={{ type: 'spring', stiffness: 320, damping: 18 }}
      viewBox="0 0 88 88"
      aria-hidden="true"
      className="h-16 w-16 shrink-0 select-none drop-shadow-[0_3px_6px_rgba(38,10,12,0.45)] sm:h-[72px] sm:w-[72px]"
    >
      <defs>
        <radialGradient id="waxGrad" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#A8242F" />
          <stop offset="70%" stopColor="#77141E" />
          <stop offset="100%" stopColor="#4F0B12" />
        </radialGradient>
      </defs>
      {/* Scalloped Wax Perimeter */}
      <path
        d="M44 4 L51 8 L59 6 L63 13 L71 14 L73 22 L80 26 L78 34 L84 40 L79 47 L82 55 L75 60 L75 68 L67 70 L64 78 L56 76 L51 83 L44 79 L37 83 L32 76 L24 78 L21 70 L13 68 L13 60 L6 55 L9 47 L4 40 L10 34 L8 26 L15 22 L17 14 L25 13 L29 6 L37 8 Z"
        fill="url(#waxGrad)"
        stroke="#46090F"
        strokeWidth="1.5"
      />
      <circle cx="44" cy="44" r="27" fill="none" stroke="#D5AE58" strokeWidth="1.5" opacity="0.85" />
      <circle cx="44" cy="44" r="23" fill="none" stroke="#3E080D" strokeWidth="1" opacity="0.55" />
      {/* Stone / Wax Seal Perimeter */}
      <text
        x="44"
        y="52"
        textAnchor="middle"
        fill="#F4E2B5"
        fontSize="24"
        style={{ fontFamily: 'UnifrakturMaguntia, Georgia, serif' }}
      >
        '27
      </text>
    </motion.svg>
  );
}

export default function RegistrationForm({ events = [], preselectedEventId = null, onSuccess }) {
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState({
    fullName: '',
    gender: '',
    email: '',
    phone: '',
    college: '',
    yearOrRole: '',
    department: '',
    selectedEvents: [],
    teamName: '',
    teammates: [''],
    transactionId: '',
    paymentScreenshot: '',
    paymentScreenshotName: '',
    paymentScreenshotSizeKb: 0,
    acceptedRules: false,
  });

  const [paymentConfig, setPaymentConfig] = useState({
    upiId: '',
    qrCodeUrl: '',
    feePerMember: DEFAULT_FEE_PER_MEMBER,
  });
  const [generatedQrUrl, setGeneratedQrUrl] = useState('');
  const [upiCopied, setUpiCopied] = useState(false);
  const [compressingImage, setCompressingImage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldError, setFieldError] = useState({ field: '', message: '' });
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/payment-config')
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data?.success && data.config) {
          setPaymentConfig({
            upiId: (data.config.upiId || '').trim(),
            qrCodeUrl: data.config.qrCodeUrl || '',
            feePerMember: Number(data.config.feePerMember) || DEFAULT_FEE_PER_MEMBER,
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (preselectedEventId) {
      setFormData((prev) => {
        const set = new Set(prev.selectedEvents);
        set.add(preselectedEventId);
        return { ...prev, selectedEvents: Array.from(set) };
      });
    }
  }, [preselectedEventId]);

  const clearFieldError = (targetField) => {
    if (errorMessage) setErrorMessage('');
    if (
      fieldError.field &&
      (!targetField || fieldError.field === targetField || fieldError.field === 'alert')
    ) {
      setFieldError({ field: '', message: '' });
    }
  };

  const focusErrorField = (fieldKey, message) => {
    setErrorMessage(message);
    setFieldError({ field: fieldKey, message });

    const target = FIELD_TARGET_IDS[fieldKey] || FIELD_TARGET_IDS.alert;
    requestAnimationFrame(() => {
      const scrollEl = target.scrollId ? document.getElementById(target.scrollId) : null;
      if (scrollEl) {
        scrollEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      const focusEl = target.focusId ? document.getElementById(target.focusId) : null;
      const focusTarget = focusEl && !focusEl.disabled ? focusEl : scrollEl;
      if (focusTarget && typeof focusTarget.focus === 'function') {
        try {
          focusTarget.focus({ preventScroll: true });
        } catch {
          focusTarget.focus();
        }
      }
    });
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    clearFieldError(name);
  };

  const handleTeammateChange = (index, value) => {
    setFormData((prev) => {
      const updated = [...prev.teammates];
      updated[index] = value;
      return { ...prev, teammates: updated };
    });
    clearFieldError('teammates');
  };

  const addTeammateField = () => {
    setFormData((prev) => ({
      ...prev,
      teammates: [...prev.teammates, ''],
    }));
  };

  const removeTeammateField = (index) => {
    setFormData((prev) => {
      if (prev.teammates.length <= 1) return { ...prev, teammates: [''] };
      return {
        ...prev,
        teammates: prev.teammates.filter((_, idx) => idx !== index),
      };
    });
  };

  const toggleEventSelection = (eventId) => {
    setFormData((prev) => {
      const isSelected = prev.selectedEvents.includes(eventId);
      const updated = isSelected
        ? prev.selectedEvents.filter((id) => id !== eventId)
        : [...prev.selectedEvents, eventId];
      return { ...prev, selectedEvents: updated };
    });
    clearFieldError('selectedEvents');
  };

  const selectedTeamEvents = events.filter(
    (ev) => formData.selectedEvents.includes(ev.id) && isTeamEventType(ev.teamType)
  );
  const hasTeamEventSelected = selectedTeamEvents.length > 0;
  const requiresTeammates = selectedTeamEvents.some((ev) => isStrictTeamEvent(ev.teamType));
  const maxTeamSizes = selectedTeamEvents
    .map((ev) => getMaxTeamSize(ev.teamType))
    .filter((n) => n !== null);
  const maxTeammatesAllowed =
    maxTeamSizes.length > 0 ? Math.max(1, Math.max(...maxTeamSizes) - 1) : 12;

  const validTeammatesList = formData.teammates
    .flatMap((entry) => String(entry || '').split(','))
    .map((m) => m.trim())
    .filter(Boolean);
  const memberCount = 1 + (hasTeamEventSelected ? validTeammatesList.length : 0);
  const feePerMember = paymentConfig.feePerMember || DEFAULT_FEE_PER_MEMBER;

  const selectedEventObjects = events.filter((ev) => formData.selectedEvents.includes(ev.id));
  const resolveEventFee = (ev) => {
    const raw = ev?.registrationFee;
    const amount =
      raw !== undefined && raw !== '' && !Number.isNaN(Number(raw))
        ? Math.max(0, Number(raw))
        : feePerMember;
    const feeType = ev?.feeType === 'flat' ? 'flat' : 'per_member';
    return { amount, feeType };
  };

  const feeBreakdownItems = selectedEventObjects.map((ev) => {
    const { amount, feeType } = resolveEventFee(ev);
    const subtotal = feeType === 'flat' ? amount : amount * memberCount;
    return { id: ev.id, name: ev.name, amount, feeType, subtotal };
  });

  const totalFee =
    selectedEventObjects.length === 0
      ? memberCount * feePerMember
      : feeBreakdownItems.reduce((sum, item) => sum + item.subtotal, 0);

  const activeUpiId = (paymentConfig.upiId || '').trim();
  const upiDeepLink =
    activeUpiId && totalFee > 0
      ? `upi://pay?pa=${encodeURIComponent(activeUpiId)}&pn=${encodeURIComponent(
          'Kongunadu Arts and Science College'
        )}&am=${totalFee}&cu=INR&tn=${encodeURIComponent("Midas Touch '27 Registration")}`
      : '';
  const displayQrUrl = paymentConfig.qrCodeUrl || (activeUpiId ? generatedQrUrl : '');

  useEffect(() => {
    if (!upiDeepLink || paymentConfig.qrCodeUrl) {
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(upiDeepLink, {
      width: 220,
      margin: 2,
      color: { dark: '#1C1108', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setGeneratedQrUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [upiDeepLink, paymentConfig.qrCodeUrl]);

  const handleCopyUpi = async () => {
    if (!activeUpiId) return;
    try {
      await navigator.clipboard.writeText(activeUpiId);
      setUpiCopied(true);
      setTimeout(() => setUpiCopied(false), 2000);
    } catch {
      // fallback ignored
    }
  };

  const handleScreenshotFile = async (file) => {
    if (!file) return;
    setCompressingImage(true);
    clearFieldError('paymentScreenshot');
    try {
      const { dataUrl, sizeKb } = await compressPaymentImage(file);
      setFormData((prev) => ({
        ...prev,
        paymentScreenshot: dataUrl,
        paymentScreenshotName: file.name,
        paymentScreenshotSizeKb: sizeKb,
      }));
    } catch (err) {
      focusErrorField('paymentScreenshot', err.message || 'Could not process screenshot image.');
    } finally {
      setCompressingImage(false);
    }
  };

  const clearScreenshot = () => {
    setFormData((prev) => ({
      ...prev,
      paymentScreenshot: '',
      paymentScreenshotName: '',
      paymentScreenshotSizeKb: 0,
    }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldError({ field: '', message: '' });
    setSuccessMessage('');

    const cleanTxn = formData.transactionId.trim().replace(/[^a-zA-Z0-9]/g, '');
    const validationChecks = [
      {
        invalid: events.length === 0,
        field: 'alert',
        message: 'Registration opens soon once events are published.',
      },
      {
        invalid: !formData.fullName.trim(),
        field: 'fullName',
        message: 'Name is required.',
      },
      {
        invalid: !formData.gender,
        field: 'gender',
        message: 'Please select Gender (M / F).',
      },
      {
        invalid: !formData.email.trim() || !formData.email.includes('@'),
        field: 'email',
        message: 'Please enter a valid email address.',
      },
      {
        invalid: !formData.phone.trim() || formData.phone.length < 7,
        field: 'phone',
        message: 'Please enter a valid phone number.',
      },
      {
        invalid: !formData.yearOrRole,
        field: 'yearOrRole',
        message: 'Please select your year of study (UG / PG).',
      },
      {
        invalid: !formData.department.trim(),
        field: 'department',
        message: 'Department is required.',
      },
      {
        invalid: !formData.college.trim(),
        field: 'college',
        message: 'College or institution name is required.',
      },
      {
        invalid: formData.selectedEvents.length === 0,
        field: 'selectedEvents',
        message: 'Please select at least one event to register.',
      },
      {
        invalid: requiresTeammates && validTeammatesList.length === 0,
        field: 'teammates',
        message: 'Please enter at least one teammate name for the selected team event.',
      },
      {
        invalid: totalFee > 0 && (!cleanTxn || cleanTxn.length < 6),
        field: 'transactionId',
        message: 'Transaction ID / UTR number must be at least 6 alphanumeric characters.',
      },
      {
        invalid: totalFee > 0 && !formData.paymentScreenshot,
        field: 'paymentScreenshot',
        message: 'Please upload your payment screenshot.',
      },
      {
        invalid: !formData.acceptedRules,
        field: 'acceptedRules',
        message: 'Please confirm that your details are correct and accept the event rules.',
      },
    ];

    const firstInvalid = validationChecks.find((check) => check.invalid);
    if (firstInvalid) {
      focusErrorField(firstInvalid.field, firstInvalid.message);
      return;
    }

    setLoading(true);

    try {
      const payload = {
        fullName: formData.fullName.trim(),
        gender: formData.gender,
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        college: formData.college.trim(),
        studyLevel: inferStudyLevel(formData.yearOrRole),
        yearOrRole: formData.yearOrRole,
        department: formData.department.trim(),
        events: formData.selectedEvents,
        teamName: hasTeamEventSelected ? formData.teamName.trim() : '',
        teamMembers: hasTeamEventSelected ? validTeammatesList : [],
        transactionId: formData.transactionId.trim(),
        paymentScreenshot: formData.paymentScreenshot,
        acceptedRules: formData.acceptedRules,
      };

      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'Registration backend is unavailable in this static preview. Run the Node server to submit registrations.'
        );
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Registration failed');
      }

      try {
        confetti({
          particleCount: 80,
          spread: 65,
          origin: { y: 0.6 },
          colors: ['#C9A24A', '#7A1620', '#F5EEDB', '#121A2E'],
        });
      } catch {
        // ignore if confetti blocked
      }

      setSuccessMessage('Registration confirmed! Generating your entry pass...');

      setFormData({
        fullName: '',
        gender: '',
        email: '',
        phone: '',
        college: '',
        yearOrRole: '',
        department: '',
        selectedEvents: [],
        teamName: '',
        teammates: [''],
        transactionId: '',
        paymentScreenshot: '',
        paymentScreenshotName: '',
        paymentScreenshotSizeKb: 0,
        acceptedRules: false,
      });
      if (fileInputRef.current) fileInputRef.current.value = '';

      if (onSuccess) {
        setTimeout(() => {
          onSuccess(data);
          setSuccessMessage('');
        }, 500);
      }
    } catch (err) {
      console.error('Registration error:', err);
      const message = err.message || 'Something went wrong. Please try again.';
      focusErrorField(inferErrorFieldFromMessage(message), message);
    } finally {
      setLoading(false);
    }
  };

  const inputBaseClass =
    'ui-transition h-12 w-full rounded-[5px] border border-[#B5A074] bg-[#FBF6EA] px-3.5 text-[15px] text-[#241914] placeholder-[#8E7D61] outline-none focus:border-[#7A1620] focus:bg-white';

  const getInputClass = (fieldKey) =>
    `${inputBaseClass} scroll-mt-24 ${
      fieldError.field === fieldKey
        ? '!border-[#9E1420] !bg-[#FFF7F7] ring-2 ring-[#9E1420]/25'
        : ''
    }`;

  const renderFieldError = (fieldKey) => {
    if (fieldError.field !== fieldKey || !fieldError.message) return null;
    return (
      <p
        role="alert"
        className="mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-[#9E1420]"
      >
        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{fieldError.message}</span>
      </p>
    );
  };

  const firstEnabledEventIndex = events.findIndex(
    (ev) => (Number(ev.registeredCount) || 0) < (Number(ev.maxSeats) || 50)
  );

  return (
    <section id="register" className="bg-crimson-damask border-y-2 border-[#C9A24A]/50 py-14 lg:py-24">
      <div className="site-container">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-[820px]"
        >
          {/* Top Rolled Scroll Cylinder */}
          <div className="relative mx-[-10px] sm:mx-[-18px] h-5 rounded-full border border-[#8E6F3A] bg-gradient-to-b from-[#F5EBD3] via-[#DFCCA1] to-[#AE9159] shadow-[0_6px_12px_rgba(0,0,0,0.4)]">
            <span className="absolute -left-1.5 top-0.5 h-4 w-3.5 rounded-l-full border border-[#7C5A25] bg-gradient-to-b from-[#E9C978] to-[#9E7732]" />
            <span className="absolute -right-1.5 top-0.5 h-4 w-3.5 rounded-r-full border border-[#7C5A25] bg-gradient-to-b from-[#E9C978] to-[#9E7732]" />
          </div>

          {/* Parchment Scroll Body */}
          <div className="relative border-x border-[#B59D6D] bg-[#EAE0C5] px-5 py-8 text-[#241914] shadow-[0_18px_40px_rgba(10,4,6,0.5)] sm:px-12 sm:py-11">
            {/* Subtle Inner Double Frame */}
            <div className="pointer-events-none absolute inset-3 rounded-[4px] border border-[#C6B38B]/70" />

            <div className="relative z-10">
              {/* Scroll Heading */}
              <div className="text-center">
                <h2 className="font-blackletter text-[36px] leading-tight text-[#7A1620] sm:text-[46px]">
                  Register for events
                </h2>
                <p className="font-royal-serif mt-1.5 text-[17px] font-medium text-[#5C4B3B]">
                  {events.length === 0
                    ? 'Registration opens soon.'
                    : 'Complete one unified form for all selected competitions.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
                <div id="reg-alert" tabIndex={-1} className="scroll-mt-24 outline-none">
                  <AnimatePresence>
                    {errorMessage && (
                      <motion.div
                        key="reg-error"
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                        role="alert"
                        className="flex items-center gap-2.5 rounded-[5px] border border-[#7A1620]/40 bg-[#7A1620]/10 p-3.5 text-[14px] font-medium text-[#7A1620]"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{errorMessage}</span>
                      </motion.div>
                    )}

                    {successMessage && (
                      <motion.div
                        key="reg-success"
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                        role="status"
                        className="flex items-center gap-2.5 rounded-[5px] border border-[#2B593F]/40 bg-[#2B593F]/10 p-3.5 text-[14px] font-medium text-[#1F4730]"
                      >
                        <Check className="h-4 w-4 shrink-0" />
                        <span>{successMessage}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Row 1: Name & Gender (M / F) */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-fullName" className="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                      Name <span className="text-[#7A1620]">*</span>
                    </label>
                    <input
                      id="reg-fullName"
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      placeholder="e.g. Karthik Raja"
                      aria-invalid={fieldError.field === 'fullName'}
                      className={getInputClass('fullName')}
                    />
                    {renderFieldError('fullName')}
                  </div>

                  <div>
                    <span className="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                      Gender (M / F) <span className="text-[#7A1620]">*</span>
                    </span>
                    <div
                      id="reg-gender-group"
                      tabIndex={-1}
                      className="grid h-12 scroll-mt-24 grid-cols-2 gap-2.5 outline-none"
                      role="radiogroup"
                      aria-label="Gender"
                      aria-invalid={fieldError.field === 'gender'}
                    >
                      {[
                        { value: 'M', label: 'Male (M)' },
                        { value: 'F', label: 'Female (F)' },
                      ].map((opt) => {
                        const isSelected = formData.gender === opt.value;
                        return (
                          <button
                            key={opt.value}
                            id={`reg-gender-${opt.value}`}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => {
                              setFormData((prev) => ({ ...prev, gender: opt.value }));
                              clearFieldError('gender');
                            }}
                            className={`ui-transition flex items-center justify-center gap-2 rounded-[5px] border px-3 text-[14px] font-semibold cursor-pointer ${
                              isSelected
                                ? 'border-[#7A1620] bg-[#7A1620] text-[#FAF1DC] shadow-xs'
                                : fieldError.field === 'gender'
                                ? 'border-[#9E1420] bg-[#FFF7F7] text-[#3C2B1E] ring-2 ring-[#9E1420]/20 hover:border-[#7A1620]'
                                : 'border-[#B5A074] bg-[#FBF6EA] text-[#3C2B1E] hover:border-[#7A1620]'
                            }`}
                          >
                            {isSelected && <Check className="h-3.5 w-3.5" />}
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    {renderFieldError('gender')}
                  </div>
                </div>

                {/* Row 2: Email & Phone */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-email" className="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                      Email address <span className="text-[#7A1620]">*</span>
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="karthik@college.edu"
                      aria-invalid={fieldError.field === 'email'}
                      className={getInputClass('email')}
                    />
                    {renderFieldError('email')}
                  </div>

                  <div>
                    <label htmlFor="reg-phone" className="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                      Phone / WhatsApp <span className="text-[#7A1620]">*</span>
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="+91 98765 43210"
                      aria-invalid={fieldError.field === 'phone'}
                      className={getInputClass('phone')}
                    />
                    {renderFieldError('phone')}
                  </div>
                </div>

                {/* Row 3: Year of study (UG / PG) & Department */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-year" className="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                      Year of study (UG / PG) <span className="text-[#7A1620]">*</span>
                    </label>
                    <select
                      id="reg-year"
                      name="yearOrRole"
                      value={formData.yearOrRole}
                      onChange={handleInputChange}
                      aria-invalid={fieldError.field === 'yearOrRole'}
                      className={getInputClass('yearOrRole')}
                    >
                      <option value="">Select year (UG / PG)</option>
                      <optgroup label="Undergraduate (UG)">
                        <option value="1st Year UG">1st Year UG</option>
                        <option value="2nd Year UG">2nd Year UG</option>
                        <option value="3rd Year UG">3rd Year UG</option>
                        <option value="4th Year UG">4th Year UG</option>
                      </optgroup>
                      <optgroup label="Postgraduate (PG)">
                        <option value="1st Year PG">1st Year PG</option>
                        <option value="2nd Year PG">2nd Year PG</option>
                      </optgroup>
                      <optgroup label="Research">
                        <option value="Research Scholar">Research Scholar</option>
                      </optgroup>
                    </select>
                    {renderFieldError('yearOrRole')}
                  </div>

                  <div>
                    <label htmlFor="reg-department" className="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                      Department <span className="text-[#7A1620]">*</span>
                    </label>
                    <input
                      id="reg-department"
                      type="text"
                      name="department"
                      value={formData.department}
                      onChange={handleInputChange}
                      placeholder="e.g. B.Sc. Computer Science, M.Com"
                      aria-invalid={fieldError.field === 'department'}
                      className={getInputClass('department')}
                    />
                    {renderFieldError('department')}
                  </div>
                </div>

                {/* Row 4: College / Institution */}
                <div>
                  <label htmlFor="reg-college" className="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                    College / Institution name <span className="text-[#7A1620]">*</span>
                  </label>
                  <input
                    id="reg-college"
                    type="text"
                    name="college"
                    value={formData.college}
                    onChange={handleInputChange}
                    placeholder="e.g. Kongunadu Arts and Science College, Coimbatore"
                    aria-invalid={fieldError.field === 'college'}
                    className={getInputClass('college')}
                  />
                  {renderFieldError('college')}
                </div>

                {/* Row 4: Select Events */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="block text-[14px] font-semibold text-[#3C2B1E]">
                      Select events <span className="text-[#7A1620]">*</span>
                    </span>
                    {events.length > 0 && (
                      <span className="text-[13px] font-semibold text-[#7A1620]">
                        {formData.selectedEvents.length} selected
                      </span>
                    )}
                  </div>

                  {events.length === 0 ? (
                    <div className="rounded-[5px] border border-dashed border-[#A69267] bg-[#E3D6B8]/70 px-4 py-5 text-center text-[15px] text-[#5C4B3B]">
                      Events will appear here once they are published.
                    </div>
                  ) : (
                    <div
                      id="reg-events-group"
                      tabIndex={-1}
                      aria-invalid={fieldError.field === 'selectedEvents'}
                      className={`scroll-mt-24 outline-none ${
                        fieldError.field === 'selectedEvents'
                          ? 'rounded-[8px] border border-[#9E1420] bg-[#9E1420]/5 p-2.5 ring-2 ring-[#9E1420]/20'
                          : ''
                      }`}
                    >
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {events.map((ev, idx) => {
                          const isSelected = formData.selectedEvents.includes(ev.id);
                          const maxSeats = Number(ev.maxSeats) || 50;
                          const count = Number(ev.registeredCount) || 0;
                          const isFull = count >= maxSeats;
                          const { amount: evFee, feeType: evFeeType } = resolveEventFee(ev);
                          const evFeeLabel =
                            evFee === 0
                              ? 'Free'
                              : evFeeType === 'flat'
                              ? `₹${evFee} / team`
                              : `₹${evFee} / member`;

                          return (
                            <button
                              key={ev.id}
                              id={idx === firstEnabledEventIndex ? 'reg-events-first' : undefined}
                              type="button"
                              disabled={isFull}
                              onClick={() => toggleEventSelection(ev.id)}
                              className={`ui-transition flex items-start gap-3 rounded-[6px] border p-3.5 text-left ${
                                isFull
                                  ? 'cursor-not-allowed border-[#C4B28B] bg-[#E2D5B8] opacity-60'
                                  : isSelected
                                  ? 'cursor-pointer border-[#7A1620] bg-[#7A1620]/10'
                                  : 'cursor-pointer border-[#B9A378] bg-[#FBF6EA] hover:border-[#7A1620]'
                              }`}
                            >
                              <span
                                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-[4px] border ${
                                  isSelected
                                    ? 'border-[#7A1620] bg-[#7A1620] text-[#FAF1DC]'
                                    : 'border-[#9F8B62] bg-white'
                                }`}
                              >
                                {isSelected && <Check className="h-3.5 w-3.5" />}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[15px] font-bold text-[#241914]">
                                  {ev.name}
                                </span>
                                <span className="mt-0.5 block text-[13px] text-[#5C4B3B]">
                                  {ev.category} · {formatTeamTypeLabel(ev.teamType)} · {evFeeLabel}
                                </span>
                                <span className="mt-1 block text-[12px] font-semibold text-[#7A1620]">
                                  {isFull ? 'Full' : `${maxSeats - count} seats left`}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {renderFieldError('selectedEvents')}
                </div>

                {/* Team Fields (shown when any team event is selected) */}
                <AnimatePresence>
                  {hasTeamEventSelected && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.98 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-4 rounded-[6px] border border-[#B9A378] bg-[#F5ECDA] p-4 sm:p-5"
                    >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8C8A6] pb-2.5">
                      <div className="flex items-center gap-2 text-[14px] font-bold text-[#7A1620]">
                        <Users className="h-4 w-4" aria-hidden="true" />
                        <span>Team details &amp; teammate names</span>
                      </div>
                      <span className="text-[12px] font-medium text-[#5C4B3B]">
                        {selectedTeamEvents
                          .map((ev) => `${ev.name} (${formatTeamTypeLabel(ev.teamType)})`)
                          .join(' · ')}
                      </span>
                    </div>

                    <div>
                      <label htmlFor="reg-teamName" className="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                        Team name <span className="text-[12px] font-normal text-[#5C4B3B]">(optional)</span>
                      </label>
                      <input
                        id="reg-teamName"
                        type="text"
                        name="teamName"
                        value={formData.teamName}
                        onChange={handleInputChange}
                        placeholder="e.g. Kongunadu Falcons"
                        className={inputBaseClass}
                      />
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label htmlFor="reg-teammate-0" className="block text-[14px] font-semibold text-[#3C2B1E]">
                          Teammate name(s){' '}
                          {requiresTeammates && <span className="text-[#7A1620]">*</span>}
                        </label>
                        <span className="text-[12px] text-[#5C4B3B]">
                          Up to {maxTeammatesAllowed} teammate{maxTeammatesAllowed === 1 ? '' : 's'}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {formData.teammates.map((member, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <input
                              id={`reg-teammate-${idx}`}
                              type="text"
                              value={member}
                              onChange={(e) => handleTeammateChange(idx, e.target.value)}
                              placeholder={`Teammate ${idx + 1} full name`}
                              aria-invalid={idx === 0 && fieldError.field === 'teammates'}
                              className={idx === 0 ? getInputClass('teammates') : inputBaseClass}
                            />
                            {formData.teammates.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeTeammateField(idx)}
                                aria-label={`Remove teammate ${idx + 1}`}
                                className="ui-transition inline-flex h-12 w-11 shrink-0 items-center justify-center rounded-[5px] border border-[#B5A074] bg-[#FBF6EA] text-[#7A1620] hover:border-[#7A1620] hover:bg-[#7A1620]/10 cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                      {renderFieldError('teammates')}

                      {formData.teammates.length < maxTeammatesAllowed && (
                        <button
                          type="button"
                          onClick={addTeammateField}
                          className="ui-transition mt-2.5 inline-flex items-center gap-1.5 rounded-[5px] border border-[#7A1620]/40 bg-[#FBF6EA] px-3.5 py-2 text-[13px] font-semibold text-[#7A1620] hover:border-[#7A1620] hover:bg-[#7A1620]/10 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add teammate</span>
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
                </AnimatePresence>

                {/* Payment Section (hidden for free events) */}
                {!(
                  (selectedEventObjects.length > 0 && totalFee === 0) ||
                  (selectedEventObjects.length === 0 &&
                    events.length > 0 &&
                    events.every((ev) => resolveEventFee(ev).amount === 0))
                ) && (
                <div className="space-y-4 rounded-[8px] border border-[#B9A378] bg-[#FAF4E6] p-4 shadow-xs sm:p-6">
                  <div className="flex items-center justify-between gap-3 border-b border-[#D8C8A6] pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#7A1620] text-[14px] font-bold text-[#FAF1DC]">
                        ₹
                      </span>
                      <h3 className="text-[18px] font-bold text-[#241914]">
                        Pay ₹{totalFee}
                      </h3>
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#D8C8A6] bg-[#F5ECDA] text-[#7A1620]">
                      <CreditCard className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>

                  <p className="text-[14px] text-[#4C3D2E]">
                    Pay the registration fee online, then enter the transaction ID and upload the screenshot.
                  </p>

                  {/* Fee Breakdown Banner */}
                  <div className="rounded-[6px] border border-[#34A853]/35 bg-[#E6F7EC] px-4 py-2.5 text-[14px] font-semibold text-[#1E7E3E]">
                    {selectedEventObjects.length === 0 ? (
                      <span>
                        {memberCount} {memberCount === 1 ? 'member' : 'members'} × ₹{feePerMember} = ₹{totalFee}
                      </span>
                    ) : feeBreakdownItems.length === 1 ? (
                      <span>
                        {feeBreakdownItems[0].name}:{' '}
                        {feeBreakdownItems[0].amount === 0
                          ? 'Free entry (₹0)'
                          : feeBreakdownItems[0].feeType === 'flat'
                          ? `₹${feeBreakdownItems[0].subtotal} (per entry / team)`
                          : `${memberCount} ${memberCount === 1 ? 'member' : 'members'} × ₹${feeBreakdownItems[0].amount} = ₹${totalFee}`}
                      </span>
                    ) : (
                      <div className="space-y-1">
                        {feeBreakdownItems.map((item) => (
                          <div key={item.id} className="flex items-center justify-between text-[13px]">
                            <span>
                              {item.name} (
                              {item.amount === 0
                                ? 'Free'
                                : item.feeType === 'flat'
                                ? 'Flat fee'
                                : `${memberCount} × ₹${item.amount}`}
                              )
                            </span>
                            <span>₹{item.subtotal}</span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between border-t border-[#34A853]/30 pt-1 text-[14px]">
                          <span>Total Payable</span>
                          <span>₹{totalFee}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* QR + UPI ID + Pay Now */}
                  <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-stretch">
                    <div className="flex shrink-0 flex-col items-center justify-center rounded-[8px] border border-[#B9A378] bg-white p-2.5 shadow-xs">
                      {displayQrUrl ? (
                        <img
                          src={displayQrUrl}
                          alt={`UPI QR code for paying ₹${totalFee}`}
                          width={148}
                          height={148}
                          className="h-[148px] w-[148px] object-contain"
                        />
                      ) : (
                        <div className="flex h-[148px] w-[148px] flex-col items-center justify-center rounded-[4px] border border-dashed border-[#C8B58D] bg-[#FAF4E6] p-3 text-center text-[12px] font-medium text-[#5C4B3B]">
                          <span>Payment QR</span>
                          <span className="mt-1 text-[11px] text-[#8E7D61]">To be added soon</span>
                        </div>
                      )}
                    </div>

                    <div className="flex w-full flex-1 flex-col justify-center gap-3">
                      <div className="flex items-center justify-between gap-2 rounded-[6px] border border-[#D4C39D] bg-white px-3.5 py-2.5">
                        <div className="min-w-0 text-[14px] text-[#3C2B1E]">
                          <span className="text-[#5C4B3B]">UPI ID: </span>
                          {activeUpiId ? (
                            <span className="break-all font-bold text-[#241914]">{activeUpiId}</span>
                          ) : (
                            <span className="italic text-[#8E7D61]">To be added soon</span>
                          )}
                        </div>
                        {activeUpiId && (
                          <button
                            type="button"
                            onClick={handleCopyUpi}
                            aria-label="Copy UPI ID"
                            className="ui-transition inline-flex shrink-0 items-center gap-1 rounded-[5px] border border-[#C8B58D] bg-[#FAF4E6] px-2.5 py-1.5 text-[12px] font-semibold text-[#7A1620] hover:border-[#7A1620] cursor-pointer"
                          >
                            {upiCopied ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[#1E7E3E]" />
                                <span className="text-[#1E7E3E]">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      {upiDeepLink ? (
                        <a
                          href={upiDeepLink}
                          className="ui-transition inline-flex h-11 w-full items-center justify-center gap-2 rounded-[6px] bg-[#169C46] px-5 text-[15px] font-bold text-white shadow-xs hover:bg-[#13823A]"
                        >
                          <CreditCard className="h-4 w-4" aria-hidden="true" />
                          <span>Pay Now ₹{totalFee}</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="inline-flex h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-[6px] border border-[#C8B58D] bg-[#E5DAC0] px-5 text-[14px] font-semibold text-[#6E5C46]"
                        >
                          <CreditCard className="h-4 w-4" aria-hidden="true" />
                          <span>Pay Now ₹{totalFee} (UPI details pending)</span>
                        </button>
                      )}

                      <p className="text-[12px] text-[#5C4B3B]">
                        The uploaded screenshot is automatically checked to verify it matches your Transaction ID / UTR.
                      </p>
                    </div>
                  </div>

                  {/* Transaction ID / UTR */}
                  <div>
                    <label htmlFor="reg-transactionId" className="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                      Transaction ID / UTR number <span className="text-[#7A1620]">*</span>
                    </label>
                    <input
                      id="reg-transactionId"
                      type="text"
                      name="transactionId"
                      value={formData.transactionId}
                      onChange={handleInputChange}
                      placeholder="Shown in your payment app"
                      aria-invalid={fieldError.field === 'transactionId'}
                      className={getInputClass('transactionId')}
                    />
                    {renderFieldError('transactionId')}
                  </div>

                  {/* Payment Screenshot Upload */}
                  <div
                    id="reg-paymentScreenshot-box"
                    tabIndex={-1}
                    className="scroll-mt-24 outline-none"
                  >
                    <span className="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                      Upload payment screenshot <span className="text-[#7A1620]">*</span>
                    </span>

                    <input
                      ref={fileInputRef}
                      id="reg-paymentScreenshot"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleScreenshotFile(e.target.files?.[0])}
                      className="sr-only"
                    />

                    {!formData.paymentScreenshot ? (
                      <label
                        id="reg-paymentScreenshot-dropzone"
                        htmlFor="reg-paymentScreenshot"
                        tabIndex={0}
                        aria-invalid={fieldError.field === 'paymentScreenshot'}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            fileInputRef.current?.click();
                          }
                        }}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          handleScreenshotFile(e.dataTransfer.files?.[0]);
                        }}
                        className={`ui-transition flex cursor-pointer flex-col items-center justify-center rounded-[8px] border-2 border-dashed px-4 py-6 text-center outline-none focus-visible:ring-2 focus-visible:ring-[#7A1620] ${
                          fieldError.field === 'paymentScreenshot'
                            ? 'border-[#9E1420] bg-[#FFF7F7] ring-2 ring-[#9E1420]/25 hover:border-[#7A1620]'
                            : 'border-[#B5A074] bg-[#FBF6EA] hover:border-[#7A1620] hover:bg-white'
                        }`}
                      >
                        {compressingImage ? (
                          <Loader2 className="mb-2 h-7 w-7 animate-spin text-[#7A1620]" />
                        ) : (
                          <UploadCloud className="mb-2 h-7 w-7 text-[#7A1620]" />
                        )}
                        <span className="text-[14px] font-semibold text-[#241914]">
                          {compressingImage ? 'Processing screenshot...' : 'Upload payment screenshot *'}
                        </span>
                        <span className="mt-1 text-[12px] text-[#5C4B3B]">
                          JPG, PNG or WEBP · maximum 1 MB (larger images are compressed automatically)
                        </span>
                      </label>
                    ) : (
                      <div
                        className={`flex items-center justify-between gap-3 rounded-[8px] border bg-white p-3 ${
                          fieldError.field === 'paymentScreenshot'
                            ? 'border-[#9E1420] ring-2 ring-[#9E1420]/25'
                            : 'border-[#34A853]/50'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <img
                            src={formData.paymentScreenshot}
                            alt="Uploaded payment screenshot preview"
                            className="h-14 w-14 shrink-0 rounded-[5px] border border-[#D4C39D] object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-semibold text-[#241914]">
                              {formData.paymentScreenshotName || 'Payment screenshot uploaded'}
                            </p>
                            <p className="text-[12px] font-medium text-[#1E7E3E]">
                              Ready ({formData.paymentScreenshotSizeKb} KB)
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={clearScreenshot}
                          aria-label="Remove payment screenshot"
                          className="ui-transition inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] border border-[#B5A074] bg-[#FAF4E6] text-[#7A1620] hover:border-[#7A1620] cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                    {renderFieldError('paymentScreenshot')}
                  </div>
                </div>
                )}

                {/* Declaration Checkbox */}
                <div id="reg-acceptedRules-box" className="scroll-mt-24">
                  <label
                    className={`flex cursor-pointer items-start gap-2.5 rounded-[5px] border p-3 text-[13px] text-[#3C2B1E] ${
                      fieldError.field === 'acceptedRules'
                        ? 'border-[#9E1420] bg-[#FFF7F7] ring-2 ring-[#9E1420]/25'
                        : 'border-[#C6B38B]/80 bg-[#F5ECDA]/70'
                    }`}
                  >
                    <input
                      id="reg-acceptedRules"
                      type="checkbox"
                      name="acceptedRules"
                      checked={formData.acceptedRules}
                      onChange={handleInputChange}
                      aria-invalid={fieldError.field === 'acceptedRules'}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#7A1620] cursor-pointer"
                    />
                    <span>
                      My details are correct and I accept the event rules. My details will be used only to organise this symposium.
                    </span>
                  </label>
                  {renderFieldError('acceptedRules')}
                </div>

                {/* Submit Row + Crimson Wax Seal */}
                <div className="flex items-center justify-between gap-4 pt-2">
                  <motion.button
                    type="submit"
                    disabled={loading || events.length === 0}
                    whileHover={loading || events.length === 0 ? undefined : { scale: 1.015, y: -1 }}
                    whileTap={loading || events.length === 0 ? undefined : { scale: 0.985 }}
                    className={`ui-transition inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[5px] border px-6 text-[16px] font-semibold ${
                      events.length === 0
                        ? 'cursor-not-allowed border-[#B4A075] bg-[#D6C59E] text-[#4C3D2E]'
                        : 'cursor-pointer border-[#C9A24A] bg-[#7D1822] text-[#FAF1DC] hover:bg-[#961D29]'
                    }`}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Verifying screenshot &amp; submitting...</span>
                      </>
                    ) : (
                      <span>Complete registration</span>
                    )}
                  </motion.button>

                  <WaxSealStamp />
                </div>
              </form>
            </div>
          </div>

          {/* Bottom Rolled Scroll Cylinder */}
          <div className="relative mx-[-10px] sm:mx-[-18px] h-5 rounded-full border border-[#8E6F3A] bg-gradient-to-b from-[#F5EBD3] via-[#DFCCA1] to-[#AE9159] shadow-[0_8px_16px_rgba(0,0,0,0.45)]">
            <span className="absolute -left-1.5 top-0.5 h-4 w-3.5 rounded-l-full border border-[#7C5A25] bg-gradient-to-b from-[#E9C978] to-[#9E7732]" />
            <span className="absolute -right-1.5 top-0.5 h-4 w-3.5 rounded-r-full border border-[#7C5A25] bg-gradient-to-b from-[#E9C978] to-[#9E7732]" />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
