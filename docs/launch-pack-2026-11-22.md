# OneHTML Day 4 Sunday Multi-Channel Launch Pack — "Sunday Arcade & Zero-CDN DevTools" (2026-11-22)

> **Official Live Site**: `https://onehtmlapp.com`  
> **SSR Category Hubs**:  
> - **Games (9 Instant-Play Single-File Games)**: `https://onehtmlapp.com/games`  
> - **Interactive Experiments**: `https://onehtmlapp.com/experiments`  
> - **Zero-CDN Developer & Creative Tools**: `https://onehtmlapp.com/tools`  
> **Live HTML Sandbox & Remix Workbench**: `https://onehtmlapp.com/preview`  
> **RSS 2.0 Syndication Feed**: `https://onehtmlapp.com/feed.xml`  
> **AI & Agent Discovery Index**: `https://onehtmlapp.com/llms.txt`  
> **GitHub**: `https://github.com/thelifeofgame/one-html`

---

## Today's Core Highlights (Sunday 2026-11-22)

1. **Sunday Arcade Expansion — 3 Brand-New Zero-Dependency Single-File Games (22 Curated Works Total / 9 Instant-Play Games)**:
   - **Neon Cyber Pinball** (`https://onehtmlapp.com/work/neon-pinball-physics`): 60fps custom 2D rigid-body pinball table with active flippers, spring plunger, glowing bumper multipliers, multiball hazard targets, and synthesized Web Audio arcade SFX in a single `.html` file.
   - **Crypt of 13K — Micro Roguelike** (`https://onehtmlapp.com/work/dungeon-rogue-13k`): Turn-based procedural dungeon crawler inspired by js13kGames—featuring recursive shadowcasting FOV fog-of-war, procedural rooms, tactical monster AI, inventory potions, and permadeath floor progression.
   - **Orbital Merge** (`https://onehtmlapp.com/work/suika-merge-drop`): Tactile Verlets/impulse physics drop-and-merge puzzle where colliding sub-atomic orbs fuse up a 10-tier cosmic chain with combo multipliers and dynamic danger-line tension.
   - Plus existing fan-favorite hits: **Saltline (3D Retro FPS)** (`https://onehtmlapp.com/work/saltline`), **Q1K3 (13KB WebGL Quake Tribute)** (`https://onehtmlapp.com/work/q1k3`), and the **Zero-CDN Developer Tools Hub** (`https://onehtmlapp.com/tools`).

2. **New Distribution, Embedding & Remix Capabilities**:
   - **In-Place Zero-Trust Sandbox Play + 1-Click Remix Submission (`/work/:id` -> `/preview?work=:id`)**: Every work page lets players launch the game immediately inside our isolated dual-origin runner (`sandbox.onehtmlapp.com`) or click **"Open in Preview"** (e.g., `https://onehtmlapp.com/preview?work=saltline`) to inspect the immutable source, tweak physics/parameters live, and click **"Submit Remix to Community"** with pre-filled attribution (`Remix of [Original Title]`).
   - **Seamless `/embed/:id` Widget & 1-Click Iframe Generator**: Every work now ships a lightweight, borderless embed mode (e.g., `https://onehtmlapp.com/embed/neon-pinball-physics`) with a 1-click **"Copy `<iframe />`"** button on `/work/:id` for embedding runnable single-file demos into personal blogs, Notion docs, and Dev.to/Hashnode tutorials—complete with a subtle `"⚡ Powered by OneHTML"` attribution bar.
   - **RSS 2.0 Feed (`/feed.xml`)**: Subscribe at `https://onehtmlapp.com/feed.xml` to follow new single-file HTML5 games, shaders, and micro-tools in Feedly, NetNewsWire, Readwise, or Discord RSS bots.
   - **Creator Sponsor Spotlight ($5 / 7 Days)**: Self-serve `$5 / 7-day` homepage & detail-page featured creator spotlight (`https://onehtmlapp.com/work/:id` Sponsor Spotlight CTA) designed for indie devs, AI toolmakers, and game creators looking for targeted developer reach.

---

## 1. Reddit Sunday Arcade Matrix (3 Subreddits)

### A. `r/WebGames`
- **Title**: `[HTML5] Sunday Arcade on OneHTML: 3 new zero-dependency single-file browser games (Neon Cyber Pinball, Crypt of 13K Roguelike, Orbital Merge) — instant play, zero ads, inspectable source`
- **Flair / Tags**: `HTML5`, `Arcade`, `Roguelike`, `Physics`
- **Body**:

