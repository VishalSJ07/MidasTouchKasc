import React from 'react';
import { pageHref } from '../utils/routes';
import { motion } from 'framer-motion';

export default function Footer({ topColor = '#E8DAC0' }) {
  return (
    <footer className="relative bg-[#101422] text-[#CBD2E4]">
      {/* Castle Battlement Crenellations Stepping Up into Preceding Section */}
      <div
        aria-hidden="true"
        className="h-5 w-full"
        style={{
          backgroundColor: topColor,
          backgroundImage:
            'repeating-linear-gradient(90deg, #101422 0 42px, transparent 42px 84px)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
        className="site-container py-10 pb-28 sm:py-12 sm:pb-28 md:pb-32"
      >
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-10">
          {/* College Identity */}
          <div className="flex items-start gap-3.5 md:col-span-5">
            <div className="flex shrink-0 items-center gap-2">
              <div className="rounded-full border border-[#C9A24A]/70 bg-[#FAF7F0] p-1">
                <img
                  src={`${import.meta.env.BASE_URL}assets/kasc-crest.webp`}
                  alt="Kongunadu Arts and Science College crest"
                  width={52}
                  height={52}
                  loading="lazy"
                  decoding="async"
                  className="h-12 w-12 object-contain mix-blend-multiply"
                />
              </div>
              <img
                src={`${import.meta.env.BASE_URL}assets/midas-touch-logo.webp`}
                alt="Midas Touch logo"
                width={56}
                height={56}
                loading="lazy"
                decoding="async"
                className="h-13 w-13 shrink-0 rounded-full object-contain"
              />
            </div>
            <div>
              <p className="font-royal-serif text-[19px] font-bold leading-snug text-[#F5EEDB]">
                Kongunadu Arts and Science College
              </p>
              <p className="mt-1 text-[14px] text-[#A9B0C3]">
                (Autonomous), Coimbatore
              </p>
              <p className="mt-2 text-[14px] text-[#E4C26B]">
                Midas Touch
              </p>
            </div>
          </div>

          {/* Quick Links (2-column compact layout matching reference) */}
          <nav aria-label="Footer navigation" className="md:col-span-3">
            <p className="font-royal-serif text-[17px] font-bold text-[#F5EEDB]">
              Quick links
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-[14px]">
              <li>
                <a href={pageHref('home')} className="ui-transition hover:text-[#E4C26B]">
                  Home
                </a>
              </li>
              <li>
                <a href={pageHref('register')} className="ui-transition hover:text-[#E4C26B]">
                  Register
                </a>
              </li>
              <li>
                <a href={pageHref('events')} className="ui-transition hover:text-[#E4C26B]">
                  Events
                </a>
              </li>
              <li>
                <a href={pageHref('contact')} className="ui-transition hover:text-[#E4C26B]">
                  Contact
                </a>
              </li>
              <li>
                <a href={pageHref('about')} className="ui-transition hover:text-[#E4C26B]">
                  About
                </a>
              </li>
              <li>
                <a href={pageHref('gallery')} className="ui-transition hover:text-[#E4C26B]">
                  Gallery
                </a>
              </li>
            </ul>
          </nav>

          {/* Address */}
          <div className="md:col-span-4">
            <p className="font-royal-serif text-[17px] font-bold text-[#F5EEDB]">
              Address
            </p>
            <address className="mt-3 space-y-1.5 text-[14px] not-italic text-[#CBD2E4]">
              <p>G.N. Mills Post, Coimbatore – 641 029</p>
              <p>Tamil Nadu, India</p>
              <p>
                <a
                  href="mailto:info@kongunaducollege.ac.in"
                  className="ui-transition text-[#E4C26B] hover:underline"
                >
                  info@kongunaducollege.ac.in
                </a>
              </p>
            </address>
          </div>
        </div>

        <div className="mt-8 border-t border-[#232B45] pt-5 text-center text-[12.5px] text-[#8E96AD] sm:mt-10 sm:pt-6 sm:text-[13px]">
          © 2027 Kongunadu Arts and Science College (Autonomous). All rights reserved.
        </div>
      </motion.div>
    </footer>
  );
}
