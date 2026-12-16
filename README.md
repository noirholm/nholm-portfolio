# NOIRHOLM (`nholm`) — Interactive Portfolio & Private Resume Vault

[![HTML5](https://img.shields.io/badge/HTML5-Zero--Build-050505?style=flat-square&logo=html5&logoColor=d2d2d7)](#tech-stack)
[![Three.js](https://img.shields.io/badge/WebGL-Three.js-050505?style=flat-square&logo=threedotjs&logoColor=d2d2d7)](#visual--motion-architecture)
[![Cloudflare Workers](https://img.shields.io/badge/Backend-Cloudflare_Workers_+_KV-9a0002?style=flat-square&logo=cloudflare&logoColor=ffffff)](#privacy-first-resume-vault)
[![License](https://img.shields.io/badge/License-All_Rights_Reserved-141418?style=flat-square)](#license)

A dark-noir, editorial interactive portfolio for **Noirholm (`nholm`)** — combining AI & prompt engineering, vibe-coded full-stack web products, custom Android systems, and dark monochrome visual direction into a zero-build, hardware-accelerated web experience paired with a Telegram-gated private resume vault.

---

## Visual & Motion Architecture

Every interaction is designed around a monochrome obsidian palette (`#050505` / `#d2d2d7`) with a single restrained crimson accent (`#9a0002`):

- **Calligraphic Signature Preloader (`nholm.` → `noirholm.`)** — A glowing crimson pen tip draws the signature strokes in sequence, expands into the full wordmark with a single continuous underline, and hands off seamlessly into the hero canvas.
- **192-Frame Scroll-Scrubbed Cinema Hero** — Auto-plays an opening sequence into a live 192-frame WebP canvas scrubbed smoothly by scroll progress with synchronized typography parting and ambient audio cues.
- **Threshold-Triggered Stroke-Drawing Navbar** — Starts centered at the top of the page with the brand hidden; crossing the hero fade-out threshold automatically glides the nav links to the right while a crimson dot traces `NOIRHOLM` stroke-by-stroke and settles as the signature period mark (`NOIRHOLM.`). Scrolling back to the top reverses cleanly.
- **4D Interactive Selected Work Stack** — Scroll- and drag-responsive WebGL/DOM showcase featuring live case studies (**Orizino**, **Kagemi**, **Ndroix**, **Project Xpider**) with desktop/mobile responsive art direction and full case-study modals.
- **Three-Beat WebGL Architectural Tunnel (About)** — A Three.js corridor transitioning across three text-synced lighting states: foggy monochrome haze → clear studio neutral gray → deep obsidian contrast lit by soft crimson light spilling between rotating architectural joints into the `nholm.` end plate.
- **Footer-Docked Ambient Music Player (`CANON-EVENT`)** — Plays ambient audio with a collapsible 3-bar equalizer (auto-hides when paused) and smoothly glides from the bottom-left corner into a centered dock above the footer hairline at the end of the page.

---

## Privacy-First Resume Vault

Rather than exposing a public PDF or personal contact details in static HTML, the portfolio routes resume requests through a dedicated **Cloudflare Workers + KV + Telegram** backend (`resume-vault-worker/`):

1. A visitor submits a resume request (name, email, role/note) from the portfolio modal.
2. The Worker stores the pending request in **Cloudflare KV** and sends an instant notification to Telegram with inline **Approve** / **Decline** buttons.
3. On approval, the Worker mints a single-use, 24-hour expiring download token backed by the private PDF stored exclusively in KV (never committed to Git).
4. Delivery happens either automatically via optional [Resend](https://resend.com) email or directly back in Telegram as a one-time link.

---

## Repository Structure

```text
noirholm-portfolio/
├── index.html                        # Production entry point (loads relative ./assets/*)
├── assets/
│   ├── audio/                        # Ambient soundtrack (canon-event.mp3) & hero walk SFX
│   ├── img/                          # Optimized WebP/JPG project visuals & nholm. signature
│   └── hero-frames/                  # 192-frame scroll-scrubbed hero sequence (WebP)
├── standalone/
│   └── noirholm_portfolio.html       # Self-contained single-file HTML build (works offline)
├── resume-vault-worker/              # Cloudflare Workers + KV Telegram-gated backend
│   ├── src/worker.ts                 # Worker API, Telegram webhook handler & token vault
│   ├── wrangler.toml                 # Cloudflare Wrangler configuration template
│   ├── package.json                  # Worker scripts & TypeScript/Wrangler dependencies
│   ├── tsconfig.json                 # TypeScript compiler configuration
│   └── README.md                     # Backend setup, KV upload & webhook deployment guide
├── .gitignore                        # Excludes secrets, local env files, PDFs & build caches
├── LICENSE                           # Usage & brand protection notice
└── README.md                         # Project documentation
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Semantic HTML5, Tailwind CSS (CDN), Vanilla ES6+ JavaScript, Custom CSS Animations |
| **3D & Graphics** | Three.js (WebGL corridor, PMREM studio lighting, `FogExp2`), HTML5 2D Canvas, Inline SVG |
| **Media Pipeline** | 192× WebP image sequence, Web Audio / HTML5 Audio with smooth gain fades |
| **Resume Backend** | Cloudflare Workers (TypeScript), Cloudflare KV, Telegram Bot API, optional Resend API |
| **Hosting** | Static zero-build deployment (GitHub Pages, Cloudflare Pages, Vercel, or Netlify) |

---

## Local Development

Because `index.html` loads local audio, WebP sequences, and Three.js textures via relative paths, run it through any local static server:

```bash
# Option 1: Node.js
npx serve .

# Option 2: Python 3
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

> **Offline Preview:** Open `standalone/noirholm_portfolio.html` directly in any modern browser with zero server setup.

---

## Deployment

### Static Site (Zero Build Step)

Deploy the repository root (`index.html` + `assets/`) directly to any static host:

- **GitHub Pages:** Push to `main` → **Settings → Pages → Deploy from a branch (`main` / `/root`)**.
- **Cloudflare Pages / Vercel / Netlify:** Connect the repository with **Build command:** *(empty)* and **Output directory:** `.`

### Resume Vault Backend (`resume-vault-worker/`)

See [`resume-vault-worker/README.md`](./resume-vault-worker/README.md) for full instructions on creating the `VAULT_KV` namespace, uploading your private PDF, configuring encrypted secrets, and registering the Telegram webhook.

### Security Checklist Before Publishing

- Never commit `.dev.vars`, `.env`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `RESEND_API_KEY`, or private resume PDFs to a public repository.
- Keep `wrangler.toml` free of secret credentials and restrict `ALLOWED_ORIGIN` to your live production domain once deployed.

---

## License

Copyright © 2026 **Noirholm (`nholm`)**. All Rights Reserved.  
Source code is published for portfolio inspection and reference; the **Noirholm / `nholm`** brand identity, bespoke signature assets, photography, audio, and case-study media may not be redistributed or reused as a template without prior permission.
