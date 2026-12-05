import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Navbar({ onRegisterClick }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '#home', label: 'Home' },
    { href: '#events', label: 'Events' },
    { href: '#about', label: 'About' },
    { href: '#gallery', label: 'Gallery' },
    { href: '#contact', label: 'Contact' },
  ];

  return (
    <motion.nav
      aria-label="Primary"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay: 0.1 }}
      className="sticky top-0 z-40 border-b border-[#C9A24A]/65 bg-[#581219]/97 backdrop-blur-xs shadow-sm"
    >
      <div className="site-container flex h-[63px] items-center justify-between gap-4">
        {/* Brand */}
        <motion.a
          href="#home"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.98 }}
          className="ui-transition flex items-center gap-2.5 font-royal-serif text-[21px] font-bold tracking-wide text-[#E8C56E] hover:text-[#F6DF9C]"
        >
          <img
            src={`${import.meta.env.BASE_URL}assets/midas-touch-logo.png`}
            alt="Midas Touch logo"
            width={40}
            height={40}
            className="h-9 w-9 shrink-0 rounded-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] sm:h-10 sm:w-10"
          />
          <span>Midas Touch '27</span>
        </motion.a>

        {/* Desktop Links + Gold Register Button */}
        <div className="hidden items-center gap-8 md:flex">
          <div className="flex items-center gap-7">
            {navLinks.map((link) => (
              <motion.a
                key={link.href}
                href={link.href}
                whileHover={{ y: -1 }}
                className="ui-transition text-[15px] font-medium text-[#F5EEDB] hover:text-[#E8C56E]"
              >
                {link.label}
              </motion.a>
            ))}
          </div>

          <motion.button
            type="button"
            onClick={onRegisterClick}
            whileHover={{ scale: 1.04, y: -1 }}
            whileTap={{ scale: 0.96 }}
            className="ui-transition inline-flex h-10 items-center justify-center rounded-[5px] border border-[#F3D991]/50 bg-[#C9A24A] px-5 text-[14px] font-bold text-[#1C1108] hover:bg-[#DDB963] cursor-pointer"
          >
            Register
          </motion.button>
        </div>

        {/* Mobile Menu Button */}
        <motion.button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          whileTap={{ scale: 0.92 }}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="ui-transition inline-flex h-10 w-10 items-center justify-center rounded-[5px] border border-[#C9A24A]/50 bg-[#460D13] text-[#F5EEDB] hover:border-[#E8C56E] md:hidden cursor-pointer"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </motion.button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-[#C9A24A]/35 bg-[#4B0E14] px-4 md:hidden"
          >
            <div className="site-container flex flex-col gap-1 px-0 py-4">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="ui-transition rounded-[5px] px-3 py-2.5 text-[16px] font-medium text-[#F5EEDB] hover:bg-[#5F151C] hover:text-[#E8C56E]"
                >
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onRegisterClick();
                }}
                className="ui-transition mt-2 inline-flex h-11 w-full items-center justify-center rounded-[5px] border border-[#F3D991]/50 bg-[#C9A24A] px-5 text-[15px] font-bold text-[#1C1108] hover:bg-[#DDB963] cursor-pointer"
              >
                Register
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
