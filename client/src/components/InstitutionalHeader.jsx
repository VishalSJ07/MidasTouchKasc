import React from 'react';
import { motion } from 'framer-motion';

export default function InstitutionalHeader() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="border-b border-[#D8C6A0] bg-[#F6EEDB] text-[#1E2554]"
    >
      <div className="site-container flex items-center justify-between gap-3 py-3.5 sm:gap-6 sm:py-4 lg:gap-8 lg:py-5">
        <motion.img
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          whileHover={{ scale: 1.05 }}
          src={`${import.meta.env.BASE_URL}assets/kasc-crest.png`}
          alt="Kongunadu Arts and Science College crest"
          width={112}
          height={112}
          className="h-16 w-16 shrink-0 object-contain mix-blend-multiply sm:h-24 sm:w-24 lg:h-28 lg:w-28"
        />

        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.12 }}
          className="min-w-0 flex-1 text-center leading-snug"
        >
          <p className="font-royal-serif text-[19px] font-bold tracking-tight text-[#1E2554] sm:text-[26px] md:text-[29px] lg:text-[32px] xl:text-[36px]">
            Kongunadu Arts and Science College{' '}
            <span className="font-semibold text-[#2E3192]">(Autonomous)</span>
          </p>
          <p className="mt-1 text-[12px] font-semibold text-[#2E3192] sm:text-[15px] lg:text-[17px]">
            NAAC A<sup>+</sup> Grade (4<sup>th</sup> Cycle) · College of Excellence (UGC)
          </p>
          <p className="mt-0.5 text-[12px] text-[#4C4A5E] sm:text-[14px] lg:text-[15px]">
            Coimbatore – 641 029, Tamil Nadu, India
          </p>
        </motion.div>

        <motion.img
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          whileHover={{ scale: 1.05 }}
          src={`${import.meta.env.BASE_URL}assets/kasc-53-emblem.png`}
          alt="53 years of educational excellence emblem"
          width={112}
          height={112}
          className="h-16 w-16 shrink-0 object-contain sm:h-24 sm:w-24 lg:h-28 lg:w-28"
        />
      </div>
    </motion.header>
  );
}
