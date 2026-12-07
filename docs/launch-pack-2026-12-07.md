# OneHTML Monday Multi-Channel Growth Launch Pack — "30 Zero-CDN Single-File Apps (`10/10/10` Milestone), `OKLCH & WCAG Palette Lab`, Live SVG Badges (`/badge/:id.svg`), & Zero-Login Local Favorites" (2026-12-07)

> **Official Live Site (Milestone: 30 Curated Single-File HTML5 Works — `10 Games / 10 Visuals / 10 Tools`, 46 Canonical Sitemap URLs)**:
> - **New Flagship Tool #30 — `oklch-wcag-palette-lab` (OKLCH & WCAG Palette Lab · Perceptual 11-Step Scale, WCAG 2.1 AA/AAA + APCA, CVD Simulator & Tailwind v4 Export)**: `https://onehtmlapp.com/work/oklch-wcag-palette-lab?utm_source=launch_pack&utm_medium=doc&utm_campaign=monday_30_milestone_20261207`
> - **Live Self-Hosted Dynamic SVG Badge Endpoint (`/badge/:id.svg` — Real-Time Plays + File Size, Zero Third-Party Dependency)**: `https://onehtmlapp.com/badge/oklch-wcag-palette-lab.svg`
> - **Developer & Zero-Upload Toolkit Hub (`/topics/zero-upload-devkit`)**: `https://onehtmlapp.com/topics/zero-upload-devkit?utm_source=launch_pack&utm_medium=doc&utm_campaign=monday_30_milestone_20261207`
> - **All 10 Offline Developer Tools (`/tools`)**: `https://onehtmlapp.com/tools?utm_source=launch_pack&utm_medium=doc&utm_campaign=monday_30_milestone_20261207`
> - **Homepage Gallery (30 Curated Single-File HTML5 Works)**: `https://onehtmlapp.com/?utm_source=launch_pack&utm_medium=doc&utm_campaign=monday_30_milestone_20261207`
> - **AI Artifact 1-Click Sandbox & Preview Workbench (`/preview`)**: `https://onehtmlapp.com/preview?utm_source=launch_pack&utm_medium=doc&utm_campaign=monday_30_milestone_20261207`
> - **Launch Hub & 7-Day Free Launch-Month Sponsor Claim (`/launch`)**: `https://onehtmlapp.com/launch?utm_source=launch_pack&utm_medium=doc&utm_campaign=monday_30_milestone_20261207`

---

## Today's Verified Milestone Highlights (Monday 2026-12-07 · Day 10)

1. **Balanced `10 / 10 / 10` Catalog Milestone (30 Zero-CDN Single-File Creations)**:
   - With **`oklch-wcag-palette-lab`** (`47.4 KB`, `0` external URLs, MIT), OneHTML now hosts **10 HTML5 Games**, **10 Interactive Visual / Physics Experiments**, and **10 Offline-Capable Developer Tools** — every single file runs in an isolated dual-origin sandbox (`sandbox.onehtmlapp.com`) under `connect-src 'none'`.
2. **Why `OKLCH & WCAG Palette Lab` Resonates on Monday Morning**:
   - Front-end engineers and design-system builders migrating to **Tailwind CSS v4 (`@theme` + `oklch()`)** need perceptually uniform 50–950 scales without muddy yellows or blown-out blues.
   - Features pure native **Oklab/OKLCH mathematics + 18-iteration binary sRGB gamut clamping**, real-time **WCAG 2.1 AA/AAA + APCA Lc contrast matrix**, **4-mode inline SVG color-blindness (CVD) simulation**, live **Light/Dark UI component preview**, and **sandbox-safe one-click Copy** for `Tailwind v4 @theme`, `CSS :root`, `Tailwind v3`, and `JSON Design Tokens`.
3. **Self-Hosted Live SVG Badges (`GET /badge/:id.svg`) — Built-in GitHub README Backlink Flywheel**:
   - Every published creation now serves its own live SVG badge at `https://onehtmlapp.com/badge/<slug>.svg` displaying real-time play counts and exact single-file KB size (`Cache-Control: public, max-age=300`, `X-Robots-Tag: noindex`, strict XML escaping).
   - Replaced third-party `shields.io` links in the Share panel with same-origin live preview badges (`[![Play on OneHTML](https://onehtmlapp.com/badge/<slug>.svg)](https://onehtmlapp.com/work/<slug>)`) so creators can embed self-updating badges in GitHub READMEs, Dev.to posts, and personal portfolios.
4. **Zero-Login Local Favorites (`/#saved`)**:
   - Visitors can now bookmark any creation immediately without creating an account (`localStorage`-persisted under `onehtml.guest_saves`), view and filter their saved collection right inside **My Space (`/#saved`)**, and optionally sign in later for cloud sync or submissions.

