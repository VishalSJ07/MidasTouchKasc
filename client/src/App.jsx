import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import InstitutionalHeader from './components/InstitutionalHeader';
import Navbar from './components/Navbar';
import DesktopDock from './components/DesktopDock';
import MobileDock from './components/MobileDock';
import Hero from './components/Hero';
import EventCard from './components/EventCard';
import EventDetailsModal from './components/EventDetailsModal';
import GallerySection from './components/GallerySection';
import RegistrationForm from './components/RegistrationForm';
import DelegatePassModal from './components/DelegatePassModal';
import AdminDashboard from './components/AdminDashboard';
import Footer from './components/Footer';
import {
  VALID_PAGES,
  getBasePath,
  pageHref,
  routeFromPathname,
  parseCurrentRoute,
  pushRoute,
} from './utils/routes';
import {
  Settings,
  Scale,
  Feather,
  KeyRound,
  ExternalLink,
  ArrowRight,
  Trophy,
  Calendar,
  Camera,
  Phone,
  Home,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';

const PAGE_TITLES = {
  home: "Midas Touch — National Inter-Collegiate Conclave | Kongunadu Arts and Science College",
  events: "Events — Midas Touch",
  about: "About & Schedule — Midas Touch",
  gallery: "Gallery — Midas Touch",
  contact: "Contact — Midas Touch",
  register: "Register — Midas Touch",
  admin: "Admin — Midas Touch",
};

function parseRoute() {
  return parseCurrentRoute();
}

const FALLBACK_EVENTS = [
  {
    id: 'event-1796448362714',
    eventNumber: 1,
    name: 'CURTAIN CALL',
    category: 'DRAMA',
    tagline: '',
    description: '',
    date: 'March 2027',
    time: '10:00 AM',
    venue: 'KASC Campus, Coimbatore',
    teamType: '8',
    maxSeats: 50,
    registeredCount: 0,
    availableSeats: 50,
    prizePool: 'Trophies + Merit Certificates',
    rules: [],
    coordinatorName: '',
    coordinatorContact: '',
  },
];

function GoldDiamondDivider({ light = false }) {
  return (
    <div className="mx-auto mt-3 flex items-center justify-center gap-3" aria-hidden="true">
      <span className={`h-px w-20 sm:w-28 ${light ? 'bg-[#C9A24A]/65' : 'bg-[#B48A3B]/65'}`} />
      <span className="h-2 w-2 rotate-45 bg-[#C9A24A]" />
      <span className={`h-px w-20 sm:w-28 ${light ? 'bg-[#C9A24A]/65' : 'bg-[#B48A3B]/65'}`} />
    </div>
  );
}

function RomanSeal({ numeral }) {
  return (
    <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
      <svg viewBox="0 0 72 72" aria-hidden="true" className="h-16 w-16 drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]">
        <defs>
          <radialGradient id={`seal-${numeral}`} cx="38%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#A6222D" />
            <stop offset="72%" stopColor="#75131D" />
            <stop offset="100%" stopColor="#4A0A10" />
          </radialGradient>
        </defs>
        <path
          d="M36 3 L42 7 L49 5 L52 11 L59 12 L60 19 L66 23 L64 30 L69 36 L64 42 L66 49 L60 53 L59 60 L52 61 L49 67 L42 65 L36 69 L30 65 L23 67 L20 61 L13 60 L12 53 L6 49 L8 42 L3 36 L8 30 L6 23 L12 19 L13 12 L20 11 L23 5 L30 7 Z"
          fill={`url(#seal-${numeral})`}
          stroke="#46090F"
          strokeWidth="1.2"
        />
        <circle cx="36" cy="36" r="22" fill="none" stroke="#D5AE58" strokeWidth="1.2" opacity="0.85" />
      </svg>
      <span className="font-royal-serif absolute text-[22px] font-bold text-[#F5E3B3]">
        {numeral}
      </span>
    </div>
  );
}

const MOBILE_DRAWER_ITEMS = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'events', label: 'Events', Icon: Trophy },
  { id: 'about', label: 'About', Icon: Calendar },
  { id: 'gallery', label: 'Gallery', Icon: Camera },
  { id: 'contact', label: 'Contact', Icon: Phone },
  { id: 'register', label: 'Register', Icon: UserCheck },
];

const MOBILE_DRAWER_LAST_INDEX = MOBILE_DRAWER_ITEMS.length - 1;

const DRAWER_CAPSULE_STYLE = {
  background: 'linear-gradient(165deg, #4A0D14 0%, #2B060B 100%)',
  boxShadow:
    '0 6px 14px rgba(10, 2, 4, 0.42), inset 0 1px 0 rgba(244, 209, 96, 0.3)',
};

const DRAWER_REGISTER_IDLE_STYLE = {
  background: 'linear-gradient(165deg, #F6E2A6 0%, #DFBE67 100%)',
  boxShadow:
    'inset 0 1px 0 rgba(255, 250, 234, 0.72), 0 2px 6px rgba(20, 6, 8, 0.25)',
};

