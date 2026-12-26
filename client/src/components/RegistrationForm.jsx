import React, { useState, useEffect, useRef } from 'react';
import {
  Check,
  AlertCircle,
  Loader2,
  Users,
  Plus,
  Trash2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import {
  motion,
  AnimatePresence,
  animate,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion';

const FIELD_TARGET_IDS = {
  alert: { scrollId: 'reg-alert', focusId: '' },
  fullName: { scrollId: 'reg-fullName', focusId: 'reg-fullName' },
  gender: { scrollId: 'reg-gender-group', focusId: 'reg-gender-M' },
  email: { scrollId: 'reg-email', focusId: 'reg-email' },
  phone: { scrollId: 'reg-phone', focusId: 'reg-phone' },
  yearOrRole: { scrollId: 'reg-year', focusId: 'reg-year' },
  department: { scrollId: 'reg-department', focusId: 'reg-department' },
  selectedEvents: { scrollId: 'reg-events-group', focusId: 'reg-events-first' },
  teammates: { scrollId: 'reg-teammate-0', focusId: 'reg-teammate-0' },
  acceptedRules: { scrollId: 'reg-acceptedRules-box', focusId: 'reg-acceptedRules' },
};

const ERROR_MESSAGE_FIELD_MATCHERS = [
  [/email/i, 'email'],
  [/phone/i, 'phone'],
  [/gender/i, 'gender'],
  [/department/i, 'department'],
  [/teammate|team/i, 'teammates'],
  [/event|seat|full/i, 'selectedEvents'],
  [/rule|accept/i, 'acceptedRules'],
  [/year|study/i, 'yearOrRole'],
  [/name/i, 'fullName'],
];

function inferErrorFieldFromMessage(message = '') {
  for (const [pattern, field] of ERROR_MESSAGE_FIELD_MATCHERS) {
    if (pattern.test(message)) return field;
  }
  return 'alert';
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

function ScrollCylinder({ position, rollTextureY, scaleY, glintX, glintOpacity }) {
  const isTop = position === 'top';

  return (
    <motion.div
      aria-hidden="true"
      style={{
        scaleY,
        transformOrigin: isTop ? 'bottom center' : 'top center',
        backgroundImage: isTop
          ? 'linear-gradient(180deg, #F5EBD3 0%, #DFCCA1 52%, #AE9159 100%)'
          : 'repeating-linear-gradient(180deg, #AE9159 0px, #DFCCA1 5px, #F8F0DB 10px, #E3D0A4 15px, #AE9159 20px)',
        backgroundSize: isTop ? '100% 100%' : '100% 20px',
        backgroundPositionY: rollTextureY,
      }}
      className={`relative mx-[-6px] sm:mx-[-18px] h-5 rounded-full border border-[#8E6F3A] ${
        isTop
          ? 'z-30 shadow-[0_6px_12px_rgba(0,0,0,0.42)]'
          : 'z-20 shadow-[0_10px_20px_rgba(0,0,0,0.52)]'
      }`}
    >
      <span
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,250,235,0.44) 0%, rgba(255,250,235,0.08) 38%, rgba(44,24,8,0.18) 72%, rgba(26,12,4,0.42) 100%)',
        }}
      >
        <motion.span
          style={{ x: glintX, opacity: glintOpacity }}
          className="absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-transparent via-[#FFF7E2]/55 to-transparent"
        />
      </span>
      <span className="absolute -left-1.5 top-0.5 h-4 w-3.5 rounded-l-full border border-[#7C5A25] bg-gradient-to-b from-[#E9C978] via-[#C89C46] to-[#8C6726] shadow-[inset_0_1px_1px_rgba(255,248,220,0.65)]" />
      <span className="absolute -right-1.5 top-0.5 h-4 w-3.5 rounded-r-full border border-[#7C5A25] bg-gradient-to-b from-[#E9C978] via-[#C89C46] to-[#8C6726] shadow-[inset_0_1px_1px_rgba(255,248,220,0.65)]" />
    </motion.div>
  );
}