---

## 1. Hacker News — `Show HN` (Monday Morning US Eastern Window: 08:30–10:30 EST)

### Title Options (Pick 1)
- **Option A (Developer Tool + Tailwind v4 / OKLCH Focus — Recommended)**:
  `Show HN: Single-file OKLCH & WCAG/APCA palette workbench (zero CDN, Tailwind v4 export)`
- **Option B (30 Single-File Apps Milestone + Dual-Origin Sandbox Focus)**:
  `Show HN: 30 zero-dependency single-file HTML5 apps running in a connect-src 'none' sandbox`

### Submission URL
`https://onehtmlapp.com/work/oklch-wcag-palette-lab?utm_source=hackernews&utm_medium=show_hn&utm_campaign=monday_30_milestone_20261207`

### First Comment (Post right after submitting)
```markdown
Hi HN,

I built **OKLCH & WCAG Palette Lab** (https://onehtmlapp.com/work/oklch-wcag-palette-lab?utm_source=hackernews&utm_medium=show_hn_comment&utm_campaign=monday_30_milestone_20261207) — a self-contained single-file HTML5 workbench (~47 KB, zero external dependencies, zero network calls) for generating perceptually uniform 50–950 color scales and auditing WCAG 2.1 + APCA contrast.

It is the 30th curated creation on **OneHTML** (https://onehtmlapp.com/?utm_source=hackernews&utm_medium=show_hn_comment&utm_campaign=monday_30_milestone_20261207), hitting a balanced 10 games / 10 visual simulations / 10 offline developer tools milestone.

### Technical details under the hood
1. **Pure Oklab/OKLCH math with binary sRGB gamut clamping**: Instead of clipping RGB channels independently (which shifts perceived hue), out-of-gamut chroma values are binary-searched over 18 iterations while holding perceptual Lightness `L` and Hue `H` constant, and clamped swatches are explicitly flagged.
2. **WCAG 2.1 AA/AAA + APCA Lc + CVD simulation**: Audits every scale step against light (`#fff`), dark (`#09090b`), and arbitrary foreground/background pairs, plus applies inline SVG `<feColorMatrix>` filters for Protanopia, Deuteranopia, Tritanopia, and Grayscale across both the palette and a live Light/Dark UI component preview.
3. **Zero-trust dual-origin sandbox (`connect-src 'none'`)**: Every creation on OneHTML executes on a separate sandbox origin with `default-src 'none'; connect-src 'none'`, so you can paste sensitive brand palettes, CSVs, JWTs, or Claude Artifacts knowing nothing can phone home. Exports prioritize in-page preview + one-click clipboard copy (with `<textarea>` fallback).
4. **Live self-hosted SVG badges & no-login bookmarks**: Every hosted single-file app now exposes a live SVG badge at `/badge/<slug>.svg` (showing real-time plays + KB size) for GitHub READMEs, and visitors can bookmark favorites locally without signing up.

Would love feedback on the OKLCH lightness/chroma curve defaults or any edge cases in APCA/gamut clamping!
```

---

## 2. Reddit — `r/webdev` & `r/Frontend` (Technical Tool Drop)

### Title (`r/webdev` / `r/Frontend`)
`I built a zero-dependency single-file OKLCH & WCAG/APCA palette generator for Tailwind v4 (runs 100% offline in a connect-src 'none' sandbox)`

### Post Body
```markdown
With Tailwind v4 moving native palettes to `oklch()`, I wanted a fast, zero-dependency, single-file workbench to generate 50–950 scales from any brand hex and immediately verify WCAG 2.1 + APCA contrast without spinning up a heavy web app.

**Live demo (zero login, runs in an isolated sandbox):**
https://onehtmlapp.com/work/oklch-wcag-palette-lab?utm_source=reddit&utm_medium=webdev&utm_campaign=monday_30_milestone_20261207

### What's inside the single `.html` file (~47 KB, 0 external requests):
- **11-Step Perceptual Scale (50–950)** with Hue, Peak Chroma, Hue Drift (tint↔shade temperature shift), and Lightness Bias controls.
- **18-step binary sRGB gamut clamping** so high-chroma OKLCH values stay true to hue when mapped to sRGB.
- **WCAG 2.1 AA/AAA + APCA Lc Contrast Inspector** + audit table against `#ffffff` and `#09090b`.
- **Inline SVG Color-Blindness Simulator** (Protanopia, Deuteranopia, Tritanopia, Grayscale) over a live Light/Dark UI component preview.
- **One-click Copy** for `Tailwind v4 @theme`, `CSS :root`, `Tailwind v3`, and `JSON Design Tokens`.

