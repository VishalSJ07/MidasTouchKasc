# 🏆 MIDAS TOUCH 2027

### Organised by Department of English  
**Kongunadu Arts and Science College (Autonomous)**  
*Re-accredited with 'A+' Grade by NAAC • College of Excellence (UGC)*  
Coimbatore - 641 029, Tamil Nadu, India

---

## 🌟 Overview

**Midas Touch 2027** is an annual inter-collegiate flagship festival organized by the **Department of English**, **Kongunadu Arts and Science College**. The event commences in **March 2027** and features **7 competitive events**, an attendee registration system with instant digital delegate passes, and an internal **Organizer Operations Console** that provides real-time per-event registration metrics.

---

## 🚀 Key Updates & Configuration

1. **Host Institution & Department**:
   - Host: **Department of English, Kongunadu Arts and Science College (Autonomous)**
   - Commencement Year: **2027** (Schedule set for March 2027 at KASC Campus, Coimbatore).
   - Ticket Pass Prefix: `MIDAS-2027-XXXX`.

2. **Clean Public Interface**:
   - In accordance with privacy and security for public event websites, the public-facing promotional **"Admin Portal" buttons** have been removed from the Navbar, Hero section, and About section.
   - Organizers can still seamlessly access the admin console anytime via **[http://localhost:5000/#admin](http://localhost:5000/#admin)** or via the discreet *Admin* link in the footer copyright line.

3. **7 Competitive Events**:
   - 7 pre-configured events with KASC campus venues and 2027 dates.
   - When the Department finalized event list is ready, organizers can update event names, rules, seat capacities, and timings directly through the **Admin Console** without touching code, or by editing [`server/data/events.json`](./server/data/events.json).

---

## 🛠️ Technical Stack

### Primary Stack (Rust + WebAssembly)

| Layer | Technologies |
| --- | --- |
| **Frontend (`client-rs/`)** | **Leptos `0.8`** (CSR / `wasm32-unknown-unknown`), **Trunk `0.22.2`** (`wasm-bindgen 0.2.130`, `wasm-opt -Oz`), **Tailwind CSS `v4`** |
| **Browser & UI APIs** | **`web-sys` `0.3`**, **`js-sys` `0.3`**, **`wasm-bindgen` `0.2`**, **`wasm-bindgen-futures` `0.4`** (Fetch, `Blob` downloads, `sessionStorage`, `IntersectionObserver`, Canvas confetti, `en-IN` locale formatting, print styles), inline Lucide SVG icons, CSS keyframe animations |
| **Frontend Utilities** | **`serde` `1`**, **`serde_json` `1`**, **`regex` `1`** (live event-sheet schema preview), **`console_error_panic_hook` `0.1`** |
| **Backend (`server-rs/`)** | **Axum `0.8`**, **Tokio `1`**, **`tower-http` `0.6`** (CORS, static/SPA serving, gzip & Brotli compression, cache/security headers) |
| **Auth & Security** | **`scrypt` `0.11`** (`N=16384, r=8, p=1, dkLen=64`), **`hmac` `0.12`** + **`sha2` `0.10`** (signed session tokens), **`subtle` `2`** (constant-time checks), **`base64` `0.22`**, **`hex` `0.4`**, **`rand` `0.8`** |
| **Backend Exports & Utils** | **`serde` `1`**, **`serde_json` `1`**, **`chrono` `0.4`** (IST timestamps), **`regex` `1`** (dynamic CSV & styled Excel `.xls` column derivation), **`percent-encoding` `2`** |
| **Persistence** | Flat-file JSON store under `server/data/` (`events.json`, `registrations.json`, `admin-auth.json`) with `tokio::sync::Mutex` write serialization, plus auto-synced per-event exports in `server/data/exports/` |
| **Assets & Typography** | WebP images, Web App Manifest, Google Fonts (`UnifrakturMaguntia`, `Cormorant Garamond`, `Source Sans 3`) |

### Legacy / Alternative Stack (Retained in Repo)

| Layer | Technologies |
| --- | --- |
| **Frontend (`client/`)** | React `19.3`, Vite `8.3`, Tailwind CSS `4.3`, Framer Motion `14.14`, Lucide React `1.74`, Axios `1.21`, `canvas-confetti` `1.9`, `qrcode` `1.5`, Oxlint `1.90` |
| **Backend (`server/`)** | Node.js (ESM), Express `4.21`, CORS `2.8` *(also declares `tesseract.js`, `@tesseract.js-data/eng`, `jimp` in `server/package.json`)* |

### Tooling, Scripts & Deployment

- **Monorepo orchestration**: `concurrently` `9.1` via root `package.json`
  - Rust stack (default): `npm run dev`, `npm run build`, `npm start`, `npm run client:rs:dev`, `npm run client:rs:build`, `npm run server:rs:build`
  - Legacy alternatives: `npm run dev:react`, `npm run build:react`, `npm run dev:node`, `npm run server:node`
- **CI / Static Hosting**: GitHub Actions + GitHub Pages (`.github/workflows/static.yml`, currently configured to build `client/` with `VITE_BASE_PATH: /MidasTouchKasc/`)

---

## ⚡ Quick Start

```bash
# Navigate to the project directory
cd "C:\Users\visha\.gemini\antigravity\scratch\midas-touch"

# Run full-stack application
npm start
```

- **Public Website**: [http://localhost:5000](http://localhost:5000)
- **Organizer Admin Console**: [http://localhost:5000/#admin](http://localhost:5000/#admin)  
  *(Requires the administrator passcode; validated server-side via scrypt hash)*
