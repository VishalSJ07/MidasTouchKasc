import React, { useRef } from 'react';
import {
  X,
  CheckCircle2,
  Printer,
  ShieldCheck,
  Calendar,
  Clock,
  MapPin,
  Phone,
  Mail,
  Building2,
  GraduationCap,
  Users,
  Trophy,
  User,
  CreditCard,
} from 'lucide-react';
import { motion } from 'framer-motion';

function inferStudyLevel(yearOrRole = '', explicitLevel = '') {
  const level = String(explicitLevel || '').trim().toUpperCase();
  if (level === 'UG' || level === 'PG' || level === 'RESEARCH') {
    return level === 'RESEARCH' ? 'Research' : level;
  }
  const text = String(yearOrRole || '').toLowerCase();
  if (text.includes('pg') || text.includes('postgraduate')) return 'PG';
  if (text.includes('ug') || text.includes('undergraduate')) return 'UG';
  if (text.includes('research')) return 'Research';
  return '';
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

export default function DelegatePassModal({ data, onClose }) {
  const passRef = useRef(null);

  if (!data || !data.registration) return null;
  const { registration, registeredEvents = [] } = data;

  const studyLevel = inferStudyLevel(registration.yearOrRole, registration.studyLevel);
  const genderLabel =
    registration.gender === 'M'
      ? 'Male (M)'
      : registration.gender === 'F'
      ? 'Female (F)'
      : registration.gender || '';
  const paymentStatus =
    registration.paymentStatus ||
    (registration.transactionId || registration.paymentScreenshotUrl
      ? 'Pending Verification'
      : '');
  const isFreeEvent =
    paymentStatus === 'Free / Exempt' ||
    (registration.paymentAmount !== undefined &&
      registration.paymentAmount !== null &&
      Number(registration.paymentAmount) === 0 &&
      !registration.transactionId);
  const showPaymentDetails =
    !isFreeEvent &&
    Boolean(
      (registration.paymentAmount !== undefined &&
        registration.paymentAmount !== null &&
        Number(registration.paymentAmount) > 0) ||
        registration.transactionId ||
        (paymentStatus && paymentStatus !== 'Not Recorded' && paymentStatus !== 'Free / Exempt')
    );
  const paymentBadgeClasses =
    paymentStatus === 'Verified'
      ? 'border-[#34A853]/40 bg-[#E6F7EC] text-[#166534]'
      : paymentStatus === 'Rejected'
      ? 'border-[#DC2626]/40 bg-[#FEE2E2] text-[#991B1B]'
      : 'border-[#D97706]/40 bg-[#FEF3C7] text-[#92400E]';
  const teammates = Array.isArray(registration.teamMembers)
    ? registration.teamMembers.filter(Boolean)
    : [];
  const hasTeamInfo =
    Boolean((registration.teamName || '').trim()) ||
    teammates.length > 0 ||
    registeredEvents.some((ev) => isTeamEventType(ev.teamType));

  const registeredDateLabel = registration.registeredAt
    ? new Date(registration.registeredAt).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    : 'Confirmed';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-[#080C1B]/80 backdrop-blur-xs print:hidden"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ duration: 0.18 }}
        className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col rounded-[8px] border border-[#C9A24A] bg-[#EFE3CA] p-1.5 text-[#241914] shadow-2xl print:max-h-none print:max-w-none print:shadow-none"
      >
        <div className="relative flex min-h-0 flex-1 flex-col rounded-[6px] border border-[#B9A378] bg-[#F4EBDA] p-4 sm:p-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close entry pass"
            className="ui-transition absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-[5px] border border-[#B9A378] bg-[#EAE0C5] text-[#4C3D2E] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer print:hidden"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="mb-3 flex shrink-0 items-center gap-3 pr-10 print:hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] border border-[#C9A24A] bg-[#7A1620] text-[#FAF1DC]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#7A1620]">
                Registration confirmed
              </div>
              <h2 className="font-blackletter text-[25px] leading-tight text-[#241914]">
                Entry pass
              </h2>
            </div>
          </div>

          <div
            id="entry-pass-printable"
            ref={passRef}
            className="relative mb-3.5 min-h-0 flex-1 overflow-y-auto rounded-[6px] border border-[#B9A378] bg-[#FAF4E6] p-4 sm:p-5 print:overflow-visible"
          >
            {/* Header Bar */}
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2.5 border-b border-[#D8C8A6] pb-3">
              <div className="flex items-center gap-3">
                <img
                  src={`${import.meta.env.BASE_URL}assets/midas-touch-logo.png`}
                  alt="Midas Touch crest"
                  width={52}
                  height={52}
                  className="h-12 w-12 shrink-0 rounded-full object-contain drop-shadow-xs sm:h-[52px] sm:w-[52px]"
                />
                <div>
                  <div className="font-royal-serif text-[20px] font-bold leading-tight text-[#7A1620]">
                    Midas Touch '27
                  </div>
                  <div className="text-[12px] font-semibold text-[#241914]">
                    Kongunadu Arts and Science College (Autonomous)
                  </div>
                  <div className="text-[11px] text-[#5C4B3B]">
                    PG Department of English · Coimbatore
                  </div>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#5C4B3B]">
                  Official Pass ID
                </span>
                <span className="mt-0.5 inline-block rounded-[4px] border border-[#C9A24A] bg-[#7A1620] px-2.5 py-0.5 text-[12px] font-bold tracking-wide text-[#FAF1DC]">
                  {registration.ticketId}
                </span>
                <span className="mt-0.5 block text-[11px] font-semibold text-[#1F4730]">
                  Status: {registration.status || 'Confirmed'}
                </span>
              </div>
            </div>

            {/* Delegate Identity & Contact */}
            <div className="mb-3 rounded-[5px] border border-[#E2D3B3] bg-[#F5ECDA]/70 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-[#5C4B3B]">
                    Delegate Name
                  </div>
                  <div className="text-[17px] font-bold leading-snug text-[#241914]">
                    {registration.fullName}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {genderLabel && (
                    <span className="rounded-[4px] border border-[#C8B58D] bg-[#FFFDF8] px-2 py-0.5 text-[11px] font-bold text-[#3C2B1E]">
                      {genderLabel}
                    </span>
                  )}
                  {studyLevel && (
                    <span className="rounded-[4px] border border-[#7A1620]/30 bg-[#7A1620]/10 px-2 py-0.5 text-[11px] font-bold text-[#7A1620]">
                      {studyLevel}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-2 grid grid-cols-1 gap-1 text-[12px] text-[#3C2B1E] sm:grid-cols-2">
                <div className="flex items-center gap-1.5 break-all">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-[#7A1620]" />
                  <span>{registration.email}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#7A1620]" />
                  <span>{registration.phone || '—'}</span>
                </div>
              </div>
            </div>

            {/* Academic & Institution Grid */}
            <div className="mb-3 grid grid-cols-1 gap-2.5 text-[12px] sm:grid-cols-2">
              <div className="rounded-[5px] border border-[#E2D3B3] bg-[#FFFDF8] p-2.5">
                <div className="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#5C4B3B]">
                  <Building2 className="h-3.5 w-3.5 text-[#7A1620]" />
                  <span>College / Institution</span>
                </div>
                <div className="break-words font-semibold text-[#241914]">
                  {registration.college || '—'}
                </div>
              </div>

              <div className="rounded-[5px] border border-[#E2D3B3] bg-[#FFFDF8] p-2.5">
                <div className="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#5C4B3B]">
                  <GraduationCap className="h-3.5 w-3.5 text-[#7A1620]" />
                  <span>Department</span>
                </div>
                <div className="break-words font-semibold text-[#241914]">
                  {registration.department || 'Not specified'}
                </div>
              </div>

              <div className="rounded-[5px] border border-[#E2D3B3] bg-[#FFFDF8] p-2.5">
                <div className="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#5C4B3B]">
                  <User className="h-3.5 w-3.5 text-[#7A1620]" />
                  <span>Year of Study (UG / PG)</span>
                </div>
                <div className="font-semibold text-[#241914]">
                  {registration.yearOrRole || 'Delegate'}
                </div>
              </div>

              <div className="rounded-[5px] border border-[#E2D3B3] bg-[#FFFDF8] p-2.5">
                <div className="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#5C4B3B]">
                  <Clock className="h-3.5 w-3.5 text-[#7A1620]" />
                  <span>Registered On</span>
                </div>
                <div className="font-semibold text-[#241914]">{registeredDateLabel}</div>
              </div>
            </div>

            {/* Payment Details (omitted for free events) */}
            {showPaymentDetails && (
              <div className="mb-3 rounded-[5px] border border-[#D4C39D] bg-[#FFFDF8] p-3">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#7A1620]">
                    <CreditCard className="h-4 w-4" />
                    <span>Payment Details</span>
                  </div>
                  {paymentStatus && (
                    <span
                      className={`rounded-[4px] border px-2.5 py-0.5 text-[11px] font-bold ${paymentBadgeClasses}`}
                    >
                      {paymentStatus}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 text-[12px] sm:grid-cols-2">
                  <div>
                    <span className="text-[11px] font-semibold text-[#5C4B3B] block">Amount</span>
                    <span className="font-bold text-[#241914]">
                      ₹{registration.paymentAmount ?? 100}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold text-[#5C4B3B] block">
                      Transaction ID / UTR
                    </span>
                    <span className="break-all font-semibold text-[#241914]">
                      {registration.transactionId || '—'}
                    </span>
                    {registration.ocrVerified && (
                      <span className="mt-0.5 block text-[11px] font-semibold text-[#166534]">
                        ✓ Matched with uploaded screenshot
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Team & Teammates Section */}
            {hasTeamInfo && (
              <div className="mb-3 rounded-[5px] border border-[#C9A24A]/65 bg-[#F5ECDA]/85 p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#7A1620]">
                    <Users className="h-4 w-4" />
                    <span>Team Details</span>
                  </div>
                  <span className="rounded-[4px] border border-[#C8B58D] bg-[#FAF4E6] px-2 py-0.5 text-[11px] font-semibold text-[#3C2B1E]">
                    Total team size: {1 + teammates.length}{' '}
                    {1 + teammates.length === 1 ? 'member' : 'members'}
                  </span>
                </div>

                {registration.teamName && (
                  <div className="mb-2 text-[13px]">
                    <span className="font-medium text-[#5C4B3B]">Team Name: </span>
                    <span className="font-bold text-[#7A1620]">{registration.teamName}</span>
                  </div>
                )}

                <div className="text-[12px] font-semibold text-[#5C4B3B]">
                  Team Lead: <span className="text-[#241914]">{registration.fullName}</span>
                </div>

                <div className="mt-2">
                  <div className="mb-1 text-[11px] font-semibold text-[#5C4B3B]">
                    Teammate Name(s) ({teammates.length}):
                  </div>
                  {teammates.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {teammates.map((member, idx) => (
                        <span
                          key={idx}
                          className="rounded-[4px] border border-[#C8B58D] bg-[#FFFDF8] px-2.5 py-1 text-[12px] font-semibold text-[#241914]"
                        >
                          {idx + 1}. {member}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[12px] italic text-[#5C4B3B]">
                      No teammates added
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Registered Events Detailed Breakdown */}
            <div className="border-t border-[#D8C8A6] pt-3.5">
              <div className="mb-2.5 flex items-center justify-between text-[12px] font-semibold text-[#5C4B3B]">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#7A1620]" />
                  <span>Registered Events ({registeredEvents.length})</span>
                </span>
                <span className="text-[11px] text-[#7A1620]">Present this pass at venue</span>
              </div>

              <div className="space-y-2.5">
                {registeredEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-[5px] border border-[#D4C39D] bg-[#EFE3CA]/75 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[14px] font-bold text-[#241914]">
                        {ev.eventNumber ? `0${ev.eventNumber} · ` : ''}
                        {ev.name}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {ev.category && (
                          <span className="rounded-[4px] border border-[#7A1620]/25 bg-[#7A1620]/10 px-2 py-0.5 text-[11px] font-semibold text-[#7A1620]">
                            {ev.category}
                          </span>
                        )}
                        {ev.teamType && (
                          <span className="rounded-[4px] border border-[#C8B58D] bg-[#FAF4E6] px-2 py-0.5 text-[11px] font-semibold text-[#4C3D2E]">
                            {formatTeamTypeLabel(ev.teamType)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-2 grid grid-cols-1 gap-1.5 text-[12px] text-[#4C3D2E] sm:grid-cols-2">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-[#7A1620]" />
                        <span>
                          {ev.date || 'March 2027'}
                          {ev.time ? ` · ${ev.time}` : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#7A1620]" />
                        <span>{ev.venue || 'KASC Campus, Coimbatore'}</span>
                      </div>
                      {ev.prizePool && (
                        <div className="flex items-center gap-1.5 sm:col-span-2">
                          <Trophy className="h-3.5 w-3.5 shrink-0 text-[#B48A3B]" />
                          <span>{ev.prizePool}</span>
                        </div>
                      )}
                      {ev.coordinatorName && (
                        <div className="flex items-center gap-1.5 sm:col-span-2">
                          <User className="h-3.5 w-3.5 shrink-0 text-[#7A1620]" />
                          <span>
                            Coordinator: {ev.coordinatorName}
                            {ev.coordinatorContact ? ` (${ev.coordinatorContact})` : ''}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#D8C8A6] pt-3 text-[12px] font-semibold text-[#5C4B3B]">
              <span className="flex items-center gap-1 text-[#7A1620]">
                <ShieldCheck className="h-4 w-4" />
                Verified digital entry pass
              </span>
              <span>Kongunadu Arts &amp; Science College, Coimbatore</span>
            </div>
          </div>

          <div className="flex shrink-0 gap-3 print:hidden">
            <button
              type="button"
              onClick={handlePrint}
              className="ui-transition flex h-10 flex-1 items-center justify-center gap-2 rounded-[5px] border border-[#B9A378] bg-[#EAE0C5] text-[14px] font-semibold text-[#241914] hover:border-[#7A1620] cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>Print pass</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="ui-transition h-10 flex-1 rounded-[5px] border border-[#C9A24A] bg-[#7D1822] text-[14px] font-semibold text-[#FAF1DC] hover:bg-[#961D29] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
