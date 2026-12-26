import React from 'react';
import { Home, Trophy, Calendar, Camera, Phone, UserCheck } from 'lucide-react';

const DOCK_ITEMS = [
  { id: 'home', href: '#home', label: 'Home', Icon: Home },
  { id: 'events', href: '#events', label: 'Events', Icon: Trophy },
  { id: 'about', href: '#about', label: 'About', Icon: Calendar },
  { id: 'gallery', href: '#gallery', label: 'Gallery', Icon: Camera },
  { id: 'contact', href: '#contact', label: 'Contact', Icon: Phone },
];

const ACTIVE_STYLE = {
  background: 'linear-gradient(165deg, #8F1F29 0%, #581017 100%)',
  boxShadow: '0 4px 10px rgba(88,16,23,0.34), inset 0 1px 0 rgba(255,242,208,0.35)',
};

const REGISTER_IDLE_STYLE = {
  background: 'linear-gradient(165deg, #F6E2A6 0%, #DFBE67 100%)',
  boxShadow: 'inset 0 1px 0 rgba(255,250,234,0.75), 0 1px 2px rgba(74,48,18,0.18)',
};

export default function DesktopDock({ activePage = 'home', onRegisterClick }) {
  const isRegisterActive = activePage === 'register';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 hidden justify-center px-4 md:flex print:hidden">
      <nav
        aria-label="Desktop dock navigation"
        style={{
          background: 'linear-gradient(180deg, #FFFDF7 0%, #F6EDE0 100%)',
          boxShadow:
            '0 12px 32px rgba(8,4,6,0.34), 0 2px 0 #A27E35, inset 0 1px 0 #FFFFFF, inset 0 0 0 3px #FAF2E4, inset 0 0 0 4px rgba(201,162,74,0.28)',
        }}
        className="pointer-events-auto relative flex h-[60px] items-center gap-1.5 rounded-full border-[1.5px] border-[#C9A24A] px-4"
      >
        {/* Subtle left & right brass diamond accents matching MobileDock */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-2 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rotate-45 bg-[#C9A24A]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rotate-45 bg-[#C9A24A]"
        />

        {DOCK_ITEMS.map(({ id, href, label, Icon }) => {
          const isActive = activePage === id;
          return (
            <a
              key={id}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              style={isActive ? ACTIVE_STYLE : undefined}
              className={`ui-transition relative inline-flex h-[42px] items-center gap-2 rounded-full border px-4 text-[13.5px] outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24A] ${
                isActive
                  ? 'border-[#C9A24A] font-semibold text-[#FAF1DC]'
                  : 'border-transparent font-medium text-[#463022] hover:-translate-y-0.5 hover:bg-[#EFE4CF] hover:text-[#7A1620]'
              }`}
            >
              <Icon
                className="h-[17px] w-[17px] shrink-0"
                strokeWidth={isActive ? 2.15 : 1.8}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">{label}</span>
            </a>
          );
        })}

        <span
          aria-hidden="true"
          className="mx-1 h-6 w-px bg-[#C9A24A]/45"
        />

        <button
          type="button"
          onClick={onRegisterClick}
          aria-current={isRegisterActive ? 'page' : undefined}
          style={isRegisterActive ? ACTIVE_STYLE : REGISTER_IDLE_STYLE}
          className={`no-depth ui-transition relative inline-flex h-[42px] items-center gap-2 rounded-full border px-4.5 text-[13.5px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24A] cursor-pointer ${
            isRegisterActive
              ? 'border-[#C9A24A] text-[#FAF1DC]'
              : 'border-[#C9A24A] text-[#3B210B] hover:-translate-y-0.5'
          }`}
        >
          <UserCheck
            className="h-[17px] w-[17px] shrink-0"
            strokeWidth={isRegisterActive ? 2.15 : 2}
            aria-hidden="true"
          />
          <span className="whitespace-nowrap">Register</span>
        </button>
      </nav>
    </div>
  );
}
