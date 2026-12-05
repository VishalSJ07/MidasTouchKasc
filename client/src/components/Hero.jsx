import React from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';

function CastleIllustration() {
  return (
    <motion.svg
      initial={{ opacity: 0, scale: 0.94, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
      viewBox="0 0 600 480"
      role="img"
      aria-label="Illustration of a medieval castle silhouetted against a glowing full moon"
      className="h-auto w-full max-w-[540px] select-none drop-shadow-[0_12px_28px_rgba(4,7,18,0.65)]"
    >
      <defs>
        <radialGradient id="moonHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE89C" stopOpacity="0.95" />
          <stop offset="48%" stopColor="#E6B954" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#0E1630" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="moonCore" cx="45%" cy="42%" r="55%">
          <stop offset="0%" stopColor="#FFF5CC" />
          <stop offset="65%" stopColor="#F1C967" />
          <stop offset="100%" stopColor="#D79E3B" />
        </radialGradient>
        <linearGradient id="gateGlow" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFD875" />
          <stop offset="100%" stopColor="#D88B2A" />
        </linearGradient>
        <linearGradient id="towerMain" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1E2C54" />
          <stop offset="100%" stopColor="#111A36" />
        </linearGradient>
        <linearGradient id="towerShade" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#162142" />
          <stop offset="100%" stopColor="#0C1329" />
        </linearGradient>
        <linearGradient id="crimsonRoof" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9E1E2A" />
          <stop offset="100%" stopColor="#651018" />
        </linearGradient>
      </defs>

      {/* Night sky stars */}
      <motion.g
        fill="#F5E6B8"
        animate={{ opacity: [0.5, 0.9, 0.5] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <circle cx="58" cy="68" r="1.5" />
        <circle cx="118" cy="44" r="1.2" />
        <circle cx="164" cy="96" r="1.8" />
        <circle cx="220" cy="42" r="1.3" />
        <circle cx="468" cy="52" r="1.6" />
        <circle cx="526" cy="84" r="1.4" />
        <circle cx="552" cy="148" r="1.7" />
        <circle cx="84" cy="152" r="1.1" />
        <circle cx="496" cy="176" r="1.2" />
        <circle cx="42" cy="210" r="1.4" />
      </motion.g>

      {/* Full Moon & Soft Halo */}
      <motion.circle
        cx="332"
        cy="196"
        r="175"
        fill="url(#moonHalo)"
        animate={{ scale: [1, 1.04, 1], opacity: [0.85, 1, 0.85] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '332px 196px' }}
      />
      <circle cx="332" cy="196" r="118" fill="url(#moonCore)" />

      {/* Distant Outer Battlement Silhouette */}
      <path
        d="M52 444 L52 332 L72 332 L72 346 L94 346 L94 332 L114 332 L114 346 L136 346 L136 332 L156 332 L156 444 Z"
        fill="#0D142B"
      />
      <path
        d="M446 444 L446 328 L466 328 L466 344 L488 344 L488 328 L508 328 L508 344 L530 344 L530 328 L552 328 L552 444 Z"
        fill="#0D142B"
      />

      {/* Left Far Turret */}
      <rect x="82" y="256" width="54" height="188" fill="url(#towerShade)" />
      <polygon points="76,258 109,184 142,258" fill="url(#crimsonRoof)" />
      <line x1="109" y1="184" x2="109" y2="162" stroke="#D7A74B" strokeWidth="2.5" />
      <polygon points="109,164 134,171 109,178" fill="#9E1E2A" />
      <path d="M101 304 C101 294 117 294 117 304 L117 328 L101 328 Z" fill="#F4C764" opacity="0.85" />

      {/* Right Far Turret */}
      <rect x="466" y="246" width="56" height="198" fill="url(#towerShade)" />
      <polygon points="460,248 494,174 528,248" fill="url(#crimsonRoof)" />
      <line x1="494" y1="174" x2="494" y2="152" stroke="#D7A74B" strokeWidth="2.5" />
      <polygon points="494,154 520,161 494,168" fill="#9E1E2A" />
      <path d="M486 296 C486 286 502 286 502 296 L502 322 L486 322 Z" fill="#F4C764" opacity="0.85" />

      {/* Main Curtain Wall */}
      <rect x="134" y="302" width="334" height="142" fill="#131D3B" />
      {/* Wall Crenellations */}
      <path
        d="M134 302 L134 286 L154 286 L154 302 L174 302 L174 286 L194 286 L194 302 L408 302 L408 286 L428 286 L428 302 L448 302 L448 286 L468 286 L468 302 Z"
        fill="#19264B"
      />

      {/* Inner Left Tower */}
      <rect x="164" y="196" width="66" height="248" fill="url(#towerMain)" />
      <rect x="158" y="192" width="78" height="14" fill="#233466" />
      <polygon points="158,192 197,112 236,192" fill="url(#crimsonRoof)" />
      <line x1="197" y1="112" x2="197" y2="86" stroke="#E4C26B" strokeWidth="2.5" />
      <polygon points="197,88 228,96 197,104" fill="#A6202C" />
      <path d="M189 246 C189 234 205 234 205 246 L205 276 L189 276 Z" fill="#F4C764" />
      <path d="M189 322 C189 310 205 310 205 322 L205 352 L189 352 Z" fill="#E3AD49" opacity="0.8" />

      {/* Inner Right Tower */}
      <rect x="374" y="196" width="66" height="248" fill="url(#towerMain)" />
      <rect x="368" y="192" width="78" height="14" fill="#233466" />
      <polygon points="368,192 407,112 446,192" fill="url(#crimsonRoof)" />
      <line x1="407" y1="112" x2="407" y2="86" stroke="#E4C26B" strokeWidth="2.5" />
      <polygon points="407,88 438,96 407,104" fill="#A6202C" />
      <path d="M399 246 C399 234 415 234 415 246 L415 276 L399 276 Z" fill="#F4C764" />
      <path d="M399 322 C399 310 415 310 415 322 L415 352 L399 352 Z" fill="#E3AD49" opacity="0.8" />

      {/* Grand Central Keep */}
      <rect x="242" y="154" width="120" height="290" fill="url(#towerMain)" />
      {/* Keep Battlements */}
      <path
        d="M236 154 L236 138 L254 138 L254 154 L272 154 L272 138 L292 138 L292 154 L312 154 L312 138 L332 138 L332 154 L350 154 L350 138 L368 138 L368 154 Z"
        fill="#26386D"
      />
      {/* Central Spire */}
      <polygon points="264,138 302,44 340,138" fill="url(#crimsonRoof)" />
      <line x1="302" y1="44" x2="302" y2="18" stroke="#F0CF7B" strokeWidth="3" />
      <motion.polygon
        points="302,20 340,30 302,40"
        fill="#B22230"
        animate={{ scaleX: [1, 0.88, 1], skewY: [0, 3, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '302px 30px' }}
      />

      {/* Central Keep Windows */}
      <path d="M292 204 C292 188 312 188 312 204 L312 246 L292 246 Z" fill="#FFE08B" />
      <path d="M262 216 C262 206 274 206 274 216 L274 242 L262 242 Z" fill="#E6B24C" opacity="0.85" />
      <path d="M330 216 C330 206 342 206 342 216 L342 242 L330 242 Z" fill="#E6B24C" opacity="0.85" />

      {/* Gatehouse Arch & Glowing Portcullis */}
      <path
        d="M254 444 L254 342 C254 300 350 300 350 342 L350 444 Z"
        fill="#1E2D58"
        stroke="#2E427A"
        strokeWidth="3"
      />
      <motion.path
        d="M266 444 L266 352 C266 318 338 318 338 352 L338 444 Z"
        fill="url(#gateGlow)"
        animate={{ opacity: [0.88, 1, 0.88] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
      />
      {/* Portcullis Bars */}
      <g stroke="#2B1C10" strokeWidth="3" opacity="0.82">
        <line x1="284" y1="328" x2="284" y2="444" />
        <line x1="302" y1="324" x2="302" y2="444" />
        <line x1="320" y1="328" x2="320" y2="444" />
        <line x1="268" y1="358" x2="336" y2="358" />
        <line x1="266" y1="386" x2="338" y2="386" />
        <line x1="266" y1="414" x2="338" y2="414" />
      </g>

      {/* Stone Courtyard Base Line */}
      <rect x="30" y="442" width="540" height="8" rx="2" fill="#090E1E" />
    </motion.svg>
  );
}

export default function Hero({ onRegisterClick }) {
  return (
    <section
      id="home"
      className="bg-royal-night relative overflow-hidden border-b-2 border-[#C9A24A]/65 py-10 sm:py-12 lg:py-14"
    >
      <div className="site-container grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left Column: Official Seal, Royal Blackletter Title & CTAs */}
        <div className="lg:col-span-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.04 }}
            className="mb-5 flex items-center gap-4"
          >
            <motion.img
              whileHover={{ scale: 1.06, rotate: -2 }}
              src={`${import.meta.env.BASE_URL}assets/midas-touch-logo.png`}
              alt="Midas Touch official crest — PG Department of English, KASC"
              width={96}
              height={96}
              className="h-20 w-20 shrink-0 rounded-full object-contain drop-shadow-[0_6px_18px_rgba(228,194,107,0.35)] sm:h-24 sm:w-24"
            />
            <div className="border-l border-[#C9A24A]/55 pl-3.5">
              <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#E4C26B]">
                PG Department of English
              </p>
              <p className="font-royal-serif text-[16px] font-semibold text-[#F5EEDB]/90">
                Official Conclave Crest
              </p>
            </div>
          </motion.div>

          <h1 className="font-blackletter text-[52px] leading-[1.0] tracking-normal text-[#F4E3B4] sm:text-[66px] lg:text-[78px]">
            <motion.span
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="block"
            >
              Midas
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16 }}
              className="block"
            >
              Touch
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24 }}
              className="block text-[#E4C26B]"
            >
              '27
            </motion.span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.32 }}
            className="font-royal-serif mt-5 max-w-[500px] text-[19px] leading-[1.45] text-[#F5EEDB] sm:text-[21px]"
          >
            A national level inter-collegiate conclave. Compete for the Rolling Championship Trophy.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.4 }}
            className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] font-medium text-[#CBD2E4]"
          >
            <span className="inline-flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#E4C26B]" aria-hidden="true" />
              <span>March 2027</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#E4C26B]" aria-hidden="true" />
              <span>KASC Campus, Coimbatore</span>
            </span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.48 }}
            className="mt-7 flex flex-wrap items-center gap-3.5"
          >
            <motion.button
              type="button"
              onClick={onRegisterClick}
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="ui-transition inline-flex h-11 items-center justify-center rounded-[5px] border border-[#C9A24A] bg-[#7D1822] px-6 text-[15px] font-semibold text-[#FAF1DC] shadow-sm hover:bg-[#961D29] cursor-pointer"
            >
              Register now
            </motion.button>

            <motion.a
              href="#events"
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="ui-transition inline-flex h-11 items-center justify-center rounded-[5px] border border-[#C9A24A] bg-[#F4EBDA] px-6 text-[15px] font-semibold text-[#4E1017] hover:bg-[#FFF9ED]"
            >
              View events
            </motion.a>
          </motion.div>
        </div>

        {/* Right Column: Castle & Full Moon Illustration */}
        <div className="flex justify-center lg:col-span-6 lg:justify-end">
          <CastleIllustration />
        </div>
      </div>
    </section>
  );
}
