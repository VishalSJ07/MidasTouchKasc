import React, { useState, useEffect, useRef } from 'react';
import {
  Camera,
  X,
  ChevronLeft,
  ChevronRight,
  Trophy,
  Sparkles,
  Building2,
  Users,
  Calendar,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Populate `imageUrl` (e.g. '/assets/gallery-1.webp') when photos are ready.
const GALLERY_ITEMS = [
  {
    id: 'gallery-1',
    number: '01',
    title: 'Grand Inauguration',
    caption:
      'Opening ceremony and lamp lighting welcoming inter-collegiate delegations to Midas Touch inside the Main Auditorium.',
    category: 'Ceremony',
    tags: ['Ceremony', 'Day 1', 'Main Auditorium'],
    Icon: Sparkles,
    imageUrl: '',
  },
  {
    id: 'gallery-2',
    number: '02',
    title: 'Technical & Hackathon Arena',
    caption:
      'Teams collaborate under the clock across coding sprints, rapid prototyping challenges, and live project showcases.',
    category: 'Technical',
    tags: ['Technical', 'Day 2', 'Innovation Labs'],
    Icon: Calendar,
    imageUrl: '',
  },
  {
    id: 'gallery-3',
    number: '03',
    title: 'Cultural & Stage Spotlight',
    caption:
      'Drama, literary performance, music, and stage craft lighting up the campus throughout the festival.',
    category: 'Cultural',
    tags: ['Cultural', 'Stage Events', 'Drama'],
    Icon: Camera,
    imageUrl: '',
  },
  {
    id: 'gallery-4',
    number: '04',
    title: 'Business & Debate Forum',
    caption:
      'Boardroom strategy, quiz rounds, and parliamentary debate testing rhetoric, wit, and sharp thinking.',
    category: 'Conclave',
    tags: ['Conclave', 'Debate', 'Quiz'],
    Icon: Users,
    imageUrl: '',
  },
  {
    id: 'gallery-5',
    number: '05',
    title: 'Campus & Central Quad',
    caption:
      'Delegations gathering across the heritage lawns and courtyards of Kongunadu Arts and Science College, Coimbatore.',
    category: 'Campus',
    tags: ['Campus', 'KASC', 'Coimbatore'],
    Icon: Building2,
    imageUrl: '',
  },
  {
    id: 'gallery-6',
    number: '06',
    title: 'Rolling Championship Trophy',
    caption:
      'Valedictory gala celebrating standout performers and presenting the prestigious Rolling Championship Trophy.',
    category: 'Awards',
    tags: ['Awards', 'Day 3', 'Valediction'],
    Icon: Trophy,
    imageUrl: '',
  },
];

function getRelativeOffset(index, current, total) {
  let diff = index - current;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export default function GallerySection() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const touchStartX = useRef(null);

  const total = GALLERY_ITEMS.length;
  const populatedItems = GALLERY_ITEMS.filter((item) => Boolean(item.imageUrl));
  const activeLightboxItem = lightboxIndex !== null ? populatedItems[lightboxIndex] : null;

  const goPrev = () => setCurrentIndex((prev) => (prev - 1 + total) % total);
  const goNext = () => setCurrentIndex((prev) => (prev + 1) % total);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (lightboxIndex !== null) {
        if (e.key === 'Escape') setLightboxIndex(null);
        if (e.key === 'ArrowRight' && populatedItems.length > 1) {
          setLightboxIndex((prev) => (prev + 1) % populatedItems.length);
        }
        if (e.key === 'ArrowLeft' && populatedItems.length > 1) {
          setLightboxIndex((prev) => (prev - 1 + populatedItems.length) % populatedItems.length);
        }
        return;
      }
      if (e.key === 'ArrowRight') {
        setCurrentIndex((prev) => (prev + 1) % total);
      }
      if (e.key === 'ArrowLeft') {
        setCurrentIndex((prev) => (prev - 1 + total) % total);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, populatedItems.length, total]);

  const handleOpenPhoto = (item) => {
    if (!item.imageUrl) return;
    const idx = populatedItems.findIndex((p) => p.id === item.id);
    if (idx !== -1) setLightboxIndex(idx);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (delta > 45) goPrev();
    else if (delta < -45) goNext();
  };

  return (
    <section
      id="gallery"
      className="bg-parchment-textured flex flex-1 flex-col justify-center overflow-x-clip border-t border-[#C9B387] py-12 text-[#241914] sm:py-16 lg:py-20"
    >
      <div className="site-container w-full">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-xl text-center"
        >
          <h1 className="font-blackletter text-[40px] leading-tight text-[#7A1620] sm:text-[50px]">
            Gallery
          </h1>
          <div className="mx-auto mt-3 flex items-center justify-center gap-3" aria-hidden="true">
            <span className="h-px w-20 bg-[#B48A3B]/65 sm:w-28" />
            <span className="h-2 w-2 rotate-45 bg-[#C9A24A]" />
            <span className="h-px w-20 bg-[#B48A3B]/65 sm:w-28" />
          </div>
          <p className="font-royal-serif mt-3 text-[17.5px] font-medium text-[#5C4B3B]">
            {populatedItems.length > 0
              ? 'Swipe or click through captured moments from Midas Touch.'
              : 'Highlights from our stages, arenas, and awards gala — photos will be added soon.'}
          </p>
        </motion.div>

        {/* Depth Card Carousel */}
        <div
          className="relative mx-auto mt-10 flex min-h-[340px] w-full max-w-[1040px] items-center justify-center sm:mt-12 sm:min-h-[370px]"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          role="region"
          aria-roledescription="carousel"
          aria-label="Midas Touch gallery highlights"
        >
          {GALLERY_ITEMS.map((item, idx) => {
            const offset = getRelativeOffset(idx, currentIndex, total);
            const isCenter = offset === 0;
            const isLeft = offset === -1;
            const isRight = offset === 1;
            const isSide = isLeft || isRight;
            const Icon = item.Icon;
            const hasPhoto = Boolean(item.imageUrl);

            const transform = isCenter
              ? 'translate3d(0%, 0, 0) scale(1)'
              : isLeft
              ? 'translate3d(-60%, 0, 0) scale(0.84)'
              : isRight
              ? 'translate3d(60%, 0, 0) scale(0.84)'
              : offset < 0
              ? 'translate3d(-85%, 0, 0) scale(0.75)'
              : 'translate3d(85%, 0, 0) scale(0.75)';

            const cardStyle = {
              transform,
              opacity: isCenter ? 1 : isSide ? 0.55 : 0,
              zIndex: isCenter ? 30 : isSide ? 10 : 0,
              background: isCenter
                ? 'linear-gradient(135deg, #FFFBF3 0%, #FAF2E3 56%, #F4E8D4 100%)'
                : '#EFE3CA',
              backfaceVisibility: 'hidden',
              willChange: 'transform, opacity',
              transition:
                'transform 0.44s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.34s ease',
            };

            return (
              <article
                key={item.id}
                style={cardStyle}
                aria-hidden={!isCenter}
                onClick={isSide ? () => setCurrentIndex(idx) : undefined}
                className={`flex w-full max-w-[540px] flex-col justify-between overflow-hidden rounded-[22px] border border-[#E4D5BB] ${
                  isCenter
                    ? 'relative z-30 shadow-[0_24px_60px_rgba(44,28,16,0.16),0_4px_14px_rgba(44,28,16,0.08)] sm:absolute'
                    : isSide
                    ? 'absolute hidden cursor-pointer shadow-[0_14px_30px_rgba(44,28,16,0.1)] sm:flex'
                    : 'pointer-events-none absolute hidden sm:flex'
                }`}
              >
                {hasPhoto && (
                  <button
                    type="button"
                    tabIndex={isCenter ? 0 : -1}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isCenter) handleOpenPhoto(item);
                      else setCurrentIndex(idx);
                    }}
                    className="no-depth relative aspect-[16/9] w-full overflow-hidden bg-[#E8DAC0] cursor-pointer"
                    aria-label={`Open ${item.title} photo`}
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </button>
                )}

                <div className={`relative flex flex-col justify-between p-7 sm:p-9 ${hasPhoto ? '' : 'min-h-[310px] sm:min-h-[330px]'}`}>
                  {/* Subtle Top-Right Watermark Icon */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-6 top-6 text-[#9C825C]/25 sm:right-8 sm:top-7"
                  >
                    <Icon className="h-9 w-9" strokeWidth={1.6} />
                  </span>

                  <div>
                    <h2 className="font-royal-serif pr-12 text-[30px] font-bold leading-tight text-[#241914] sm:text-[36px]">
                      {item.title}
                    </h2>

                    <p className="mt-3 text-[15px] leading-[1.65] text-[#554434] sm:text-[16px]">
                      {item.caption}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-2">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-[6px] border border-[#E0D1B4] bg-[#EFE5D1]/85 px-2.5 py-1 text-[12px] font-semibold text-[#4B392A]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-7 flex flex-wrap items-center gap-2.5 border-t border-[#E6D7BE] pt-5">
                    {hasPhoto ? (
                      <button
                        type="button"
                        tabIndex={isCenter ? 0 : -1}
                        onClick={() => handleOpenPhoto(item)}
                        className="ui-transition inline-flex items-center gap-1.5 rounded-[8px] bg-[#E8DCC6] px-3.5 py-2 text-[13px] font-semibold text-[#241914] hover:bg-[#7A1620] hover:text-[#FAF1DC] cursor-pointer"
                      >
                        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View photo</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#ECE2CE] px-3.5 py-2 text-[13px] font-semibold text-[#5C4B3B]">
                        <Camera className="h-3.5 w-3.5 text-[#7A1620]" aria-hidden="true" />
                        <span>Photo coming soon</span>
                      </span>
                    )}

                    <span className="inline-flex items-center rounded-[8px] border border-[#E4D5BB] bg-[#F7EFE0]/80 px-3.5 py-2 text-[13px] font-medium text-[#6B5744]">
                      Frame {item.number} / {String(total).padStart(2, '0')}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Centered Arrow + Pill Dots Controls */}
        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous gallery card"
            className="ui-transition flex h-10 w-10 items-center justify-center rounded-full border border-[#DFD0B5] bg-[#FFFDF8] text-[#241914] shadow-[0_6px_16px_rgba(44,28,16,0.1)] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
          >
            <ChevronLeft className="h-4.5 w-4.5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2" role="tablist" aria-label="Gallery slides">
            {GALLERY_ITEMS.map((item, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Show ${item.title}`}
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-2 rounded-full transition-[width,background-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                    isActive
                      ? 'w-7 bg-[#7A1620]'
                      : 'w-2 bg-[#CBB99B] hover:bg-[#9E845C]'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next gallery card"
            className="ui-transition flex h-10 w-10 items-center justify-center rounded-full border border-[#DFD0B5] bg-[#FFFDF8] text-[#241914] shadow-[0_6px_16px_rgba(44,28,16,0.1)] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
          >
            <ChevronRight className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Lightbox Modal (active once photos are added) */}
      <AnimatePresence>
        {activeLightboxItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLightboxIndex(null)}
              className="fixed inset-0 bg-[#080C1B]/80"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 w-full max-w-3xl rounded-[14px] border border-[#C9A24A] bg-[#EFE3CA] p-1.5 text-[#241914] shadow-2xl"
            >
              <div className="relative rounded-[10px] border border-[#B9A378] bg-[#FAF4E6] p-4 sm:p-5">
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  aria-label="Close photo"
                  className="ui-transition absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-[5px] border border-[#B9A378] bg-[#EAE0C5] text-[#4C3D2E] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="overflow-hidden rounded-[8px] border border-[#D4C39D] bg-[#101422]">
                  <img
                    src={activeLightboxItem.imageUrl}
                    alt={activeLightboxItem.title}
                    className="mx-auto max-h-[70vh] w-auto object-contain"
                  />
                </div>

                <div className="mt-3.5 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center sm:gap-4">
                  <div>
                    <div className="text-[12px] font-semibold text-[#7A1620]">
                      {activeLightboxItem.category}
                    </div>
                    <h3 className="font-royal-serif text-[22px] font-bold text-[#241914]">
                      {activeLightboxItem.title}
                    </h3>
                    <p className="text-[14px] text-[#5C4B3B]">{activeLightboxItem.caption}</p>
                  </div>

                  {populatedItems.length > 1 && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxIndex(
                            (prev) => (prev - 1 + populatedItems.length) % populatedItems.length
                          )
                        }
                        aria-label="Previous photo"
                        className="ui-transition flex h-9 w-9 items-center justify-center rounded-[5px] border border-[#B9A378] bg-[#EAE0C5] text-[#241914] hover:border-[#7A1620] cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxIndex((prev) => (prev + 1) % populatedItems.length)
                        }
                        aria-label="Next photo"
                        className="ui-transition flex h-9 w-9 items-center justify-center rounded-[5px] border border-[#B9A378] bg-[#EAE0C5] text-[#241914] hover:border-[#7A1620] cursor-pointer"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