function WaxSealStamp({ hasUnrolled, shouldReduceMotion }) {
  return (
    <motion.svg
      initial={shouldReduceMotion ? false : { opacity: 0, scale: 1.42, rotate: -18 }}
      animate={
        hasUnrolled
          ? { opacity: 1, scale: 1, rotate: 0 }
          : { opacity: 0, scale: 1.42, rotate: -18 }
      }
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : { delay: 0.78, type: 'spring', stiffness: 360, damping: 20 }
      }
      whileHover={{ rotate: -8, scale: 1.06 }}
      viewBox="0 0 88 88"
      aria-hidden="true"
      className="h-12 w-12 shrink-0 select-none drop-shadow-[0_3px_6px_rgba(38,10,12,0.45)] sm:h-[72px] sm:w-[72px]"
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
        fontWeight="700"
        style={{ fontFamily: "'Playfair Display', 'Lora', Georgia, serif" }}
      >
        '27
      </text>
    </motion.svg>
  );
}

export default function RegistrationForm({ events = [], preselectedEventId = null, onSuccess }) {
  const shouldReduceMotion = useReducedMotion();
  const scrollRef = useRef(null);
  const isInView = useInView(scrollRef, { once: true, amount: 0.12 });
  const hasUnrolled = Boolean(shouldReduceMotion) || isInView;

  const unrollProgress = useMotionValue(shouldReduceMotion ? 1 : 0);
  const scrollClipPath = useTransform(unrollProgress, (p) =>
    p >= 0.999 ? 'none' : `inset(0px -48px ${(1 - p) * 100}% -48px)`
  );
  const bottomRollerY = useTransform(unrollProgress, (p) => `${p * 100}%`);
  const bottomRollTextureY = useTransform(unrollProgress, (p) => `${p * 80}px`);
  const topRollTextureY = useTransform(unrollProgress, () => '0px');
  const bottomRollScaleY = useTransform(unrollProgress, [0, 1], [1.28, 1]);
  const rollCurlShadowOpacity = useTransform(unrollProgress, [0, 0.1, 0.75, 1], [0, 0.95, 0.65, 0]);
  const glintX = useTransform(unrollProgress, [0, 1], ['-140px', '900px']);
  const glintOpacity = useTransform(unrollProgress, [0, 0.14, 0.82, 1], [0, 0.9, 0.6, 0]);

  useEffect(() => {
    if (shouldReduceMotion) {
      unrollProgress.set(1);
      return undefined;
    }
    if (!isInView) return undefined;

    const controls = animate(unrollProgress, 1, {
      duration: 1.15,
      ease: [0.22, 1, 0.36, 1],
    });
    return () => controls.stop();
  }, [isInView, shouldReduceMotion, unrollProgress]);

  const [formData, setFormData] = useState({
    fullName: '',
    gender: '',
    email: '',
    phone: '',
    yearOrRole: '',
    department: '',
    selectedEvents: [],
    teamName: '',
    teammates: [''],
    acceptedRules: false,
  });

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldError, setFieldError] = useState({ field: '', message: '' });
  const [successMessage, setSuccessMessage] = useState('');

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldError({ field: '', message: '' });
    setSuccessMessage('');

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
        studyLevel: inferStudyLevel(formData.yearOrRole),
        yearOrRole: formData.yearOrRole,
        department: formData.department.trim(),
        events: formData.selectedEvents,
        teamName: hasTeamEventSelected ? formData.teamName.trim() : '',
        teamMembers: hasTeamEventSelected ? validTeammatesList : [],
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
        yearOrRole: '',
        department: '',
        selectedEvents: [],
        teamName: '',
        teammates: [''],
        acceptedRules: false,
      });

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
    'ui-transition h-12 w-full rounded-[5px] border border-[#B5A074] bg-[#FBF6EA] px-3.5 text-[16px] text-[#241914] placeholder-[#8E7D61] outline-none focus:border-[#7A1620] focus:bg-white sm:text-[15px]';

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
    <section id="register" className="bg-crimson-damask flex-1 overflow-x-clip border-y-2 border-[#C9A24A]/50 py-12 sm:py-14 lg:py-24">
      <div className="site-container">
        <div ref={scrollRef} className="relative mx-auto max-w-[820px]">
          {/* Top Rolled Scroll Cylinder */}
          <ScrollCylinder
            position="top"
            rollTextureY={topRollTextureY}
            scaleY={1}
            glintX={glintX}
            glintOpacity={glintOpacity}
          />

          {/* Parchment Stage (reserves full height so scrolling stays stable while unrolling) */}
          <div className="relative">
            {/* Clipped Parchment Scroll Body */}
            <motion.div
              style={{ clipPath: scrollClipPath }}
              className="relative z-10 border-x border-[#B59D6D] bg-[#EAE0C5] px-4 py-7 text-[#241914] shadow-[0_18px_40px_rgba(10,4,6,0.5)] will-change-[clip-path] sm:px-12 sm:py-11"
            >
              {/* Subtle Inner Double Frame */}
              <div className="pointer-events-none absolute inset-2 rounded-[4px] border border-[#C6B38B]/70 sm:inset-3" />

            <div className="relative z-10">
              {/* Scroll Heading */}
              <div className="text-center">
                <h2 className="font-blackletter text-[32px] leading-tight text-[#7A1620] sm:text-[46px]">
                  Register for events
                </h2>
                <p className="font-royal-serif mt-1.5 text-[15.5px] font-medium text-[#5C4B3B] sm:text-[17px]">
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
                                  {ev.category} · {formatTeamTypeLabel(ev.teamType)}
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
                <div className="flex items-center justify-between gap-3 pt-2 sm:gap-4">
                  <motion.button
                    type="submit"
                    disabled={loading || events.length === 0}
                    whileHover={loading || events.length === 0 ? undefined : { scale: 1.015, y: -1 }}
                    whileTap={loading || events.length === 0 ? undefined : { scale: 0.985 }}
                    className={`ui-transition inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[5px] border px-4 text-[14.5px] font-semibold whitespace-nowrap sm:px-6 sm:text-[16px] ${
                      events.length === 0
                        ? 'cursor-not-allowed border-[#B4A075] bg-[#D6C59E] text-[#4C3D2E]'
                        : 'cursor-pointer border-[#C9A24A] bg-[#7D1822] text-[#FAF1DC] hover:bg-[#961D29]'
                    }`}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Submitting registration...</span>
                      </>
                    ) : (
                      <span>Complete registration</span>
                    )}
                  </motion.button>

                  <WaxSealStamp hasUnrolled={hasUnrolled} shouldReduceMotion={Boolean(shouldReduceMotion)} />
                </div>
              </form>
            </div>
            </motion.div>

            {/* Bottom Rolled Scroll Track — glides cleanly from top cylinder down to bottom edge */}
            <motion.div
              aria-hidden="true"
              style={{ y: bottomRollerY }}
              className="pointer-events-none absolute inset-0 z-20 will-change-transform"
            >
              <div className="relative -top-px">
                {/* Inner curled parchment shadow directly above the unrolling cylinder */}
                <motion.div
                  style={{ opacity: rollCurlShadowOpacity }}
                  className="pointer-events-none absolute -top-8 left-px right-px h-8 bg-gradient-to-b from-transparent via-[#4A2E14]/15 to-[#2D1A0E]/36"
                />
                <ScrollCylinder
                  position="bottom"
                  rollTextureY={bottomRollTextureY}
                  scaleY={bottomRollScaleY}
                  glintX={glintX}
                  glintOpacity={glintOpacity}
                />
              </div>
            </motion.div>
          </div>

          {/* Reserves the resting footprint of the bottom cylinder in layout flow */}
          <div className="h-5" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