You can also click **Download .html** to keep it locally as a single offline file, or browse the other 9 offline developer tools in our Zero-Upload DevKit (CSV/SQL pivot bench, JWT/Diff/Cron Swiss knife, Mermaid studio, Regex/JSON lab, SVG Bezier editor):
https://onehtmlapp.com/topics/zero-upload-devkit?utm_source=reddit&utm_medium=webdev&utm_campaign=monday_30_milestone_20261207

Feedback welcome — especially on the hue-drift curve and Tailwind v4 `@theme` output format!
```

---

## 3. Reddit — `r/ClaudeAI` & `r/SideProject` (Milestone + Live SVG Badge Showcase)

### Title (`r/ClaudeAI` / `r/SideProject`)
`Hit 30 zero-CDN single-file HTML5 apps (10 games / 10 visuals / 10 dev tools) — added live GitHub README SVG badges & no-login local bookmarks`

### Post Body
```markdown
Quick milestone update on **OneHTML** — a free dual-domain sandbox hosting platform for single-file HTML5 creations (Claude Artifacts, GPT demos, js13k games, and offline dev tools).

We just shipped creation **#30** (`OKLCH & WCAG Palette Lab`) to reach an even **10 Games / 10 Visual Experiments / 10 Developer Tools** lineup:
https://onehtmlapp.com/?utm_source=reddit&utm_medium=sideproject&utm_campaign=monday_30_milestone_20261207

### 3 things we shipped today for creators & visitors:
1. **Tool #30 — OKLCH & WCAG Palette Lab**: Perceptual 50–950 color scale generator, WCAG 2.1 / APCA contrast auditor, color-blindness simulator, and Tailwind v4 `@theme` export in a single ~47 KB offline HTML file:
   https://onehtmlapp.com/work/oklch-wcag-palette-lab?utm_source=reddit&utm_medium=sideproject&utm_campaign=monday_30_milestone_20261207
2. **Self-Hosted Live SVG Badges (`/badge/<slug>.svg`)**: Every hosted single-file app now generates its own live SVG badge showing real-time plays + KB file size for GitHub READMEs (zero `shields.io` dependency):
   `[![Play on OneHTML](https://onehtmlapp.com/badge/oklch-wcag-palette-lab.svg)](https://onehtmlapp.com/work/oklch-wcag-palette-lab)`
3. **Zero-Login Local Favorites**: You can now bookmark creations directly into your browser (`/#saved`) without creating an account.

If you've built a cool Claude Artifact or single-file HTML demo, you can paste it straight into `/preview` (it even strips Markdown code fences automatically!) and test it inside the isolated `connect-src 'none'` sandbox:
https://onehtmlapp.com/preview?utm_source=reddit&utm_medium=sideproject&utm_campaign=monday_30_milestone_20261207
```

---

## 4. X (Twitter) — 5-Tweet Launch Thread

- **Tweet 1 (Hook + Milestone + Demo Video/Screenshot)**:
  > Just hit 30 zero-CDN single-file HTML5 apps on @onehtmlapp (`10 games · 10 visual labs · 10 dev tools`) 🎉
  >
  > Today's #30 drop: **OKLCH & WCAG Palette Lab** — a 47 KB single-file color workbench for Tailwind v4.
  >
  > No build step. No network requests. Runs in an isolated sandbox 👇
  > https://onehtmlapp.com/work/oklch-wcag-palette-lab?utm_source=x&utm_medium=thread&utm_campaign=monday_30_milestone_20261207

- **Tweet 2 (What OKLCH Lab Does)**:
  > Paste any brand Hex and get:
  > • Perceptual 50–950 OKLCH scale + binary sRGB gamut clamping
  > • Real-time WCAG 2.1 AA/AAA + APCA Lc contrast matrix
  > • 4-mode SVG color-blindness simulator (Protanopia / Deuteranopia / Tritanopia / Grayscale)
  > • 1-click Copy for Tailwind v4 `@theme`, CSS `:root`, Tailwind v3, & JSON tokens

- **Tweet 3 (Self-Hosted Live SVG Badges)**:
  > Also shipped today: **self-hosted live SVG badges** (`/badge/<slug>.svg`) for every creation on OneHTML.
  >
  > Shows real-time play count + exact single-file KB size, ready to drop straight into your GitHub README or blog — zero third-party badge server needed:
  > https://onehtmlapp.com/badge/oklch-wcag-palette-lab.svg

- **Tweet 4 (Zero-Login Local Favorites + Zero-Upload DevKit)**:
  > Plus: **zero-login local bookmarks** so you can save favorite tools & games in `/#saved` immediately without creating an account.
  >
  > Explore all 10 offline, privacy-first tools in our Zero-Upload DevKit (`connect-src 'none'`):
  > https://onehtmlapp.com/topics/zero-upload-devkit?utm_source=x&utm_medium=thread&utm_campaign=monday_30_milestone_20261207

