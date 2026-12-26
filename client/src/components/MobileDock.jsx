import React from 'react';
import { Home, Trophy, Calendar, Camera, Phone, UserCheck } from 'lucide-react';

const MOBILE_ITEMS = [
  { id: 'home', href: '#home', label: 'Home', Icon: Home },
  { id: 'events', href: '#events', label: 'Events', Icon: Trophy },
  { id: 'about', href: '#about', label: 'About', Icon: Calendar },
  { id: 'gallery', href: '#gallery', label: 'Gallery', Icon: Camera },
  { id: 'contact', href: '#contact', label: 'Contact', Icon: Phone },
];

export default function MobileDock({ activePage = 'home', onRegisterClick }) {
  const isRegisterActive = activePage === 'register';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-2.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:hidden print:hidden">
      <nav
        aria-label="Mobile dock navigation"
        style={{
          background: 'linear-gradient(180deg, #FFFDF7 0%, #F6EDE0 100%)',
          boxShadow:
            '0 12px 30px rgba(8,4,6,0.38), 0 2px 0 #A27E35, inset 0 1px 0 #FFFFFF, inset 0 0 0 3px #FAF2E4, inset 0 0 0 4px rgba(201,162,74,0.3)',
        }}
        className="pointer-events-auto relative flex h-[64px] w-full max-w-[400px] items-center justify-between gap-0.5 rounded-full border-[1.5px] border-[#C9A24A] px-2.5"
      >
        {/* Subtle left & right brass diamond accents */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rotate-45 bg-[#C9A24A]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rotate-45 bg-[#C9A24A]"
        />

        {MOBILE_ITEMS.map(({ id, href, label, Icon }) => {
          const isActive = activePage === id;
          return (
            <a
              key={id}
              href={href}
              aria-label={label}
              aria-current={isActive ? 'page' : undefined}
              style={
                isActive
                  ? {
                      background: 'linear-gradient(165deg, #8F1F29 0%, #581017 100%)',
                      boxShadow:
                        '0 4px 10px rgba(88,16,23,0.34), inset 0 1px 0 rgba(255,242,208,0.35)',
                    }
                  : undefined
              }
              className={`ui-transition relative flex h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full border outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24A] ${
                isActive
                  ? 'border-[#C9A24A] text-[#FAF1DC]'
                  : 'border-transparent text-[#463022] active:scale-95 hover:bg-[#EFE4CF] hover:text-[#7A1620]'
              }`}
            >
              <Icon
                className="h-[18px] w-[18px] shrink-0"
                strokeWidth={isActive ? 2.15 : 1.75}
                aria-hidden="true"
              />
              <span
                className={`font-engraved whitespace-nowrap text-[8.5px] leading-none ${
                  isActive ? 'font-bold text-[#F5E3B3]' : 'font-semibold text-[#5C4434]'
                }`}
              >
                {label}
              </span>
            </a>
          );
        })}

        <button
          type="button"
          onClick={onRegisterClick}
          aria-label="Register"
          aria-current={isRegisterActive ? 'page' : undefined}
          style={
            isRegisterActive
              ? {
                  background: 'linear-gradient(165deg, #8F1F29 0%, #581017 100%)',
                  boxShadow:
                    '0 4px 10px rgba(88,16,23,0.34), inset 0 1px 0 rgba(255,242,208,0.35)',
                }
              : {
                  background: 'linear-gradient(165deg, #F6E2A6 0%, #DFBE67 100%)',
                  boxShadow:
                    'inset 0 1px 0 rgba(255,250,234,0.75), 0 1px 2px rgba(74,48,18,0.18)',
                }
          }
          className={`no-depth ui-transition relative flex h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full border outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24A] cursor-pointer ${
            isRegisterActive
              ? 'border-[#C9A24A] text-[#FAF1DC]'
              : 'border-[#C9A24A] text-[#3B210B] active:scale-95'
          }`}
        >
          <UserCheck
            className="h-[18px] w-[18px] shrink-0"
            strokeWidth={isRegisterActive ? 2.15 : 1.95}
            aria-hidden="true"
          />
          <span
            className={`font-engraved whitespace-nowrap text-[8.5px] leading-none font-bold ${
              isRegisterActive ? 'text-[#F5E3B3]' : 'text-[#3B210B]'
            }`}
          >
            Register
          </span>
        </button>
      </nav>
    </div>
  );
}
