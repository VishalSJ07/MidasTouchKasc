import React, { useState, useEffect } from 'react';
import { Camera, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Populate `imageUrl` (e.g. '/assets/gallery-1.jpg') when photos are ready.
const GALLERY_ITEMS = [
  {
    id: 'gallery-1',
    number: '01',
    title: 'Grand Inauguration',
    caption: 'Opening ceremony & lamp lighting at the Main Auditorium',
    category: 'Ceremony',
    imageUrl: '',
  },
  {
    id: 'gallery-2',
    number: '02',
    title: 'Technical & Hackathon Arena',
    caption: 'Inter-collegiate coding, prototyping, and pitch sessions',
    category: 'Technical',
    imageUrl: '',
  },
  {
    id: 'gallery-3',
    number: '03',
    title: 'Cultural & Stage Spotlight',
    caption: 'Music, drama, and performing arts showcases on stage',
    category: 'Cultural',
    imageUrl: '',
  },
  {
    id: 'gallery-4',
    number: '04',
    title: 'Business & Debate Forum',
    caption: 'Boardroom strategy, quiz rounds, and parliamentary debate',
    category: 'Conclave',
    imageUrl: '',
  },
  {
    id: 'gallery-5',
    number: '05',
    title: 'Campus & Central Quad',
    caption: 'Delegates gathering across Kongunadu Arts and Science College',
    category: 'Campus',
    imageUrl: '',
  },
  {
    id: 'gallery-6',
    number: '06',
    title: 'Rolling Championship Trophy',
    caption: 'Valedictory gala and overall champions presentation',
    category: 'Awards',
    imageUrl: '',
  },
];

export default function GallerySection() {
  const [activeIndex, setActiveIndex] = useState(null);
  const populatedItems = GALLERY_ITEMS.filter((item) => Boolean(item.imageUrl));
  const activeItem = activeIndex !== null ? populatedItems[activeIndex] : null;

  useEffect(() => {
    if (activeIndex === null) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight' && populatedItems.length > 1) {
        setActiveIndex((prev) => (prev + 1) % populatedItems.length);
      }
      if (e.key === 'ArrowLeft' && populatedItems.length > 1) {
        setActiveIndex((prev) => (prev - 1 + populatedItems.length) % populatedItems.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, populatedItems.length]);

  const handleOpenItem = (item) => {
    if (!item.imageUrl) return;
    const idx = populatedItems.findIndex((p) => p.id === item.id);
    if (idx !== -1) setActiveIndex(idx);
  };

  return (
    <section
      id="gallery"
      className="bg-parchment-textured border-t border-[#C9B387] py-14 text-[#241914] lg:py-24"
    >
      <div className="site-container">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="font-blackletter text-[40px] leading-tight text-[#7A1620] sm:text-[48px]">
            Gallery
          </h2>
          <div className="mx-auto mt-3 flex items-center justify-center gap-3" aria-hidden="true">
            <span className="h-px w-20 bg-[#B48A3B]/65 sm:w-28" />
            <span className="h-2 w-2 rotate-45 bg-[#C9A24A]" />
            <span className="h-px w-20 bg-[#B48A3B]/65 sm:w-28" />
          </div>
          <p className="font-royal-serif mt-4 text-[18px] font-medium text-[#5C4B3B]">
            {populatedItems.length > 0
              ? 'Captured moments from Midas Touch stages, competitions, and celebrations.'
              : 'Highlights from our stages, arenas, and awards gala — photos will be added soon.'}
          </p>
        </motion.div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {GALLERY_ITEMS.map((item, idx) => {
            const hasPhoto = Boolean(item.imageUrl);

            return (
              <motion.figure
                key={item.id}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.42,
                  delay: Math.min(idx * 0.06, 0.3),
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ y: -5, transition: { duration: 0.2 } }}
                className="group rounded-[8px] border border-[#B9A378] bg-[#F4EBDA] p-1.5 shadow-xs hover:shadow-md"
              >
                <div className="flex h-full flex-col overflow-hidden rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6]">
                  {hasPhoto ? (
                    <button
                      type="button"
                      onClick={() => handleOpenItem(item)}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-[#E8DAC0] cursor-pointer"
                      aria-label={`View ${item.title} photo`}
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute left-3 top-3 rounded-[4px] border border-[#C9A24A]/70 bg-[#101422]/80 px-2 py-0.5 text-[11px] font-semibold text-[#F4E3B4]">
                        {item.category}
                      </span>
                    </button>
                  ) : (
                    <div className="relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden bg-[#EDE0C4] p-5 text-center">
                      {/* Corner Manuscript Brackets */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-3 left-3 h-4 w-4 border-t-2 border-l-2 border-[#C9A24A]/75"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-3 right-3 h-4 w-4 border-t-2 border-r-2 border-[#C9A24A]/75"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b-2 border-l-2 border-[#C9A24A]/75"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-[#C9A24A]/75"
                      />

                      <span className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-full border border-[#C9A24A] bg-[#F6EEDB] text-[#7A1620] shadow-xs">
                        <Camera className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-[12px] font-bold tracking-wider uppercase text-[#7A1620]">
                        Frame {item.number} · {item.category}
                      </span>
                      <span className="mt-1 text-[13px] italic text-[#5C4B3B]">
                        Photo coming soon
                      </span>
                    </div>
                  )}

                  <figcaption className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h3 className="font-royal-serif text-[20px] font-bold leading-snug text-[#241914]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-[14px] leading-relaxed text-[#5C4B3B]">
                        {item.caption}
                      </p>
                    </div>
                  </figcaption>
                </div>
              </motion.figure>
            );
          })}
        </div>
      </div>

      {/* Lightbox Modal (active once photos are added) */}
      <AnimatePresence>
        {activeItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveIndex(null)}
              className="fixed inset-0 bg-[#080C1B]/85 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 w-full max-w-3xl rounded-[8px] border border-[#C9A24A] bg-[#EFE3CA] p-1.5 text-[#241914] shadow-2xl"
            >
              <div className="relative rounded-[6px] border border-[#B9A378] bg-[#FAF4E6] p-4 sm:p-5">
                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  aria-label="Close photo"
                  className="ui-transition absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-[5px] border border-[#B9A378] bg-[#EAE0C5] text-[#4C3D2E] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="overflow-hidden rounded-[6px] border border-[#D4C39D] bg-[#101422]">
                  <img
                    src={activeItem.imageUrl}
                    alt={activeItem.title}
                    className="mx-auto max-h-[70vh] w-auto object-contain"
                  />
                </div>

                <div className="mt-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[12px] font-semibold text-[#7A1620]">
                      {activeItem.category}
                    </div>
                    <h3 className="font-royal-serif text-[22px] font-bold text-[#241914]">
                      {activeItem.title}
                    </h3>
                    <p className="text-[14px] text-[#5C4B3B]">{activeItem.caption}</p>
                  </div>

                  {populatedItems.length > 1 && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveIndex(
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
                          setActiveIndex((prev) => (prev + 1) % populatedItems.length)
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
