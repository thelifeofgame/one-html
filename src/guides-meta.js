export const GUIDE_SEO_CONFIG = {
  "claude-artifacts-viewer": {
    slug: "claude-artifacts-viewer",
    path: "/claude-artifacts-viewer",
    eyebrow: "Claude Artifacts Hosting & Viewer",
    title: "Claude Artifacts Viewer & Free Permanent HTML Hosting — OneHTML",
    description:
      "Paste, preview, and permanently host Claude Artifacts HTML5 apps online for free in a zero-trust sandbox. Auto-strips Markdown fences with instant share URLs.",
    heading: "Claude Artifacts Viewer & Free Permanent HTML Hosting",
    intro:
      "Built a single-file HTML5 game, interactive visualization, or developer utility with Claude Artifacts? Paste the raw Claude output directly into OneHTML to strip conversational prose and Markdown code fences automatically, run it in a dual-domain zero-trust sandbox, and publish a permanent link or iframe embed in seconds.",
    ctaLabel: "Paste & Run Claude Artifact in Preview →",
    ctaHref: "/preview",
    secondaryLabel: "Browse AI Artifacts Collection",
    secondaryHref: "/topics/ai-artifacts",
    steps: [
      {
        title: "1. Copy raw HTML or full Markdown output from Claude",
        body: "No manual cleanup required. Copy either the standalone HTML artifact or the entire assistant message containing ```html code blocks.",
      },
      {
        title: "2. Paste into OneHTML Preview for instant sandbox execution",
        body: "Click 'Paste AI Code' in /preview. OneHTML extracts the HTML document, flags any external CDN dependencies that break offline portability, and renders it at 60fps on sandbox.onehtmlapp.com.",
      },
      {
        title: "3. Share an instant #code= URL or publish a permanent /work/ page",
        body: "Generate a compressed /preview#code=... snapshot link without signing in, or publish to OneHTML for a permanent semantic slug, live SVG badge, and embeddable /embed/:id iframe player.",
      },
    ],
    highlights: [
      {
        title: "Zero-Trust Dual-Domain Isolation",
        body: "Every Claude Artifact runs on an isolated sandbox origin with strict CSP (connect-src 'none') so untrusted scripts can never access cookies or exfiltrate browser data.",
      },
      {
        title: "Auto AI Markdown Unwrap & Offline Audit",
        body: "Automatically strips ```html fences and warns when an AI-generated file relies on fragile external CDN scripts instead of pure inline HTML5.",
      },
      {
        title: "Permanent Hosting, Embeds & Remix Flow",
        body: "Unlike ephemeral chat links, published artifacts receive immutable version archives, downloadable .html provenance headers, and one-click Remix in Preview.",
      },
    ],
    faqs: [
      {
        q: "How do I host a Claude Artifact HTML file online for free?",
        a: "Open OneHTML Preview (/preview), click 'Paste AI Code' to paste your Claude HTML output, verify it runs in the live sandbox, and either copy an instant /preview#code= link or submit it for permanent hosting at /work/your-slug.",
      },
      {
        q: "Why does OneHTML run Claude Artifacts on a separate sandbox domain?",
        a: "Running user and AI-generated JavaScript on sandbox.onehtmlapp.com with strict CSP (connect-src 'none') prevents cross-site scripting (XSS), cookie theft, and silent third-party network beacons.",
      },
      {
        q: "What if my Claude Artifact uses Three.js, Canvas 2D, SVG, or Web Audio?",
        a: "Canvas 2D, WebGL/WebGL2, inline SVG, Web Audio API, and Web Crypto work natively inside OneHTML. For external libraries like Three.js, inline the script into your single HTML file (up to 2 MB) so it runs 100% offline forever.",
      },
      {
        q: "Can I embed my hosted Claude Artifact into Notion, Substack, or a personal blog?",
        a: "Yes. Every published creation includes a responsive /embed/:id iframe URL and a live shields-style /badge/:id.svg Markdown badge for GitHub READMEs.",
      },
    ],
    featuredIds: [
      "saltline",
      "cellular-automata-sandbox",
      "micro-transformer-viz",
      "daily-grid-tactics",
      "glsl-raymarching-studio",
      "oklch-wcag-palette-lab",
    ],
  },
  "run-html-online": {
    slug: "run-html-online",
    path: "/run-html-online",
    eyebrow: "Online HTML5 Sandbox Runner",
    title: "Run HTML File Online Free — Isolated HTML5 Sandbox Runner — OneHTML",
    description:
      "Run any single-file HTML, CSS & JavaScript code online instantly in an isolated zero-trust sandbox. Drag-and-drop .html files, share links, or embed anywhere.",
    heading: "Run HTML File Online Free in an Isolated Sandbox",
    intro:
      "Need a fast, safe way to test, preview, or share a single .html file online without configuring GitHub Pages, Vercel, or local servers? Drop your HTML, CSS, and JavaScript into OneHTML's browser runner to execute Canvas games, WebGL shaders, and interactive tools immediately with desktop/mobile viewport toggles.",
    ctaLabel: "Open Live HTML Runner (/preview) →",
    ctaHref: "/preview",
    secondaryLabel: "Explore All 30 Live Examples",
    secondaryHref: "/",
    steps: [
      {
        title: "1. Drag & drop an .html file or paste code directly",
        body: "OneHTML accepts self-contained HTML5 documents up to 2 MB, complete with inline <style>, <script>, SVG, Canvas, and WebGL shaders.",
      },
      {
        title: "2. Test live with auto-run & viewport switching",
        body: "Edit code on the left and watch the isolated sandbox iframe update in 400ms on the right. Toggle between Desktop, Tablet, and Mobile layouts or go fullscreen.",
      },
      {
        title: "3. Share via URL hash or publish for permanent discovery",
        body: "Compress small demos directly into a serverless /preview#code=... link, or publish to the OneHTML gallery so anyone can play, fork, and embed your file.",
      },
    ],
    highlights: [
      {
        title: "No Account Required to Run or Share",
        body: "Launch HTML5 files immediately in your browser and generate compressed #code= share URLs without signing up or creating repositories.",
      },
      {
        title: "Strict CSP & Offline-First Security",
        body: "Tested HTML executes on sandbox.onehtmlapp.com with network requests blocked (connect-src 'none') and camera/mic disabled—safe for auditing unfamiliar files.",
      },
      {
        title: "Built-In Starter Templates & One-Click Remix",
        body: "Start from Arcade Game, Local Utility Tool, Canvas Particles, or Physics templates—or click 'Open in Preview' on any published work to inspect and remix its source.",
      },
    ],
    faqs: [
      {
        q: "Can I run a local .html file online without uploading it to a server?",
        a: "Yes. When you drag and drop an .html file into /preview, the browser reads it locally and sends it to the isolated sandbox runner via postMessage—nothing is stored on a server unless you explicitly choose to publish it.",
      },
      {
        q: "Does the online HTML runner support JavaScript, Canvas, WebGL, and CSS?",
        a: "Yes. Modern ES JavaScript, HTML5 Canvas 2D, WebGL/WebGL2, Web Audio API, CSS Grid/Flexbox, and inline SVG all run natively at 60fps.",
      },
      {
        q: "What is the maximum HTML file size supported?",
        a: "OneHTML supports single-file HTML documents up to 2 MB—large enough for full 3D Three.js scenes, retro FPS engines, and complete offline developer suites.",
      },
      {
        q: "How is OneHTML different from CodePen or JSFiddle?",
        a: "OneHTML is purpose-built for portable single-file HTML artifacts: one file in, one file out, zero build pipelines, strict offline zero-trust sandboxing, and permanent community showcase pages.",
      },
    ],
    featuredIds: [
      "q1k3",
      "webgl-fluid",
      "canvas-tetris",
      "json-regex-lab",
      "mermaid-flow-studio",
      "suika-merge-drop",
    ],
  },
  "chatgpt-html-runner": {
    slug: "chatgpt-html-runner",
    path: "/chatgpt-html-runner",
    eyebrow: "ChatGPT, GPT-5 & Codex HTML Runner",
    title: "Run & Share ChatGPT HTML5 Code, Games & Demos Online — OneHTML",
    description:
      "Run single-file HTML5 games, 3D simulations, and tools generated by ChatGPT, GPT-5, or Codex online. Instant sandbox runner with permanent links & embeds.",
    heading: "Run & Share ChatGPT, GPT-5 & Codex HTML5 Code Online",
    intro:
      "ChatGPT, GPT-5, and OpenAI Codex can generate entire playable browser games, 3D Three.js worlds, and interactive calculators in a single HTML file—but chat windows make them hard to run fullscreen or share with friends. OneHTML turns any GPT HTML snippet into a live, playable, shareable web app in one paste.",
    ctaLabel: "Run Your ChatGPT HTML Now →",
    ctaHref: "/preview",
    secondaryLabel: "Play Curated OpenAI GPT Demos",
    secondaryHref: "/topics/ai-artifacts",
    steps: [
      {
        title: "1. Generate a single-file HTML app in ChatGPT or Codex",
        body: "Prompt ChatGPT with 'build this as a single self-contained HTML file with inline CSS and JS and zero external CDN links'.",
      },
      {
        title: "2. Click 'Paste AI Code' inside OneHTML Preview",
        body: "OneHTML automatically strips ChatGPT's explanation text and ```html markdown blocks, then launches the app in a fullscreen-capable sandbox.",
      },
      {
        title: "3. Copy a shareable link or publish to the OneHTML gallery",
        body: "Send friends a compressed /preview#code= URL instantly, or publish a permanent /work/:slug showcase with Play count, Likes, Download .html, and Embed code.",
      },
    ],
    highlights: [
      {
        title: "Official GPT-5 & Codex Showcases Archived Live",
        body: "Play real OpenAI coding showcase demos—including London Dream Railway, Ocean Wave Simulation, Solar System Explorer, Nebula Drifter, and Festival Lights Show—right in your browser.",
      },
      {
        title: "Zero-Friction Prompt-to-Play Workflow",
        body: "Every OneHTML work page includes a 'Copy AI Prompt' button so you can feed working single-file architectures back into ChatGPT or Claude to iterate faster.",
      },
      {
        title: "Mobile & Desktop Ready Fullscreen Player",
        body: "Test responsive touch controls and fullscreen pointer-lock FPS games directly from your browser without saving temporary .html files to your desktop.",
      },
    ],
    faqs: [
      {
        q: "How do I run HTML code generated by ChatGPT on my phone or computer?",
        a: "Copy the code block from ChatGPT, open https://onehtmlapp.com/preview, and tap 'Paste AI Code'. It immediately renders inside an isolated sandbox without downloading files or installing an IDE.",
      },
      {
        q: "Why did my ChatGPT HTML demo show a blank screen when using a CDN link?",
        a: "For security and offline permanence, OneHTML's sandbox blocks outbound network requests (connect-src 'none'). Ask ChatGPT to write pure vanilla HTML5/Canvas/SVG with zero external CDN URLs, or inline the dependency.",
      },
      {
        q: "Can I share my ChatGPT-generated game with friends via a single URL?",
        a: "Yes. Use 'Share Link' in /preview for an instant serverless URL, or submit your creation to get a permanent onehtmlapp.com/work/your-game page and iframe embed.",
      },
      {
        q: "Are OpenAI GPT-5 and Codex demos free to inspect and remix?",
        a: "Yes. Every open-source demo in OneHTML's catalog can be opened directly in /preview to inspect the source HTML, modify parameters, or download as a standalone .html file.",
      },
    ],
    featuredIds: [
      "london-railway",
      "openai-ocean",
      "openai-solar",
      "openai-asteroids",
      "openai-lights",
      "mosswing",
    ],
  },
  "offline-developer-tools": {
    slug: "offline-developer-tools",
    path: "/offline-developer-tools",
    eyebrow: "Zero-Upload Offline Developer Kit",
    title: "10 Free Offline Single-File Developer Tools (Zero Upload) — OneHTML",
    description:
      "Run 10 free browser developer tools offline with zero uploads: JSON/Regex lab, JWT/Diff/Cron Swiss knife, Mermaid diagrams, CSV SQL pivot & OKLCH WCAG lab.",
    heading: "10 Free Offline Single-File Developer Tools (Zero Upload)",
    intro:
      "Never paste production JWT secrets, private SQL/CSV reports, or internal architecture diagrams into ad-heavy cloud utilities again. Every tool below is a self-contained single-file HTML5 workbench executing 100% client-side inside OneHTML's strict zero-network sandbox (connect-src 'none')—and you can download any tool as a single .html file to keep offline forever.",
    ctaLabel: "Browse All Web Tools (/tools) →",
    ctaHref: "/tools",
    secondaryLabel: "Zero-Upload DevKit Topic",
    secondaryHref: "/topics/zero-upload-devkit",
    steps: [
      {
        title: "1. Pick any tool below and launch it in one click",
        body: "Each utility loads in milliseconds—typically 18 KB to 45 KB—with zero external JavaScript frameworks, zero analytics, and zero cookies.",
      },
      {
        title: "2. Paste sensitive tokens, JSON logs, or CSV tables safely",
        body: "Enforced by browser-level Content Security Policy (connect-src 'none'), it is technically impossible for any tool inside the sandbox to send your input over the network.",
      },
      {
        title: "3. Download the standalone .html file for air-gapped use",
        body: "Click 'Download .html' on any tool page to save a portable offline copy you can open from disk on flights, VPN-locked machines, or local dev environments.",
      },
    ],
    highlights: [
      {
        title: "Verified Zero Network Requests (CSP connect-src 'none')",
        body: "Unlike ordinary web tools that only promise privacy in text, OneHTML enforces zero network egress at the HTTP Content-Security-Policy layer.",
      },
      {
        title: "10 Essential Engineering & Design Workflows Covered",
        body: "Includes JSON formatter & Regex tester, HS256 JWT verifier / Myers Diff / Cron simulator, Mermaid flowchart & sequence editor, local CSV/JSON SQL pivot, OKLCH WCAG/APCA palette lab, SVG Bezier editor, Markdown mindmap, CSS gradients, Web Audio synth, and Reap AI process cleaner.",
      },
      {
        title: "Bilingual EN/ZH & Instant Export Pipelines",
        body: "Copy Tailwind v4 @theme tokens, SVG/PNG diagrams, unified diffs, Markdown tables, or 16-bit WAV audio directly from the browser.",
      },
    ],
    faqs: [
      {
        q: "Are these online developer tools really 100% offline with zero data upload?",
        a: "Yes. Every tool executes inside sandbox.onehtmlapp.com under a strict Content-Security-Policy header that sets connect-src 'none', blocking fetch, XHR, WebSocket, and beacon calls at the browser engine level.",
      },
      {
        q: "Can I download these developer tools as single HTML files to run without internet?",
        a: "Yes. Every tool page has a 'Download .html' button that gives you the exact self-contained HTML file with zero external links so you can double-click it offline anywhere.",
      },
      {
        q: "Can I safely decode production JWT tokens and diff private configs here?",
        a: "Yes. DevKnife (JWT / Myers Diff / Cron / Crypto Workbench) verifies HMAC-SHA256 signatures using the browser's native Web Crypto API entirely in local memory with zero server calls.",
      },
      {
        q: "Which tools export production assets for frontend and documentation?",
        a: "FlowCanvas exports SVG and 2x PNG diagrams; OKLCH & WCAG Palette Lab exports Tailwind v4 @theme, CSS variables, and JSON tokens; DataSlice exports CSV, JSON, and Markdown tables; MarkFlow exports SVG and HD PNG mindmaps.",
      },
    ],
    featuredIds: [
      "json-regex-lab",
      "jwt-diff-cron-swissknife",
      "mermaid-flow-studio",
      "csv-sql-pivot-bench",
      "oklch-wcag-palette-lab",
      "svg-path-bezier-editor",
      "markflow-mindmap",
      "css-gradient-studio",
      "web-audio-synth-studio",
      "reap",
    ],
  },
};

export const GUIDE_LIST = Object.values(GUIDE_SEO_CONFIG);

export function getGuideConfig(slug) {
  if (!slug || typeof slug !== "string") return null;
  return Object.hasOwn(GUIDE_SEO_CONFIG, slug) ? GUIDE_SEO_CONFIG[slug] : null;
}
