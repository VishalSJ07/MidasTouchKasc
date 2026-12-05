import React from 'react';
import { Calendar, MapPin, Users, ArrowRight, IndianRupee } from 'lucide-react';
import { motion } from 'framer-motion';

export default function EventCard({ event, index = 0, onShowDetails }) {
  const maxSeats = Number(event.maxSeats) || 50;
  const count = Number(event.registeredCount) || 0;
  const available = Math.max(0, maxSeats - count);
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
    <motion.article
      layout
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.38, delay: Math.min(index * 0.06, 0.3), ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -5, transition: { duration: 0.2 } }}
      className="flex h-full flex-col justify-between rounded-[8px] border border-[#B9A378] bg-[#F4EBDA] p-1.5 shadow-xs hover:shadow-md"
    >
      <div className="flex h-full flex-col justify-between rounded-[6px] border border-[#D4C39D] p-5">
        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="rounded-[4px] border border-[#7A1620]/25 bg-[#7A1620]/10 px-2.5 py-0.5 text-[12px] font-semibold text-[#7A1620]">
              {event.category || 'General'}
            </span>
            <span
              className={`text-[12px] font-semibold ${
                isFull ? 'text-[#7A1620]' : 'text-[#4C4033]'
              }`}
            >
              {isFull ? 'Full' : `${available} seats left`}
            </span>
          </div>

          <h3 className="font-royal-serif text-[22px] font-bold leading-snug text-[#241914]">
            {event.name}
          </h3>

          <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-[#5C4B3B]">
            {event.tagline || event.description || 'Inter-collegiate competitive event.'}
          </p>

          <div className="mt-4 space-y-1.5 border-t border-[#D8C8A6] pt-3 text-[14px] text-[#4C4033]">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 shrink-0 text-[#7A1620]" aria-hidden="true" />
              <span>{event.teamType || 'Individual'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-[#7A1620]" aria-hidden="true" />
              <span>
                {event.date || 'March 2027'}
                {event.time ? ` · ${event.time}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-[#7A1620]" aria-hidden="true" />
              <span className="truncate">{event.venue || 'KASC Campus'}</span>
            </div>
            {feeAmount > 0 && (
              <div className="flex items-center gap-2 font-semibold text-[#7A1620]">
                <IndianRupee className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{feeLabel}</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 pt-2">
          <motion.button
            type="button"
            onClick={() => onShowDetails(event)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="ui-transition inline-flex h-10 w-full items-center justify-center gap-2 rounded-[5px] border border-[#C9A24A] bg-[#7D1822] px-4 text-[14px] font-semibold text-[#FAF1DC] hover:bg-[#961D29] cursor-pointer"
          >
            <span>View rules</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
