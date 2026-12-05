import React, { useState, useEffect } from 'react';
import InstitutionalHeader from './components/InstitutionalHeader';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import EventCard from './components/EventCard';
import EventDetailsModal from './components/EventDetailsModal';
import GallerySection from './components/GallerySection';
import RegistrationForm from './components/RegistrationForm';
import DelegatePassModal from './components/DelegatePassModal';
import AdminDashboard from './components/AdminDashboard';
import Footer from './components/Footer';
import {
  Settings,
  Scale,
  Feather,
  KeyRound,
  ExternalLink,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';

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
    registrationFee: 0,
    feeType: 'per_member',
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

export default function App() {
  const [currentView, setCurrentView] = useState(() => {
    return window.location.pathname === '/admin' || window.location.hash === '#admin'
      ? 'admin'
      : 'site';
  });

  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeDetailsEvent, setActiveDetailsEvent] = useState(null);
  const [preselectedEventId, setPreselectedEventId] = useState(null);
  const [newPassData, setNewPassData] = useState(null);

  useEffect(() => {
    const syncRoute = () => {
      if (window.location.pathname === '/admin' || window.location.hash === '#admin') {
        setCurrentView('admin');
      } else {
        setCurrentView('site');
      }
    };
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  const navigateToSite = () => {
    if (window.location.pathname === '/admin') {
      window.history.pushState({}, '', '/');
    } else {
      window.location.hash = '';
    }
    setCurrentView('site');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    setPreselectedEventId(eventId);
    const formElement = document.getElementById('register');
    if (formElement) {
      formElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToRegister = () => {
    const el = document.getElementById('register');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const banners = [
    {
      id: 'tech',
      title: 'Tech and hackathon',
      tone: 'crimson',
      Icon: Settings,
    },
    {
      id: 'business',
      title: 'Business and pitch',
      tone: 'navy',
      Icon: Scale,
    },
    {
      id: 'creative',
      title: 'Design and debate',
      tone: 'crimson',
      Icon: Feather,
    },
    {
      id: 'gaming',
      title: 'Gaming and mystery',
      tone: 'navy',
      Icon: KeyRound,
    },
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

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#0B1124] text-[#F5EEDB] flex flex-col">
        {/* 1. Institutional Header */}
        <InstitutionalHeader />

        {/* 2. Sticky Burgundy Navbar */}
        <Navbar onRegisterClick={scrollToRegister} />

        <main className="flex-1">
          {/* 3. Hero Section */}
          <Hero onRegisterClick={scrollToRegister} />

          {/* 4. Events Section with 4 Hanging Heraldic Banners */}
          <section id="events" className="bg-parchment-textured border-b border-[#C9B387] py-14 text-[#241914] lg:py-24">
            <div className="site-container">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="mx-auto max-w-2xl text-center"
              >
                <h2 className="font-blackletter text-[40px] leading-tight text-[#7A1620] sm:text-[48px]">
                  Events
                </h2>
                <GoldDiamondDivider />
                <p className="font-royal-serif mt-4 text-[18px] font-medium text-[#5C4B3B]">
                  {events.length === 0
                    ? 'The event line-up will be announced soon.'
                    : 'Select a heraldic category banner to filter competitions, or view rules on any event card.'}
                </p>
              </motion.div>

              {/* Horizontal Wooden & Brass Spear Rod + 4 Heraldic Banners */}
              <div className="mt-10 sm:mt-12">
                {/* Rod */}
                <motion.div
                  initial={{ scaleX: 0.85, opacity: 0 }}
                  whileInView={{ scaleX: 1, opacity: 1 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.5 }}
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
                        initial={{ opacity: 0, y: -18 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{ duration: 0.45, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                        className="relative flex flex-col items-center"
                      >
                        {/* Hanging Brass Rings (Desktop) */}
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
                          className={`ui-transition group relative w-full drop-shadow-[0_10px_14px_rgba(32,20,12,0.22)] ${
                            events.length > 0 ? 'cursor-pointer' : 'cursor-default'
                          }`}
                        >
                          <div
                            className={`heraldic-pennant relative flex min-h-[210px] flex-col items-center justify-center px-4 pt-6 pb-10 text-center sm:min-h-[245px] sm:px-5 sm:pt-7 sm:pb-12 ${
                              isCrimson ? 'bg-[#7E1721]' : 'bg-[#1B2D59]'
                            }`}
                          >
                            {/* Inner Stitched Gold Border */}
                            <div
                              aria-hidden="true"
                              className={`heraldic-pennant pointer-events-none absolute inset-2 border ${
                                isActive
                                  ? 'border-[#F2D583]'
                                  : 'border-[#C9A24A]/65'
                              }`}
                            />

                            {/* Heraldic Shield Emblem */}
                            <div className="relative z-10 flex h-14 w-12 items-center justify-center sm:h-16 sm:w-14">
                              <svg viewBox="0 0 64 74" className="absolute inset-0 h-full w-full" aria-hidden="true">
                                <path
                                  d="M6 6 L58 6 L58 38 C58 55 32 68 32 68 C32 68 6 55 6 38 Z"
                                  fill="#F5EBCD"
                                  stroke="#C9A24A"
                                  strokeWidth="3"
                                />
                              </svg>
                              <Icon
                                className={`relative z-10 h-6 w-6 sm:h-7 sm:w-7 ${
                                  isCrimson ? 'text-[#7E1721]' : 'text-[#1B2D59]'
                                }`}
                                strokeWidth={1.8}
                                aria-hidden="true"
                              />
                            </div>

                            <span className="font-royal-serif relative z-10 mt-4 text-[17px] font-semibold leading-snug text-[#FAF0D7] sm:text-[19px]">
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

              {/* Live Events Grid (shown automatically when events exist) */}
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
            </div>
          </section>

          {/* 5. About & Schedule Section (Deep Royal Midnight Navy) */}
          <section id="about" className="bg-royal-night py-14 text-[#F5EEDB] lg:py-24">
            <div className="site-container">
              {/* About */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5 }}
                className="text-center"
              >
                <h2 className="font-blackletter text-[36px] leading-tight text-[#F4E3B4] sm:text-[46px]">
                  About Midas Touch '27
                </h2>
                <GoldDiamondDivider light />
              </motion.div>

              <div className="mx-auto mt-10 grid max-w-[960px] grid-cols-1 items-center gap-8 md:grid-cols-12 md:gap-10">
                {/* Illuminated Drop-Cap Paragraph */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.5 }}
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

                {/* Institutional Facts with Gold Vertical Rule */}
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.5, delay: 0.1 }}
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
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.5 }}
                  className="text-center"
                >
                  <h2 className="font-blackletter text-[36px] leading-tight text-[#F4E3B4] sm:text-[46px]">
                    Schedule
                  </h2>
                  <GoldDiamondDivider light />
                </motion.div>

                <div className="relative mx-auto mt-10 max-w-[1000px]">
                  {/* Horizontal Dotted Gold Connector (Desktop) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-8 right-[16%] left-[16%] hidden border-t-2 border-dotted border-[#C9A24A]/65 md:block"
                  />

                  <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
                    {scheduleDays.map((item, idx) => (
                      <motion.div
                        key={item.numeral}
                        initial={{ opacity: 0, y: 24 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.25 }}
                        transition={{ duration: 0.45, delay: idx * 0.12, ease: [0.22, 1, 0.36, 1] }}
                        whileHover={{ y: -4 }}
                        className="relative z-10 text-center"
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
            </div>
          </section>

          {/* 6. Gallery Section (Textured Parchment with Framed Slots) */}
          <GallerySection />

          {/* 7. Registration Section (Crimson Damask + Rolled Parchment Scroll) */}
          <RegistrationForm
            events={events}
            preselectedEventId={preselectedEventId}
            onSuccess={(result) => {
              setNewPassData(result);
              loadEvents();
            }}
          />

          {/* 7. Contact Section (Textured Parchment, 3 Double-Bordered Cards) */}
          <section id="contact" className="bg-parchment-textured py-14 text-[#241914] lg:py-24">
            <div className="site-container">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5 }}
                className="text-center"
              >
                <h2 className="font-blackletter text-[40px] leading-tight text-[#7A1620] sm:text-[48px]">
                  Contact
                </h2>
                <GoldDiamondDivider />
              </motion.div>

              <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Card 1: Student & Staff Coordinators */}
                <motion.div
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: 0 }}
                  whileHover={{ y: -4 }}
                  className="rounded-[6px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs"
                >
                  <div className="h-full rounded-[4px] border border-[#D4C39D] p-6">
                    {coordinatorGroups.map((group, groupIdx) => (
                      <div
                        key={group.title}
                        className={groupIdx > 0 ? 'mt-6 border-t border-[#C9B387] pt-5' : ''}
                      >
                        <h3 className="font-blackletter text-[26px] leading-snug text-[#7A1620]">
                          {group.title}
                        </h3>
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
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: 0.1 }}
                  whileHover={{ y: -4 }}
                  className="rounded-[6px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs"
                >
                  <div className="h-full rounded-[4px] border border-[#D4C39D] p-6">
                    <h3 className="font-blackletter text-[26px] leading-snug text-[#7A1620]">
                      College
                    </h3>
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

                {/* Card 3: Venue & Embedded Map */}
                <motion.div
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: 0.2 }}
                  whileHover={{ y: -4 }}
                  className="rounded-[6px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs"
                >
                <div className="flex h-full flex-col justify-between rounded-[4px] border border-[#D4C39D] p-6">
                  <div>
                    <h3 className="font-blackletter text-[26px] leading-snug text-[#7A1620]">
                      Venue
                    </h3>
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
                        {/* Subtle Cartographic Grid */}
                        <g stroke="#CBB991" strokeWidth="0.7" opacity="0.7">
                          <line x1="0" y1="32" x2="320" y2="32" />
                          <line x1="0" y1="65" x2="320" y2="65" />
                          <line x1="0" y1="98" x2="320" y2="98" />
                          <line x1="80" y1="0" x2="80" y2="130" />
                          <line x1="160" y1="0" x2="160" y2="130" />
                          <line x1="240" y1="0" x2="240" y2="130" />
                        </g>
                        {/* Secondary Lanes */}
                        <path d="M18 96 Q110 88 195 104 T308 86" fill="none" stroke="#C5B083" strokeWidth="4" />
                        <path d="M126 12 L134 120" fill="none" stroke="#C5B083" strokeWidth="3.5" />
                        {/* Mettupalayam Road */}
                        <path d="M22 114 C96 86, 178 66, 298 22" fill="none" stroke="#A68C58" strokeWidth="8" strokeLinecap="round" />
                        <path d="M22 114 C96 86, 178 66, 298 22" fill="none" stroke="#F4EBDA" strokeWidth="4.5" strokeLinecap="round" />
                        {/* Road Label */}
                        <text
                          x="84"
                          y="102"
                          transform="rotate(-17 84 102)"
                          fill="#6E5738"
                          fontSize="8.5"
                          fontWeight="600"
                          style={{ fontFamily: 'Source Sans 3, sans-serif' }}
                        >
                          Mettupalayam Rd · NH 181
                        </text>
                        {/* KASC Campus Block */}
                        <rect x="132" y="34" width="54" height="30" rx="3" fill="#D9C59A" stroke="#9C8454" strokeWidth="1" />
                        {/* Location Pin */}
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
                          style={{ fontFamily: 'Cormorant Garamond, Georgia, serif' }}
                        >
                          KASC Campus
                        </text>
                        <text
                          x="184"
                          y="36"
                          fill="#5C4B3B"
                          fontSize="8"
                          style={{ fontFamily: 'Source Sans 3, sans-serif' }}
                        >
                          G.N. Mills Post
                        </text>
                        {/* Compass Rose */}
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
                      <span className="inline-flex items-center gap-1.5">
                        <span>Open in Google Maps</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </a>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>
      </main>

      {/* 8. Castle Battlement Footer */}
      <Footer />

      {/* Modals */}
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
    </div>
    </MotionConfig>
  );
}
