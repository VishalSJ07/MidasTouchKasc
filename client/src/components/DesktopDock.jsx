import React, { useEffect, useRef, useState } from 'react';
import { Home, Trophy, Calendar, Camera, Phone, UserCheck } from 'lucide-react';

const DOCK_ITEMS = [
  { id: 'home', href: '#home', label: 'Home', Icon: Home },
  { id: 'events', href: '#events', label: 'Events', Icon: Trophy },
  { id: 'about', href: '#about', label: 'About', Icon: Calendar },
  { id: 'gallery', href: '#gallery', label: 'Gallery', Icon: Camera },
  { id: 'contact', href: '#contact', label: 'Contact', Icon: Phone },
  { id: 'register', href: '#register', label: 'Register', Icon: UserCheck },
];

const LAST_INDEX = DOCK_ITEMS.length - 1;

const ACTIVE_CAPSULE_STYLE = {
  background: 'linear-gradient(165deg, #8F1F29 0%, #581017 100%)',
  boxShadow: '0 4px 10px rgba(88,16,23,0.34), inset 0 1px 0 rgba(255,242,208,0.35)',
};

const REGISTER_IDLE_STYLE = {
  background: 'linear-gradient(165deg, #F6E2A6 0%, #DFBE67 100%)',
  boxShadow: 'inset 0 1px 0 rgba(255,250,234,0.75), 0 1px 2px rgba(74,48,18,0.18)',
};

