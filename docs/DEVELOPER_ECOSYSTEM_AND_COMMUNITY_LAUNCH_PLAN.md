# OneHTML 开发者生态冷启动与海外高权重外链建设执行大纲
(Developer Ecosystem Cold-Start & High-Authority Backlink Launch Plan)

> **责任人**：OneHTML 增长与商业化官  
> **汇报对象**：OneHTML 项目负责人  
> **执行周期**：Launch T-14 至 Launch T+30  
> **官方规范主站**：`https://onehtmlapp.com`  
> **安全沙箱运行域**：`https://sandbox.onehtmlapp.com`  

---

## 目录
1. [执行背景与增长战略总览](#一执行背景与增长战略总览)
2. [GitHub 开发者生态：`awesome-single-file-html` 架构与反向引用网络](#二github-开发者生态awesome-single-file-html-架构与反向引用网络)
3. [“Run on OneHTML” 官方 Badge 标准规范与全场景嵌入套件](#三run-on-onehtml-官方-badge-标准规范与全场景嵌入套件)
4. [Product Hunt 官方发布排期、物料指南与 Maker 文案全案](#四product-hunt-官方发布排期物料指南与-maker-文案全案)
5. [Dev.to 深度技术解析长文草案 (High-DR Backlink Anchor)](#五devto-深度技术解析长文草案-high-dr-backlink-anchor)
6. [Reddit 矩阵化社区发布帖文草案 (r/webdev, r/Frontend, r/SideProject, r/ClaudeAI)](#六reddit-矩阵化社区发布帖文草案-rwebdev-rfrontend-rsideproject-rclaudeai)
7. [全渠道发布排期节奏与指标监控体系 (Cadence, UTM & KPI Matrix)](#七全渠道发布排期节奏与指标监控体系-cadence-utm--kpi-matrix)

---

## 一、执行背景与增长战略总览

在完成 Technical SEO（动态 SSR Meta 注入、JSON-LD 结构化数据、动态 Sitemap 与沙箱防爬虫隔离）后，OneHTML 当前的核心命题是：**打破海外新域名的沙盒期（Google Sandbox Period），快速从全球顶尖开发者社区获取高权重反向外链（High-Authority Backlinks, DA 80+），并在 Claude/GPT/Cursor 开发者生态中牢固占领“单文件 AI 网页运行首选平台”的第一心智**。

```mermaid
flowchart TD
    subgraph "开源生态沉淀 (GitHub Ecosystem)"
        A1["awesome-single-file-html 仓库<br/>(DA 96 反向权重)"]
        A2["'Run on OneHTML' 动态 Badge<br/>(嵌入各开源单文件项目 README)"]
    end

    subgraph "高权重权威内容 (Content & Authority)"
        B1["Dev.to 深度技术专栏<br/>(DA 90+ 永久 DoFollow 锚文本)"]
        B2["Product Hunt Launchpad<br/>(DA 91+ 全球科技先锋流量曝光)"]
    end

    subgraph "病毒式社交传播 (Viral & Community Loops)"
        C1["Reddit 核心板块矩阵<br/>(r/webdev, r/Frontend, r/SideProject, r/ClaudeAI)"]
        C2["X / Twitter 60fps 录屏视频 Thread"]
    end

    A1 -->|带参回流 & 索引权重| Target["OneHTML 主站 (https://onehtmlapp.com)"]
    A2 -->|创作者生态背书| Target
    B1 -->|搜索权重传导| Target
    B2 -->|首发爆发流量| Target
    C1 -->|真实开发者试玩 & 反馈| Target
    C2 -->|裂变传播| Target
```

---

## 二、GitHub 开发者生态：`awesome-single-file-html` 架构与反向引用网络

### 1. 仓库定位与核心价值
- **仓库名称**：`thelifeofgame/awesome-single-file-html`
- **定位**：GitHub 上首个专注于“零构建依赖、单文件自包含 HTML5 3D/游戏/AI 奇观”的 Awesome 权威收录清单。
- **SEO 与外链价值**：
  - 申请合并入 GitHub 官方 `sindresorhus/awesome` 总榜，继承 GitHub (Domain Authority: 96) 极其稀缺的顶级信任流。
  - 每个被收录的优秀开源项目均在条目中配有指向 `https://onehtmlapp.com/work/:id` 的安全试玩链接，构建高达数百条深层长尾反向链接（Deep Links）。
- **完整落地模版**：已落地并归档至 [README.md](file:///home/ubuntu/one-html/onehtml/docs/awesome-single-file-html/README.md)。

### 2. 六大核心收录维度设计
1. **3D & WebGL Experiences**：收录如 `Saltline · Jimao` (1.4MB Claude 3D FPS)、`Q1K3` (13KB Quake 重制版)、`London Dream Railway` 等极限 WebGL 奇迹。
2. **Action & Arcade Games**：收录具有完整物理引擎与交互反馈的街机、肉鸽、射击类极简代码游戏。
3. **Creative Coding & Shaders**：收录 GLSL Raymarching、Web Audio 音乐合成器、声光矩阵。
4. **Simulations & Science**：流体力学（Navier-Stokes）、行星引力轨道、生命游戏与天体物理仿真。
5. **Generative AI Masterpieces**：专为 Claude Artifacts、Cursor、OpenAI GPT-5/Codex、v0 一键生成的独立作品开辟常设板块。
6. **Utilities & Productivity**：无需后端、离线可用、注重隐私的极简 Markdown 编辑器、音频剪辑器与离线工具。

---

## 三、“Run on OneHTML” 官方 Badge 标准规范与全场景嵌入套件

### 1. 徽标设计规范 (Design Specs)
为降低创作者接入阻力，官方提供基于 `shields.io` 的标准化 SVG 矢量徽标体系：

| 徽标样式 | 视觉风格 | 规范色彩 | 推荐场景 |
| :--- | :--- | :--- | :--- |
| **Flat-Square (推荐)** | `style=flat-square` | Background: `#0ea5e9` (OneHTML Cyan), Logo: `html5` (White) | GitHub 开源项目 `README.md` 顶部徽章栏 |
| **For-the-Badge (高亮)** | `style=for-the-badge` | Background: `#6366f1` (Indigo Purple), Logo: `googleplay` | 演示试玩站点、个人主页作品集导航 |
| **Minimal Plastic** | `style=plastic` | Background: `#111827` (Dark Mode), Logo: `firefoxbrowser` | 技术博客、Dev.to / Hashnode 帖文嵌入 |

### 2. 标准超链接与 UTM 规范
徽标跳转链接必须遵循标准化参数命名：
- **基准 URL**：`https://onehtmlapp.com/work/{WORK_ID}`
- **追踪参数**：`?utm_source=github&utm_medium=badge&utm_campaign=run_on_onehtml`

### 3. 开源作者一键复制嵌入代码 (Copy-Paste Snippets)

#### A. Markdown 语法 (标准版)
```markdown
[![Run on OneHTML](https://img.shields.io/badge/Run%20on-OneHTML-0ea5e9?style=flat-square&logo=html5&logoColor=white)](https://onehtmlapp.com/work/{YOUR_PROJECT_ID}?utm_source=github&utm_medium=badge&utm_campaign=run_on_onehtml)
```

#### B. HTML 语法 (自适应居中版)
```html
<a href="https://onehtmlapp.com/work/{YOUR_PROJECT_ID}?utm_source=github&utm_medium=badge&utm_campaign=run_on_onehtml" target="_blank" rel="noopener noreferrer">
  <img src="https://img.shields.io/badge/Run%20on-OneHTML-0ea5e9?style=flat-square&logo=html5&logoColor=white" alt="Run on OneHTML" />
</a>
```

#### C. SVG 极速内联资产 (无需第三方网络依赖)
```xml
<svg xmlns="http://www.w3.org/2000/svg" width="138" height="20" role="img" aria-label="Run on: OneHTML">
  <linearGradient id="b" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>
  <clipPath id="a"><rect width="138" height="20" rx="3" fill="#fff"/></clipPath>
  <g clip-path="url(#a)">
    <rect width="62" height="20" fill="#1f2937"/>
    <rect x="62" width="76" height="20" fill="#0ea5e9"/>
    <rect width="138" height="20" fill="url(#b)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110">
    <text x="320" y="140" transform="scale(.1)" fill="#fff" textLength="480">Run on</text>
    <text x="990" y="140" transform="scale(.1)" fill="#fff" textLength="620" font-weight="bold">OneHTML</text>
  </g>
</svg>
```

---

## 四、Product Hunt 官方发布排期、物料指南与 Maker 文案全案

### 1. 发布排期与冲榜作战日历 (T-14 至 T+1)

| 时间节点 | 关键行动项 | 交付负责人 | 验收标准 |
| :--- | :--- | :--- | :--- |
| **T-14** | 确定发布日期（强烈推荐**周二或周三 00:01 PST**，竞争与流量最佳平衡点）；创建 PH Upcoming 页面 | 增长官 | 获得预热关注页面链接 |
| **T-7** | 完成 5 张高分辨率（1270x760）产品展示图设计与 1 张 60fps 演示动图/视频录制 | 增长官 & 设计协同 | 所有图片压缩在 3MB 内，暗黑极客风格统一 |
| **T-3** | 准备首发支持者联络清单（海外独立开发者社群、HN 互助群、X/Twitter 核心粉丝 50+ 人） | 增长官 | 发送排期提醒与日程邀请 |
| **T-0 (Launch)** | 00:01 PST (北京时间 16:01) 正式发布，Maker 立即发表 First Comment 并置顶 | 增长官 | 监控上线状态，前 2 小时保持全员在线互动 |
| **T+1 (Day 1)** | 全天 24 小时跟进评论区技术提问（沙箱架构、安全机制、AI 集成）；在 X、LinkedIn 广播 | 研发工程师 & 增长官 | 评论回复率 100%，冲击 Top 3 Product of the Day |

### 2. 产品基础信息与视觉规范 (Listing Assets)
- **Product Name**：`OneHTML`
- **Tagline (一句话定位，限 60 字符)**：  
  `Zero-trust player for standalone AI & HTML5 creations` (54 字符)
- **Topics / Tags**：  
  `Developer Tools`, `Artificial Intelligence`, `Open Source`, `Tech`, `Games`
- **Target URL**：  
  `https://onehtmlapp.com?utm_source=producthunt&utm_medium=launch&utm_campaign=product_of_the_day`
- **5 张 Gallery 截图内容规划**：
  1. **Cover / Hero**：*One HTML, Infinite Worlds.* 核心界面展示，包含 Saltline 3A 级 FPS 游玩画面与全景暗黑 UI。
  2. **Security & Sandbox**：*Dual-Origin Zero-Trust Architecture.* 演示 `https://onehtmlapp.com` 与 `https://sandbox.onehtmlapp.com` 的无缝隔离与 Play Ticket 鉴权机制。
  3. **One-Click Instant Play**：*Zero Build. Zero Dependencies.* 演示直接将一个 1.4MB `.html` 文件拖入即可秒级启动 3D 渲染。
  4. **Code Inspection & Versions**：*Inspect Source & Immutable SHA-256 Snapshots.* 展示源码高亮查看、历史版本追踪与永久存档。
  5. **Creator Ecosystem**：*Showcase Your Claude & Cursor Artifacts.* 展示收录的 Quake 13k、伦敦铁路、海浪模拟等全球精选合辑。

### 3. Maker's First Comment (置顶首发文案草案)

```markdown
Hello Product Hunt community! 👋

I'm thrilled to introduce **OneHTML** (https://onehtmlapp.com) to you today!

Over the past few months, we've witnessed an astonishing trend: models like **Claude 3.5/3.7 Sonnet**, **OpenAI Codex/GPT-5**, **v0**, and **Cursor** are now capable of writing entire, production-grade 3D games, real-time physics simulators, and creative tools into a **single, standalone HTML file**. 

From Felix Rieseberg's rain-soaked 1.4MB cyber-harbor FPS (*Saltline*) to Dominic's 13KB *Q1K3*, developers and AI prompters are creating incredible things with zero build steps and no `node_modules`.

### 🚨 The Problem:
Running untrusted, arbitrary user-submitted HTML5 & JavaScript code inside an `<iframe>` on your own domain is a security nightmare. XSS, session hijacking, cookie sniffing, and noisy ServiceWorkers can easily compromise your site. Most people resort to downloading mysterious `.html` files locally—which carries real malware risks.

### 🛡️ How OneHTML Solves This:
We built OneHTML around a **Dual-Origin Zero-Trust Architecture**:
1. **Isolated Sandbox Domain**: User creations run strictly on `https://sandbox.onehtmlapp.com`, completely separated from our main domain (`https://onehtmlapp.com`).
2. **Cryptographic Play Tickets**: Execution requires short-lived, HMAC SHA-256 signed tokens. No cookies or storage are shared between the player and the platform.
3. **Immutable Content-Addressing**: Every version is hashed with SHA-256. Once uploaded, your generative art is frozen in time and will never break.
4. **Edge Speed**: Hosted globally on Cloudflare Workers + R2, serving games with sub-50ms latency anywhere in the world.

We've curated a launch collection of jaw-dropping single-file web marvels—playable directly in your browser with zero installation:
👉 **Explore the demos:** https://onehtmlapp.com

We are fully open-source and would love your brutal feedback on our sandbox security, performance, and where standalone HTML computing is headed. 

What's the craziest single-file project you've ever prompted or coded? Drop it in the comments below! 🚀
```

---

## 五、Dev.to 深度技术解析长文草案 (High-DR Backlink Anchor)

- **目标平台**：Dev.to (Domain Authority: 90+, 拥有高权重 DoFollow 属性与海量现代前端开发者)
- **拟定标题**：*How We Built a Zero-Trust Dual-Origin Sandbox to Safely Run Arbitrary AI-Generated HTML5 Games*
- **标签**：`#webdev` `#javascript` `#security` `#ai`
- **Canonical URL**：留空或指向官方博客（直接最大化 Dev.to 自身的高搜索收录权重）

### Dev.to 正文完整草案：

```markdown
---
title: How We Built a Zero-Trust Dual-Origin Sandbox to Safely Run Arbitrary AI-Generated HTML5 Games
published: true
description: A deep-dive into browser security, iframe isolation, HMAC Play Tickets, and edge architecture for executing untrusted user HTML5 code at scale.
tags: webdev, javascript, security, ai
cover_image: https://onehtmlapp.com/covers/q1k3.png
---

Generative AI has sparked an unexpected renaissance in web development: **the single-file HTML application**.

Feed the right prompt into Claude 3.5 Sonnet, GPT-5, or Cursor, and within seconds, you can receive a standalone 1.4 MB `.html` document containing a complete, photorealistic 3D first-person shooter—replete with Three.js shaders, audio synthesizers, and procedural physics.

No `npm install`. No webpack/vite configuration. No 500 MB `node_modules` folder. Just pure, double-clickable Web standards.

However, when we set out to build [OneHTML](https://onehtmlapp.com)—a platform designed to discover, play, and archive these standalone wonders—we encountered a formidable engineering challenge:

> **How can you host and execute arbitrary, user-submitted HTML and JavaScript in the browser without turning your platform into an open XSS vector or malware relay?**

Here is a technical teardown of how we designed and deployed our **Dual-Origin Zero-Trust Sandbox Architecture** on Cloudflare Workers.

---

### The Anatomy of the Threat: Why Simple `<iframe>` Sandboxing Fails

The naïve approach to running third-party HTML is simply dropping it into an iframe:

```html
<!-- DANGEROUS IF MISCONFIGURED -->
<iframe src="/uploads/user-game.html" sandbox="allow-scripts"></iframe>
```

While HTML5's `sandbox` attribute restricts certain privileges, running this on your primary domain (`example.com`) introduces major vulnerabilities:

1. **Origin Contamination**: If `allow-same-origin` is inadvertently added alongside `allow-scripts`, the embedded document can access the parent window's `localStorage`, session cookies, and indexedDB.
2. **Service Worker Hijacking**: Malicious code might register a persistent Service Worker to intercept future requests or stage cache-poisoning attacks.
3. **Cross-Site Scripting (XSS) Propagation**: Any stored auth token on the main domain becomes vulnerable to exfiltration.

---

### Our Solution: The Dual-Origin Zero-Trust Architecture

To achieve true zero-trust isolation, [OneHTML](https://onehtmlapp.com) splits the entire platform into two completely distinct domains:

- **Primary Origin (`SITE_ORIGIN`)**: `https://onehtmlapp.com`  
  Handles UI presentation, catalog browsing, user authentication, likes, and metadata.
- **Isolated Sandbox Origin (`SANDBOX_ORIGIN`)**: `https://sandbox.onehtmlapp.com`  
  An isolated, stateless execution realm where user HTML files are rendered.

```
+------------------------------------+           +------------------------------------------+
|  Main Site (onehtmlapp.com)       |           | Sandbox Origin (sandbox.onehtmlapp.com)  |
|                                    |           |                                          |
|  [ User clicks "Play" ]            |           |                                          |
|           |                        |           |                                          |
|  1. Requests Play Ticket --------> | /api/play |                                          |
|  2. Worker signs HMAC-SHA256 Token |           |                                          |
|  3. Mounts <iframe>                |           |                                          |
|     src="sandbox.../play?ticket="  | --------> | 4. Validates Ticket & Expiry             |
|                                    |           | 5. Streams HTML from R2 / SQLite        |
|                                    |           | 6. Applies Strict CSP & Sandboxing       |
+------------------------------------+           +------------------------------------------+
```

---

### 1. Cryptographically Signed Play Tickets (HMAC-SHA-256)

A user cannot simply request an HTML file directly from `sandbox.onehtmlapp.com`. Execution is granted strictly through **time-bounded, cryptographically signed Play Tickets**.

When a user opens a project like [Saltline · Jimao](https://onehtmlapp.com/work/saltline), the main site calls our edge API:

```typescript
// Edge Worker Play Ticket Generator
export async function createPlayTicket(workId: string, secret: string): Promise<string> {
  const expiresAt = Math.floor(Date.now() / 1000) + 120; // Valid for 2 minutes
  const payload = `${workId}:${expiresAt}`;
  
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );
  
  const hexSig = Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
    
  return `${btoa(payload)}.${hexSig}`;
}
```

When the iframe on `sandbox.onehtmlapp.com` receives the ticket, it verifies the signature and expiration timestamp before streaming the content. Direct hotlinking or replay attacks are strictly blocked.

---

### 2. Hardened Content Security Policy (CSP)

On the sandbox origin, we enforce an uncompromising CSP header:

```http
Content-Security-Policy: 
  sandbox allow-scripts allow-pointer-lock; 
  default-src 'none'; 
  script-src 'unsafe-inline' 'unsafe-eval' blob:; 
  style-src 'unsafe-inline'; 
  img-src data: blob:; 
  media-src data: blob:; 
  font-src data:; 
  worker-src blob:; 
  child-src blob:; 
  connect-src 'none'; 
  frame-src 'none'; 
  object-src 'none'; 
  base-uri 'none'; 
  form-action 'none'; 
  frame-ancestors https://onehtmlapp.com;
```

#### Why these specific directives?
- `frame-ancestors https://onehtmlapp.com`: Prevents third-party malicious websites from clickjacking or embedding our player without authorization.
- `connect-src 'none'`: Prevents untrusted user scripts from secretly pinging remote C2 servers or exfiltrating user keystrokes.
- `allow-pointer-lock`: Crucial for 3D first-person shooters (like [Q1K3](https://onehtmlapp.com/work/q1k3)) to capture mouse movement smoothly.
- Noticeably absent: `allow-same-origin`, `allow-top-navigation`, `allow-modals`, and `allow-forms`. The game runs in a sensory deprivation chamber.

---

### 3. Immutable Content-Addressable Storage (CAS)

Generative AI code changes rapidly. To guarantee that a community link never suffers from bit rot or silent tampering, every single uploaded file is fingerprinted via SHA-256:

```
work_id: saltline
version: 1
sha256: 4e7f8a91c0b3d...
```

If an author submits a revision, a new immutable version is spawned. The original version hash remains permanent, enabling a time-machine rollback experience.

---

### Summary & Where to Explore

By combining a **Dual-Origin boundary**, **HMAC Play Tickets**, and **Immutable SHA-256 storage**, we turned arbitrary single-file HTML execution into a rock-solid, zero-trust experience.

We've open-sourced our curated collection and welcome contributions:
- 🕹️ **Try the Live Showcase:** [OneHTML](https://onehtmlapp.com)
- 🌟 **Star & Contribute on GitHub:** [awesome-single-file-html](https://github.com/thelifeofgame/awesome-single-file-html)

Have you experimented with single-file web applications generated by AI? How do you handle untrusted code execution in your stack? Let's discuss in the comments below!
```

---

## 六、Reddit 矩阵化社区发布帖文草案 (r/webdev, r/Frontend, r/SideProject, r/ClaudeAI)

> **社区规则铁律 (Reddit Anti-Spam Protocol)**：
> 1. 绝对严禁直接扔外链做硬广；必须以“深度架构解析”、“真实代码剖析”或“高燃 Demo 体验”切入。
> 2. 正文末尾使用自然上下文品牌锚文本：[OneHTML](https://onehtmlapp.com)。
> 3. 发布后 2 小时内，由技术团队在评论区实时解答浏览器安全与 WebGL 性能疑问。

---

### 板块 1：r/webdev (专注前端安全架构与浏览器机制)
- **帖文标题**：*How we designed a zero-trust dual-origin sandbox to safely execute arbitrary user-submitted HTML5 games in the browser*
- **Flair**：`Discussion` / `Security`
- **正文草案**：

```markdown
Hey r/webdev,

Over the last few months, with the boom of Claude Artifacts and Cursor, we’ve seen people generating mind-boggling things in a single `.html` file—like complete 1.4MB 3D FPS games with Three.js shaders or 13KB procedural Quake remakes.

We wanted to build a public playground and showcase platform for these files, but running arbitrary, untrusted HTML/JS from strangers in the browser is notoriously dangerous.

Here is the exact security architecture we built to solve this, along with the pitfalls we hit:

### 1. Why `sandbox="allow-scripts"` on the same domain isn't enough
If your main app lives on `example.com` and you serve user-uploaded HTML via an iframe on `example.com/embed/123`, you are one typo away from disaster. If `allow-same-origin` is ever added (often done carelessly to fix asset paths), user code gets full access to `window.parent`, localStorage, session cookies, and your API auth tokens.

### 2. Dual-Origin Isolation
We physically split the platform across two origins:
- `onehtmlapp.com` — handles the UI, database lookups, and metadata.
- `sandbox.onehtmlapp.com` — an isolated origin with zero cookies, zero local storage, and zero API access.

### 3. Ephemeral HMAC Play Tickets
You cannot simply scrape or hotlink an asset on the sandbox origin. To render a game:
1. The client requests a play session from the main site.
2. Cloudflare Worker signs an HMAC-SHA256 ticket containing the `work_id` and a 120-second expiration timestamp.
3. The sandbox verifies the signature, fetches the immutable file (verified by SHA-256 hash), and streams it with strict headers.

### 4. The CSP Sandbox Directives
Here is the CSP header we send on every sandbox response:
`sandbox allow-scripts allow-pointer-lock; default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; worker-src blob:; child-src blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors https://onehtmlapp.com;`

Key decisions:
- `connect-src 'none'`: User code cannot make network calls or exfiltrate data.
- `frame-ancestors https://onehtmlapp.com`: Nobody can embed our sandbox iframe into third-party sites.
- `allow-pointer-lock`: Crucial for 3D games so the mouse doesn't escape the canvas.

You can test how the sandbox feels with real games (like the 1.4MB FPS *Saltline* or Dominic's *Q1K3*) on [OneHTML](https://onehtmlapp.com).

Would love to hear your thoughts on this setup. Are there any edge-case browser vectors we might have overlooked?
```

---

### 板块 2：r/Frontend (专注单文件极简哲学与 No-Build 浪潮)
- **帖文标题**：*Remember when the web was just a single .html file? It's making a massive comeback with 3D WebGL & Generative AI.*
- **Flair**：`Discussion` / `Showoff Saturday`
- **正文草案**：

```markdown
Hey everyone,

Remember the late 90s and early 2000s, when building for the web meant opening Notepad, writing HTML, inline CSS, and JavaScript, and double-clicking the file to run it?

For the past decade, frontend has been consumed by towering build stacks: Webpack, Vite, Babel, Rollup, PostCSS, and gigabytes of `node_modules`.

Recently, something fascinating happened. With the advent of Claude 3.5 Sonnet, GPT-5, and competitions like js13k, **the Single-File HTML architecture has returned—but with 3D superpowers**:

1. **Standalone 3A FPS Games**: Someone prompted Claude to generate *Saltline*—a 1.4MB standalone HTML file containing rain reflections, volumetric lights, and a combat AI loop. No external assets. No build step.
2. **Procedural Flight Simulators**: Under 800KB, complete with terrain generation and cloud scattering shaders.
3. **100-Year Longevity**: A single `.html` file doesn't suffer from dependency rot. You can open it in 2050 on any browser and it will still execute flawlessly.

We created an open showcase called [OneHTML](https://onehtmlapp.com) to celebrate and safely run these standalone single-file wonders directly in the browser via an isolated sandbox.

We also curated an open-source list of these single-file wonders on GitHub (`awesome-single-file-html`).

What's the most impressive thing you've managed to build (or prompt) that fits entirely inside a solitary HTML file?
```

---

### 板块 3：r/SideProject (独立开发者出海与低成本边缘架构)
- **帖文标题**：*I built an itch.io & Shadertoy for AI-generated single-file HTML5 games (runs globally on Cloudflare edge for ~$5/month)*
- **Flair**：`Feedback`
- **正文草案**：

```markdown
Hey r/SideProject!

Like many of you, I've been blown away by how good LLMs (Claude, GPT, Cursor) have become at generating interactive WebGL demos and complete mini-games in a single prompt.

The problem? Once you get a 1MB `.html` code block, sharing it with friends is surprisingly annoying:
- If you host it on GitHub Pages, setting up repos for dozens of quick prototypes is tedious.
- If you iframe it on a blog, you risk XSS vulnerabilities.
- If you send someone an `.html` file on Discord, they hesitate to download it because it could contain malware.

So I spent the last few weeks building [OneHTML](https://onehtmlapp.com)—a dedicated web player and discovery hub for single-file HTML creations.

### Tech Stack Highlights:
- **Cloudflare Workers & D1/SQLite**: Cold start latency is <50ms globally.
- **R2 Storage**: Stores the immutable SHA-256 hashed HTML versions.
- **Dual-Origin Zero-Trust Sandbox**: Main site handles community likes and browsing, while games run inside an isolated sandbox domain with HMAC signed tickets.
- **Cost**: Virtually $0 to run during the initial tier, scaling to ~$5/mo for hundreds of thousands of plays.

The platform is live and has over half a dozen jaw-dropping demos ready to play (including a 13KB Quake clone and a procedural 3D train diorama).

I'd really appreciate your feedback on the UI, mobile responsiveness, and suggestions for features you'd like to see next!
```

---

### 板块 4：r/ClaudeAI (高度垂直于 Claude 生成式 3D 游戏创作者)
- **帖文标题**：*I collected the craziest 3D games generated inside Claude Artifacts & built a zero-trust player so you can share and play them safely*
- **Flair**：`Project / Showcase`
- **正文草案**：

```markdown
Hey r/ClaudeAI!

If you've spent any time pushing Claude 3.5 Sonnet to its limits with Artifacts, you know it has an uncanny ability to write complex WebGL, Three.js, and Canvas code in one go.

I became obsessed with preserving these gems, like Felix Rieseberg's *Saltline*—a rain-soaked cyber-harbor FPS packed into a single 1.4MB HTML file that Claude authored.

The biggest issue with Claude Artifacts is that URLs expire, session links get buried, and you can't easily embed or bookmark historical versions without downloading raw HTML files to your machine.

I built [OneHTML](https://onehtmlapp.com) to give our Claude creations a permanent, secure home:
- **Zero-Trust Sandbox**: Runs user-submitted Claude HTML files in a separate origin so you can test community prompts without worrying about malicious scripts.
- **Permanent SHA-256 Snapshots**: Your creation won't break when an external CDN changes.
- **Mobile Responsive**: Play Three.js games with touch controls or keyboard/mouse.

If you have built an awesome standalone game, shader, or tool with Claude, I'd love to add it to our curated library. Drop your prompt or HTML demo in the comments!
```

---

## 七、全渠道发布排期节奏与指标监控体系 (Cadence, UTM & KPI Matrix)

### 1. 全球渠道发布排期表 (Launch Rhythm Matrix)

| 日期 (北京时间) | 渠道 / 载体 | 核心动作 | 核心目标 / 转化目标 |
| :--- | :--- | :--- | :--- |
| **Day 1 (周二 16:00)** | **Product Hunt** | 00:01 PST 正式 Launch；发布 Maker Comment；同步至 X & LinkedIn | 冲入当日 Top 3；获取 300+ Upvotes；主站引流 |
| **Day 1 (周二 20:00)** | **Hacker News** | 发布 *Show HN: OneHTML – Sandboxed player for single-file HTML5 creations* | 冲击 Show HN 首页；吸引硬核极客与安全工程师 |
| **Day 2 (周三 10:00)** | **Dev.to** | 发布深度技术长文；嵌入 [OneHTML](https://onehtmlapp.com) 品牌锚文本与 Badge 指南 | 获取 DA 90+ 永久 DoFollow 外链；Google 快速索引 |
| **Day 2 (周三 21:00)** | **Reddit (r/webdev)** | 发布双沙箱安全架构技术解析帖 | 引发前端与安全圈技术大讨论，沉淀深度用户反馈 |
| **Day 3 (周四 15:00)** | **GitHub** | 正式公开发布 `thelifeofgame/awesome-single-file-html` 仓库 | 启动社区 PR 征集；推动 10+ 知名开源项目挂载 Badge |
| **Day 3 (周四 22:00)** | **Reddit (r/ClaudeAI & r/Frontend)** | 发布 Demo 视频与 3D 游戏极限探讨帖 | 吸引 AI 创作者主动投稿自己的单文件 HTML 作品 |
| **Day 4 (周五 21:00)** | **Reddit (r/SideProject)** | 分享出海极简架构与 Cloudflare Edge 运维经验 | 激发独立开发者共鸣，建立长期产品口碑 |

---

### 2. UTM 参数命名体系与转化追踪规范
所有对外发布的链接必须携带标准 UTM 参数，便于 Google Analytics / Cloudflare Web Analytics 实施漏斗归因：

| 渠道 | `utm_source` | `utm_medium` | `utm_campaign` | 目标落地页 |
| :--- | :--- | :--- | :--- | :--- |
| **GitHub Awesome List** | `github` | `readme` | `awesome_list` | `https://onehtmlapp.com?utm_source=...` |
| **GitHub Badge 嵌入** | `github` | `badge` | `run_on_onehtml` | `https://onehtmlapp.com/work/:id?utm_source=...` |
| **Product Hunt** | `producthunt` | `launch` | `product_of_the_day` | `https://onehtmlapp.com?utm_source=...` |
| **Dev.to 技术文章** | `devto` | `article` | `sandbox_security_deepdive` | `https://onehtmlapp.com?utm_source=...` |
| **Reddit r/webdev** | `reddit` | `post` | `r_webdev_sandbox` | `https://onehtmlapp.com?utm_source=...` |
| **Reddit r/ClaudeAI** | `reddit` | `post` | `r_claudeai_showcase` | `https://onehtmlapp.com?utm_source=...` |
| **Reddit r/SideProject**| `reddit` | `post` | `r_sideproject_edge` | `https://onehtmlapp.com?utm_source=...` |

---

### 3. 核心监控指标与 OKR 交付目标 (Target KPIs)

```mermaid
graph LR
    subgraph "流量与访问 (Acquisition)"
        M1["首发周全网 Referral UV: 25,000+"]
        M2["累计试玩次数 (Play Count): 100,000+"]
    end

    subgraph "SEO 与外链质量 (SEO Authority)"
        M3["Ahrefs Domain Rating (DR): 从 0 跃升至 25+"]
        M4["高权重反向链接: 50+ 个独立域名 (Referring Domains)"]
    end

    subgraph "生态与留存 (Ecosystem & Community)"
        M5["awesome-single-file-html Stars: 500+"]
        M6["'Run on OneHTML' Badge 采用数: 20+ 开源仓库"]
        M7["社区创作者主动提审新作品: 30+ 款"]
    end

    M1 --> M3
    M2 --> M5
    M3 --> M6
    M5 --> M7
```

- **Ahrefs / Google Search Console 核心指标**：
  - 核心关键词 Google Top 10 排名突破：`single file html game`, `claude artifacts game player`, `standalone html5 3d`。
  - 外链健康度：0 垃圾外链注入，100% 来源为顶级开发者社区（GitHub, Dev.to, Product Hunt, Reddit）。
- **用户行为与漏斗转化**：
  - 详情页到“点击运行试玩”转化率（Play CTR）维持在 `> 65%`。
  - 单个访客平均停留时长（Session Duration）超过 `2 分 30 秒`。

---

*方案归档路径：*  
- 综合执行大纲：`/home/ubuntu/one-html/onehtml/docs/DEVELOPER_ECOSYSTEM_AND_COMMUNITY_LAUNCH_PLAN.md`  
- 开源仓库标准架构：`/home/ubuntu/one-html/onehtml/docs/awesome-single-file-html/README.md`
