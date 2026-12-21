<div align="center">

# Awesome Single-File HTML [![Awesome](https://awesome.re/badge.svg)](https://awesome.re)

<p align="center">
  <b>A curated, zero-dead-link list of standalone, zero-dependency, single-file HTML5 games, WebGL simulations, offline developer tools, and generative AI artifacts.</b>
</p>

<p align="center">
  <a href="https://onehtmlapp.com?utm_source=github&utm_medium=readme&utm_campaign=awesome_list"><img src="https://img.shields.io/badge/Run%20on-OneHTML-0ea5e9?style=for-the-badge&logo=html5&logoColor=white" alt="Run on OneHTML" /></a>
  <a href="https://github.com/thelifeofgame/awesome-single-file-html/stargazers"><img src="https://img.shields.io/github/stars/thelifeofgame/awesome-single-file-html?style=for-the-badge&color=6366f1" alt="Stars" /></a>
  <a href="https://github.com/thelifeofgame/awesome-single-file-html/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-CC0_1.0-emerald?style=for-the-badge" alt="License" /></a>
  <a href="#contributing"><img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=for-the-badge" alt="PRs Welcome" /></a>
</p>

[Play All 34+ Demos Online](https://onehtmlapp.com?utm_source=github&utm_medium=readme&utm_campaign=awesome_list) • [Interactive HTML Runner](https://onehtmlapp.com/run-html-online?utm_source=github&utm_medium=readme&utm_campaign=awesome_list) • [Claude Artifacts Viewer](https://onehtmlapp.com/claude-artifacts-viewer?utm_source=github&utm_medium=readme&utm_campaign=awesome_list) • [Offline Dev Tools](https://onehtmlapp.com/offline-developer-tools?utm_source=github&utm_medium=readme&utm_campaign=awesome_list) • [Add Your Project](#contributing)

</div>

---

## Contents

- [Why Single-File HTML?](#why-single-file-html)
- [Runners & Guides](#runners--guides)
- [Live "Play on OneHTML" Badge](#live-play-on-onehtml-badge)
- [3D & WebGL Experiences](#3d--webgl-experiences)
- [Action, Arcade & Strategy Games](#action-arcade--strategy-games)
- [Creative Coding, Shaders & Audio](#creative-coding-shaders--audio)
- [Simulations, Physics & AI Visualizers](#simulations-physics--ai-visualizers)
- [Offline Developer Tools & Utilities](#offline-developer-tools--utilities)
- [Contributing](#contributing)

---

## Why Single-File HTML?

With the rise of **Generative AI** (Claude Artifacts, OpenAI Codex/GPT-5, Cursor, v0) and extreme code-golf competitions like **js13kGames**, the web is experiencing a renaissance of the **Single-File Architecture**:

1. **Zero Build Step (`no-build`)**: No `npm install`, no 500MB `node_modules`, no broken bundlers 5 years from now.
2. **True Permanence & Privacy**: Open locally in any browser—100% client-side with zero telemetry or server uploads.
3. **Instant Sandbox Sharing**: Run untrusted single-file HTML apps inside dual-origin zero-trust sandboxes like [OneHTML](https://onehtmlapp.com?utm_source=github&utm_medium=readme&utm_campaign=awesome_list).

---

## Runners & Guides

- **[Claude Artifacts Viewer & Free Permanent HTML Hosting](https://onehtmlapp.com/claude-artifacts-viewer)** — Unwrap Claude Markdown/HTML artifacts and publish permanent sandboxed links.
- **[Run HTML File Online Free](https://onehtmlapp.com/run-html-online)** — Drag & drop any `.html` file or share via `#code=` URL hash without an account.
- **[ChatGPT & Codex HTML5 Runner](https://onehtmlapp.com/chatgpt-html-runner)** — Run, remix, and share GPT-5/Codex single-file HTML games and simulations.
- **[10 Free Offline Single-File Developer Tools](https://onehtmlapp.com/offline-developer-tools)** — Verified zero-network (`connect-src 'none'`) tools for air-gapped workflows.
- **[Holiday HTML5 Fireworks Card Maker](https://onehtmlapp.com/card)** — Create and share interactive fullscreen single-file HTML5 fireworks greeting cards.

---

## Live "Play on OneHTML" Badge

Every published project on OneHTML automatically gets a **self-hosted live SVG play-counter badge** at `/badge/<slug>.svg`:

### Markdown Syntax (Live Play Counter)
```markdown
[![Play on OneHTML](https://onehtmlapp.com/badge/oklch-wcag-palette-lab.svg)](https://onehtmlapp.com/work/oklch-wcag-palette-lab?utm_source=github&utm_medium=badge&utm_campaign=awesome_list)
```

### HTML Syntax
```html
<a href="https://onehtmlapp.com/work/oklch-wcag-palette-lab?utm_source=github&utm_medium=badge&utm_campaign=awesome_list" target="_blank" rel="noopener noreferrer">
  <img src="https://onehtmlapp.com/badge/oklch-wcag-palette-lab.svg" alt="Play on OneHTML" />
</a>
```

---

## 3D & WebGL Experiences

*High-fidelity 3D environments, first-person shooters, and WebGL engines packed inside a single HTML file.*

- **[Saltline · Jimao](https://onehtmlapp.com/work/saltline)** — A rain-soaked cyber-harbor 3D FPS. Infiltrate robotic patrols, disable three relays, and extract across neon docks.
  - *Author:* Felix Rieseberg · Claude | *Size:* 1.4 MB | [![Play on OneHTML](https://onehtmlapp.com/badge/saltline.svg)](https://onehtmlapp.com/work/saltline)
- **[Q1K3](https://onehtmlapp.com/work/q1k3)** — A Quake homage in WebGL with textured 3D levels, monster pathfinding AI, procedural audio, and dynamic lighting.
  - *Author:* Dominic Szablewski (PhobosLab) | *Size:* 35 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/q1k3.svg)](https://onehtmlapp.com/work/q1k3)
- **[London Dream Railway](https://onehtmlapp.com/work/london-railway)** — A 3D miniature London diorama with trains, landmarks, boats, six seasonal scenes, and a train-driver camera view.
  - *Author:* Peter Gostev · Codex | *Size:* 609 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/london-railway.svg)](https://onehtmlapp.com/work/london-railway)
- **[Mosswing](https://onehtmlapp.com/work/mosswing)** — A lush procedural 3D garden flight game controlled with a single tap.
  - *Author:* Ayi1337 · GPT-6 Astra | *Size:* 685 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/mosswing.svg)](https://onehtmlapp.com/work/mosswing)
- **[Underrun](https://onehtmlapp.com/work/underrun)** — Twin-stick top-down WebGL sci-fi shooter with dynamic raycasted shadows and intense procedural sound.
  - *Author:* Dominic Szablewski (PhobosLab) | *Size:* 18 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/underrun.svg)](https://onehtmlapp.com/work/underrun)

---

## Action, Arcade & Strategy Games

*Complete, polished single-file HTML5 games with physics engines, responsive controls, and procedural Web Audio.*

- **[Spectral Horn](https://onehtmlapp.com/work/spectral-horn)** — js13kGames 2026 #1 optical physics puzzle featuring 17 prism refraction, Snell's law, and rainbow dispersion levels.
  - *Author:* Filip Paulů (`@ingSlonik`) | *Size:* 33 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/spectral-horn.svg)](https://onehtmlapp.com/work/spectral-horn)
- **[Meow or Never](https://onehtmlapp.com/work/meow-or-never)** — Fast 11 KB js13kGames tactical Black Cat card game supporting solo and 4-player pass-and-play.
  - *Author:* Markus Fisch | *Size:* 11 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/meow-or-never.svg)](https://onehtmlapp.com/work/meow-or-never)
- **[ChronoGrid — Daily Micro Mech Tactics](https://onehtmlapp.com/work/daily-grid-tactics)** — Daily seeded 8×8 turn-based mech tactics puzzle inspired by *Into the Breach* with deterministic seeds.
  - *Author:* OneHTML Lab | *Size:* 54 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/daily-grid-tactics.svg)](https://onehtmlapp.com/work/daily-grid-tactics)
- **[Nebula Drifter](https://onehtmlapp.com/work/openai-asteroids)** — High-intensity arcade space dogfight with glowing trails, enemy waves, and responsive controls.
  - *Author:* OpenAI · GPT-5.2 | *Size:* 67 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/openai-asteroids.svg)](https://onehtmlapp.com/work/openai-asteroids)
- **[Neon Cyber Pinball](https://onehtmlapp.com/work/neon-pinball-physics)** — 2D rigid-body physics arcade pinball table with bumpers, flippers, combos, and procedural Web Audio SFX.
  - *Author:* OneHTML Lab | *Size:* 43 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/neon-pinball-physics.svg)](https://onehtmlapp.com/work/neon-pinball-physics)
- **[Crypt of 13K](https://onehtmlapp.com/work/dungeon-rogue-13k)** — Procedural turn-based micro roguelike dungeon crawler with fog of war, loot, and retro synth audio.
  - *Author:* OneHTML Lab | *Size:* 38 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/dungeon-rogue-13k.svg)](https://onehtmlapp.com/work/dungeon-rogue-13k)
- **[Orbital Merge](https://onehtmlapp.com/work/suika-merge-drop)** — Suika-style 2D circle physics planet-drop merge game with combo chains and touch support.
  - *Author:* OneHTML Lab | *Size:* 31 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/suika-merge-drop.svg)](https://onehtmlapp.com/work/suika-merge-drop)
- **[Neon Canvas Tetris](https://onehtmlapp.com/work/canvas-tetris)** — Clean, self-contained HTML5 Canvas Tetris with crisp arcade aesthetics and zero external dependencies.
  - *Author:* Dionysis Zindros (`dionyziz`) | *Size:* 12 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/canvas-tetris.svg)](https://onehtmlapp.com/work/canvas-tetris)

---

## Creative Coding, Shaders & Audio

*Mesmerizing mathematical art, GLSL raymarching shaders, Chladni cymatics, and Web Audio soundscapes.*

- **[Nodal — Chladni Cymatics Sand Plate](https://onehtmlapp.com/work/nodal-cymatics)** — 6,500-grain Chladni vibrating sand-plate physics simulation paired with a Web Audio pentatonic instrument across 18 resonant modes.
  - *Author:* Dimas (`@dimassaa`) | *Size:* 30 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/nodal-cymatics.svg)](https://onehtmlapp.com/work/nodal-cymatics)
- **[Spacemoji](https://onehtmlapp.com/work/spacemoji)** — Viral 8 KB HTML5 Canvas 3D emoji warp starfield; click and hold anywhere to blast into hyperdrive.
  - *Author:* j-ncel | *Size:* 8 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/spacemoji.svg)](https://onehtmlapp.com/work/spacemoji)
- **[ShaderToy Studio — GLSL Raymarching Workbench](https://onehtmlapp.com/work/glsl-raymarching-studio)** — Single-file WebGL GLSL SDF raymarching IDE with real-time WebAudio FFT reactivity and 4 KB HTML live wallpaper export.
  - *Author:* OneHTML Lab | *Size:* 39 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/glsl-raymarching-studio.svg)](https://onehtmlapp.com/work/glsl-raymarching-studio)
- **[Web Audio Synth Studio](https://onehtmlapp.com/work/web-audio-synth-studio)** — Polyphonic 8-bit chiptune synthesizer, step sequencer, and offline WAV exporter powered purely by the Web Audio API.
  - *Author:* OneHTML Lab | *Size:* 36 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/web-audio-synth-studio.svg)](https://onehtmlapp.com/work/web-audio-synth-studio)
- **[Festival Lights Show](https://onehtmlapp.com/work/openai-lights)** — Audio-reactive LED light wall with customizable patterns, color themes, and built-in beat synthesis.
  - *Author:* OpenAI · GPT-5 | *Size:* 22 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/openai-lights.svg)](https://onehtmlapp.com/work/openai-lights)
- **[Gravity — Interactive Particle Constellation](https://onehtmlapp.com/work/gravity-particle-constellation)** — Ultra-compact 2 KB HTML5 Canvas 2D glowing star-mesh and cursor-gravity constellation experiment.
  - *Author:* 孙猛 | *Size:* 2 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/gravity-particle-constellation.svg)](https://onehtmlapp.com/work/gravity-particle-constellation)

---

## Simulations, Physics & AI Visualizers

*Interactive GPU fluid dynamics, cellular automata, planetary orbits, and LLM interpretability lenses.*

- **[NanoGPT Attention Lens](https://onehtmlapp.com/work/micro-transformer-viz)** — Interactive single-file HTML5 Transformer multi-head self-attention and Q/K/V tensor visualizer with live sampling.
  - *Author:* OneHTML Lab | *Size:* 52 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/micro-transformer-viz.svg)](https://onehtmlapp.com/work/micro-transformer-viz)
- **[WebGL Fluid Simulation](https://onehtmlapp.com/work/webgl-fluid)** — Real-time GPU Navier-Stokes multi-colored smoke and fluid simulation with customizable bloom and vorticity.
  - *Author:* Pavel Dobryakov (`PavelDoGreat`) | *Size:* 100 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/webgl-fluid.svg)](https://onehtmlapp.com/work/webgl-fluid)
- **[Procedural Cellular Automata Sandbox](https://onehtmlapp.com/work/cellular-automata-sandbox)** — 60 FPS Conway's Game of Life, Brian's Brain, and Langton's Ant laboratory with Gosper Glider Gun presets and JSON/PNG export.
  - *Author:* Claude Artifacts Community | *Size:* 36 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/cellular-automata-sandbox.svg)](https://onehtmlapp.com/work/cellular-automata-sandbox)
- **[Falling Sand Physics Sandbox](https://onehtmlapp.com/work/sand-spiel-lite)** — Classic cellular-automaton element sandbox with sand, water, fire, wood, and acid reactions.
  - *Author:* Open Source Community (MIT / CC0) | *Size:* 11 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/sand-spiel-lite.svg)](https://onehtmlapp.com/work/sand-spiel-lite)
- **[Ocean Wave Simulation](https://onehtmlapp.com/work/openai-ocean)** — Real-time ocean waves with adjustable wind, choppiness, and lighting in a single HTML file.
  - *Author:* OpenAI · GPT-5.2 | *Size:* 27 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/openai-ocean.svg)](https://onehtmlapp.com/work/openai-ocean)
- **[Solar System Explorer](https://onehtmlapp.com/work/openai-solar)** — Interactive animated planetary orbits and planet inspector built in one standalone HTML file.
  - *Author:* OpenAI · GPT-5.2 | *Size:* 49 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/openai-solar.svg)](https://onehtmlapp.com/work/openai-solar)

---

## Offline Developer Tools & Utilities

*Zero-backend, privacy-first single-file tools verified under `connect-src 'none'` — sensitive data never leaves your browser.*

- **[OKLCH & WCAG Palette Lab](https://onehtmlapp.com/work/oklch-wcag-palette-lab)** — Perceptual 11-step OKLCH color scale generator with WCAG 2.1 AA/AAA & APCA contrast checks, CVD simulation, and Tailwind v4 export.
  - *Author:* OneHTML Lab | *Size:* 47 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/oklch-wcag-palette-lab.svg)](https://onehtmlapp.com/work/oklch-wcag-palette-lab)
- **[DevKnife — JWT / Diff / Cron / Crypto Workbench](https://onehtmlapp.com/work/jwt-diff-cron-swissknife)** — 4-in-1 offline developer Swissknife for JWT inspection, Myers code diff, 5-field Cron simulation, and Web Crypto codecs.
  - *Author:* OneHTML Lab | *Size:* 31 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/jwt-diff-cron-swissknife.svg)](https://onehtmlapp.com/work/jwt-diff-cron-swissknife)
- **[DataSlice — Local CSV/JSON Pivot & SQL Bench](https://onehtmlapp.com/work/csv-sql-pivot-bench)** — Run SQL queries, aggregations, and pivot tables over local CSV/JSON files with instant chart export and zero uploads.
  - *Author:* OneHTML Lab | *Size:* 31 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/csv-sql-pivot-bench.svg)](https://onehtmlapp.com/work/csv-sql-pivot-bench)
- **[FlowCanvas — Mermaid Flowchart & Diagram Studio](https://onehtmlapp.com/work/mermaid-flow-studio)** — Offline flowchart and sequence diagram editor with instant SVG/PNG export.
  - *Author:* OneHTML Lab | *Size:* 35 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/mermaid-flow-studio.svg)](https://onehtmlapp.com/work/mermaid-flow-studio)
- **[SVG Path & Cubic-Bezier Workbench](https://onehtmlapp.com/work/svg-path-bezier-editor)** — Interactive SVG path node editor and CSS `cubic-bezier()` easing curve generator.
  - *Author:* OneHTML Lab | *Size:* 29 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/svg-path-bezier-editor.svg)](https://onehtmlapp.com/work/svg-path-bezier-editor)
- **[MarkFlow Mindmap](https://onehtmlapp.com/work/markflow-mindmap)** — Convert Markdown outlines into interactive mindmaps with offline SVG/PNG export.
  - *Author:* OneHTML Lab | *Size:* 26 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/markflow-mindmap.svg)](https://onehtmlapp.com/work/markflow-mindmap)
- **[JSON & Regex Lab](https://onehtmlapp.com/work/json-regex-lab)** — Offline JSON formatter, collapsible tree inspector, and live regular expression debugger.
  - *Author:* OneHTML Lab | *Size:* 26 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/json-regex-lab.svg)](https://onehtmlapp.com/work/json-regex-lab)
- **[CSS Gradient Studio](https://onehtmlapp.com/work/css-gradient-studio)** — Multi-stop CSS gradient builder with live WCAG contrast preview and Tailwind CSS export.
  - *Author:* OneHTML Lab | *Size:* 23 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/css-gradient-studio.svg)](https://onehtmlapp.com/work/css-gradient-studio)
- **[Reap — AI Agent Leftover Process Cleaner](https://onehtmlapp.com/work/reap)** — Interactive showcase for [Reap](https://reap.onehtmlapp.com/), the open-source macOS/Windows utility that cleans leftover Claude Code, Codex, and Cursor dev servers, ports, and worktrees.
  - *Author:* OneHTML & Reap | *Size:* 68 KB | [![Play on OneHTML](https://onehtmlapp.com/badge/reap.svg)](https://onehtmlapp.com/work/reap)

---

## Contributing

We welcome single-file HTML5 submissions from human creators and AI builders alike!

### Submission Criteria
1. **True Single-File**: Must run offline by opening a single `.html` file—all CSS, JS, and assets inlined, zero external `<script src>` dependencies.
2. **File Size Target**: Under `1.5 MB` (hard limit `2.0 MB`).
3. **Open License**: MIT, Apache 2.0, CC0, or public domain.
4. **Live Verified Link**: Submit your work to [OneHTML](https://onehtmlapp.com) to obtain a SHA-256 archived sandbox URL and live `/badge/<slug>.svg` counter.

### Pull Request Format
```markdown
- **[Project Name](https://onehtmlapp.com/work/your-slug)** — Short 1–2 sentence description highlighting gameplay or technical hook.
  - *Author:* Your Name (`@handle`) | *Size:* XX KB | [![Play on OneHTML](https://onehtmlapp.com/badge/your-slug.svg)](https://onehtmlapp.com/work/your-slug)
```

---

<div align="center">

**Awesome Single-File HTML** is curated by the [OneHTML](https://onehtmlapp.com) Community.  
Distributed under the [Creative Commons Zero v1.0 Universal](LICENSE) License.

</div>
