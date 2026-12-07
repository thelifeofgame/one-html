import { CATALOG_CURATION_META, getCatalogWorkMeta } from "./catalog-meta.js";

function workIdsForCollection(collectionSlug) {
  return Object.entries(CATALOG_CURATION_META)
    .filter(([, meta]) => Array.isArray(meta.collections) && meta.collections.includes(collectionSlug))
    .sort((a, b) => (a[1].featured_rank ?? 999) - (b[1].featured_rank ?? 999))
    .map(([id]) => id);
}

export const TOPIC_SEO_CONFIG = {
  "ai-artifacts": {
    id: "ai-artifacts",
    slug: "ai-artifacts",
    path: "/topics/ai-artifacts",
    label: "✨ Claude & AI Artifacts",
    label_zh: "✨ Claude & AI 作品",
    title: "Claude Artifacts & AI-Generated Single-File HTML5 Web Apps — OneHTML",
    title_zh: "Claude Artifacts 与 AI 生成单文件 HTML5 网页应用及小游戏 — OneHTML",
    description:
      "Discover and play curated Claude Artifacts, GPT-5 web games, and AI-generated single-file HTML5 simulations running inside OneHTML's isolated zero-trust sandbox.",
    description_zh:
      "探索并体验精选 Claude Artifacts、GPT 生成的 3D 网页游戏与 AI 单文件 HTML5 交互模拟实验，双域零信任沙箱即点即玩。",
    heading: "Claude Artifacts & AI-Generated Single-File Web Creations",
    heading_zh: "Claude Artifacts 与 AI 生成单文件 HTML5 精选作品",
    workIds: [
      "saltline",
      "mosswing",
      "london-railway",
      "openai-ocean",
      "openai-solar",
      "openai-asteroids",
      "openai-lights",
      "cellular-automata-sandbox",
      "suika-merge-drop",
      "micro-transformer-viz",
      "daily-grid-tactics",
    ],
    pattern: /claude|gpt|openai|\bai\b|gemini|artifact/i,
  },
  "13kb-demoscene": {
    id: "13kb-demoscene",
    slug: "13kb-demoscene",
    path: "/topics/13kb-demoscene",
    label: "⚡ 13KB & Demoscene Gems",
    label_zh: "⚡ 13KB & 极客体积奇迹",
    title: "13KB HTML5 Games, js13k Classics & Demoscene Micro-Creations — OneHTML",
    title_zh: "13KB 极客 HTML5 游戏、js13k 经典与超轻量代码奇迹 — OneHTML",
    description:
      "Explore ultra-compact 13KB HTML5 games, js13k competition winners, procedural micro-roguelikes, and demoscene code miracles packed into a single self-contained HTML file.",
    description_zh:
      "探索超轻量 13KB HTML5 极客游戏、js13k 大赛经典、程序化微体积地牢与纯代码生成的体积奇迹，单文件免安装即刻运行。",
    heading: "13KB HTML5 Games & Demoscene Micro-Creations",
    heading_zh: "13KB 极客 HTML5 游戏与超轻量体积奇迹",
    workIds: [
      "q1k3",
      "underrun",
      "dungeon-rogue-13k",
      "canvas-tetris",
      "gravity-particle-constellation",
      "daily-grid-tactics",
      "glsl-raymarching-studio",
    ],
    pattern: /13k|js13k|demoscene|rogue|tactics/i,
  },
  "physics-simulation": {
    id: "physics-simulation",
    slug: "physics-simulation",
    path: "/topics/physics-simulation",
    label: "🎛️ Physics & Simulation",
    label_zh: "🎛️ 物理引擎与模拟",
    title: "Interactive HTML5 Physics Engines, WebGL Fluid & Sand Simulations — OneHTML",
    title_zh: "HTML5 交互物理引擎、WebGL 流体力学与落沙模拟实验室 — OneHTML",
    description:
      "Play with real-time HTML5 physics simulations, WebGL Navier-Stokes fluid shaders, cellular automata laboratories, falling-sand toys, and rigid-body pinball engines.",
    description_zh:
      "在线体验实时 HTML5 物理引擎、WebGL 流体力学着色器、元胞自动机实验室、落沙物理沙盘与 2D 刚体弹球模拟。",
    heading: "Interactive HTML5 Physics Engines & Real-Time Simulations",
    heading_zh: "HTML5 交互物理引擎与实时模拟实验室",
    workIds: [
      "webgl-fluid",
      "sand-spiel-lite",
      "cellular-automata-sandbox",
      "openai-ocean",
      "openai-solar",
      "neon-pinball-physics",
      "suika-merge-drop",
      "gravity-particle-constellation",
      "glsl-raymarching-studio",
    ],
    pattern: /physics|simulation|fluid|sand|pinball|suika|automata|gravity/i,
  },
  "webaudio-synth": {
    id: "webaudio-synth",
    slug: "webaudio-synth",
    path: "/topics/webaudio-synth",
    label: "🎹 Web Audio & Synth",
    label_zh: "🎹 Web Audio & 合成器音效",
    title: "Web Audio API Synthesizers, Chiptune Studios & Procedural Sound — OneHTML",
    title_zh: "Web Audio API 网页合成器、8-Bit 芯片音乐工作站与程序化音效 — OneHTML",
    description:
      "Experiment with zero-dependency Web Audio API synthesizers, 8-bit chiptune step sequencers, audio-reactive visualizers, and games with real-time procedural sound effects.",
    description_zh:
      "体验零依赖 Web Audio API 网页合成器、8-bit 芯片音乐步进音序器、音频响应灯光秀，以及搭载实时程序化合成音效的 HTML5 游戏。",
    heading: "Web Audio API Synthesizers & Procedural Audio Creations",
    heading_zh: "Web Audio 网页合成器与程序化音效作品",
    workIds: [
      "web-audio-synth-studio",
      "openai-lights",
      "q1k3",
      "underrun",
      "neon-pinball-physics",
      "dungeon-rogue-13k",
      "suika-merge-drop",
      "daily-grid-tactics",
      "glsl-raymarching-studio",
    ],
    pattern: /audio|synth|sound|music|piano|chiptune/i,
  },
  "dev-productivity": {
    id: "dev-productivity",
    slug: "dev-productivity",
    path: "/topics/dev-productivity",
    label: "🛠️ Dev & Productivity Tools",
    label_zh: "🛠️ 开发者与生产力工具",
    title: "Zero-Dependency Single-File Developer Tools & Local Web Utilities — OneHTML",
    title_zh: "零依赖单文件开发者工具与本地隐私生产力套件 — OneHTML",
    description:
      "Run offline-capable single-file HTML5 developer utilities including Mermaid diagram studios, CSV/SQL pivot workbenches, JWT/Diff/Cron debuggers, Markdown mindmaps, JSON/Regex labs, and CSS/SVG studios.",
    description_zh:
      "在零网络权限的隔离沙箱中运行单文件 HTML5 开发者工具：涵盖 Mermaid 流程图工作台、CSV/SQL 数据透视表、JWT/Diff/Cron 调试瑞士军刀、Markdown 思维导图与 CSS/SVG 编辑器。",
    heading: "Single-File HTML5 Developer Tools & Local Productivity Utilities",
    heading_zh: "零依赖单文件 HTML5 开发者与生产力工具箱",
    workIds: [
      "mermaid-flow-studio",
      "csv-sql-pivot-bench",
      "jwt-diff-cron-swissknife",
      "markflow-mindmap",
      "json-regex-lab",
      "css-gradient-studio",
      "web-audio-synth-studio",
      "svg-path-bezier-editor",
      "reap",
      "glsl-raymarching-studio",
      "oklch-wcag-palette-lab",
    ],
    pattern: /\b(mermaid|csv|sql|jwt|cron|mindmap|regex|bezier|devtools|oklch|wcag|palette)\b/i,
  },
  "weekend-arcade": {
    id: "weekend-arcade",
    slug: "weekend-arcade",
    path: "/topics/weekend-arcade",
    label: "🕹️ Weekend Arcade",
    label_zh: "🕹️ 周末街机厅",
    title: "Weekend Arcade — Instant Single-File HTML5 Browser Games — OneHTML",
    title_zh: "周末街机厅 · 即点即玩的单文件 HTML5 网页游戏精选 — OneHTML",
    description:
      "Jump into curated single-file HTML5 arcade games, daily tactical mech puzzles, 3D harbor shooters, Suika physics merge games, neon pinball, and roguelike dungeon crawlers.",
    description_zh:
      "精选即开即玩的单文件 HTML5 周末街机游戏：涵盖每日微缩战棋、雨夜海港 3D 射击、合成大西瓜物理消除、霓虹赛博弹球台与地牢肉鸽探险。",
    heading: "Weekend Arcade — Instant Single-File HTML5 Browser Games",
    heading_zh: "周末街机厅 — 即点即玩的单文件 HTML5 游戏",
    workIds: workIdsForCollection("weekend-arcade"),
    pattern: /arcade|pinball|suika|tetris|tactics|rogue|shooter|fps/i,
  },
  "ai-physics-lens": {
    id: "ai-physics-lens",
    slug: "ai-physics-lens",
    path: "/topics/ai-physics-lens",
    label: "🔬 AI & Physics Lens",
    label_zh: "🔬 AI 与物理透视镜",
    title: "AI & Physics Lens — Transformer Visualizers & Real-Time HTML5 Simulations — OneHTML",
    title_zh: "AI 与物理透视镜 · 注意力机制可视化与实时物理模拟 — OneHTML",
    description:
      "Explore interactive AI interpretability sandboxes, NanoGPT Transformer attention lenses, WebGL Navier-Stokes fluid simulations, cellular automata, and 3D procedural worlds in single-file HTML.",
    description_zh:
      "在单文件 HTML5 沙箱中透视 AI 与物理定律：体验 NanoGPT 注意力机制可视化、WebGL 流体力学、多规则元胞自动机、落沙物理与 3D 太阳系漫游。",
    heading: "AI & Physics Lens — Interactive Visualizers & Physics Sandboxes",
    heading_zh: "AI 与物理透视镜 — 交互式原理可视化与物理沙盘",
    workIds: workIdsForCollection("ai-physics-lens"),
    pattern: /transformer|attention|fluid|physics|automata|sand|solar|ocean/i,
  },
  "geek-miracles": {
    id: "geek-miracles",
    slug: "geek-miracles",
    path: "/topics/geek-miracles",
    label: "💎 Geek Code Miracles",
    label_zh: "💎 极客代码奇迹",
    title: "Geek Code Miracles — 13KB WebGL Engines, Demoscene & Single-File Engineering — OneHTML",
    title_zh: "极客代码奇迹 · 13KB WebGL 引擎与单文件极限工程艺术 — OneHTML",
    description:
      "Marvel at extreme single-file HTML5 engineering: 13KB WebGL 3D Quake engines, raycast twin-stick shooters, procedural chiptune studios, and self-contained 3D miniature worlds.",
    description_zh:
      "致敬单文件极限工程艺术：在几十 KB 甚至 13KB 的单一 HTML 文件中塞入自研 WebGL 3D 引擎、实时光线投射阴影、程序化芯片音乐合成器与 3D 城市沙盘。",
    heading: "Geek Code Miracles — Extreme Single-File HTML5 Engineering",
    heading_zh: "极客代码奇迹 — 单文件 HTML5 极限工程与体积艺术",
    workIds: workIdsForCollection("geek-miracles"),
    pattern: /13k|js13k|webgl|quake|miracle|demoscene|procedural|synth/i,
  },
  "zero-upload-devkit": {
    id: "zero-upload-devkit",
    slug: "zero-upload-devkit",
    path: "/topics/zero-upload-devkit",
    label: "🔒 Zero-Upload DevKit",
    label_zh: "🔒 零上传开发者工具箱",
    title: "Zero-Upload DevKit — Privacy-First Local HTML5 Developer Tools — OneHTML",
    title_zh: "零上传开发者工具箱 · 100% 本地隐私安全的单文件开发套件 — OneHTML",
    description:
      "Process sensitive data 100% locally in a zero-network HTML5 sandbox (`connect-src 'none'`). Includes CSV/SQL pivot benches, JWT/Diff/Cron debuggers, Mermaid diagram studios, and JSON/Regex labs.",
    description_zh:
      "基于 `connect-src 'none'` 零网络权限沙箱的隐私优先开发者套件：敏感 CSV/SQL 数据透视、JWT 签名校验、代码 Diff 对比、Mermaid 架构图与正则调试 100% 本地运行零上传。",
    heading: "Zero-Upload DevKit — 100% Local Privacy-First Developer Utilities",
    heading_zh: "零上传开发者工具箱 — 100% 本地运行的隐私安全开发套件",
    workIds: workIdsForCollection("zero-upload-devkit"),
    pattern: /\b(mermaid|csv|sql|jwt|diff|cron|mindmap|regex|gradient|bezier|synth|reap|oklch|wcag|palette)\b/i,
  },
};

