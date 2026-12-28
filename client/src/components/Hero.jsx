import React, { useState } from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { pageHref } from '../utils/routes';

function ConclaveCrestShowcase() {
  const [flipCount, setFlipCount] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);

  const triggerCoinFlip = () => {
    if (!window.matchMedia?.('(max-width: 767px)').matches) return;
    if (isFlipping) return;
    setFlipCount((c) => c + 1);
    setIsFlipping(true);
  };

  const logoSrc = `${import.meta.env.BASE_URL}assets/midas-touch-logo.webp`;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex aspect-square w-full max-w-[235px] items-center justify-center select-none sm:max-w-[330px] lg:max-w-[430px]"
    >
      {/* Subtle Night-Sky Starlight Specks */}
      <motion.svg
        viewBox="0 0 460 460"
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 h-[calc(100%+48px)] w-[calc(100%+48px)]"
        style={{ willChange: 'opacity' }}
        animate={{ opacity: [0.45, 0.88, 0.45] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <g fill="#F5E6B8">
          <circle cx="48" cy="64" r="1.7" />
          <circle cx="96" cy="28" r="1.2" />
          <circle cx="394" cy="46" r="1.8" />
          <circle cx="430" cy="112" r="1.3" />
          <circle cx="422" cy="348" r="1.6" />
          <circle cx="366" cy="424" r="1.2" />
          <circle cx="52" cy="378" r="1.5" />
          <circle cx="26" cy="214" r="1.1" />
        </g>
      </motion.svg>

      {/* Luminous Warm-Gold Aura Halo */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.05, 1], opacity: [0.78, 1, 0.78] }}
        transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute inset-[-10%] rounded-full will-change-transform"
        style={{
          willChange: 'transform, opacity',
          backfaceVisibility: 'hidden',
          background:
            'radial-gradient(circle, rgba(244,210,118,0.42) 0%, rgba(201,162,74,0.22) 38%, rgba(14,22,48,0) 70%)',
        }}
      />

      {/* Delicate Revolving Filigree Ring */}
      <motion.svg
        viewBox="0 0 460 460"
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ duration: 110, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute inset-0 h-full w-full opacity-55 will-change-transform"
        style={{ backfaceVisibility: 'hidden' }}
      >
        <circle
          cx="230"
          cy="230"
          r="222"
          fill="none"
          stroke="#C9A24A"
          strokeWidth="1"
          strokeDasharray="3 8"
        />
        <circle
          cx="230"
          cy="230"
          r="212"
          fill="none"
          stroke="#E4C26B"
          strokeWidth="0.9"
          opacity="0.65"
        />
        <g fill="#E4C26B">
          <polygon points="230,3 234,8 230,13 226,8" />
          <polygon points="230,447 234,452 230,457 226,452" />
          <polygon points="3,230 8,226 13,230 8,234" />
          <polygon points="447,230 452,226 457,230 452,234" />
        </g>
      </motion.svg>

      {/* Interactive 3D Coin Medallion (mobile only < 768px; same official crest on both sides) */}
      <button
        type="button"
        onClick={triggerCoinFlip}
        aria-label="Flip Midas Touch medallion crest"
        className="no-depth mt-coin-scene relative z-10 h-[86%] w-[86%] rounded-full border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-[#E8C56E] cursor-pointer md:cursor-default md:pointer-events-none"
        style={{ WebkitTapHighlightColor: 'transparent', touchAction: 'manipulation' }}
      >
        <div
          key={flipCount}
          onAnimationEnd={() => setIsFlipping(false)}
          className={`mt-coin-body ${isFlipping ? 'is-flipping' : ''}`}
        >
          <span aria-hidden="true" className="mt-coin-edge mt-coin-edge-1" />
          <span aria-hidden="true" className="mt-coin-edge mt-coin-edge-2" />
          <span aria-hidden="true" className="mt-coin-edge mt-coin-edge-3" />

          {/* Front Side */}
          <img
            src={logoSrc}
            alt="Midas Touch official crest — PG Department of English, Kongunadu Arts and Science College, Coimbatore"
            width={640}
            height={640}
            decoding="async"
            fetchPriority="high"
            draggable={false}
            className="mt-coin-face mt-coin-front h-full w-full rounded-full object-contain drop-shadow-[0_18px_36px_rgba(4,7,18,0.72)]"
          />

          {/* Back Side (same official crest) */}
          <img
            src={logoSrc}
            alt=""
            aria-hidden="true"
            width={640}
            height={640}
            decoding="async"
            draggable={false}
            className="mt-coin-face mt-coin-back h-full w-full rounded-full object-contain drop-shadow-[0_18px_36px_rgba(4,7,18,0.72)]"
          />
        </div>
      </button>
    </motion.div>
  );
}

