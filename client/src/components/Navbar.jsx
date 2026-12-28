import React from 'react';
import { Menu, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { pageHref } from '../utils/routes';

export default function Navbar({
  mobileMenuOpen = false,
  onToggleMobileMenu,
}) {
  return (
    <motion.nav
      aria-label="Primary"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay: 0.1 }}
      className="sticky top-0 z-40 border-b border-[#C9A24A]/65 bg-[#581219] shadow-sm"
    >
      <div className="site-container flex h-[63px] items-center justify-between md:justify-center md:gap-4">
        <span aria-hidden="true" className="hidden items-center gap-2.5 md:flex">
          <span className="h-px w-16 bg-[#C9A24A]/55 lg:w-28" />
          <span className="h-1.5 w-1.5 rotate-45 bg-[#E8C56E]" />
        </span>

        {/* Brand */}
        <motion.a
          href={pageHref('home')}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
          className="ui-transition flex flex-1 items-center whitespace-nowrap font-royal-serif text-[18px] font-bold tracking-wide text-[#E8C56E] hover:text-[#F6DF9C] sm:text-[21px] md:flex-none md:gap-2.5"
        >
          <span className="flex w-10 shrink-0 items-center justify-start md:w-auto">
            <img
              src={`${import.meta.env.BASE_URL}assets/midas-touch-logo.webp`}
              alt="Midas Touch logo"
              width={40}
              height={40}
              decoding="async"
              className="h-8.5 w-8.5 shrink-0 rounded-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] sm:h-10 sm:w-10"
            />
          </span>
          <span className="flex-1 text-center md:flex-none md:text-left">Midas Touch</span>
        </motion.a>

        <span aria-hidden="true" className="hidden items-center gap-2.5 md:flex">
          <span className="h-1.5 w-1.5 rotate-45 bg-[#E8C56E]" />
          <span className="h-px w-16 bg-[#C9A24A]/55 lg:w-28" />
        </span>

        {/* Mobile Menu Button — opens the side push drawer */}
        <motion.button
          type="button"
          onClick={onToggleMobileMenu}
          whileTap={{ scale: 0.92 }}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-side-navigation"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="ui-transition inline-flex h-10 w-10 items-center justify-center rounded-[5px] border border-[#C9A24A]/50 bg-[#460D13] text-[#F5EEDB] hover:border-[#E8C56E] md:hidden cursor-pointer"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </motion.button>
      </div>
    </motion.nav>
  );
}