export const CURATED_COLLECTION_SLUGS = [
  "weekend-arcade",
  "ai-physics-lens",
  "geek-miracles",
  "zero-upload-devkit",
];

export const LEADERBOARD_SEO_CONFIG = {
  id: "leaderboard",
  slug: "leaderboard",
  path: "/leaderboard",
  label: "🏆 Leaderboard",
  label_zh: "🏆 排行榜",
  title: "Top Single-File HTML5 Games, AI Artifacts & Web Tools Leaderboard — OneHTML",
  title_zh: "单文件 HTML5 作品排行榜 · 社区最受欢迎小游戏与 AI 工具 — OneHTML",
  description:
    "Browse the community-ranked leaderboard of the most played and liked single-file HTML5 games, Claude Artifacts, WebGL experiments, and zero-dependency developer tools on OneHTML.",
  description_zh:
    "查看 OneHTML 社区实时作品排行榜，发现试玩次数与点赞热度最高的单文件 HTML5 游戏、Claude Artifacts、WebGL 视觉实验与开发者工具。",
  heading: "OneHTML Community Leaderboard — Most Loved Single-File Creations",
  heading_zh: "OneHTML 社区作品排行榜 — 大家都喜欢的单文件创造",
};

export const TOPIC_LIST = Object.values(TOPIC_SEO_CONFIG);

export function getTopicConfig(slug) {
  return TOPIC_SEO_CONFIG[slug] || null;
}

export function workMatchesTopic(work, topicOrSlug) {
  const topic =
    typeof topicOrSlug === "string" ? TOPIC_SEO_CONFIG[topicOrSlug] : topicOrSlug;
  if (!topic || !work) return false;
  const workCollections = Array.isArray(work.collections)
    ? work.collections
    : getCatalogWorkMeta(work.id).collections;
  if (Array.isArray(workCollections) && workCollections.includes(topic.slug)) {
    return true;
  }
  if (Array.isArray(topic.workIds) && topic.workIds.includes(work.id)) {
    return true;
  }
  const hay = `${work.id || ""} ${work.title || ""} ${work.title_zh || ""} ${work.description || ""} ${work.description_zh || ""} ${work.credit || ""}`;
  return topic.pattern ? topic.pattern.test(hay) : false;
}
