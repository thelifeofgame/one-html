# OneHTML Platform (`one-html`)

> **One HTML, Infinite Worlds.**  
> A high-performance, dual-origin sandbox hosting and playback platform for standalone single-file HTML5 games, WebGL visual showcases, offline developer tools, and generative AI artifacts.

<p>
  <a href="https://onehtmlapp.com"><img src="https://onehtmlapp.com/badge/oklch-wcag-palette-lab.svg" alt="Play on OneHTML" /></a>
</p>

**Live Platform:** [onehtmlapp.com](https://onehtmlapp.com) · [Interactive Preview Runner](https://onehtmlapp.com/preview) · [Holiday Fireworks Card Maker](https://onehtmlapp.com/card) · [Launch Hub](https://onehtmlapp.com/launch)

---

## 🌐 Explore OneHTML Guides & Hubs

- **[Claude Artifacts Viewer & Permanent HTML Hosting](https://onehtmlapp.com/claude-artifacts-viewer)** — Paste Claude Artifacts HTML or Markdown and launch instantly in an isolated zero-trust sandbox.
- **[Run HTML File Online Free](https://onehtmlapp.com/run-html-online)** — Drag & drop any standalone `.html` file or share via instant `#code=` URL hash with zero account required.
- **[ChatGPT & Codex HTML5 Runner](https://onehtmlapp.com/chatgpt-html-runner)** — Run, test, and publish GPT-5 & Codex single-file games and visual demos.
- **[10 Free Offline Single-File Developer Tools](https://onehtmlapp.com/offline-developer-tools)** — Zero-upload (`connect-src 'none'`) OKLCH palette lab, JWT/Diff/Cron Swissknife, CSV/SQL pivot bench, Mermaid studio, and more.

---

## 🌟 Overview

**OneHTML** is designed specifically for the modern generative AI era (Claude Artifacts, OpenAI Codex/GPT-5+ single-file demos, v0/Cursor HTML builds). It allows creators to upload, version, review, and execute rich, standalone HTML5 applications within strict, cryptographically verified sandbox origins.

### Core Features

1. **Dual-Origin Security Sandbox**:
   - Primary site origin (`SITE_ORIGIN`, e.g. `https://onehtmlapp.com`) for user authentication, community discovery, search, and work management.
   - Isolated sandbox origin (`SANDBOX_ORIGIN`, e.g. `https://sandbox.onehtmlapp.com`) for zero-trust client-side HTML execution with `X-Robots-Tag: noindex, nofollow`.
   - Signed, time-bounded Play Tickets (`src/play-tickets.js`) prevent cross-origin leaks and unauthorized framing.
2. **Immutable Version Archival**:
   - Content-addressable storage for HTML versions with SHA-256 integrity verification.
   - Full version history, rollback, and community remix support.
3. **Multi-Provider & Cloudflare Ready**:
   - Runs locally on Node.js (`>=22.5`) with native SQLite.
   - Natively deployable to Cloudflare Workers + D1 Database + KV/R2 Object Storage.
4. **Authentication & Community**:
   - Native Google OAuth 2.0 integration + secure session management.
   - Likes, bookmarks, live play counts, embeddable `/embed/:id` players, and live `/badge/:id.svg` badges.

---

## 🚀 Quick Start

### Prerequisites
- Node.js >= 22.5 (Native SQLite support enabled)

### Local Development
```bash
# Install dependencies
npm install

# Start local dev server with SQLite
npm run dev
# Open http://localhost:4391
```

### Self-Hosted Public Preview
```bash
# Bind to public IP for quick showcase
bash scripts/start-ip.sh <YOUR_SERVER_IP>
```

### Cloudflare Deployment
```bash
# Setup D1 and R2 bindings
npm run cf:setup

# Deploy to Cloudflare Workers
npm run cf:deploy
```

---

## 📁 Repository Structure

```
├── collections/          # Curated standalone single-file HTML5 archives (34 verified works)
├── docs/                 # Launch playbooks, curation SOP, and Awesome Single-File HTML list
├── migrations/           # Database schema migrations (SQLite / Cloudflare D1)
├── public/               # Frontend assets, responsive UI layout, covers, and isolated player frame
├── scripts/              # Dev server runner, Cloudflare manager, cover capture & IndexNow scripts
├── src/
│   ├── worker.js         # Unified Cloudflare Worker / Node HTTP entrypoint & SSR renderer
│   ├── seo-meta.js       # Curated SEO metadata, dynamic UGC meta generator & quality gate
│   ├── topics-meta.js    # Curated topic hubs & leaderboard metadata
│   ├── guides-meta.js    # High-intent search guide landing pages
│   ├── holiday-card.js   # Interactive /card HTML5 fireworks greeting card studio
│   ├── archive.js        # Content-addressable HTML storage & versioning
│   ├── google-auth.js    # Google OAuth 2.0 authentication flow
│   ├── play-tickets.js   # Cryptographically signed sandbox launch tickets
│   └── security.js       # HTML validation, CSP policies, and sanitization
└── tests/                # Automated test suites for auth, runtime, SEO, and platform
```

---

## 📄 License
Private & Proprietary. All rights reserved.