export default function DesktopDock({ activePage = 'home', onRegisterClick, onPreviewChange }) {
  const trackRef = useRef(null);
  const capsuleRef = useRef(null);
  const rafRef = useRef(null);
  const dragStateRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    moved: false,
    lastSlot: 0,
    lastIndex: -1,
  });
  const suppressClickRef = useRef(false);

  const [dragHighlightIndex, setDragHighlightIndex] = useState(null);

  const activeIndex = DOCK_ITEMS.findIndex((item) => item.id === activePage);
  const isDragging = dragHighlightIndex !== null;
  const highlightedIndex = isDragging ? dragHighlightIndex : activeIndex;
  const showCapsule = isDragging || activeIndex >= 0;

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const applyCapsuleTransform = (slot, dragging) => {
    const el = capsuleRef.current;
    if (!el) return;
    el.style.transition = dragging
      ? 'none'
      : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease';
    el.style.transform = `translate3d(${slot * 100}%, 0, 0) scale(${dragging ? 1.05 : 1})`;
  };

  const slotFromClientX = (clientX) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (!rect.width) return 0;
    const slotWidth = rect.width / DOCK_ITEMS.length;
    const raw = (clientX - rect.left) / slotWidth - 0.5;
    return Math.max(0, Math.min(LAST_INDEX, raw));
  };

  const navigateToItem = (item) => {
    if (!item || item.id === activePage) return;
    if (item.id === 'register') {
      if (onRegisterClick) onRegisterClick();
      return;
    }
    if (window.location.hash !== item.href) {
      window.location.hash = item.href;
    }
  };

  const handlePointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    suppressClickRef.current = false;
    const initialSlot = slotFromClientX(e.clientX);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      moved: false,
      lastSlot: initialSlot,
      lastIndex: Math.round(initialSlot),
    };
  };

  const handlePointerMove = (e) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const dx = Math.abs(e.clientX - drag.startX);
    if (!drag.moved) {
      if (dx < 6) return;
      drag.moved = true;
      suppressClickRef.current = true;
      try {
        trackRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors
      }
      setDragHighlightIndex(drag.lastIndex);
    }

    const nextSlot = slotFromClientX(e.clientX);
    const nextIndex = Math.max(0, Math.min(LAST_INDEX, Math.round(nextSlot)));
    drag.lastSlot = nextSlot;

    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        if (dragStateRef.current.active && dragStateRef.current.moved) {
          applyCapsuleTransform(dragStateRef.current.lastSlot, true);
        }
      });
    }

    if (nextIndex !== drag.lastIndex) {
      drag.lastIndex = nextIndex;
      setDragHighlightIndex(nextIndex);
      onPreviewChange?.(DOCK_ITEMS[nextIndex].id, false);
    }
  };

  const finishDrag = (e, shouldCommit) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const wasMoved = drag.moved;
    const targetIdx = Math.max(0, Math.min(LAST_INDEX, Math.round(drag.lastSlot)));
    const targetItem = DOCK_ITEMS[targetIdx];

    if (wasMoved) {
      try {
        trackRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors
      }
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }

    dragStateRef.current = {
      active: false,
      pointerId: null,
      startX: 0,
      moved: false,
      lastSlot: 0,
      lastIndex: -1,
    };

    if (wasMoved) {
      const willNavigate = shouldCommit && targetItem && targetItem.id !== activePage;
      applyCapsuleTransform(willNavigate ? targetIdx : Math.max(0, activeIndex), false);
      setDragHighlightIndex(null);
      if (willNavigate) {
        onPreviewChange?.(null, false);
        navigateToItem(targetItem);
      } else {
        onPreviewChange?.(null, true);
      }
    } else {
      setDragHighlightIndex(null);
    }
  };

  const handleItemClick = (e, isRegister) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
      return;
    }
    if (isRegister && onRegisterClick) {
      onRegisterClick();
    }
  };

  const restingSlot = activeIndex >= 0 ? activeIndex : 0;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 hidden justify-center px-4 md:flex print:hidden">
      <nav
        aria-label="Desktop dock navigation"
        style={{
          background: 'linear-gradient(180deg, #FFFDF7 0%, #F6EDE0 100%)',
          boxShadow:
            '0 12px 32px rgba(8,4,6,0.34), 0 2px 0 #A27E35, inset 0 1px 0 #FFFFFF, inset 0 0 0 3px #FAF2E4, inset 0 0 0 4px rgba(201,162,74,0.28)',
          WebkitTouchCallout: 'none',
          backfaceVisibility: 'hidden',
        }}
        className="pointer-events-auto relative flex h-[60px] w-full max-w-[680px] select-none items-center rounded-full border-[1.5px] border-[#C9A24A] px-4.5"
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

        {/* 6-slot horizontal track with shared sliding crimson enamel capsule */}
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishDrag(e, true)}
          onPointerCancel={(e) => finishDrag(e, false)}
          style={{ touchAction: 'none' }}
          className="relative grid h-[42px] w-full grid-cols-6 items-stretch"
        >
          {/* Thin brass divider before Register */}
          <span
            aria-hidden="true"
            style={{ left: `calc(${LAST_INDEX} * 100% / ${DOCK_ITEMS.length})` }}
            className="pointer-events-none absolute top-1/2 z-0 h-5 w-px -translate-y-1/2 bg-[#C9A24A]/45"
          />

          {/* Idle gold backing strictly aligned to slot 6 (Register) */}
          <span
            aria-hidden="true"
            style={{
              ...REGISTER_IDLE_STYLE,
              width: `calc(100% / ${DOCK_ITEMS.length})`,
            }}
            className="pointer-events-none absolute inset-y-0 right-0 z-0 rounded-full border border-[#C9A24A]"
          />

          {/* Sliding crimson enamel indicator (direct rAF GPU transform while dragging) */}
          {showCapsule && (
            <span
              ref={capsuleRef}
              aria-hidden="true"
              style={{
                ...ACTIVE_CAPSULE_STYLE,
                width: `calc(100% / ${DOCK_ITEMS.length})`,
                backfaceVisibility: 'hidden',
                transform: isDragging
                  ? `translate3d(${dragHighlightIndex * 100}%, 0, 0) scale(1.05)`
                  : `translate3d(${restingSlot * 100}%, 0, 0) scale(1)`,
                transition: isDragging
                  ? 'none'
                  : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
              }}
              className="pointer-events-none absolute inset-y-0 left-0 z-10 rounded-full border border-[#C9A24A] will-change-transform"
            />
          )}

          {DOCK_ITEMS.map(({ id, href, label, Icon }, index) => {
            const isRegister = id === 'register';
            const isHighlighted = index === highlightedIndex;
            const isCurrent = activePage === id;

            const content = (
              <>
                <Icon
                  className="h-[17px] w-[17px] shrink-0"
                  strokeWidth={isHighlighted ? 2.15 : isRegister ? 2 : 1.8}
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap">{label}</span>
              </>
            );

            const itemClasses = `no-depth relative z-20 inline-flex h-full w-full items-center justify-center gap-2 rounded-full text-[13.5px] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#C9A24A] ${
              isHighlighted
                ? 'font-semibold text-[#FAF1DC]'
                : isRegister
                  ? 'font-semibold text-[#3B210B]'
                  : 'font-medium text-[#463022] hover:text-[#7A1620]'
            }`;

            if (isRegister) {
              return (
                <button
                  key={id}
                  type="button"
                  onClick={(e) => handleItemClick(e, true)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`${itemClasses} cursor-pointer`}
                >
                  {content}
                </button>
              );
            }

            return (
              <a
                key={id}
                href={href}
                draggable={false}
                onClick={(e) => handleItemClick(e, false)}
                aria-current={isCurrent ? 'page' : undefined}
                className={itemClasses}
              >
                {content}
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