```markdown
Happy Sunday r/WebGames!

We curate and build **OneHTML** (https://onehtmlapp.com/games) — an open-source arcade where every game is packed entirely inside a **single self-contained `.html` file** (zero external CDNs, zero login walls, zero ad trackers, and instant loading).

Today we expanded our catalog to **22 curated single-file HTML5 works (including 9 instant-play browser games)** with 3 brand-new zero-dependency arcade builds you can play right in your browser:

1. **Neon Cyber Pinball** — https://onehtmlapp.com/work/neon-pinball-physics
   - Custom 60fps 2D rigid-body pinball physics, active left/right flippers (`Left/Right Arrows` or `A/D`), spring plunger (`Space`), glowing score bumpers, combo multipliers, and procedural Web Audio synth sound effects.
2. **Crypt of 13K — Micro Roguelike** — https://onehtmlapp.com/work/dungeon-rogue-13k
   - A compact turn-based procedural dungeon crawler inspired by js13k classics. Features raycast fog-of-war, procedural loot & potions, tactical enemy pathfinding, and permadeath floor progression.
3. **Orbital Merge (Cosmic Suika Physics Puzzle)** — https://onehtmlapp.com/work/suika-merge-drop
   - Drop and bounce sub-atomic planets in a custom impulse physics chamber; merge identical tiers up a 10-stage cosmic evolution chain before overflowing the containment line.

**Also popular in the arcade if you missed them:**
- **Saltline (3D Tactical Retro FPS)**: https://onehtmlapp.com/work/saltline
- **Q1K3 (13KB WebGL Quake-Style Shooter)**: https://onehtmlapp.com/work/q1k3

Every game page lets you play instantly in an isolated zero-trust sandbox, copy an `<iframe />` embed snippet (e.g., https://onehtmlapp.com/embed/neon-pinball-physics) for your own site, or click **"Open in Preview"** to inspect and remix the entire HTML/JS source code live.

Let us know your high score on Neon Cyber Pinball or which dungeon floor you reach in Crypt of 13K!
```

---

### B. `r/html5`
- **Title**: `We built an open-source dual-origin sandbox, /embed/:id widget runner, and RSS feed for zero-CDN single-file HTML5 games & Canvas tools (22 curated works live)`
- **Flair / Tags**: `Showcase`, `Canvas`, `WebGL`, `Open Source`
- **Body**:

```markdown
Hey r/html5,

Over the past few days we've been building **OneHTML** (https://onehtmlapp.com, GitHub: https://github.com/thelifeofgame/one-html) — a directory and zero-trust execution workbench specifically for **single-file HTML5 creations** (inline CSS + JS, Canvas 2D, WebGL, and Web Audio API with zero external runtime dependencies).

### What We Shipped Today (Day 4 Sunday Update)

1. **3 New Pure Canvas/WebAudio Single-File Games (`https://onehtmlapp.com/games`)**
   Bringing our catalog to **22 curated single-file HTML5 works (9 instant-play games)**:
   - **Neon Cyber Pinball**: https://onehtmlapp.com/work/neon-pinball-physics — Custom 2D circle-line/flipper collision solver + procedural Web Audio API BGM/SFX.
   - **Crypt of 13K — Micro Roguelike**: https://onehtmlapp.com/work/dungeon-rogue-13k — Procedural dungeon generation, shadowcasting FOV, and turn-based combat in one `.html` file.
   - **Orbital Merge**: https://onehtmlapp.com/work/suika-merge-drop — Elastic circle-circle impulse physics merge puzzle with particle bursts.
   - Plus zero-CDN dev utilities at https://onehtmlapp.com/tools (like our SVG Cubic Bezier Path Editor and Web Audio Synth Studio).

2. **Embeddable `/embed/:id` Runner for Blogs & Docs**
   Want to embed a runnable HTML5 Canvas game or simulation inside a blog post or documentation page? Every work now exposes a clean embed route (e.g. `https://onehtmlapp.com/embed/neon-pinball-physics`) backed by our isolated sandbox origin (`sandbox.onehtmlapp.com` with `connect-src 'none'` CSP) and a one-click `<iframe />` copy button on `/work/:id`.

3. **1-Click "Open in Preview" & Remix Loop**
   Click **"Open in Preview"** on any work (e.g., `https://onehtmlapp.com/preview?work=saltline`) to load its SHA-256 archived source into our split-screen workbench, modify the code live, and submit your remix back to the catalog with pre-filled attribution.

