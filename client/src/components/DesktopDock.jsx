import React, { useRef, useState } from 'react';
import { Home, Trophy, Calendar, Camera, Phone, UserCheck } from 'lucide-react';

const DOCK_ITEMS = [
  {
    id: 'home',
    href: '#home',
    label: 'Home',
    Icon: Home,
    bg: 'linear-gradient(160deg, #8F1F29 0%, #581017 100%)',
    iconColor: '#F5E3B3',
  },
  {
    id: 'events',
    href: '#events',
    label: 'Events',
    Icon: Trophy,
    bg: 'linear-gradient(160deg, #C28A2A 0%, #7C510F 100%)',
    iconColor: '#FFF4D4',
  },
  {
    id: 'about',
    href: '#about',
    label: 'About',
    Icon: Calendar,
    bg: 'linear-gradient(160deg, #273D76 0%, #132042 100%)',
    iconColor: '#F0CF77',
  },
  {
    id: 'gallery',
    href: '#gallery',
    label: 'Gallery',
    Icon: Camera,
    bg: 'linear-gradient(160deg, #752440 0%, #411122 100%)',
    iconColor: '#F5E3B3',
  },
  {
    id: 'contact',
    href: '#contact',
    label: 'Contact',
    Icon: Phone,
    bg: 'linear-gradient(160deg, #84522E 0%, #4C2C15 100%)',
    iconColor: '#F5E3B3',
  },
];

const REGISTER_ITEM = {
  id: 'register',
  href: '#register',
  label: 'Register',
  Icon: UserCheck,
  bg: 'linear-gradient(160deg, #F6DA86 0%, #D4A43C 55%, #A97A1D 100%)',
  iconColor: '#211307',
  isPrimary: true,
};

const BASE_SIZE = 46;
const MAX_SIZE = 70;
const INFLUENCE_RADIUS = 130;

function computeSize(mouseX, centerX) {
  const dist = Math.abs(mouseX - centerX);
  if (dist >= INFLUENCE_RADIUS) return BASE_SIZE;
  const t = Math.cos((dist / INFLUENCE_RADIUS) * (Math.PI / 2));
  return BASE_SIZE + (MAX_SIZE - BASE_SIZE) * t * t;
}

function DockDivider() {
  return (
    <div
      aria-hidden="true"
      className="mx-1 mb-2.5 flex flex-col items-center justify-center gap-1 self-center"
    >
      <span className="h-3 w-px bg-[#C9A24A]/50" />
      <span className="h-1.5 w-1.5 rotate-45 bg-[#E8C56E]" />
      <span className="h-3 w-px bg-[#C9A24A]/50" />
    </div>
  );
}

