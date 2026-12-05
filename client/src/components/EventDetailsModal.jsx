import React from 'react';
import { X, Calendar, Clock, MapPin, Users, Trophy, Phone, ArrowRight, User, ShieldCheck, IndianRupee } from 'lucide-react';
import { motion } from 'framer-motion';

export default function EventDetailsModal({ event, onClose, onRegister }) {
  if (!event) return null;

  const count = Number(event.registeredCount) || 0;
  const maxSeats = Number(event.maxSeats) || 50;
  const isFull = count >= maxSeats;
  const feeAmount =
    event.registrationFee !== undefined && event.registrationFee !== ''
      ? Math.max(0, Number(event.registrationFee) || 0)
      : 100;
  const feeLabel =
    feeAmount === 0
      ? 'Free entry'
      : event.feeType === 'flat'
      ? `₹${feeAmount} / team`
      : `₹${feeAmount} / member`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-[#080C1B]/80 backdrop-blur-xs"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ duration: 0.18 }}
        className="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col rounded-[8px] border border-[#C9A24A] bg-[#EFE3CA] p-1.5 text-[#241914] shadow-2xl"
      >
        <div className="relative min-h-0 flex-1 overflow-y-auto rounded-[6px] border border-[#B9A378] bg-[#F4EBDA] p-5 sm:p-7">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event rules"
            className="ui-transition absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-[5px] border border-[#B9A378] bg-[#EAE0C5] text-[#4C3D2E] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="mb-5 pr-8">
            <div className="mb-2 flex items-center gap-2">
              <span className="rounded-[4px] border border-[#7A1620]/30 bg-[#7A1620]/10 px-2.5 py-0.5 text-[12px] font-semibold text-[#7A1620]">
                Event 0{event.eventNumber}
              </span>
              <span className="text-[13px] font-semibold text-[#5C4B3B]">
                {event.category}
              </span>
            </div>
            <h2 className="font-blackletter text-[32px] leading-tight text-[#7A1620]">
              {event.name}
            </h2>
            {event.tagline && <p className="mt-1.5 text-[15px] text-[#5C4B3B]">{event.tagline}</p>}
          </div>

          {event.description && (
            <div className="mb-5 rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-4 text-[15px] leading-relaxed text-[#3C2B1E]">
              {event.description}
            </div>
          )}

          <div className="mb-6 grid grid-cols-2 gap-2.5 text-[13px] sm:grid-cols-4">
            <div className="rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-3">
              <div className="mb-1 flex items-center gap-1 text-[12px] text-[#5C4B3B]">
                <Calendar className="h-3.5 w-3.5 text-[#7A1620]" />
                <span>Date</span>
              </div>
              <div className="truncate font-semibold text-[#241914]">{event.date}</div>
            </div>
            <div className="rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-3">
              <div className="mb-1 flex items-center gap-1 text-[12px] text-[#5C4B3B]">
                <Clock className="h-3.5 w-3.5 text-[#7A1620]" />
                <span>Time</span>
              </div>
              <div className="truncate font-semibold text-[#241914]">{event.time}</div>
            </div>
            <div className="rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-3">
              <div className="mb-1 flex items-center gap-1 text-[12px] text-[#5C4B3B]">
                <MapPin className="h-3.5 w-3.5 text-[#7A1620]" />
                <span>Venue</span>
              </div>
              <div className="truncate font-semibold text-[#241914]">{event.venue}</div>
            </div>
            <div className="rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-3">
              <div className="mb-1 flex items-center gap-1 text-[12px] text-[#5C4B3B]">
                <Users className="h-3.5 w-3.5 text-[#7A1620]" />
                <span>Team size</span>
              </div>
              <div className="truncate font-semibold text-[#241914]">{event.teamType}</div>
            </div>
            {feeAmount > 0 && (
              <div className="col-span-2 rounded-[6px] border border-[#C9A24A]/60 bg-[#FAF4E6] p-3 sm:col-span-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1 text-[12px] font-semibold text-[#5C4B3B]">
                    <IndianRupee className="h-3.5 w-3.5 text-[#7A1620]" />
                    <span>Registration fee</span>
                  </span>
                  <span className="text-[14px] font-bold text-[#7A1620]">{feeLabel}</span>
                </div>
              </div>
            )}
          </div>

          <div className="mb-6">
            <h4 className="font-royal-serif mb-2.5 text-[18px] font-bold text-[#241914]">
              Rules and regulations
            </h4>
            <ul className="space-y-2 text-[14px] text-[#3C2B1E]">
              {event.rules && event.rules.length > 0 ? (
                event.rules.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rotate-45 bg-[#7A1620]" />
                    <span>{rule}</span>
                  </li>
                ))
              ) : (
                <li className="italic text-[#5C4B3B]">Standard conclave rules apply.</li>
              )}
            </ul>
          </div>

          <div className="mb-6 grid grid-cols-1 gap-3 border-t border-[#D4C39D] pt-5 sm:grid-cols-2">
            <div className="rounded-[6px] border border-[#C9A24A]/60 bg-[#FAF4E6] p-3.5">
              <div className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-[#7A1620]">
                <Trophy className="h-3.5 w-3.5 text-[#C9A24A]" />
                <span>Awards</span>
              </div>
              <div className="text-[14px] font-semibold text-[#241914]">
                {event.prizePool || 'Trophies & merit certificates'}
              </div>
            </div>

            <div className="rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-3.5">
              <div className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-[#7A1620]">
                <User className="h-3.5 w-3.5 text-[#7A1620]" />
                <span>Event coordinator</span>
              </div>
              <div className="text-[14px] font-semibold text-[#241914]">
                {event.coordinatorName || 'Faculty Coordinator'}
              </div>
              {event.coordinatorContact && (
                <div className="mt-0.5 flex items-center gap-1 text-[13px] text-[#5C4B3B]">
                  <Phone className="h-3 w-3 text-[#7A1620]" />
                  <span>{event.coordinatorContact}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#5C4B3B]">
              <ShieldCheck className="h-4 w-4 text-[#7A1620]" />
              <span>
                {isFull ? 'Seats full' : `${maxSeats - count} of ${maxSeats} seats available`}
              </span>
            </div>
            <button
              type="button"
              disabled={isFull}
              onClick={() => {
                onRegister(event.id);
                onClose();
              }}
              className="ui-transition inline-flex h-11 w-full items-center justify-center gap-2 rounded-[5px] border border-[#C9A24A] bg-[#7D1822] px-6 text-[14px] font-semibold text-[#FAF1DC] hover:bg-[#961D29] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto cursor-pointer"
            >
              <span>{isFull ? 'Competition full' : 'Select in registration'}</span>
              {!isFull && <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