export default function Hero({ onRegisterClick }) {
  return (
    <section
      id="home"
      className="bg-royal-night relative overflow-hidden border-b-2 border-[#C9A24A]/65 py-8 sm:py-12 lg:py-14"
    >
      <div className="site-container grid grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left Column: Royal Blackletter Title & CTAs (below crest on mobile) */}
        <div className="order-2 text-center lg:order-1 lg:col-span-6 lg:text-left">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.04 }}
            className="mx-auto mb-4 inline-block border-b border-[#C9A24A]/60 pb-2 lg:mx-0 lg:mb-5 lg:border-b-0 lg:border-l-2 lg:border-[#C9A24A]/70 lg:pb-0 lg:pl-3.5"
          >
            <p className="font-engraved text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#E4C26B] sm:text-[12px]">
              PG Department of English
            </p>
            <p className="font-royal-serif text-[15px] font-semibold text-[#F5EEDB]/90 sm:text-[16px]">
              Official Conclave Crest
            </p>
          </motion.div>

          <h1 className="font-blackletter text-[46px] leading-[1.02] tracking-normal text-[#F4E3B4] sm:text-[66px] lg:text-[78px]">
            <motion.span
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="inline lg:block"
            >
              Midas{' '}
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16 }}
              className="inline text-[#E4C26B] lg:block"
            >
              Touch
            </motion.span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.32 }}
            className="font-royal-serif mx-auto mt-3.5 max-w-[500px] text-[17.5px] leading-[1.45] text-[#F5EEDB] sm:mt-5 sm:text-[21px] lg:mx-0"
          >
            A national level inter-collegiate conclave. Compete for the Rolling Championship Trophy.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.4 }}
            className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[14px] font-medium text-[#CBD2E4] sm:text-[15px] lg:justify-start lg:gap-x-6"
          >
            <span className="inline-flex items-center gap-1.5 sm:gap-2">
              <Calendar className="h-4 w-4 text-[#E4C26B]" aria-hidden="true" />
              <span>March 2027</span>
            </span>
            <span className="inline-flex items-center gap-1.5 sm:gap-2">
              <MapPin className="h-4 w-4 text-[#E4C26B]" aria-hidden="true" />
              <span>KASC Campus, Coimbatore</span>
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.48 }}
            className="mx-auto mt-6 grid max-w-sm grid-cols-2 items-center gap-3 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center sm:gap-3.5 lg:mx-0 lg:mt-7 lg:justify-start"
          >
            <motion.button
              type="button"
              onClick={onRegisterClick}
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="ui-transition inline-flex h-12 items-center justify-center rounded-[5px] border border-[#C9A24A] bg-[#7D1822] px-4 text-[14.5px] font-semibold text-[#FAF1DC] shadow-sm hover:bg-[#961D29] sm:h-11 sm:px-6 sm:text-[15px] cursor-pointer"
            >
              Register now
            </motion.button>

            <motion.a
              href={pageHref('events')}
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="btn-depth ui-transition inline-flex h-12 items-center justify-center rounded-[5px] border border-[#C9A24A] bg-[#F4EBDA] px-4 text-[14.5px] font-semibold text-[#4E1017] hover:bg-[#FFF9ED] sm:h-11 sm:px-6 sm:text-[15px]"
            >
              View events
            </motion.a>
          </motion.div>
        </div>

        {/* Right Column: Official Midas Touch Crest (above headline on mobile) */}
        <div className="order-1 flex justify-center lg:order-2 lg:col-span-6 lg:justify-end">
          <ConclaveCrestShowcase />
        </div>
      </div>
    </section>
  );
}