export default function DesktopDock({ activePage = 'home', onRegisterClick }) {
  const [sizes, setSizes] = useState({});
  const [isTracking, setIsTracking] = useState(false);
  const [hoveredId, setHoveredId] = useState(null);
  const itemRefs = useRef({});

  const handleMouseMove = (e) => {
    const mx = e.clientX;
    const next = {};
    for (const key of Object.keys(itemRefs.current)) {
      const el = itemRefs.current[key];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      next[key] = computeSize(mx, rect.left + rect.width / 2);
    }
    setIsTracking(true);
    setSizes(next);
  };

  const handleMouseLeave = () => {
    setIsTracking(false);
    setSizes({});
    setHoveredId(null);
  };

  const renderTile = ({ id, href, label, Icon, bg, iconColor, isPrimary = false }) => {
    const isActive = activePage === id;
    const size = sizes[id] ?? BASE_SIZE;
    const iconSize = Math.round(size * 0.43);
    const showTooltip = hoveredId === id;

    const tileStyle = {
      width: `${size}px`,
      height: `${size}px`,
      background: bg,
      color: iconColor,
      boxShadow: isActive
        ? '0 0 0 2px #F4D160, 0 8px 20px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,244,210,0.48)'
        : isPrimary
        ? '0 6px 16px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,250,230,0.7), inset 0 -2px 0 rgba(102,68,12,0.45)'
        : '0 6px 14px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,240,200,0.32), inset 0 -2px 0 rgba(0,0,0,0.35)',
      transition: isTracking
        ? 'width 0.08s ease-out, height 0.08s ease-out, box-shadow 0.18s ease, border-color 0.18s ease'
        : 'width 0.24s cubic-bezier(0.22, 1, 0.36, 1), height 0.24s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease, border-color 0.18s ease',
    };

    const innerContent = (
      <>
        {/* Ornate Tooltip Label */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[7px] border border-[#C9A24A] bg-[#1E110B] px-3 py-1 font-royal-serif text-[13.5px] font-bold tracking-wide text-[#F5E3B3] shadow-[0_8px_18px_rgba(0,0,0,0.45)] transition-all duration-150 ${
            showTooltip
              ? 'opacity-100 -translate-y-0.5'
              : 'opacity-0 translate-y-1 group-focus-visible:opacity-100'
          }`}
        >
          {label}
          <span
            className="absolute -bottom-[5px] left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-r border-b border-[#C9A24A] bg-[#1E110B]"
          />
        </span>

        {/* Sculpted Enamel Tile */}
        <span
          style={tileStyle}
          className={`relative flex items-center justify-center rounded-[14px] border ${
            isActive
              ? 'border-[#FAF1DC]'
              : isPrimary
              ? 'border-[#FBE7AA]'
              : 'border-[#C9A24A]/55'
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[3px] rounded-[10px] border border-[#F5E3B3]/20"
          />
          <Icon
            style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
            strokeWidth={isPrimary ? 2.1 : 1.85}
            aria-hidden="true"
          />
        </span>

        {/* Heraldic Diamond Active Indicator */}
        <span
          aria-hidden="true"
          className={`mt-1.5 h-1.5 w-1.5 rotate-45 transition-all duration-200 ${
            isActive
              ? 'scale-100 bg-[#F4D160] opacity-100 shadow-[0_0_6px_rgba(244,209,96,0.75)]'
              : 'scale-50 bg-transparent opacity-0'
          }`}
        />
      </>
    );

    if (isPrimary) {
      return (
        <button
          key={id}
          ref={(node) => {
            itemRefs.current[id] = node;
          }}
          type="button"
          aria-label={label}
          aria-current={isActive ? 'page' : undefined}
          onClick={onRegisterClick}
          onMouseEnter={() => setHoveredId(id)}
          onFocus={() => setHoveredId(id)}
          onBlur={() => setHoveredId(null)}
          className="group relative flex flex-col items-center justify-end rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-[#E8C56E] cursor-pointer"
        >
          {innerContent}
        </button>
      );
    }

    return (
      <a
        key={id}
        ref={(node) => {
          itemRefs.current[id] = node;
        }}
        href={href}
        aria-label={label}
        aria-current={isActive ? 'page' : undefined}
        onMouseEnter={() => setHoveredId(id)}
        onFocus={() => setHoveredId(id)}
        onBlur={() => setHoveredId(null)}
        className="group relative flex flex-col items-center justify-end rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-[#E8C56E]"
      >
        {innerContent}
      </a>
    );
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 hidden justify-center md:flex print:hidden">
      <div className="pointer-events-auto relative flex items-center">
        {/* Left Brass Finial */}
        <span
          aria-hidden="true"
          className="-mr-1.5 z-10 h-3 w-3 rotate-45 border border-[#7E5D28] bg-[#E8C56E] shadow-sm"
        />

        <nav
          aria-label="Desktop dock navigation"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          style={{
            background: 'linear-gradient(180deg, #64151D 0%, #440B11 60%, #2C060B 100%)',
            boxShadow:
              '0 18px 42px rgba(6,3,5,0.58), 0 3px 0 #240508, inset 0 1px 0 rgba(244,210,118,0.45), inset 0 0 0 3px #3A080D, inset 0 0 0 4px rgba(201,162,74,0.34)',
          }}
          className="relative flex items-end gap-2.5 rounded-[24px] border-[1.5px] border-[#C9A24A] px-4 pt-3 pb-1.5"
        >
          {/* Inlaid Bottom Brass Shelf Line */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 bottom-[5px] h-px bg-[#C9A24A]/35"
          />

          {/* Official Crest Medallion (Home) */}
          <a
            href="#home"
            aria-label="Midas Touch '27 Home"
            onMouseEnter={() => setHoveredId('crest')}
            onMouseLeave={() => setHoveredId(null)}
            className="group relative mb-2.5 flex flex-col items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#E8C56E]"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[7px] border border-[#C9A24A] bg-[#1E110B] px-3 py-1 font-royal-serif text-[13.5px] font-bold tracking-wide text-[#F5E3B3] shadow-[0_8px_18px_rgba(0,0,0,0.45)] transition-all duration-150 ${
                hoveredId === 'crest' ? 'opacity-100 -translate-y-0.5' : 'opacity-0 translate-y-1'
              }`}
            >
              Midas Touch &apos;27
              <span className="absolute -bottom-[5px] left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-r border-b border-[#C9A24A] bg-[#1E110B]" />
            </span>
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E8C56E]/75 bg-[#2A060A] p-0.5 shadow-[0_4px_12px_rgba(0,0,0,0.45)] transition-transform duration-200 group-hover:scale-105">
              <img
                src={`${import.meta.env.BASE_URL}assets/midas-touch-logo.webp`}
                alt=""
                width={40}
                height={40}
                decoding="async"
                className="h-10 w-10 rounded-full object-contain"
              />
            </span>
          </a>

          <DockDivider />

          {DOCK_ITEMS.map((item) => renderTile(item))}

          <DockDivider />

          {renderTile(REGISTER_ITEM)}
        </nav>

        {/* Right Brass Finial */}
        <span
          aria-hidden="true"
          className="-ml-1.5 z-10 h-3 w-3 rotate-45 border border-[#7E5D28] bg-[#E8C56E] shadow-sm"
        />
      </div>
    </div>
  );
}
