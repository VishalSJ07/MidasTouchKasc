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