export default function App() {
  const [currentView, setCurrentView] = useState(parseRoute);
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeDetailsEvent, setActiveDetailsEvent] = useState(null);
  const [preselectedEventId, setPreselectedEventId] = useState(null);
  const [newPassData, setNewPassData] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileMenuLocked, setMobileMenuLocked] = useState(false);
  const [savedScrollY, setSavedScrollY] = useState(0);
  const [drawerDragHighlightIndex, setDrawerDragHighlightIndex] = useState(null);
  const [previewPage, setPreviewPage] = useState(null);
  const [deckState, setDeckState] = useState(null);
  // deckState = { phase: 'dragging' | 'settling', baseIdx, startIdx, targetIdx, savedScrollY }
  const [mobileSlideDir, setMobileSlideDir] = useState(null);
  const savedScrollRef = useRef(0);
  const dockScrollSavedRef = useRef(null);
  const deckSlotRef = useRef(0);
  const deckStateRef = useRef(null);
  const deckCardRefs = useRef({});
  const deckSettleTimerRef = useRef(null);
  const closeTimerRef = useRef(null);
  const drawerTrackRef = useRef(null);
  const drawerCapsuleRef = useRef(null);
  const drawerRafRef = useRef(null);
  const drawerClickResetRef = useRef(null);
  const drawerDragCleanupRef = useRef(null);
  const drawerDragRef = useRef({
    active: false,
    pointerId: null,
    startY: 0,
    rectTop: 0,
    rectHeight: 0,
    moved: false,
    lastSlot: 0,
    lastIndex: -1,
  });
  const drawerSuppressClickRef = useRef(false);

  const openMobileMenu = useCallback(() => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    const y = window.scrollY || 0;
    savedScrollRef.current = y;
    setSavedScrollY(y);
    setMobileMenuLocked(true);
    window.requestAnimationFrame(() => {
      setMobileMenuOpen(true);
    });
  }, []);

  const closeMobileMenu = useCallback((resetScroll = false) => {
    if (drawerRafRef.current !== null) {
      window.cancelAnimationFrame(drawerRafRef.current);
      drawerRafRef.current = null;
    }
    drawerDragRef.current = {
      active: false,
      pointerId: null,
      startY: 0,
      rectTop: 0,
      rectHeight: 0,
      moved: false,
      lastSlot: 0,
      lastIndex: -1,
    };
    setDrawerDragHighlightIndex(null);
    setPreviewPage(null);
    if (resetScroll) {
      savedScrollRef.current = 0;
      setSavedScrollY(0);
    }
    setMobileMenuOpen(false);
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setMobileMenuLocked(false);
      closeTimerRef.current = null;
      window.scrollTo({ top: resetScroll ? 0 : savedScrollRef.current, behavior: 'auto' });
    }, 275);
  }, []);

  const handleDockPreviewChange = useCallback(
    (pageId, restoreScroll = true) => {
      if (!pageId) {
        setPreviewPage(null);
        if (restoreScroll && dockScrollSavedRef.current !== null) {
          window.scrollTo({ top: dockScrollSavedRef.current, behavior: 'auto' });
        }
        dockScrollSavedRef.current = null;
        return;
      }
      if (dockScrollSavedRef.current === null) {
        dockScrollSavedRef.current = window.scrollY || 0;
      }
      setPreviewPage(pageId);
      if (pageId !== currentView) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      } else if (dockScrollSavedRef.current !== null) {
        window.scrollTo({ top: dockScrollSavedRef.current, behavior: 'auto' });
      }
    },
    [currentView]
  );

  const toggleMobileMenu = useCallback(() => {
    if (mobileMenuOpen) closeMobileMenu(false);
    else openMobileMenu();
  }, [mobileMenuOpen, openMobileMenu, closeMobileMenu]);

  useEffect(() => {
    deckStateRef.current = deckState;
  }, [deckState]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      if (drawerRafRef.current !== null) window.cancelAnimationFrame(drawerRafRef.current);
      if (drawerClickResetRef.current) window.clearTimeout(drawerClickResetRef.current);
      if (deckSettleTimerRef.current) window.clearTimeout(deckSettleTimerRef.current);
      drawerDragCleanupRef.current?.();
    };
  }, []);

  const applyDeckCardTransforms = useCallback((slot, settlingTarget) => {
    const refs = deckCardRefs.current;
    Object.keys(refs).forEach((key) => {
      const el = refs[key];
      if (!el) return;
      const idx = Number(key);
      if (settlingTarget === null) {
        const delta = idx - slot;
        el.style.transition = 'none';
        el.style.transform = `translate3d(${delta * 100}%, 0, 0)`;
      } else {
        const delta = idx - settlingTarget;
        el.style.transition = 'transform 210ms cubic-bezier(0.2, 0.9, 0.25, 1)';
        el.style.transform = `translate3d(${delta * 100}%, 0, 0)`;
      }
    });
  }, []);

  const handleDockSwitchStart = useCallback(
    (startSlot) => {
      if (deckSettleTimerRef.current) {
        window.clearTimeout(deckSettleTimerRef.current);
        deckSettleTimerRef.current = null;
      }
      const clamped = Math.max(0, Math.min(MOBILE_DRAWER_LAST_INDEX, startSlot));
      const baseIdx = Math.min(MOBILE_DRAWER_LAST_INDEX - 1, Math.floor(clamped));
      const startIdx = Math.max(
        0,
        MOBILE_DRAWER_ITEMS.findIndex((item) => item.id === currentView)
      );
      deckSlotRef.current = clamped;
      setMobileSlideDir(null);
      setDeckState({
        phase: 'dragging',
        baseIdx,
        startIdx,
        targetIdx: startIdx,
        savedScrollY: window.scrollY || 0,
      });
      window.requestAnimationFrame(() => {
        applyDeckCardTransforms(clamped, null);
      });
    },
    [currentView, applyDeckCardTransforms]
  );

  const handleDockSwitchMove = useCallback(
    (slot) => {
      const clamped = Math.max(0, Math.min(MOBILE_DRAWER_LAST_INDEX, slot));
      deckSlotRef.current = clamped;
      const nextBase = Math.min(MOBILE_DRAWER_LAST_INDEX - 1, Math.floor(clamped));
      applyDeckCardTransforms(clamped, null);
      setDeckState((prev) => {
        if (!prev || prev.phase !== 'dragging') return prev;
        if (prev.baseIdx === nextBase) return prev;
        return { ...prev, baseIdx: nextBase };
      });
    },
    [applyDeckCardTransforms]
  );

  const handleDockSwitchEnd = useCallback(
    (targetIdx, commit) => {
      const prev = deckStateRef.current;
      if (!prev) return;
      const clampedTarget = Math.max(0, Math.min(MOBILE_DRAWER_LAST_INDEX, targetIdx));
      const targetItem = MOBILE_DRAWER_ITEMS[clampedTarget];
      const willChange = Boolean(commit && targetItem && targetItem.id !== currentView);
      const resolvedTarget = willChange ? clampedTarget : prev.startIdx;
      const minVisible = Math.min(prev.baseIdx, resolvedTarget);
      const safeBase = Math.max(0, Math.min(MOBILE_DRAWER_LAST_INDEX - 1, minVisible));
      const savedY = prev.savedScrollY;

      setDeckState({
        ...prev,
        phase: 'settling',
        baseIdx: safeBase,
        targetIdx: resolvedTarget,
      });

      window.requestAnimationFrame(() => {
        applyDeckCardTransforms(deckSlotRef.current, resolvedTarget);
      });
      if (deckSettleTimerRef.current) {
        window.clearTimeout(deckSettleTimerRef.current);
      }
      deckSettleTimerRef.current = window.setTimeout(() => {
        deckSettleTimerRef.current = null;
        if (willChange && targetItem) {
          setMobileSlideDir('settled');
          pushRoute(targetItem.id);
          setCurrentView(targetItem.id);
          window.scrollTo({ top: 0, behavior: 'auto' });
        } else {
          window.scrollTo({ top: savedY, behavior: 'auto' });
        }
        setDeckState(null);
      }, 225);
    },
    [currentView, applyDeckCardTransforms]
  );

  const handleMobileTabTap = useCallback(
    (targetId) => {
      const fromIdx = MOBILE_DRAWER_ITEMS.findIndex((item) => item.id === currentView);
      const toIdx = MOBILE_DRAWER_ITEMS.findIndex((item) => item.id === targetId);
      if (toIdx < 0 || targetId === currentView) return;
      if (deckSettleTimerRef.current) {
        window.clearTimeout(deckSettleTimerRef.current);
        deckSettleTimerRef.current = null;
      }
      const startIdx = Math.max(0, fromIdx);
      const minVisible = Math.min(startIdx, toIdx);
      const safeBase = Math.max(0, Math.min(MOBILE_DRAWER_LAST_INDEX - 1, minVisible));
      const savedY = window.scrollY || 0;
      deckSlotRef.current = startIdx;
      setMobileSlideDir(null);
      setDeckState({
        phase: 'dragging',
        baseIdx: safeBase,
        startIdx,
        targetIdx: toIdx,
        savedScrollY: savedY,
      });
      window.requestAnimationFrame(() => {
        applyDeckCardTransforms(startIdx, null);
        window.requestAnimationFrame(() => {
          setDeckState((prev) => (prev ? { ...prev, phase: 'settling', targetIdx: toIdx } : null));
          applyDeckCardTransforms(startIdx, toIdx);
        });
      });
      deckSettleTimerRef.current = window.setTimeout(() => {
        deckSettleTimerRef.current = null;
        setMobileSlideDir('settled');
        pushRoute(targetId);
        setCurrentView(targetId);
        window.scrollTo({ top: 0, behavior: 'auto' });
        setDeckState(null);
      }, 225);
    },
    [currentView, applyDeckCardTransforms]
  );

  useLayoutEffect(() => {
    if (!deckState) return;
    if (deckState.phase === 'dragging') {
      applyDeckCardTransforms(deckSlotRef.current, null);
    } else if (deckState.phase === 'settling') {
      applyDeckCardTransforms(deckSlotRef.current, deckState.targetIdx);
    }
  }, [deckState, applyDeckCardTransforms]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeMobileMenu(false);
    };
    const mq = window.matchMedia?.('(min-width: 768px)');
    const onResize = () => {
      if (mq?.matches) {
        if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
        setMobileMenuOpen(false);
        setMobileMenuLocked(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    mq?.addEventListener?.('change', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      mq?.removeEventListener?.('change', onResize);
    };
  }, [mobileMenuOpen, closeMobileMenu]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      window.__mtHidePreloader?.();
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    // Normalize any legacy #page hash URLs into clean path URLs on mount
    if (window.location.hash) {
      const hashRoute = parseCurrentRoute();
      if (VALID_PAGES.has(hashRoute)) {
        window.history.replaceState({}, '', pageHref(hashRoute));
      }
    }

    const syncRoute = () => {
      setCurrentView(parseRoute());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    const onDocumentClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const anchor = e.target?.closest?.('a[href]');
      if (!anchor || anchor.hasAttribute('download')) return;
      const targetAttr = anchor.getAttribute('target');
      if (targetAttr && targetAttr !== '_self') return;
      const rawHref = anchor.getAttribute('href') || '';
      if (!rawHref || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('#')) {
        return;
      }
      let url;
      try {
        url = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      const base = getBasePath();
      if (base && !url.pathname.startsWith(base)) return;
      const page = routeFromPathname(url.pathname);
      if (!page) return;
      e.preventDefault();
      pushRoute(page);
      setCurrentView(page);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    document.addEventListener('click', onDocumentClick);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
      document.removeEventListener('click', onDocumentClick);
    };
  }, []);

  useEffect(() => {
    document.title = PAGE_TITLES[currentView] || PAGE_TITLES.home;
  }, [currentView]);

  const navigateToPage = (page) => {
    const target = pushRoute(page);
    setCurrentView(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const navigateToSite = () => {
    navigateToPage('home');
  };

  const loadEvents = async () => {
    try {
      setLoadingEvents(true);
      const res = await fetch('/api/events');
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error('Events API unavailable');
      }
      const data = await res.json();
      if (data.success) {
        setEvents(data.events);
      }
    } catch (err) {
      console.error('Error loading events:', err);
      setEvents((prev) => (prev.length > 0 ? prev : FALLBACK_EVENTS));
    } finally {
      setLoadingEvents(false);
    }
  };

  useEffect(() => {
    loadEvents();
    const interval = setInterval(loadEvents, 25000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectEventForRegistration = (eventId) => {
    setActiveDetailsEvent(null);
    setPreselectedEventId(eventId);
    navigateToPage('register');
  };

  const goToRegister = () => navigateToPage('register');

  const banners = [
    { id: 'tech', title: 'Tech and hackathon', tone: 'crimson', Icon: Settings },
    { id: 'business', title: 'Business and pitch', tone: 'navy', Icon: Scale },
    { id: 'creative', title: 'Design and debate', tone: 'crimson', Icon: Feather },
    { id: 'gaming', title: 'Gaming and mystery', tone: 'navy', Icon: KeyRound },
  ];

  const filteredEvents = events.filter((ev) => {
    if (selectedCategory === 'all') return true;
    const cat = (ev.category || '').toLowerCase();
    if (selectedCategory === 'tech') return cat.includes('coding') || cat.includes('hack') || cat.includes('tech');
    if (selectedCategory === 'business') return cat.includes('business') || cat.includes('pitch');
    if (selectedCategory === 'creative') return cat.includes('design') || cat.includes('debate') || cat.includes('literary');
    if (selectedCategory === 'gaming') return cat.includes('gaming') || cat.includes('mystery') || cat.includes('scavenger');
    return true;
  });

  const drawerActiveIndex = MOBILE_DRAWER_ITEMS.findIndex((item) => item.id === currentView);
  const isDrawerDragging = drawerDragHighlightIndex !== null;
  const drawerHighlightedIndex = isDrawerDragging ? drawerDragHighlightIndex : drawerActiveIndex;
  const showDrawerCapsule = isDrawerDragging || drawerActiveIndex >= 0;
  const drawerRestingSlot = Math.max(0, drawerActiveIndex);

  useLayoutEffect(() => {
    const el = drawerCapsuleRef.current;
    if (!el || (drawerDragRef.current.active && drawerDragRef.current.moved)) return;
    el.style.transition = 'transform 180ms cubic-bezier(0.2, 0.9, 0.25, 1), opacity 140ms ease';
    el.style.opacity = showDrawerCapsule ? '1' : '0';
    el.style.transform = `translate3d(0, ${drawerRestingSlot * 100}%, 0) scale(1)`;
  }, [drawerRestingSlot, showDrawerCapsule, isDrawerDragging]);

  if (currentView === 'admin') {
    return (
      <MotionConfig reducedMotion="user">
        <AdminDashboard onBackToSite={navigateToSite} />
      </MotionConfig>
    );
  }

  const studentCoordinators = [
    { name: 'Saurabh Maurya', role: 'Midas Touch Secretary', phone: '+91 93427 54901' },
  ];

  const staffCoordinators = [
    { name: 'Nihil CM', role: 'Staff Coordinator', phone: '' },
    { name: 'Dr. Jennie UR', role: 'Staff Coordinator', phone: '' },
  ];

  const coordinatorGroups = [
    { title: 'Student coordinators', members: studentCoordinators },
    { title: 'Staff coordinators', members: staffCoordinators },
  ];

  const scheduleDays = [
    {
      numeral: 'I',
      day: 'Day 1',
      title: 'Opening and preliminary rounds',
      detail: 'Grand inauguration and preliminary rounds.',
      venue: 'Main Auditorium',
    },
    {
      numeral: 'II',
      day: 'Day 2',
      title: 'Main events',
      detail: 'Full-day inter-collegiate competitions and project showcases.',
      venue: 'Central Quad',
    },
    {
      numeral: 'III',
      day: 'Day 3',
      title: 'Finals and valediction',
      detail: 'Final rounds and Rolling Championship Trophy presentation.',
      venue: 'Awards gala',
    },
  ];

  const exploreCards = [
    {
      href: pageHref('events'),
      title: 'Events',
      desc: events.length > 0
        ? `Explore ${events.length} competition${events.length === 1 ? '' : 's'}, categories, rules, and venues.`
        : 'Browse categories, rules, and event venues.',
      Icon: Trophy,
    },
    {
      href: pageHref('about'),
      title: 'About & Schedule',
      desc: 'Learn about KASC and the three-day conclave schedule.',
      Icon: Calendar,
    },
    {
      href: pageHref('gallery'),
      title: 'Gallery',
      desc: 'Stage moments, competitions, and highlights from the conclave.',
      Icon: Camera,
    },
    {
      href: pageHref('contact'),
      title: 'Contact',
      desc: 'Reach coordinators, the college office, and view the campus map.',
      Icon: Phone,
    },
  ];

  const displayedView = previewPage || currentView;
  const isPreviewingOther = Boolean(mobileMenuOpen && previewPage && previewPage !== currentView);

  const footerTopColor =
    displayedView === 'about'
      ? '#121C38'
      : displayedView === 'register'
      ? '#3A0A10'
      : '#E8DAC0';

  const handleMobileNavSelect = (pageId) => {
    const changed = pageId !== currentView;
    if (changed) {
      navigateToPage(pageId);
    }
    closeMobileMenu(changed);
  };

  const drawerSlotFromClientY = (clientY, rectTop, rectHeight) => {
    if (!rectHeight) return 0;
    const slotHeight = rectHeight / MOBILE_DRAWER_ITEMS.length;
    const raw = (clientY - rectTop) / slotHeight - 0.5;
    return Math.max(0, Math.min(MOBILE_DRAWER_LAST_INDEX, raw));
  };

  const applyDrawerCapsuleDrag = (slot) => {
    const el = drawerCapsuleRef.current;
    if (!el) return;
    el.style.opacity = '1';
    el.style.transform = `translate3d(0, ${slot * 100}%, 0) scale(1.02)`;
  };

  const snapDrawerCapsule = (slot, visible = true) => {
    const el = drawerCapsuleRef.current;
    if (!el) return;
    el.style.transition = 'transform 180ms cubic-bezier(0.2, 0.9, 0.25, 1), opacity 140ms ease';
    el.style.opacity = visible ? '1' : '0';
    el.style.transform = `translate3d(0, ${slot * 100}%, 0) scale(1)`;
  };

  const handleDrawerPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!mobileMenuOpen) return;
    const track = drawerTrackRef.current;
    if (!track) return;
    drawerDragCleanupRef.current?.();
    if (drawerClickResetRef.current) {
      window.clearTimeout(drawerClickResetRef.current);
      drawerClickResetRef.current = null;
    }
    drawerSuppressClickRef.current = false;
    const rect = track.getBoundingClientRect();
    const initialSlot = drawerSlotFromClientY(e.clientY, rect.top, rect.height);
    drawerDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      rectTop: rect.top,
      rectHeight: rect.height,
      moved: false,
      lastSlot: initialSlot,
      lastIndex: Math.round(initialSlot),
    };

    const onMove = (ev) => {
      const drag = drawerDragRef.current;
      if (!drag.active || drag.pointerId !== ev.pointerId) return;

      const nextSlot = drawerSlotFromClientY(ev.clientY, drag.rectTop, drag.rectHeight);
      const nextIdx = Math.max(0, Math.min(MOBILE_DRAWER_LAST_INDEX, Math.round(nextSlot)));

      if (!drag.moved) {
        if (Math.abs(ev.clientY - drag.startY) < 3) return;
        if (ev.cancelable) ev.preventDefault();
        drag.moved = true;
        drag.lastSlot = nextSlot;
        drag.lastIndex = nextIdx;
        drawerSuppressClickRef.current = true;
        if (drawerCapsuleRef.current) {
          drawerCapsuleRef.current.style.transition = 'none';
        }
        applyDrawerCapsuleDrag(nextSlot);
        setDrawerDragHighlightIndex(nextIdx);
        setPreviewPage(MOBILE_DRAWER_ITEMS[nextIdx].id);
      } else {
        if (ev.cancelable) ev.preventDefault();
        drag.lastSlot = nextSlot;
        // Coalesce capsule transform writes onto native display vsync (60/90/120/144Hz)
        if (drawerRafRef.current === null) {
          drawerRafRef.current = window.requestAnimationFrame(() => {
            drawerRafRef.current = null;
            if (drawerDragRef.current.active && drawerDragRef.current.moved) {
              applyDrawerCapsuleDrag(drawerDragRef.current.lastSlot);
            }
          });
        }
        if (nextIdx !== drag.lastIndex) {
          drag.lastIndex = nextIdx;
          setDrawerDragHighlightIndex(nextIdx);
          setPreviewPage(MOBILE_DRAWER_ITEMS[nextIdx].id);
        }
      }
    };

    const finish = (ev, shouldCommit) => {
      const drag = drawerDragRef.current;
      if (!drag.active || drag.pointerId !== ev.pointerId) return;

      drawerDragCleanupRef.current?.();
      if (drawerRafRef.current !== null) {
        window.cancelAnimationFrame(drawerRafRef.current);
        drawerRafRef.current = null;
      }

      const wasMoved = drag.moved;
      const targetIdx = Math.max(0, Math.min(MOBILE_DRAWER_LAST_INDEX, Math.round(drag.lastSlot)));

      if (wasMoved) {
        if (drawerClickResetRef.current) window.clearTimeout(drawerClickResetRef.current);
        drawerClickResetRef.current = window.setTimeout(() => {
          drawerClickResetRef.current = null;
          drawerSuppressClickRef.current = false;
        }, 180);
      }

      drawerDragRef.current = {
        active: false,
        pointerId: null,
        startY: 0,
        rectTop: 0,
        rectHeight: 0,
        moved: false,
        lastSlot: 0,
        lastIndex: -1,
      };

      if (wasMoved && shouldCommit) {
        const targetItem = MOBILE_DRAWER_ITEMS[targetIdx];
        snapDrawerCapsule(targetIdx, true);
        setDrawerDragHighlightIndex(null);
        setPreviewPage(null);
        if (targetItem) {
          handleMobileNavSelect(targetItem.id);
        }
      } else {
        snapDrawerCapsule(drawerRestingSlot, drawerActiveIndex >= 0);
        setDrawerDragHighlightIndex(null);
        setPreviewPage(null);
      }
    };

    const onUp = (ev) => finish(ev, true);
    const onCancel = (ev) => finish(ev, false);

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    drawerDragCleanupRef.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      drawerDragCleanupRef.current = null;
    };
  };

  return (
    <MotionConfig reducedMotion="user">
      {/* Mobile-Only Side Push Drawer Backdrop (< 768px) */}
      <div
        id="mobile-side-navigation"
        aria-hidden={!mobileMenuOpen}
        className={`mt-mobile-drawer-backdrop ${mobileMenuOpen ? 'is-open' : ''}`}
      >
        <div className="flex h-full flex-col justify-between px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
          {/* Top Row: Circular Crest Badge + Close Button */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C9A24A] bg-[#3B0A10] p-1 shadow-sm">
                <img
                  src={`${import.meta.env.BASE_URL}assets/midas-touch-logo.webp`}
                  alt="Midas Touch crest"
                  width={36}
                  height={36}
                  decoding="async"
                  className="h-9 w-9 rounded-full object-contain"
                />
              </div>
              <div className="min-w-0 leading-tight">
                <p className="font-royal-serif truncate text-[16.5px] font-bold text-[#F5EEDB]">
                  Midas Touch
                </p>
                <p className="truncate text-[11px] text-[#E8C56E]/80">KASC Coimbatore</p>
              </div>
            </div>

            <button
              type="button"
              tabIndex={mobileMenuOpen ? 0 : -1}
              onClick={() => closeMobileMenu(false)}
              aria-label="Close navigation menu"
              className="ui-transition flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#C9A24A]/60 bg-[#3B0A10] text-[#F5EEDB] hover:bg-[#7A1620] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Touch-Slide Menu Track (slides capsule + live previews right card) */}
          <nav
            ref={drawerTrackRef}
            aria-label="Mobile navigation"
            onPointerDown={handleDrawerPointerDown}
            style={{ touchAction: 'none', overscrollBehavior: 'contain', WebkitTouchCallout: 'none' }}
            className="mt-slide-track mt-mobile-drawer-inner relative my-auto flex select-none flex-col"
          >
            {/* Idle gold backing aligned strictly to slot 6 (Register) */}
            <div
              aria-hidden="true"
              style={{ height: `calc(100% / ${MOBILE_DRAWER_ITEMS.length})` }}
              className="pointer-events-none absolute inset-x-0 bottom-0 z-0 py-1"
            >
              <div
                style={DRAWER_REGISTER_IDLE_STYLE}
                className="h-full w-full rounded-[12px] border border-[#F3D991]/55"
              />
            </div>

            {/* Subtle top hairline separating Register slot visually */}
            <div
              aria-hidden="true"
              style={{ top: `calc(${MOBILE_DRAWER_LAST_INDEX} * 100% / ${MOBILE_DRAWER_ITEMS.length})` }}
              className="pointer-events-none absolute inset-x-2 z-0 h-px bg-[#E8C56E]/25"
            />

            {/* Single sliding active enamel capsule (always mounted; imperative rAF GPU transform while dragging) */}
            <div
              ref={drawerCapsuleRef}
              aria-hidden="true"
              style={{
                height: `calc(100% / ${MOBILE_DRAWER_ITEMS.length})`,
                backfaceVisibility: 'hidden',
                opacity: showDrawerCapsule ? 1 : 0,
              }}
              className="pointer-events-none absolute inset-x-0 top-0 z-10 py-1 will-change-transform"
            >
              <div
                style={DRAWER_CAPSULE_STYLE}
                className="h-full w-full rounded-[12px] border border-[#C9A24A]/70"
              />
            </div>

            {MOBILE_DRAWER_ITEMS.map(({ id, label, Icon }, index) => {
              const isRegister = id === 'register';
              const isHighlighted = index === drawerHighlightedIndex;
              const isCurrent = currentView === id;
              return (
                <div key={id} className="relative z-20 h-[56px] py-1">
                  <button
                    type="button"
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    aria-current={isCurrent ? 'page' : undefined}
                    onClick={(e) => {
                      if (drawerSuppressClickRef.current) {
                        e.preventDefault();
                        e.stopPropagation();
                        drawerSuppressClickRef.current = false;
                        return;
                      }
                      handleMobileNavSelect(id);
                    }}
                    className={`no-depth flex h-full w-full items-center gap-3 rounded-[12px] px-3.5 text-left text-[15.5px] outline-none transition-colors duration-75 focus-visible:ring-2 focus-visible:ring-[#C9A24A] cursor-pointer ${
                      isHighlighted
                        ? 'font-bold text-[#F4D160]'
                        : isRegister
                          ? 'font-bold text-[#1C1108]'
                          : 'font-semibold text-[#F5EEDB] bg-[#5E141B]/40 hover:text-[#F4D160]'
                    }`}
                  >
                    <Icon
                      className={`h-[19px] w-[19px] shrink-0 ${
                        isHighlighted
                          ? 'text-[#F4D160]'
                          : isRegister
                            ? 'text-[#1C1108]'
                            : 'text-[#F5EEDB]/85'
                      }`}
                      strokeWidth={isHighlighted ? 2.15 : isRegister ? 1.95 : 1.8}
                      aria-hidden="true"
                    />
                    <span className="truncate">{label}</span>
                  </button>
                </div>
              );
            })}
          </nav>

          {/* Bottom Caption */}
          <p className="w-[min(calc(60vw-24px),235px)] text-[11.5px] leading-snug text-[#F5EEDB]/60">
            PG Department of English · March 2027
          </p>
        </div>
      </div>

      {/* Stacked Ghost Card behind the live site card (Mobile Only) */}
      <div
        aria-hidden="true"
        className={`mt-mobile-ghost-card ${mobileMenuOpen ? 'is-open' : ''}`}
      />

      {/* Main Live Site Shell (scales and slides to the side on mobile when menu opens) */}
      <div
        className={`mt-app-shell flex min-h-screen flex-col bg-[#0B1124] text-[#F5EEDB] ${
          mobileMenuLocked ? 'is-locked' : ''
        } ${mobileMenuOpen ? 'is-open' : ''}`}
      >
        {/* Invisible tap target over the peeking website card to close menu */}
        {mobileMenuOpen && (
          <button
            type="button"
            className="mt-app-shell-dismiss md:hidden"
            aria-label="Return to page"
            onClick={() => closeMobileMenu(false)}
          />
        )}

        <div
          className={`flex min-h-screen flex-1 flex-col ${deckState ? 'invisible' : ''}`}
          style={
            mobileMenuLocked
              ? { transform: `translateY(-${isPreviewingOther ? 0 : savedScrollY}px)` }
              : undefined
          }
        >
        {/* 1. Institutional Header */}
        <InstitutionalHeader />

        {/* 2. Sticky Burgundy Navbar */}
        <Navbar
          mobileMenuOpen={mobileMenuOpen}
          onToggleMobileMenu={toggleMobileMenu}
        />

        <main
          key={previewPage ? 'previewing' : currentView}
          className={`flex-1 flex flex-col ${
            previewPage || mobileSlideDir === 'settled'
              ? ''
              : mobileSlideDir === 'right'
              ? 'mt-switch-from-right md:mt-page-enter'
              : mobileSlideDir === 'left'
              ? 'mt-switch-from-left md:mt-page-enter'
              : 'mt-page-enter'
          }`}
        >
          {/* HOME PAGE */}
          {displayedView === 'home' && (
            <>
              <Hero onRegisterClick={goToRegister} />

              <section className="bg-parchment-textured flex-1 py-12 text-[#241914] sm:py-16">
                <div className="site-container">
                  <div className="mx-auto max-w-2xl text-center">
                    <h2 className="font-blackletter text-[34px] leading-tight text-[#7A1620] sm:text-[42px]">
                      Explore the Conclave
                    </h2>
                    <GoldDiamondDivider />
                  </div>

                  <div className="mt-9 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {exploreCards.map(({ href, title, desc, Icon }) => (
                      <a
                        key={href}
                        href={href}
                        className="ui-transition group rounded-[8px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs hover:-translate-y-1 hover:border-[#7A1620] hover:shadow-md"
                      >
                        <div className="flex h-full flex-col justify-between rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-5">
                          <div>
                            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#C9A24A] bg-[#7A1620] text-[#F5E3B3]">
                              <Icon className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <h3 className="font-royal-serif mt-4 text-[22px] font-bold text-[#241914] group-hover:text-[#7A1620]">
                              {title}
                            </h3>
                            <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#5C4B3B]">
                              {desc}
                            </p>
                          </div>
                          <span className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#7A1620]">
                            <span>Go to</span>
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                          </span>
                        </div>
                      </a>
                    ))}
                  </div>

                  <div className="mt-10 rounded-[10px] border border-[#C9A24A] bg-crimson-damask px-6 py-7 text-center text-[#FAF1DC] shadow-sm sm:flex sm:items-center sm:justify-between sm:px-8 sm:text-left">
                    <div>
                      <h3 className="font-royal-serif text-[25px] font-bold text-[#F4E3B4]">
                        Ready to claim your delegate pass?
                      </h3>
                      <p className="mt-1 text-[15px] text-[#EDE6D4]">
                        Register online in minutes and receive your official Midas Touch pass.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={goToRegister}
                      className="ui-transition mt-4 inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[5px] border border-[#F3D991]/60 bg-[#C9A24A] px-6 text-[15px] font-bold text-[#1C1108] hover:bg-[#DDB963] sm:mt-0 cursor-pointer"
                    >
                      <span>Register now</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}

          {/* EVENTS PAGE */}
          {displayedView === 'events' && (
            <section id="events" className="bg-parchment-textured flex-1 py-12 text-[#241914] sm:py-14 lg:py-20">
              <div className="site-container">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  className="mx-auto max-w-2xl text-center"
                >
                  <h1 className="font-blackletter text-[38px] leading-tight text-[#7A1620] sm:text-[50px]">
                    Events
                  </h1>
                  <GoldDiamondDivider />
                  <p className="font-royal-serif mt-4 text-[18px] font-medium text-[#5C4B3B]">
                    {events.length === 0
                      ? 'The event line-up will be announced soon.'
                      : 'Select a heraldic category banner to filter competitions, or view rules on any event card.'}
                  </p>
                </motion.div>

                {/* Horizontal Wooden & Brass Spear Rod + 4 Heraldic Banners */}
                <div className="mt-10 sm:mt-12">
                  <motion.div
                    initial={{ scaleX: 0.85, opacity: 0 }}
                    animate={{ scaleX: 1, opacity: 1 }}
                    transition={{ duration: 0.45 }}
                    className="relative mx-auto hidden h-2.5 max-w-[1060px] rounded-full border border-[#7E5D28] bg-gradient-to-b from-[#DFBA64] via-[#B48A3B] to-[#745420] shadow-xs lg:block"
                  >
                    <span className="absolute -left-2 -top-1 h-4 w-4 rounded-full border border-[#6E4F1C] bg-gradient-to-br from-[#F2D588] to-[#9E752E]" />
                    <span className="absolute -right-2 -top-1 h-4 w-4 rounded-full border border-[#6E4F1C] bg-gradient-to-br from-[#F2D588] to-[#9E752E]" />
                  </motion.div>

                  <div className="mx-auto grid max-w-[1020px] grid-cols-2 gap-4 sm:gap-7 lg:-mt-0.5 lg:grid-cols-4">
                    {banners.map(({ id, title, tone, Icon }, idx) => {
                      const isActive = selectedCategory === id;
                      const isCrimson = tone === 'crimson';

                      return (
                        <motion.div
                          key={id}
                          initial={{ opacity: 0, y: -14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                          className="relative flex flex-col items-center"
                        >
                          <div className="hidden w-full justify-between px-6 lg:flex" aria-hidden="true">
                            <span className="h-3.5 w-2 rounded-b-sm border border-[#7C5A25] bg-[#D8B25C]" />
                            <span className="h-3.5 w-2 rounded-b-sm border border-[#7C5A25] bg-[#D8B25C]" />
                          </div>

                          <motion.button
                            type="button"
                            onClick={() =>
                              events.length > 0 &&
                              setSelectedCategory((prev) => (prev === id ? 'all' : id))
                            }
                            aria-pressed={events.length > 0 ? isActive : undefined}
                            whileHover={
                              events.length > 0
                                ? { y: -6, rotate: [0, -1, 1, 0], transition: { duration: 0.35 } }
                                : { y: -3 }
                            }
                            whileTap={{ scale: 0.98 }}
                            style={{ transformOrigin: 'top center' }}
                            className={`no-depth ui-transition group relative w-full drop-shadow-[0_10px_14px_rgba(32,20,12,0.22)] ${
                              events.length > 0 ? 'cursor-pointer' : 'cursor-default'
                            }`}
                          >
                            <div
                              className={`heraldic-pennant relative flex min-h-[172px] flex-col items-center justify-center px-3 pt-5 pb-8 text-center sm:min-h-[245px] sm:px-5 sm:pt-7 sm:pb-12 ${
                                isCrimson ? 'bg-[#7E1721]' : 'bg-[#1B2D59]'
                              }`}
                            >
                              <div
                                aria-hidden="true"
                                className={`heraldic-pennant pointer-events-none absolute inset-1.5 border sm:inset-2 ${
                                  isActive ? 'border-[#F2D583]' : 'border-[#C9A24A]/65'
                                }`}
                              />

                              <div className="relative z-10 flex h-12 w-10 items-center justify-center sm:h-16 sm:w-14">
                                <svg viewBox="0 0 64 74" className="absolute inset-0 h-full w-full" aria-hidden="true">
                                  <path
                                    d="M6 6 L58 6 L58 38 C58 55 32 68 32 68 C32 68 6 55 6 38 Z"
                                    fill="#F5EBCD"
                                    stroke="#C9A24A"
                                    strokeWidth="3"
                                  />
                                </svg>
                                <Icon
                                  className={`relative z-10 h-5 w-5 sm:h-7 sm:w-7 ${
                                    isCrimson ? 'text-[#7E1721]' : 'text-[#1B2D59]'
                                  }`}
                                  strokeWidth={1.8}
                                  aria-hidden="true"
                                />
                              </div>

                              <span className="font-royal-serif relative z-10 mt-3 text-[14.5px] font-semibold leading-snug text-[#FAF0D7] sm:mt-4 sm:text-[19px]">
                                {title}
                              </span>
                            </div>
                          </motion.button>
                        </motion.div>
                      );
                    })}
                  </div>

                  {events.length > 0 && selectedCategory !== 'all' && (
                    <div className="mt-6 text-center">
                      <motion.button
                        type="button"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        onClick={() => setSelectedCategory('all')}
                        className="ui-transition inline-flex items-center rounded-[5px] border border-[#7A1620] bg-[#F4EBDA] px-4 py-1.5 text-[14px] font-semibold text-[#7A1620] hover:bg-[#7A1620] hover:text-[#FAF1DC] cursor-pointer"
                      >
                        Show all events ({events.length})
                      </motion.button>
                    </div>
                  )}
                </div>

                {/* Live Events Grid */}
                {!loadingEvents && events.length > 0 && (
                  <motion.div layout className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    <AnimatePresence mode="popLayout">
                      {filteredEvents.map((ev, idx) => (
                        <EventCard
                          key={ev.id}
                          event={ev}
                          index={idx}
                          onShowDetails={setActiveDetailsEvent}
                        />
                      ))}
                    </AnimatePresence>
                  </motion.div>
                )}

                {!loadingEvents && events.length > 0 && filteredEvents.length === 0 && (
                  <p className="mt-10 text-center text-[15px] text-[#5C4B3B]">
                    No events in this category yet. Select &ldquo;Show all events&rdquo; to browse all competitions.
                  </p>
                )}
              </div>
            </section>
          )}

          {/* ABOUT PAGE */}
          {displayedView === 'about' && (
            <section id="about" className="bg-royal-night flex-1 py-12 text-[#F5EEDB] sm:py-16 lg:py-24">
              <div className="site-container">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45 }}
                  className="text-center"
                >
                  <h1 className="font-blackletter text-[38px] leading-tight text-[#F4E3B4] sm:text-[50px]">
                    About Midas Touch
                  </h1>
                  <GoldDiamondDivider light />
                </motion.div>

                <div className="mx-auto mt-10 grid max-w-[960px] grid-cols-1 items-center gap-8 md:grid-cols-12 md:gap-10">
                  <motion.div
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.45 }}
                    className="flex items-start gap-4 md:col-span-7"
                  >
                    <motion.div
                      aria-hidden="true"
                      whileHover={{ rotate: -4, scale: 1.05 }}
                      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#C9A24A] bg-[#7A1620] shadow-sm sm:h-[72px] sm:w-[72px]"
                    >
                      <span className="font-blackletter text-[38px] leading-none text-[#F5E3B3] sm:text-[42px]">
                        M
                      </span>
                    </motion.div>
                    <p className="font-royal-serif text-[18px] leading-[1.6] text-[#EDE6D4] sm:text-[20px]">
                      <span className="sr-only">M</span>idas Touch 2027 is a national level inter-collegiate talent conclave organized by Kongunadu Arts and Science College (Autonomous), Coimbatore.
                    </p>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.45, delay: 0.08 }}
                    className="space-y-4 border-t border-[#C9A24A]/50 pt-6 md:col-span-5 md:border-t-0 md:border-l md:pt-0 md:pl-8"
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="font-blackletter w-20 shrink-0 text-[28px] text-[#E4C26B]">
                        1973
                      </span>
                      <span className="font-royal-serif text-[17px] text-[#CBD2E4]">
                        Established
                      </span>
                    </div>
                    <div className="flex items-baseline gap-4">
                      <span className="font-blackletter w-20 shrink-0 text-[28px] text-[#E4C26B]">
                        A+
                      </span>
                      <span className="font-royal-serif text-[17px] text-[#CBD2E4]">
                        NAAC, 4th cycle
                      </span>
                    </div>
                    <div className="flex items-baseline gap-4">
                      <span className="font-blackletter w-20 shrink-0 text-[26px] text-[#E4C26B]">
                        UGC
                      </span>
                      <span className="font-royal-serif text-[17px] text-[#CBD2E4]">
                        College of Excellence
                      </span>
                    </div>
                  </motion.div>
                </div>

                {/* Schedule */}
                <div className="mt-16 sm:mt-20">
                  <div className="text-center">
                    <h2 className="font-blackletter text-[36px] leading-tight text-[#F4E3B4] sm:text-[46px]">
                      Schedule
                    </h2>
                    <GoldDiamondDivider light />
                  </div>

                  <div className="relative mx-auto mt-10 max-w-[1000px]">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-8 right-[16%] left-[16%] hidden border-t-2 border-dotted border-[#C9A24A]/65 md:block"
                    />

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-8">
                      {scheduleDays.map((item, idx) => (
                        <motion.div
                          key={item.numeral}
                          initial={{ opacity: 0, y: 18 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: idx * 0.1, ease: [0.22, 1, 0.36, 1] }}
                          whileHover={{ y: -4 }}
                          className="relative z-10 rounded-[10px] border border-[#C9A24A]/25 bg-[#152040]/55 p-5 text-center md:rounded-none md:border-0 md:bg-transparent md:p-0"
                        >
                          <RomanSeal numeral={item.numeral} />
                          <p className="font-royal-serif mt-4 text-[16px] font-semibold text-[#E4C26B]">
                            {item.day}
                          </p>
                          <h3 className="font-royal-serif mt-1 text-[22px] font-bold leading-snug text-[#FAF1DC]">
                            {item.title}
                          </h3>
                          <p className="mt-2 text-[15px] leading-relaxed text-[#CBD2E4]">
                            {item.detail}
                          </p>
                          <p className="font-royal-serif mt-2 text-[15px] italic text-[#E4C26B]/90">
                            {item.venue}
                          </p>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-14 flex flex-wrap items-center justify-center gap-3.5">
                  <button
                    type="button"
                    onClick={goToRegister}
                    className="ui-transition inline-flex h-11 items-center justify-center rounded-[5px] border border-[#C9A24A] bg-[#7D1822] px-6 text-[15px] font-semibold text-[#FAF1DC] hover:bg-[#961D29] cursor-pointer"
                  >
                    Register now
                  </button>
                  <a
                    href={pageHref('events')}
                    className="btn-depth ui-transition inline-flex h-11 items-center justify-center rounded-[5px] border border-[#C9A24A] bg-[#F4EBDA] px-6 text-[15px] font-semibold text-[#4E1017] hover:bg-[#FFF9ED]"
                  >
                    View events
                  </a>
                </div>
              </div>
            </section>
          )}

          {/* GALLERY PAGE */}
          {displayedView === 'gallery' && <GallerySection />}

          {/* REGISTER PAGE */}
          {displayedView === 'register' && (
            <RegistrationForm
              events={events}
              preselectedEventId={preselectedEventId}
              onSuccess={(result) => {
                setNewPassData(result);
                loadEvents();
              }}
            />
          )}

          {/* CONTACT PAGE */}
          {displayedView === 'contact' && (
            <section id="contact" className="bg-parchment-textured flex-1 py-12 text-[#241914] sm:py-16 lg:py-24">
              <div className="site-container">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45 }}
                  className="text-center"
                >
                  <h1 className="font-blackletter text-[40px] leading-tight text-[#7A1620] sm:text-[50px]">
                    Contact
                  </h1>
                  <GoldDiamondDivider />
                </motion.div>

                <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
                  {/* Card 1: Student & Staff Coordinators */}
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0 }}
                    whileHover={{ y: -4 }}
                    className="rounded-[6px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs"
                  >
                    <div className="h-full rounded-[4px] border border-[#D4C39D] p-6">
                      {coordinatorGroups.map((group, groupIdx) => (
                        <div
                          key={group.title}
                          className={groupIdx > 0 ? 'mt-6 border-t border-[#C9B387] pt-5' : ''}
                        >
                          <h2 className="font-blackletter text-[26px] leading-snug text-[#7A1620]">
                            {group.title}
                          </h2>
                          <ul className="mt-4 space-y-3.5">
                            {group.members.map((coord, idx) => (
                              <li
                                key={idx}
                                className="border-b border-[#D8C8A6] pb-3 last:border-0 last:pb-0"
                              >
                                <p className="text-[16px] font-bold text-[#241914]">{coord.name}</p>
                                <p className="text-[14px] text-[#5C4B3B]">{coord.role}</p>
                                {coord.phone && (
                                  <a
                                    href={`tel:${coord.phone.replace(/\s/g, '')}`}
                                    className="ui-transition mt-1 inline-block text-[15px] font-semibold text-[#7A1620] underline decoration-[#C9A24A] underline-offset-4 hover:text-[#4E1017]"
                                  >
                                    {coord.phone}
                                  </a>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </motion.div>

                  {/* Card 2: College */}
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.08 }}
                    whileHover={{ y: -4 }}
                    className="rounded-[6px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs"
                  >
                    <div className="h-full rounded-[4px] border border-[#D4C39D] p-6">
                      <h2 className="font-blackletter text-[26px] leading-snug text-[#7A1620]">
                        College
                      </h2>
                      <div className="mt-5 space-y-5">
                        <div className="border-b border-[#D8C8A6] pb-4">
                          <p className="text-[16px] font-bold text-[#241914]">Conclave Secretariat</p>
                          <p className="text-[14px] text-[#5C4B3B]">
                            Kongunadu Arts and Science College
                          </p>
                          <a
                            href="tel:+914222642095"
                            className="ui-transition mt-1 inline-block text-[15px] font-semibold text-[#7A1620] underline decoration-[#C9A24A] underline-offset-4 hover:text-[#4E1017]"
                          >
                            +91 422 2642095
                          </a>
                        </div>

                        <div>
                          <p className="text-[16px] font-bold text-[#241914]">Email support</p>
                          <p className="text-[14px] text-[#5C4B3B]">For general queries</p>
                          <a
                            href="mailto:info@kongunaducollege.ac.in"
                            className="ui-transition mt-1 inline-block break-all text-[15px] font-semibold text-[#7A1620] underline decoration-[#C9A24A] underline-offset-4 hover:text-[#4E1017]"
                          >
                            info@kongunaducollege.ac.in
                          </a>
                        </div>
                      </div>
                    </div>
                  </motion.div>

                  {/* Card 3: Venue & Locator Map */}
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.16 }}
                    whileHover={{ y: -4 }}
                    className="rounded-[6px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs"
                  >
                    <div className="flex h-full flex-col justify-between rounded-[4px] border border-[#D4C39D] p-6">
                      <div>
                        <h2 className="font-blackletter text-[26px] leading-snug text-[#7A1620]">
                          Venue
                        </h2>
                        <p className="mt-4 text-[15px] leading-relaxed text-[#3C2B1E]">
                          Kongunadu Arts and Science College (Autonomous), G.N. Mills Post, Mettupalayam Road, Coimbatore – 641 029, Tamil Nadu, India.
                        </p>

                        <a
                          href="https://maps.google.com/?q=Kongunadu+Arts+and+Science+College+Coimbatore"
                          target="_blank"
                          rel="noreferrer"
                          aria-label="View Kongunadu Arts and Science College on Google Maps"
                          className="ui-transition mt-4 block overflow-hidden rounded-[5px] border border-[#B9A378] bg-[#E8DAC0] hover:border-[#7A1620]"
                        >
                          <svg
                            viewBox="0 0 320 130"
                            className="h-32 w-full"
                            role="img"
                            aria-label="Campus locator map showing Kongunadu Arts and Science College on Mettupalayam Road, G.N. Mills Post, Coimbatore"
                          >
                            <rect width="320" height="130" fill="#E6D7B8" />
                            <g stroke="#CBB991" strokeWidth="0.7" opacity="0.7">
                              <line x1="0" y1="32" x2="320" y2="32" />
                              <line x1="0" y1="65" x2="320" y2="65" />
                              <line x1="0" y1="98" x2="320" y2="98" />
                              <line x1="80" y1="0" x2="80" y2="130" />
                              <line x1="160" y1="0" x2="160" y2="130" />
                              <line x1="240" y1="0" x2="240" y2="130" />
                            </g>
                            <path d="M18 96 Q110 88 195 104 T308 86" fill="none" stroke="#C5B083" strokeWidth="4" />
                            <path d="M126 12 L134 120" fill="none" stroke="#C5B083" strokeWidth="3.5" />
                            <path d="M22 114 C96 86, 178 66, 298 22" fill="none" stroke="#A68C58" strokeWidth="8" strokeLinecap="round" />
                            <path d="M22 114 C96 86, 178 66, 298 22" fill="none" stroke="#F4EBDA" strokeWidth="4.5" strokeLinecap="round" />
                            <text
                              x="84"
                              y="102"
                              transform="rotate(-17 84 102)"
                              fill="#6E5738"
                              fontSize="8.5"
                              fontWeight="600"
                              style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
                            >
                              Mettupalayam Rd · NH 181
                            </text>
                            <rect x="132" y="34" width="54" height="30" rx="3" fill="#D9C59A" stroke="#9C8454" strokeWidth="1" />
                            <path
                              d="M159 14 C152 14 147 19 147 26 C147 35 159 48 159 48 C159 48 171 35 171 26 C171 19 166 14 159 14 Z"
                              fill="#7A1620"
                              stroke="#C9A24A"
                              strokeWidth="1.8"
                            />
                            <circle cx="159" cy="26" r="4" fill="#FAF1DC" />
                            <rect x="178" y="14" width="84" height="27" rx="3" fill="#FAF4E6" fillOpacity="0.92" stroke="#B9A378" strokeWidth="0.8" />
                            <text
                              x="184"
                              y="26"
                              fill="#241914"
                              fontSize="10"
                              fontWeight="700"
                              style={{ fontFamily: "'Lora', 'Playfair Display', Georgia, serif" }}
                            >
                              KASC Campus
                            </text>
                            <text
                              x="184"
                              y="36"
                              fill="#5C4B3B"
                              fontSize="8"
                              style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
                            >
                              G.N. Mills Post
                            </text>
                            <g transform="translate(284, 98)" stroke="#7A1620" strokeWidth="1.1" fill="none">
                              <circle cx="0" cy="0" r="14" stroke="#A68C58" strokeDasharray="2 2" />
                              <polygon points="0,-11 3,0 0,3 -3,0" fill="#7A1620" />
                              <polygon points="0,11 3,0 0,-3 -3,0" fill="#B9A378" stroke="#8C7348" />
                              <text x="0" y="-15" textAnchor="middle" fill="#7A1620" fontSize="7.5" fontWeight="700" stroke="none">N</text>
                            </g>
                          </svg>
                        </a>
                      </div>

                      <div className="mt-4">
                        <a
                          href="https://maps.google.com/?q=Kongunadu+Arts+and+Science+College+Coimbatore"
                          target="_blank"
                          rel="noreferrer"
                          className="ui-transition inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#7A1620] underline decoration-[#C9A24A] underline-offset-4 hover:text-[#4E1017]"
                        >
                          <span>Open in Google Maps</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </motion.div>
                </div>
              </div>
            </section>
          )}
        </main>

        {/* Castle Battlement Footer */}
        <Footer topColor={footerTopColor} />
        </div>

        {/* iPhone-Style Mobile App Switcher Deck (mounted only while sliding MobileDock) */}
        {deckState && (
          <div className="mt-app-deck md:hidden" aria-hidden="true">
            {Array.from(new Set([deckState.baseIdx, Math.min(MOBILE_DRAWER_LAST_INDEX, deckState.baseIdx + 1), deckState.startIdx, deckState.targetIdx])).map((idx) => {
              const item = MOBILE_DRAWER_ITEMS[idx];
              if (!item) return null;
              const pageId = item.id;
              const cardTopColor =
                pageId === 'about'
                  ? '#121C38'
                  : pageId === 'register'
                  ? '#3A0A10'
                  : '#E8DAC0';
              const yOffset = idx === deckState.startIdx ? deckState.savedScrollY : 0;

              return (
                <div
                  key={pageId}
                  ref={(el) => {
                    if (el) deckCardRefs.current[idx] = el;
                    else delete deckCardRefs.current[idx];
                  }}
                  className="mt-app-deck-card"
                >
                  <div
                    className="flex min-h-screen flex-col"
                    style={yOffset ? { transform: `translateY(-${yOffset}px)` } : undefined}
                  >
                    <InstitutionalHeader />
                    <Navbar mobileMenuOpen={false} onToggleMobileMenu={() => {}} />
                    <div className="flex flex-1 flex-col">
                      {pageId === 'home' && (
                        <>
                          <Hero onRegisterClick={() => {}} />
                          <section className="bg-parchment-textured flex-1 py-12 text-[#241914] sm:py-16">
                            <div className="site-container">
                              <div className="mx-auto max-w-2xl text-center">
                                <h2 className="font-blackletter text-[34px] leading-tight text-[#7A1620] sm:text-[42px]">
                                  Explore the Conclave
                                </h2>
                                <GoldDiamondDivider />
                              </div>
                              <div className="mt-9 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                                {exploreCards.map(({ href, title, desc, Icon }) => (
                                  <div
                                    key={href}
                                    className="rounded-[8px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs"
                                  >
                                    <div className="flex h-full flex-col justify-between rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-5">
                                      <div>
                                        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#C9A24A] bg-[#7A1620] text-[#F5E3B3]">
                                          <Icon className="h-5 w-5" aria-hidden="true" />
                                        </span>
                                        <h3 className="font-royal-serif mt-4 text-[22px] font-bold text-[#241914]">
                                          {title}
                                        </h3>
                                        <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#5C4B3B]">
                                          {desc}
                                        </p>
                                      </div>
                                      <span className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#7A1620]">
                                        <span>Go to</span>
                                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </section>
                        </>
                      )}
                      {pageId === 'events' && (
                        <section className="bg-parchment-textured flex-1 py-12 text-[#241914] sm:py-16">
                          <div className="site-container">
                            <div className="mx-auto max-w-2xl text-center">
                              <h2 className="font-blackletter text-[38px] leading-tight text-[#7A1620] sm:text-[50px]">
                                The Competitions
                              </h2>
                              <GoldDiamondDivider />
                              <p className="font-royal-serif mt-2 text-[17px] text-[#4E3D2F]">
                                Choose a track or browse every announced event.
                              </p>
                            </div>
                            <div className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-4 sm:gap-5">
                              {banners.map(({ id, title, tone, Icon }) => {
                                const isCrimson = tone === 'crimson';
                                return (
                                  <div key={id} className="w-full">
                                    <div className={`heraldic-pennant relative flex min-h-[172px] flex-col items-center justify-center px-3 pt-5 pb-8 text-center ${isCrimson ? 'bg-[#7E1721]' : 'bg-[#1B2D59]'}`}>
                                      <div className="heraldic-pennant pointer-events-none absolute inset-1.5 border border-[#C9A24A]/65" />
                                      <div className="relative z-10 flex h-12 w-10 items-center justify-center">
                                        <svg viewBox="0 0 64 74" className="absolute inset-0 h-full w-full" aria-hidden="true">
                                          <path d="M6 6 L58 6 L58 38 C58 55 32 68 32 68 C32 68 6 55 6 38 Z" fill="#F5EBCD" stroke="#C9A24A" strokeWidth="3" />
                                        </svg>
                                        <Icon className={`relative z-10 h-5 w-5 ${isCrimson ? 'text-[#7E1721]' : 'text-[#1B2D59]'}`} />
                                      </div>
                                      <span className="font-royal-serif relative z-10 mt-3 text-[14.5px] font-semibold leading-snug text-[#FAF0D7]">
                                        {title}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </section>
                      )}
                      {pageId === 'about' && (
                        <section className="bg-royal-night flex-1 py-12 text-[#F5EEDB] sm:py-16">
                          <div className="site-container">
                            <div className="mx-auto max-w-2xl text-center">
                              <h2 className="font-blackletter text-[38px] leading-tight text-[#E4C26B]">
                                About Midas Touch
                              </h2>
                              <GoldDiamondDivider />
                              <p className="font-royal-serif mt-3 text-[17px] leading-relaxed text-[#E9E2CE]">
                                Hosted by the PG Department of English, Kongunadu Arts and Science College (Autonomous), Coimbatore in March 2027.
                              </p>
                            </div>
                            <div className="mt-8 grid grid-cols-1 gap-4">
                              {scheduleDays.map((d) => (
                                <div key={d.numeral} className="rounded-[8px] border border-[#C9A24A]/40 bg-[#121D3A] p-5">
                                  <p className="font-royal-serif text-[13px] font-semibold uppercase tracking-[0.14em] text-[#E4C26B]">
                                    Day {d.numeral} · {d.venue}
                                  </p>
                                  <h3 className="font-royal-serif mt-1 text-[21px] font-bold text-[#FAF1DC]">
                                    {d.title}
                                  </h3>
                                  <p className="mt-1 text-[14px] text-[#CBD2E4]">{d.detail}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </section>
                      )}
                      {pageId === 'gallery' && <GallerySection />}
                      {pageId === 'contact' && (
                        <section className="bg-parchment-textured flex-1 py-12 text-[#241914] sm:py-16">
                          <div className="site-container">
                            <div className="mx-auto max-w-2xl text-center">
                              <h2 className="font-blackletter text-[38px] leading-tight text-[#7A1620]">
                                Contact &amp; Venue
                              </h2>
                              <GoldDiamondDivider />
                              <p className="font-royal-serif mt-3 text-[17px] text-[#4E3D2F]">
                                Kongunadu Arts and Science College (Autonomous), G.N. Mills Post, Coimbatore – 641029.
                              </p>
                            </div>
                          </div>
                        </section>
                      )}
                      {pageId === 'register' && (
                        <section className="bg-crimson-damask flex-1 py-12 text-[#FAF1DC]">
                          <div className="site-container text-center">
                            <h2 className="font-blackletter text-[38px] leading-tight text-[#F4E3B4]">
                              Register Online
                            </h2>
                            <GoldDiamondDivider />
                            <div className="mx-auto mt-6 max-w-md rounded-[8px] border border-[#B59D6D] bg-[#EAE0C5] p-6 text-[#241914]">
                              <p className="font-royal-serif text-[20px] font-bold text-[#7A1620]">
                                Official Delegate Pass
                              </p>
                              <p className="mt-2 text-[14px] text-[#4E3D2F]">
                                Complete your team or solo registration and receive your printable pass instantly.
                              </p>
                            </div>
                          </div>
                        </section>
                      )}
                    </div>
                    <Footer topColor={cardTopColor} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Mobile-Only Floating Pill Dock (< 768px; slides with the app card) */}
        <MobileDock
          activePage={mobileMenuOpen ? displayedView : currentView}
          onRegisterClick={goToRegister}
          onPreviewChange={handleDockPreviewChange}
          onSwitchStart={handleDockSwitchStart}
          onSwitchMove={handleDockSwitchMove}
          onSwitchEnd={handleDockSwitchEnd}
          onTabTap={handleMobileTabTap}
        />
      </div>

      {/* Desktop-Only macOS-Style Floating Dock (>= 768px) */}
      <DesktopDock
        activePage={currentView}
        onRegisterClick={goToRegister}
        onPreviewChange={handleDockPreviewChange}
      />

      {/* Modals (outside scaled shell so overlays stay centered) */}
      <AnimatePresence>
          {activeDetailsEvent && (
            <EventDetailsModal
              event={activeDetailsEvent}
              onClose={() => setActiveDetailsEvent(null)}
              onRegister={handleSelectEventForRegistration}
            />
          )}
        </AnimatePresence>

      <AnimatePresence>
        {newPassData && (
          <DelegatePassModal data={newPassData} onClose={() => setNewPassData(null)} />
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
