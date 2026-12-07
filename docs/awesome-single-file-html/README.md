<div align="center">

# Awesome Single-File HTML [![Awesome](https://awesome.re/badge.svg)](https://awesome.re)

<p align="center">
  <b>A curated list of mind-blowing standalone, zero-dependency, single-file HTML5 games, 3D simulations, creative coding wonders, and generative AI artifacts.</b>
</p>

<p align="center">
  <a href="https://onehtmlapp.com"><img src="https://img.shields.io/badge/Run%20on-OneHTML-0ea5e9?style=for-the-badge&logo=html5&logoColor=white" alt="Run on OneHTML" /></a>
  <a href="https://github.com/thelifeofgame/awesome-single-file-html/stargazers"><img src="https://img.shields.io/github/stars/thelifeofgame/awesome-single-file-html?style=for-the-badge&color=6366f1" alt="Stars" /></a>
  <a href="https://github.com/thelifeofgame/awesome-single-file-html/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-CC0_1.0-emerald?style=for-the-badge" alt="License" /></a>
  <a href="#contributing"><img src="https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=for-the-badge" alt="PRs Welcome" /></a>
</p>

[Play All Demos Online](https://onehtmlapp.com?utm_source=github&utm_medium=readme&utm_campaign=awesome_list) • [Add Your Project](#contributing) • [Run on OneHTML Badge](#run-on-onehtml-badge)

</div>

---

## Contents

- [Why Single-File HTML?](#why-single-file-html)
- [Run on OneHTML Badge](#run-on-onehtml-badge)
- [3D & WebGL Experiences](#3d--webgl-experiences)
- [Action & Arcade Games](#action--arcade-games)
- [Creative Coding & Shaders](#creative-coding--shaders)
- [Simulations & Science](#simulations--science)
- [Generative AI Masterpieces](#generative-ai-masterpieces)
- [Utilities & Productivity](#utilities--productivity)
- [Minimal Engines & Libraries](#minimal-engines--libraries)
- [Contributing](#contributing)

---

## Why Single-File HTML?

With the rise of **Generative AI** (Claude 3.5/3.7 Sonnet, OpenAI Codex, GPT-4o/5, v0, Cursor) and extreme code-golf competitions like **js13kGames**, the web is experiencing a renaissance of the **Single-File Architecture**:

1. **Zero Build Step (`no-build`)**: No `npm install`, no `node_modules` (500MB+), no bundlers, no broken build pipelines 5 years later.
2. **True Permanence**: Double-click on any device, anywhere, offline, in any browser. It runs today and will run in 2050.
3. **Instant Portability**: Easily hosted in isolated dual-origin sandboxes like [OneHTML](https://onehtmlapp.com), embedded in markdown, or distributed over decentralized storage (IPFS/Arweave).

---

## Run on OneHTML Badge

If you build or maintain an awesome single-file HTML project, add the **Run on OneHTML** badge to your `README.md`! It lets visitors test your code directly inside a cryptographically secure, dual-origin zero-trust sandbox in one click.

### Markdown Syntax
```markdown
[![Run on OneHTML](https://img.shields.io/badge/Run%20on-OneHTML-0ea5e9?style=flat-square&logo=html5&logoColor=white)](https://onehtmlapp.com/work/YOUR_PROJECT_ID?utm_source=github&utm_medium=badge&utm_campaign=run_on_onehtml)
```

### HTML Syntax
```html
<a href="https://onehtmlapp.com/work/YOUR_PROJECT_ID?utm_source=github&utm_medium=badge&utm_campaign=run_on_onehtml" target="_blank" rel="noopener noreferrer">
  <img src="https://img.shields.io/badge/Run%20on-OneHTML-0ea5e9?style=flat-square&logo=html5&logoColor=white" alt="Run on OneHTML" />
</a>
```

### Pill Style (Alternative)
```markdown
[![Play on OneHTML](https://img.shields.io/badge/Play_on-OneHTML-6366f1?style=for-the-badge&logo=googleplay&logoColor=white)](https://onehtmlapp.com/work/YOUR_PROJECT_ID?utm_source=github&utm_medium=badge&utm_campaign=run_on_onehtml)
```

---

## 3D & WebGL Experiences

*High-fidelity 3D environments, first-person experiences, and WebGL renderers packed inside a solitary HTML file.*

- **[Saltline · Jimao (几猫 3A)](https://onehtmlapp.com/work/saltline)** — A rain-soaked, photorealistic cyber-harbor FPS. Infiltrate enemy robotic patrols, dodge searchlights, and extract across neon docks. Packed with custom shaders, dynamic rain reflections, and volumetric lighting.
  - *Author:* Felix Rieseberg (generated via Claude Artifacts) | *Size:* 1.4 MB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/saltline)
- **[Q1K3](https://onehtmlapp.com/work/q1k3)** — A homage to Quake in just 13 kilobytes of JavaScript and WebGL. Features fully textured 3D levels, monsters with pathfinding AI, shooting mechanics, sound synthesizer, and dynamic lighting.
  - *Author:* Dominic Szablewski (Phoboslab) | *Size:* 13 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/q1k3)
- **[London Dream Railway](https://onehtmlapp.com/work/london-railway)** — A procedural miniature diorama of a London passenger train navigating elevated viaducts, Victorian brick arches, and foggy river banks.
  - *Author:* Peter Gostev (OpenAI Codex) | *Size:* ~850 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/london-railway)
- **[Mosswing (林间飞行)](https://onehtmlapp.com/work/mosswing)** — A tranquil low-poly procedural flight simulator through misty pine valleys, sunset clouds, and tranquil alpine lakes.
  - *Author:* Ayi1337 | *Size:* 720 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/mosswing)

---

## Action & Arcade Games

*Complete, polished games featuring physics engines, responsive controls, procedural audio, and zero external downloads.*

- **[Nebula Drifter (星云突围)](https://onehtmlapp.com/work/openai-asteroids)** — High-intensity arcade space dogfight. Pilot a nimble interceptor through glowing asteroid belts, dogfight enemy dreadnoughts, and collect plasma cores.
  - *Author:* OpenAI Showcase | *Size:* 420 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/openai-asteroids)
- **[Space Huggers](https://onehtmlapp.com/work/space-huggers)** — A run-and-gun roguelike platformer featuring destructible procedural terrain, multiple weapon types, particle-rich explosions, and smart AI foes.
  - *Author:* Frank Force | *Size:* 13 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/space-huggers)
- **[Tiny Ski](https://onehtmlapp.com/work/tiny-ski)** — Fast-paced retro downhill slalom ski simulator with dynamic slope generation, snow drift physics, and arcade scoring.
  - *Author:* Community | *Size:* 35 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/tiny-ski)

---

## Creative Coding & Shaders

*Mesmerizing mathematical art, raymarching shaders, and Web Audio generative soundscapes.*

- **[Festival Lights Show (音乐灯光秀)](https://onehtmlapp.com/work/openai-lights)** — Audio-reactive LED matrix visualizer. Transforms any microphone or audio input into synchronized kaleidoscopic particle ripples.
  - *Author:* OpenAI Showcase | *Size:* 310 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/openai-lights)
- **[Raymarcher in a Single File](https://onehtmlapp.com/work/single-file-raymarcher)** — A full Signed Distance Function (SDF) 3D raymarching engine written in GLSL directly embedded within an HTML canvas element.
  - *Author:* ShaderToy Community | *Size:* 45 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/single-file-raymarcher)
- **[Synth13k](https://onehtmlapp.com/work/synth13k)** — A browser-based polyphonic synthesizer with ADSR envelopes, FM modulation, and a step sequencer—no external audio files required.
  - *Author:* js13k Community | *Size:* 12 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/synth13k)

---

## Simulations & Science

*Interactive mathematical physics engines, fluid dynamics, and astronomical simulations.*

- **[Ocean Wave Simulation (海浪物理模拟)](https://onehtmlapp.com/work/openai-ocean)** — Real-time Gerstner wave simulation rendered with custom GLSL foam, Fresnel water surface reflection, and buoyant physics.
  - *Author:* OpenAI Showcase | *Size:* 580 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/openai-ocean)
- **[Solar System Explorer (太阳系漫游)](https://onehtmlapp.com/work/openai-solar)** — Accurate orbital mechanics simulation of the solar system with real-time planetary scale toggling and camera tracking.
  - *Author:* OpenAI Showcase | *Size:* 610 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/openai-solar)
- **[Fluid-2D Cellular Sim](https://onehtmlapp.com/work/fluid-2d)** — Navier-Stokes fluid velocity solver on an interactive 2D canvas with mouse-driven dye injection and obstacle collisions.
  - *Author:* Interactive Physics Lab | *Size:* 95 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/fluid-2d)

---

## Generative AI Masterpieces

*Remarkable standalone web applications engineered end-to-end through single prompts or conversational iterations with LLMs.*

- **[Cyberpunk Terminal OS](https://onehtmlapp.com/work/cyber-terminal)** — A fully operational retro-futuristic terminal desktop environment with draggable windows, sound effects, text editor, and hacking minigames (Prompted via Claude 3.5 Sonnet).
  - *Size:* 820 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/cyber-terminal)
- **[Chrono Paradox (时间悖论解谜)](https://onehtmlapp.com/work/chrono-paradox)** — 4D time-loop puzzle game where you record past clones of yourself to trigger floor switches and solve laboratory levels (Crafted with Cursor + Claude).
  - *Size:* 940 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/chrono-paradox)

---

## Utilities & Productivity

*Zero-backend, privacy-first single-file utilities that never upload user data.*

- **[MarkPad Offline](https://onehtmlapp.com/work/markpad)** — Instant GitHub-flavored markdown editor with live side-by-side preview, KaTeX math typesetting, and local PDF export.
  - *Size:* 320 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/markpad)
- **[Offline Audio Visualizer & Cutter](https://onehtmlapp.com/work/audio-cutter)** — Waveform visualizer, lossless audio trimming, and format converter leveraging native Web Audio and WebCodecs APIs.
  - *Size:* 210 KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/audio-cutter)

---

## Contributing

We welcome submissions from both human programmers and AI creators!

### Submission Criteria:
1. **True Single-File**: Must run by directly opening a standalone `.html` file. All CSS, JavaScript, and assets must be inlined or data URIs. No remote scripts (`<script src="...">`) that can break in the future unless they are immutable pinned CDNs (Three.js/Babel).
2. **File Size Limit**: Target under `1.5 MB` (absolute maximum `2.0 MB`).
3. **Open License**: MIT, Apache 2.0, CC0, or public domain.
4. **Live Link on OneHTML**: We encourage submitting your work to [OneHTML](https://onehtmlapp.com) first to generate a verified, SHA-256 hashed player link.

### Pull Request Format:
```markdown
- **[Project Name](https://onehtmlapp.com/work/your-id)** — Short 1-2 sentence description highlighting technical complexity or gameplay hook.
  - *Author:* Your Name (@handle) | *Size:* XXX KB | [![Run on OneHTML](https://img.shields.io/badge/Run-OneHTML-0ea5e9?style=flat-square)](https://onehtmlapp.com/work/your-id)
```

---

<div align="center">

**Awesome Single-File HTML** is maintained by the [OneHTML](https://onehtmlapp.com) Community.  
Distributed under the [Creative Commons Zero v1.0 Universal](LICENSE) License.

</div>