- **Tweet 5 (Creator CTA)**:
  > Built a cool single-file HTML5 tool, game, or Claude Artifact?
  >
  > Paste raw LLM output into our Preview Workbench — it auto-strips Markdown fences, checks CSP safety, and hosts it on a permanent `/work/` URL + live SVG badge:
  > https://onehtmlapp.com/preview?utm_source=x&utm_medium=thread&utm_campaign=monday_30_milestone_20261207

---

## 5. V2EX (`/go/create` 或 `/go/share`) 中文发帖文案

### 标题
`[分享创造] 把 30 个零依赖单文件 HTML5 作品（10 游戏 / 10 视觉 / 10 工具）塞进双域沙箱：新上线 OKLCH 调色板实验室 + 自有实时 SVG 徽章`

### 正文
```markdown
周一摸鱼/干活两不误，来分享一下最近一直在打磨的独立项目 **OneHTML**（https://onehtmlapp.com/?utm_source=v2ex&utm_medium=share&utm_campaign=monday_30_milestone_20261207）的新里程碑。

今天刚好上线了第 **30** 款零外部依赖单文件作品，达成了 **10 款小游戏 / 10 款视觉与物理实验 / 10 款离线开发者工具** 的均衡阵容。

### 今天主要更新了 3 个比较实用的点：

1. **第 30 款工具：OKLCH & WCAG 调色板实验室（47 KB 单文件，零外链）**
   - 直达体验：https://onehtmlapp.com/work/oklch-wcag-palette-lab?utm_source=v2ex&utm_medium=share&utm_campaign=monday_30_milestone_20261207
   - 专门面向升级 Tailwind v4 / 设计系统的前端同学：内置纯原生 Oklab/OKLCH 数学转换与 18 步二分 sRGB 色域钳位，实时生成 50–950 感知均匀色阶、WCAG 2.1 AA/AAA + APCA 对比度矩阵、4 种色盲视觉模拟（纯内联 SVG Filter）、明暗 UI 组件预览，以及一键复制 Tailwind v4 `@theme` / CSS 变量 / JSON Token。
   - 因为运行在 `connect-src 'none'` 零网络权限沙箱中，所有数据 100% 本地计算，也支持一键下载 `.html` 放本地离线用。

2. **自有实时动态 SVG 徽章（`/badge/:id.svg`）**
   - 以前分享面板用的是第三方 `shields.io`，现在每个已发布作品都自带同源实时 SVG 徽章接口（显示真实试玩次数 + 文件体积 KB），可直接嵌在 GitHub README 或技术博客里，分享面板内也支持直接实时预览。
   - 示例：https://onehtmlapp.com/badge/oklch-wcag-palette-lab.svg

3. **免登录本机收藏夹（`/#saved`）**
   - 之前点收藏必须先 Google/账号登录，体验有点重；现在游客可直接一键收藏到当前浏览器，在「我的空间」实时查看管理，后面需要跨设备同步或投稿时再登录即可。

另外，如果你手头有 Claude Artifacts / GPT 生成的单文件 HTML 小工具或小游戏，可以直接粘贴进预览台（会自动剥离 Markdown 代码块并做外链 CSP 检测）：
https://onehtmlapp.com/preview?utm_source=v2ex&utm_medium=share&utm_campaign=monday_30_milestone_20261207

欢迎 V 友体验拍砖，任何对 OKLCH 曲线或沙箱体验的建议都非常感谢！
```

---

## 6. Distribution Checklist (Manual Execution Only — Zero Auto-Posting)
- [ ] **Monday 08:30–10:30 US Eastern**: Submit `Show HN` with Option A title + post technical first comment immediately.
- [ ] **Monday 10:00–12:00 US Eastern**: Post `r/webdev` + `r/Frontend` focusing on Tailwind v4 OKLCH & APCA contrast workflow.
- [ ] **Monday 14:00–16:00 China Time (or Evening US)**: Post V2EX `/go/create` and X 5-Tweet Thread with live screenshot of `OKLCH & WCAG Palette Lab` + `/badge/oklch-wcag-palette-lab.svg`.
- [ ] **Tuesday Follow-up**: Post `r/ClaudeAI` / `r/SideProject` milestone update with live feedback & play stats collected from Day 10.