4. **RSS 2.0 Syndication (`https://onehtmlapp.com/feed.xml`) & Creator Sponsor Slots**
   You can now follow new single-file HTML5 drops via RSS (`https://onehtmlapp.com/feed.xml`), or grab a **$5 / 7-day Featured Creator Spotlight** slot on `/work/:id` to showcase your own HTML5 project.

Would love feedback from HTML5 game and tool devs on the `/embed/:id` container behavior and physics feel!
```

---

### C. `r/ClaudeAI`
- **Title**: `Sunday Arcade + 1-Click Remixing for Claude Artifacts: Play 3 new single-file HTML5 games, embed Artifacts anywhere via /embed/:id, or remix existing works`
- **Flair / Tags**: `Built with Claude`, `Artifacts`, `Showcase`, `Tools`
- **Body**:

```markdown
If you use Claude Artifacts to build single-file HTML5 games, physics simulations, or developer micro-tools, we just shipped a huge Sunday update to **OneHTML** (https://onehtmlapp.com) to make remixing and embedding single-file HTML frictionless.

### What's New for Claude Artifact Creators Today:

1. **1-Click "Open in Preview" -> Remix & Submit (`https://onehtmlapp.com/preview?work=saltline`)**
   Instead of starting from a blank prompt, you can open any of our **22 curated single-file HTML5 works** in the live split-screen workbench (`https://onehtmlapp.com/preview`), tweak the code (or copy it into Claude to iterate), and click **"Submit Remix to Community"** — it automatically pre-fills attribution to the original work.

2. **Embed Any Single-File HTML Creation (`https://onehtmlapp.com/embed/:id`)**
   Every published work now has a dedicated, zero-trust embed player (for example: `https://onehtmlapp.com/embed/neon-pinball-physics`) and a 1-click **"Copy `<iframe />`"** button on `/work/:id`. You can embed runnable Claude Artifacts straight into Notion, Ghost, Substack, or personal portfolios without worrying about XSS or broken scripts.

3. **Sunday Arcade Drop (9 Instant-Play Single-File Games at `https://onehtmlapp.com/games`)**
   Check out our 3 newest zero-CDN single-file games alongside community legends like *Saltline*:
   -  flippers & synth: **Neon Cyber Pinball** — https://onehtmlapp.com/work/neon-pinball-physics
   - procedural dungeon: **Crypt of 13K — Micro Roguelike** — https://onehtmlapp.com/work/dungeon-rogue-13k
   - cosmic physics puzzle: **Orbital Merge** — https://onehtmlapp.com/work/suika-merge-drop
   - 3D Claude FPS classic: **Saltline** — https://onehtmlapp.com/work/saltline
   - 13KB WebGL FPS: **Q1K3** — https://onehtmlapp.com/work/q1k3
   - Zero-CDN DevTools collection: https://onehtmlapp.com/tools

4. **RSS Feed & $5 / 7-Day Creator Spotlight**
   Subscribe to new single-file builds via `https://onehtmlapp.com/feed.xml`, or boost your own published Artifact to the homepage with our **$5 / 7-day Sponsor Spotlight**.

Drop a single-file HTML game or tool you generated with Claude this weekend into `https://onehtmlapp.com/preview` and share your link below!
```

---

## 2. IndieHackers & Dev.to — English Showcase / Building-in-Public Post

- **Title**: `Sunday Arcade & Zero-CDN DevTools: Shipping /embed/:id widgets, 1-click Remixing, RSS (/feed.xml), and a $5 Creator Spotlight for Single-File HTMLApps`
- **Tags (Dev.to / IndieHackers)**: `#webdev`, `#html5`, `#showdev`, `#indiehackers`
- **Canonical / CTA Links**:
  - Home: `https://onehtmlapp.com`
  - Games Hub: `https://onehtmlapp.com/games`
  - DevTools Hub: `https://onehtmlapp.com/tools`
  - Live Workbench: `https://onehtmlapp.com/preview`
  - RSS 2.0 Feed: `https://onehtmlapp.com/feed.xml`
- **Body**:

```markdown
Single-file `.html` applications are having a massive renaissance. With Claude Artifacts, ChatGPT, and Cursor, developers are packing entire 3D games, polyphonic synthesizers, SVG editors, and physics engines into a single portable `.html` file with zero npm dependencies and zero build steps.

Over the past four days, we've been building **OneHTML** (https://onehtmlapp.com) in public — an open-source, dual-origin zero-trust arcade and workbench for single-file HTML5 creations.

Here is what we shipped for **Day 4 ("Sunday Arcade & Zero-CDN DevTools")** to close the loop between discovery, viral embedding, creator remixing, and early monetization.

---

### 1. Expanding the Catalog to 22 Curated Works (9 Instant-Play Games)

Weekend visitors love instant-gratification interactive demos, while weekday developers bookmark zero-dependency utilities. Today we added 3 brand-new single-file HTML5 arcade games to **https://onehtmlapp.com/games**:

- **Neon Cyber Pinball** (`https://onehtmlapp.com/work/neon-pinball-physics`): 60fps custom 2D rigid-body pinball physics with flippers, plunger, bumper multipliers, and Web Audio synth SFX.
- **Crypt of 13K — Micro Roguelike** (`https://onehtmlapp.com/work/dungeon-rogue-13k`): Turn-based procedural dungeon crawler with shadowcasting fog-of-war, monster AI, and permadeath progression.
- **Orbital Merge** (`https://onehtmlapp.com/work/suika-merge-drop`): Elastic impulse physics drop-and-merge puzzle with a 10-tier cosmic evolution chain.

They join our existing fan favorites — **Saltline (3D FPS)** (`https://onehtmlapp.com/work/saltline`) and **Q1K3 (13KB WebGL Quake Tribute)** (`https://onehtmlapp.com/work/q1k3`) — alongside our **Zero-CDN Developer Tools Hub** (`https://onehtmlapp.com/tools`).

---

### 2. Turning Every Work into an Embeddable Widget (`/embed/:id`)

Static screenshots don't do interactive HTML5 creations justice. Today we launched **`/embed/:id`** (for example: `https://onehtmlapp.com/embed/neon-pinball-physics`).

- **How it works**: On any work detail page (`https://onehtmlapp.com/work/:id`), click **"Copy `<iframe />` Embed"** to grab a clean, responsive snippet for your blog, Notion doc, or portfolio.
- **Zero-Trust Security Preserved**: Even inside third-party embeds, the untrusted HTML payload executes strictly inside `sandbox.onehtmlapp.com` via short-lived HMAC-SHA256 play tickets and a `connect-src 'none'` CSP.
- **Built-in Backlink Loop**: Every embed carries a minimal bottom bar (`"⚡ Powered by OneHTML · Open Fullscreen & Source"`) linking back to the canonical `/work/:id` page.

---

### 3. Frictionless Remixing (`/preview?work=:id`) & RSS Syndication (`/feed.xml`)

- **Inspect, Tweak, and Submit a Remix**: Clicking **"Open in Preview"** (e.g., `https://onehtmlapp.com/preview?work=saltline`) loads the work's immutable SHA-256 archived HTML source directly into our split-screen workbench. A new **"Submit Remix to Community"** button pre-fills the submission drawer with attribution (`Remix of Saltline`) so anyone can fork and publish a variation in seconds.
- **RSS 2.0 Feed**: Power users and developer newsletters can now subscribe to **`https://onehtmlapp.com/feed.xml`** for real-time updates whenever a new single-file HTML creation goes live.

---

### 4. Early Monetization Experiment: $5 / 7-Day Creator Sponsor Spotlight

Instead of cluttering single-file games with programmatic ad networks, we're testing a transparent, creator-friendly **$5 / 7-day Featured Creator & Sponsor Spotlight** right on `/work/:id` and the catalog hubs. Indie hackers and AI toolbuilders can sponsor a featured slot to get their single-file demo or dev tool in front of developers inspecting code on OneHTML.

---

### Try It Live

- 🎮 **Play the Sunday Arcade (9 Games)**: https://onehtmlapp.com/games
- 🛠️ **Explore Zero-CDN DevTools**: https://onehtmlapp.com/tools
- 🧪 **Paste or Remix Your Own `.html` File**: https://onehtmlapp.com/preview
- 📡 **Subscribe via RSS**: https://onehtmlapp.com/feed.xml
- 💻 **GitHub Repo**: https://github.com/thelifeofgame/one-html

We'd love your feedback on the `/embed/:id` widget UX and our `$5 / 7-day` Sponsor Spotlight experiment!
```

---

## 3. V2EX `/go/create` — 中文极客社区分享帖

- **节点**: `/go/create`（分享创造）
- **标题**: `[分享创造] OneHTML 周日街机更新：上线 3 款零依赖单文件 HTML5 游戏 + /embed/:id 博客嵌入组件 + 一键 Remix 二创与 RSS 订阅（全站 22 款单文件作品直玩）`
- **正文**:

```markdown
周末好，V 友们！

最近我们在持续迭代开源项目 **OneHTML**（ https://onehtmlapp.com ，GitHub: https://github.com/thelifeofgame/one-html ）—— 一个专门托管、在线沙盒试玩与源码检视**「零外部依赖、单文件 `.html` 作品」**（包含 Claude Artifacts / Cursor 生成的单文件 3D 游戏、物理实验与开发者小工具）的双域名零信任社区。

趁着周日（Day 4），我们把全站精选单文件作品扩充到了 **22 款（其中可直玩单文件游戏扩充至 9 款）**，并上线了大家呼声很高的 **`/embed/:id` 外部嵌入卡片**、**一键 Remix 二创投稿**和 **RSS 订阅源**。

---

### 🎮 1. 周日街机上新：3 款全新零依赖单文件 HTML5 游戏（点开即玩，无任何外部 CDN）

全部源码均封装在单个 `.html` 文件中，在详情页即可 60fps 原地沙盒直玩，也可以随时切到源码视图看实现：

1. **Neon Cyber Pinball（霓虹赛博弹珠台）**：https://onehtmlapp.com/work/neon-pinball-physics
   - 手写 2D 刚体碰撞与挡板物理（方向键 / `A` `D` 控制左右挡板，`Space` 蓄力发射），自带发光倍率撞柱与 Web Audio API 实时合成街机音效。
2. **Crypt of 13K — Micro Roguelike（13K 地牢肉鸽）**：https://onehtmlapp.com/work/dungeon-rogue-13k
   - 致敬 js13k 极简风格的回合制随机地牢探险，内置递归阴影投射视野迷雾（FOV）、怪物 AI 寻路、药水装备与永久死亡层数挑战。
3. **Orbital Merge（星轨合成大西瓜物理益智）**：https://onehtmlapp.com/work/suika-merge-drop
   - 基于冲量碰撞求解的星球下落合成游戏，10 阶星体演化链 + 连击粒子特效。

加上此前备受好评的 **Saltline（1.4MB 单文件 3D 复古 FPS）**（ https://onehtmlapp.com/work/saltline ）、**Q1K3（13KB WebGL 雷神之锤致敬作）**（ https://onehtmlapp.com/work/q1k3 ），以及零依赖开发者工具专区（ https://onehtmlapp.com/tools ，含 SVG 贝塞尔路径编辑器、Web Audio 合成器、Markdown 思维导图等），非常适合周日摸鱼试玩或钻研源码。

---

### 🧩 2. 今日上线的 4 项新分发与互动能力

- **原地直玩 + 一键 Remix 二创（`/preview?work=:id`）**：
  在任意作品详情页点击 **「Open in Preview」**（例如 https://onehtmlapp.com/preview?work=saltline ），即可把该作品的 SHA-256 归档源码直接拉进分屏沙盒工作台实时改代码，并一键点击 **「Submit Remix」** 自动预填原作者致谢信息发布二创作品。
- **`/embed/:id` 无缝嵌入代码生成器**：
  每款作品现在都支持极简无边框嵌入模式（如 https://onehtmlapp.com/embed/neon-pinball-physics ）。详情页支持一键复制 `<iframe />` 代码，方便直接嵌进个人博客、Notion 笔记或技术文章里让读者原地交互试玩，同时完整保留 `sandbox.onehtmlapp.com` 的 `connect-src 'none'` 零信任隔离。
- **RSS 2.0 订阅源（`/feed.xml`）**：
  习惯用 RSS 阅读器的朋友可以直接订阅 https://onehtmlapp.com/feed.xml ，第一时间收到最新单文件 HTML5 游戏与工具推送。
- **`$5 / 7天` 创作者首页置顶推广位（Sponsor Spotlight）**：
  我们在作品详情页与首页底部开启了透明的 `$5 / 7天` 创作者自助置顶推广位尝试，帮助独立开发者和单文件作品作者获得精准极客曝光。

---

### 🔗 快速体验入口

- 🕹️ **单文件游戏专区（9 款）**：https://onehtmlapp.com/games
- 🛠️ **零依赖开发者工具专区**：https://onehtmlapp.com/tools
- 🧪 **免登录在线沙盒 / 粘贴 HTML 即跑**：https://onehtmlapp.com/preview
- 📡 **RSS 订阅**：https://onehtmlapp.com/feed.xml

如果大家手头有用 Claude / ChatGPT / Cursor 搓出来的单文件 `.html` 小游戏或趁手小工具，欢迎直接丢进 https://onehtmlapp.com/preview 测试并投稿，前排作品我们会在社区置顶推荐！欢迎拍砖交流～
```

---

## 4. X (Twitter) — Sunday Arcade & Zero-CDN DevTools Thread (5 Tweets)

**Tweet 1/5 (Hook — Sunday Arcade + 22 Single-File Works)**
> Sunday Arcade on **OneHTML** is live! 🕹️⚡
>
> We just expanded our catalog to **22 curated single-file HTML5 works (9 instant-play games)** — zero external CDNs, zero npm bloat, running inside a dual-origin zero-trust sandbox.
>
> Play 3 brand-new single-file games, remix their code in 1 click, or embed them anywhere 🧵👇
>
> 🎮 https://onehtmlapp.com/games

**Tweet 2/5 (The 3 New Single-File Games)**
> 1️⃣ **3 New Zero-Dependency Single-File Games**:
>
> 🪩 **Neon Cyber Pinball** (60fps custom 2D rigid-body flippers + Web Audio synth SFX):
> https://onehtmlapp.com/work/neon-pinball-physics
>
> ⚔️ **Crypt of 13K — Micro Roguelike** (procedural dungeons, raycast FOV fog & permadeath):
> https://onehtmlapp.com/work/dungeon-rogue-13k
>
> 🪐 **Orbital Merge** (tactile cosmic physics drop-and-merge puzzle):
> https://onehtmlapp.com/work/suika-merge-drop

**Tweet 3/5 (Classic Hits + Zero-CDN DevTools Hub)**
> 2️⃣ **From 3D Shooters to Zero-CDN DevTools**:
>
> Alongside our new Sunday drops, you can jump straight into:
> 🔫 **Saltline** (3D retro FPS in one HTML file): https://onehtmlapp.com/work/saltline
> 💀 **Q1K3** (13KB WebGL Quake tribute): https://onehtmlapp.com/work/q1k3
> 🛠️ **Zero-CDN Developer Tools Hub** (SVG Bezier Editor, Web Audio Synth, Markdown Mindmap & more):
> https://onehtmlapp.com/tools

**Tweet 4/5 (1-Click Remixing + `/embed/:id` + `/feed.xml`)**
> 3️⃣ **New Today: 1-Click Remix, `/embed/:id` & RSS**:
>
> ✨ **Inspect & Remix**: Click "Open in Preview" (e.g. https://onehtmlapp.com/preview?work=saltline) to tweak live code & submit your remix with auto-prefilled attribution.
> 🧩 **Embed Anywhere**: Grab a secure `<iframe />` snippet via https://onehtmlapp.com/embed/neon-pinball-physics for your blog or docs.
> 📡 **RSS 2.0 Feed**: Subscribe at https://onehtmlapp.com/feed.xml

**Tweet 5/5 (Creator CTA + $5 / 7-Day Sponsor Spotlight)**
> 4️⃣ **Built a cool single-file `.html` game or tool with Claude Artifacts, ChatGPT, or Cursor?**
>
> Test & publish it instantly (no login required to preview):
> 👉 https://onehtmlapp.com/preview
>
> Want front-page reach? We also opened a **$5 / 7-day Featured Creator & Sponsor Spotlight** across `/work/:id` pages. Reply with your single-file creation below! 🚀

---

## 5. Self-Check & Canonical Link Verification

- **Domain Canonicalization Check**: Every URL strictly uses `https://onehtmlapp.com` (and architectural references to the isolated runner origin `sandbox.onehtmlapp.com`). Zero occurrences of legacy development or local placeholder domains.
- **Data Accuracy Check**: Strictly reflects verified Day 4 catalog metrics (**22 curated single-file HTML5 works / 9 instant-play games**) and verified routes (`/games`, `/tools`, `/experiments`, `/preview`, `/preview?work=saltline`, `/work/neon-pinball-physics`, `/work/dungeon-rogue-13k`, `/work/suika-merge-drop`, `/work/saltline`, `/work/q1k3`, `/embed/neon-pinball-physics`, `/feed.xml`, `/llms.txt`).
