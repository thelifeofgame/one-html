import {
  createPlaygroundUI,
  loadWorkIntoPlayground,
  loadSharedCodeFromHash,
  consumePendingSubmitDraft,
  clearPendingSubmitDraft,
  renderWorkBanner,
} from "./playground.js?v=20261221g";
import { detectExternalNetworkUrls } from "./ai-unwrap.js?v=20261211b";
import { art } from "./art.js";
import { createPlayer } from "./player.js";

const $ = (selector) => document.querySelector(selector);
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );
const icons = {
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path d="m9 5 11 7-11 7z"/>',
  heart:
    '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  bookmark: '<path d="M6 4h12v17l-6-4-6 4z"/>',
  chat: '<path d="M21 11a8.5 8.5 0 0 1-9 8 9.8 9.8 0 0 1-4-.8L3 20l1.7-4.7A7.6 7.6 0 0 1 3 11a9 9 0 0 1 18 0Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  game: '<path d="M6 8h12c3 0 5 10 2 11-2 1-4-3-5-3H9c-1 0-3 4-5 3C1 18 3 8 6 8Z"/><path d="M7 10v5m-2.5-2.5h5M16 11h.01M18 14h.01"/>',
  visual:
    '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/>',
  tool: '<path d="m14 6 4 4M3 21l7-7m-3-3 6 6M16 3l5 5-7 7-5-5z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a18 18 0 0 1 0 18 18 18 0 0 1 0-18Z"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  fullscreen: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  share: '<path d="M12 16V3m-5 5 5-5 5 5M5 13v7h14v-7"/>',
  leaf: '<path d="M19 3C8 1 0 11 7 17s15-3 12-14ZM5 21l10-11"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
  mobile: '<rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
  reload: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
};
const icon = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.visual}</svg>`;

const GUEST_LIKES_STORAGE_KEY = "onehtml.guest_likes";

function readGuestLikes() {
  try {
    const raw = localStorage.getItem(GUEST_LIKES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeGuestLike(workId, active) {
  try {
    const current = readGuestLikes();
    if (active) {
      current[workId] = true;
    } else {
      delete current[workId];
    }
    localStorage.setItem(GUEST_LIKES_STORAGE_KEY, JSON.stringify(current));
  } catch {}
}
const GUEST_SAVES_STORAGE_KEY = "onehtml.guest_saves";

function readGuestSaves() {
  try {
    const raw = localStorage.getItem(GUEST_SAVES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeGuestSave(workId, active) {
  try {
    const current = readGuestSaves();
    if (active) {
      current[workId] = true;
    } else {
      delete current[workId];
    }
    localStorage.setItem(GUEST_SAVES_STORAGE_KEY, JSON.stringify(current));
  } catch {}
}

const RECENT_PLAYS_STORAGE_KEY = "onehtml.recent_plays.v1";

function readRecentPlays() {
  try {
    const raw = localStorage.getItem(RECENT_PLAYS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string").slice(0, 8) : [];
  } catch {
    return [];
  }
}

function recordRecentPlay(workId) {
  if (!workId) return;
  try {
    const list = readRecentPlays().filter((id) => id !== workId);
    list.unshift(workId);
    localStorage.setItem(RECENT_PLAYS_STORAGE_KEY, JSON.stringify(list.slice(0, 6)));
  } catch {}
}

function clearRecentPlays() {
  try {
    localStorage.removeItem(RECENT_PLAYS_STORAGE_KEY);
  } catch {}
}



function isSimpleLeftClick(event) {
  return (
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.altKey &&
    (event.button === undefined || event.button === 0)
  );
}

const PATH_TO_CATEGORY = {
  "/games": "game",
  "/experiments": "visual",
  "/tools": "tool",
};

const CATEGORY_TO_PATH = {
  all: "/",
  game: "/games",
  visual: "/experiments",
  tool: "/tools",
};

function parseCategoryFromPathname(pathname = location.pathname) {
  return PATH_TO_CATEGORY[pathname] || "all";
}

function getCategoryPath(category) {
  return CATEGORY_TO_PATH[category] || "/";
}

export const TOPIC_PILLS = [
  {
    id: "ai-artifacts",
    slug: "ai-artifacts",
    path: "/topics/ai-artifacts",
    label: "✨ Claude & AI Artifacts",
    label_zh: "✨ Claude & AI 作品",
    title: "Claude Artifacts & AI-Generated Single-File HTML5 Web Apps — OneHTML",
    title_zh: "Claude Artifacts 与 AI 生成单文件 HTML5 网页应用及小游戏 — OneHTML",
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
  {
    id: "13kb-demoscene",
    slug: "13kb-demoscene",
    path: "/topics/13kb-demoscene",
    label: "⚡ 13KB & Demoscene Gems",
    label_zh: "⚡ 13KB & 极客体积奇迹",
    title: "13KB HTML5 Games, js13k Classics & Demoscene Micro-Creations — OneHTML",
    title_zh: "13KB 极客 HTML5 游戏、js13k 经典与超轻量代码奇迹 — OneHTML",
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
  {
    id: "physics-simulation",
    slug: "physics-simulation",
    path: "/topics/physics-simulation",
    label: "🎛️ Physics & Simulation",
    label_zh: "🎛️ 物理引擎与模拟",
    title: "Interactive HTML5 Physics Engines, WebGL Fluid & Sand Simulations — OneHTML",
    title_zh: "HTML5 交互物理引擎、WebGL 流体力学与落沙模拟实验室 — OneHTML",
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
  {
    id: "webaudio-synth",
    slug: "webaudio-synth",
    path: "/topics/webaudio-synth",
    label: "🎹 Web Audio & Synth",
    label_zh: "🎹 Web Audio & 合成器音效",
    title: "Web Audio API Synthesizers, Chiptune Studios & Procedural Sound — OneHTML",
    title_zh: "Web Audio API 网页合成器、8-Bit 芯片音乐工作站与程序化音效 — OneHTML",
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
  {
    id: "dev-productivity",
    slug: "dev-productivity",
    path: "/topics/dev-productivity",
    label: "🛠️ Dev & Productivity Tools",
    label_zh: "🛠️ 开发者与生产力工具",
    title: "Zero-Dependency Single-File Developer Tools & Local Web Utilities — OneHTML",
    title_zh: "零依赖单文件开发者工具与本地隐私生产力套件 — OneHTML",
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
    pattern: /\b(mermaid|csv|sql|jwt|cron|mindmap|regex|bezier|devtools|reap|oklch|wcag|palette)\b/i,
  },
  {
    id: "weekend-arcade",
    slug: "weekend-arcade",
    path: "/topics/weekend-arcade",
    label: "🕹️ Weekend Arcade",
    label_zh: "🕹️ 周末街机厅",
    title: "Weekend Arcade — Instant Single-File HTML5 Browser Games — OneHTML",
    title_zh: "周末街机厅 · 即点即玩的单文件 HTML5 网页游戏精选 — OneHTML",
    workIds: ["daily-grid-tactics", "saltline", "suika-merge-drop", "neon-pinball-physics", "dungeon-rogue-13k", "q1k3", "underrun", "openai-asteroids", "canvas-tetris"],
    pattern: /arcade|pinball|suika|tetris|tactics|rogue|shooter|fps/i,
  },
  {
    id: "ai-physics-lens",
    slug: "ai-physics-lens",
    path: "/topics/ai-physics-lens",
    label: "🔬 AI & Physics Lens",
    label_zh: "🔬 AI 与物理透视镜",
    title: "AI & Physics Lens — Transformer Visualizers & Real-Time HTML5 Simulations — OneHTML",
    title_zh: "AI 与物理透视镜 · 注意力机制可视化与实时物理模拟 — OneHTML",
    workIds: ["micro-transformer-viz", "glsl-raymarching-studio", "webgl-fluid", "cellular-automata-sandbox", "sand-spiel-lite", "gravity-particle-constellation", "london-railway", "openai-ocean", "openai-solar", "openai-lights", "mosswing"],
    pattern: /transformer|attention|fluid|physics|automata|sand|solar|ocean|raymarching/i,
  },
  {
    id: "geek-miracles",
    slug: "geek-miracles",
    path: "/topics/geek-miracles",
    label: "💎 Geek Code Miracles",
    label_zh: "💎 极客代码奇迹",
    title: "Geek Code Miracles — 13KB WebGL Engines, Demoscene & Single-File Engineering — OneHTML",
    title_zh: "极客代码奇迹 · 13KB WebGL 引擎与单文件极限工程艺术 — OneHTML",
    workIds: ["daily-grid-tactics", "glsl-raymarching-studio", "q1k3", "underrun", "dungeon-rogue-13k", "saltline", "mosswing", "webgl-fluid", "gravity-particle-constellation", "web-audio-synth-studio"],
    pattern: /13k|js13k|webgl|quake|miracle|demoscene|procedural|synth|raymarching/i,
  },
  {
    id: "zero-upload-devkit",
    slug: "zero-upload-devkit",
    path: "/topics/zero-upload-devkit",
    label: "🔒 Zero-Upload DevKit",
    label_zh: "🔒 零上传开发者工具箱",
    title: "Zero-Upload DevKit — Privacy-First Local HTML5 Developer Tools — OneHTML",
    title_zh: "零上传开发者工具箱 · 100% 本地隐私安全的单文件开发套件 — OneHTML",
    workIds: ["oklch-wcag-palette-lab", "glsl-raymarching-studio", "reap", "csv-sql-pivot-bench", "jwt-diff-cron-swissknife", "mermaid-flow-studio", "markflow-mindmap", "json-regex-lab", "css-gradient-studio", "svg-path-bezier-editor", "web-audio-synth-studio"],
    pattern: /\b(mermaid|csv|sql|jwt|diff|cron|mindmap|regex|gradient|bezier|synth|reap|glsl|oklch|wcag|palette)\b/i,
  },
];

function parseTopicFromLocation(pathname = location.pathname, search = location.search) {
  const pathMatch = pathname.match(/^\/(?:topics|collections)\/([a-z0-9-]+)$/);
  if (pathMatch) {
    const matched = TOPIC_PILLS.find((item) => item.id === pathMatch[1]);
    return matched ? matched.id : "";
  }
  const paramTopic = new URLSearchParams(search).get("topic");
  if (paramTopic && TOPIC_PILLS.some((item) => item.id === paramTopic)) {
    return paramTopic;
  }
  return "";
}

function parseViewFromLocation(pathname = location.pathname, hash = location.hash) {
  if (pathname === "/preview" || hash === "#preview" || hash.startsWith("#code=")) return "preview";
  if (pathname === "/leaderboard" || hash === "#leaderboard") return "leaderboard";
  if (hash === "#saved") return "saved";
  return "discover";
}

function parseAuthorFromLocation(search = location.search) {
  const value = new URLSearchParams(search).get("author");
  return value ? value.trim().slice(0, 80) : "";
}

function syncAuthorUrl() {
  try {
    const url = new URL(location.href);
    if (state.author) url.searchParams.set("author", state.author);
    else url.searchParams.delete("author");
    const next = url.pathname + url.search + url.hash;
    if (next !== location.pathname + location.search + location.hash) {
      history.pushState(null, "", next);
    }
  } catch {}
}

function matchesTopic(work, topicId) {
  if (!topicId) return true;
  if (Array.isArray(work.collections) && work.collections.includes(topicId)) return true;
  const topic = TOPIC_PILLS.find((item) => item.id === topicId);
  if (!topic) return true;
  if (topic.workIds.includes(work.id)) return true;
  const hay = `${work.id} ${work.title || ""} ${work.title_zh || ""} ${work.description || ""} ${work.description_zh || ""} ${work.credit || ""}`;
  return topic.pattern ? topic.pattern.test(hay) : false;
}

const HEADER_CACHE_KEY = "onehtml.header_cache.v1";
function readHeaderCache() {
  try {
    const raw = localStorage.getItem(HEADER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (Date.now() - (Number(parsed.ts) || 0) > 14 * 86400000) return null;
    return parsed;
  } catch {
    return null;
  }
}
function writeHeaderCache(user, visits) {
  try {
    const prev = readHeaderCache() || {};
    const nextUser =
      user === undefined
        ? prev.user || null
        : user
          ? { id: user.id, display_name: user.display_name, role: user.role }
          : null;
    const nextVisits =
      visits && typeof visits === "object"
        ? { total: Number(visits.total) || 20000, last_24h: Number(visits.last_24h) || 1 }
        : prev.visits || { total: 20000, last_24h: 1 };
    localStorage.setItem(
      HEADER_CACHE_KEY,
      JSON.stringify({ user: nextUser, visits: nextVisits, ts: Date.now() }),
    );
  } catch {}
}
const initialHeaderCache = readHeaderCache();

const state = {
  lang:
    localStorage.getItem("onehtml.lang") ||
    (navigator.language.startsWith("zh") ? "zh" : "en"),
  works: [],
  user: initialHeaderCache?.user || null,
  category: parseCategoryFromPathname(),
  topic: parseTopicFromLocation(),
  author: parseAuthorFromLocation(),
  search: "",
  sort: "featured",
  view: parseViewFromLocation(),
  spaceTab: "favorites",
  submissions: [],
  sponsorRequests: [],
  spaceLoadedUser: null,
  modal: null,
  work: null,
  previousPath: null,
  adminTab: "works",
  sandboxOrigin: null,
  authProviders: { google: false },
  visits: initialHeaderCache?.visits || { total: 20000, last_24h: 1 },
  playground: {
    code: "",
    autoRun: true,
    device: "desktop",
    status: "ready",
    statusText: "",
    errorMsg: "",
  },
};
let activePlayer = null,
  activePlayerStage = null,
  modalEpoch = 0,
  activeEditContext = null;

function getActiveStage() {
  return (
    activePlayerStage ||
    document.fullscreenElement ||
    $(".player-fallback-fullscreen") ||
    $("#modal-content #player-stage") ||
    $("#showcase-player-stage") ||
    $("#player-stage")
  );
}

function removeFullscreenExitButton() {
  document.querySelectorAll(".fullscreen-exit-btn").forEach((btn) => btn.remove());
}

function updateFullscreenExitButton(stage) {
  removeFullscreenExitButton();
  if (
    stage &&
    (document.fullscreenElement === stage ||
      stage.classList.contains("player-fallback-fullscreen"))
  ) {
    const exitBtn = document.createElement("button");
    exitBtn.className = "fullscreen-exit-btn";
    exitBtn.innerHTML = `${icon("close")}<span>${t("Exit Fullscreen", "退出全屏")}</span>`;
    exitBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      exitFullscreen(stage);
    });
    stage.appendChild(exitBtn);
  }
}

function wantsBrowserDocument() {
  return window.matchMedia("(hover: none) and (pointer: coarse), (max-width: 800px)").matches;
}

function workForStage(stage) {
  const id = stage?.dataset?.workId || state.work?.id || "";
  return state.works.find((item) => item.id === id) || state.work || (id ? { id } : null);
}

function stageAlreadyCounts(stage) {
  return Boolean(stage?.querySelector("iframe, .launch-overlay"));
}

async function openWorkLikeABrowser(work, { countPlay = false } = {}) {
  if (!work?.id) return;
  if (!state.sandboxOrigin) {
    toast(t("The isolated player is not configured yet.", "隔离播放器尚未配置。"));
    return;
  }
  const endpoint = countPlay ? `/works/${work.id}/play` : `/works/${work.id}/play?count=0`;
  const data = await api(endpoint, { method: "POST" });
  const url = new URL(data.play_url);
  if (
    url.origin !== state.sandboxOrigin ||
    !url.pathname.startsWith("/play/") ||
    url.search ||
    url.hash ||
    url.username ||
    url.password
  ) {
    throw new Error("Invalid player origin.");
  }
  const link = document.createElement("a");
  link.href = url.href;
  link.rel = "noreferrer";
  link.referrerPolicy = "no-referrer";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

async function requestFullscreen(stage) {
  if (!stage) stage = getActiveStage();
  if (!stage) return;
  const work = workForStage(stage);
  const alreadyPlaying = stageAlreadyCounts(stage);
  if (wantsBrowserDocument()) {
    await openWorkLikeABrowser(work, { countPlay: !alreadyPlaying });
    return;
  }
  if (stage.requestFullscreen) {
    try {
      await stage.requestFullscreen({ navigationUI: "hide" });
      return;
    } catch {}
  }
  await openWorkLikeABrowser(work, { countPlay: !alreadyPlaying });
}

async function exitFullscreen(stage) {
  if (!stage) stage = getActiveStage();
  if (document.fullscreenElement) {
    try {
      await document.exitFullscreen();
    } catch {}
  }
  document
    .querySelectorAll(".player-fallback-fullscreen")
    .forEach((el) => el.classList.remove("player-fallback-fullscreen"));
  if (stage?.classList.contains("player-fallback-fullscreen")) {
    stage.classList.remove("player-fallback-fullscreen");
  }
  removeFullscreenExitButton();
}

document.addEventListener("fullscreenchange", () => {
  const stage =
    document.fullscreenElement ||
    activePlayerStage ||
    $("#modal-content #player-stage") ||
    $("#showcase-player-stage") ||
    $("#player-stage");
  if (stage) updateFullscreenExitButton(stage);
});

function restoreShowcaseStageIdle(stage, workObj) {
  if (!stage || stage.id !== "showcase-player-stage") return;
  const workId = workObj?.id || stage.dataset.workId;
  const w = workObj || state.works.find((item) => item.id === workId);
  if (!w) return;
  stage.innerHTML = `${artwork(w)}<div class="launch-overlay"><button class="button button-primary" data-launch="${esc(w.id)}">${icon("play")}<span>${t("Play", "开始体验")} ${esc(title(w))}</span></button><a class="button button-outline" href="/preview?work=${encodeURIComponent(w.id)}" data-open-preview="${esc(w.id)}">${t("Open in Preview", "在预览台打开调试")}</a><small>${t("Click to start · Runs inside isolated sandbox", "点击即玩 · 独立沙盒安全运行")}</small></div>`;
  const stopBtn = $("#showcase-stop-player");
  if (stopBtn) stopBtn.hidden = true;
  const statusEl = $("#showcase-player-status");
  if (statusEl) statusEl.textContent = "";
}

function releasePlayer() {
  const prevStage = activePlayerStage;
  exitFullscreen(prevStage || getActiveStage());
  const player = activePlayer;
  activePlayer = null;
  activePlayerStage = null;
  player?.destroy();
  if (prevStage && prevStage.id === "showcase-player-stage") {
    restoreShowcaseStageIdle(prevStage);
  }
}
const t = (en, zh) => (state.lang === "zh" ? zh : en);
function canEditWork(work) {
  if (!state.user || !work) return false;
  return state.user.role === "admin" || (work.author_id && state.user.id === work.author_id);
}
function formatUploadBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
const title = (work) =>
  state.lang === "zh" && work.title_zh ? work.title_zh : work.title;
const description = (work) =>
  state.lang === "zh" && work.description_zh
    ? work.description_zh
    : work.description;
const categoryName = (category) =>
  ({
    all: t("Everything", "全部"),
    game: t("Games", "小游戏"),
    visual: t("Experiments", "交互实验"),
    tool: t("Little tools", "小工具"),
  })[category];
const statusName = (value) =>
  ({
    pending: t("In review", "待审核"),
    published: t("Published", "已发布"),
    rejected: t("Not approved", "未通过"),
    archived: t("Archived", "已存档"),
    contacted: t("Spotlight active", "展示中"),
    declined: t("Declined", "未通过"),
  })[value] || value;
const artwork = (work) => {
  if (/^\/covers\/[a-z0-9-]+\.(png|webp)$/.test(work.cover)) {
    return `<div class="work-art"><img src="${esc(work.cover)}" alt="" loading="lazy" decoding="async"></div>`;
  }
  if (work.cover && work.cover !== "custom" && art[work.cover]) {
    return `<div class="work-art">${art[work.cover]}</div>`;
  }
  if (work.id) {
    return `<div class="work-art"><img src="/cover/${esc(work.id)}.svg" alt="" loading="lazy" decoding="async"></div>`;
  }
  return `<div class="work-art">${art.custom}</div>`;
};
const closeButton = () =>
  `<button class="close-button" data-action="close" aria-label="${t("Close", "关闭")}">${icon("close")}</button>`;
let fieldIndex = 0;
function field(label, input, help = "") {
  const existing = input.match(/\bid="([^"]+)"/);
  const inputId = existing ? existing[1] : `field-${++fieldIndex}`;
  const control = existing
    ? input
    : input.replace(/^<(input|select|textarea)/, `<$1 id="${inputId}"`);
  return `<div class="form-field"><label for="${inputId}">${label}</label>${control}${help ? `<small>${help}</small>` : ""}</div>`;
}
const button = (text, action, className = "button-primary", glyph = "") =>
  `<button class="button ${className}" data-action="${action}">${glyph ? icon(glyph) : ""}${text}</button>`;

function formatKb(bytes) {
  const num = Number(bytes) || 0;
  if (num <= 0) return t("Single-file HTML", "单文件 HTML");
  return `${(num / 1024).toFixed(1)} KB`;
}

const INITIAL_SSR_TITLE = document.title;
const INITIAL_SSR_PATH = location.pathname;

function computeDocumentTitle() {
  if (state.lang === "en" && !state.work && location.pathname === INITIAL_SSR_PATH && INITIAL_SSR_TITLE) {
    return INITIAL_SSR_TITLE;
  }
  const pathWorkMatch = location.pathname.match(/^\/work\/([a-z0-9-]+)$/);
  const openWorkId = state.work?.id || pathWorkMatch?.[1];
  if (openWorkId === "echoes-of-the-void") {
    return "Echoes of the Void — Particle Constellation — OneHTML";
  }
  if (openWorkId === "fractal-explorer") {
    return "Fractal Explorer — 46 Fractals, 5 in 3D — OneHTML";
  }
  if (state.work) {
    return `${title(state.work)} — OneHTML`;
  }
  if (pathWorkMatch) {
    const matched = state.works.find((w) => w.id === pathWorkMatch[1]);
    if (matched) return `${title(matched)} — OneHTML`;
  }
  if (state.view === "preview") {
    return t(
      "Online HTML Preview & AI Artifact Sandbox Runner — OneHTML",
      "在线 HTML 预览与 AI 作品沙盒运行台 — OneHTML",
    );
  }
  if (state.view === "leaderboard") {
    return t(
      "Top Single-File HTML5 Games, AI Artifacts & Web Tools Leaderboard — OneHTML",
      "单文件 HTML5 作品排行榜 · 社区最受欢迎小游戏与 AI 工具 — OneHTML",
    );
  }
  if (state.view === "discover") {
    if (state.topic) {
      const topicObj = TOPIC_PILLS.find((item) => item.id === state.topic);
      if (topicObj) {
        return t(topicObj.title || `${topicObj.label} — OneHTML`, topicObj.title_zh || `${topicObj.label_zh} — OneHTML`);
      }
    }
    if (state.category === "game") {
      return t(
        "Single-File HTML5 Games & AI Browser Arcade — OneHTML",
        "单文件 HTML5 小游戏与 AI 街机游乐场 — OneHTML",
      );
    }
    if (state.category === "visual") {
      return t(
        "Interactive HTML5 Visual Experiments, WebGL Shaders & 3D Physics — OneHTML",
        "HTML5 交互视觉实验、WebGL 着色器与 3D 物理模拟 — OneHTML",
      );
    }
    if (state.category === "tool") {
      return t(
        "Zero-Dependency Single-File HTML5 Web Tools & Developer Utilities — OneHTML",
        "零依赖单文件 HTML5 实用小工具与开发者套件 — OneHTML",
      );
    }
  }
  return t(
    "OneHTML - Run, Host & Share Single-File HTML5 & AI Web Apps Online",
    "OneHTML — 单文件 HTML5 与 AI 网页作品在线运行与托管平台",
  );
}

async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });
  const result = await response.json();
  const errors = {
    "This username is already taken.": "这个用户名已被使用，请换一个。",
    "Username or password is incorrect.": "用户名或密码不正确。",
    "Please sign in to continue.": "请先登录，再继续操作。",
    "Too many attempts. Please try again later.": "操作太频繁，请稍后重试。",
    "The HTML file must be smaller than 2 MB.": "HTML 文件不能超过 2 MB。",
    "Please submit a valid HTML document.": "请提交有效的 HTML 文档。",
    "Please complete the title, description, and category.":
      "请填写完整的名称、介绍和分类。",
    "Source links must start with https://.":
      "原始来源链接需要以 https:// 开头。",
    "Source links must be valid http:// or https:// URLs.":
      "来源链接需要是有效的 http:// 或 https:// 地址。",
    "You have already submitted this HTML in the last 24 hours.":
      "这份 HTML 在 24 小时内已经提交过，无需重复收录。",
    "This version is already in the archive.": "这份内容已在版本存档中。",
    "Only the creator or an administrator can update this work.":
      "仅作者本人或管理员可以修改这个作品。",
    "Only the creator or an administrator can submit a new version.":
      "仅作者本人或管理员可以提交新版本。",
    "The stored file no longer matches its archived version.":
      "文件与存档版本不一致，已停止加载。",
    "The review session has ended.": "审核登录已失效，请重新登录后打开预览。",
    "The isolated player is not configured yet.": "隔离播放器尚未配置。",
    "Administrator access is required.": "这项操作需要管理员权限。",
    "This work is not available.": "这个作品暂时无法访问。",
    "Something went wrong. Please try again.": "操作暂时未完成，请重试。",
  };
  if (!response.ok)
    throw Object.assign(
      new Error(
        state.lang === "zh" && errors[result.error]
          ? errors[result.error]
          : result.error || t("Please try again.", "请重试。"),
      ),
      { status: response.status },
    );
  return result;
}
let toastTimer;
function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove("visible"), 3800);
}
function requireUser() {
  if (state.user) return true;
  openAuth();
  return false;
}
async function refreshSpaceData() {
  if (!state.user) {
    state.submissions = [];
    state.sponsorRequests = [];
    state.spaceLoadedUser = null;
    return;
  }
  const sub = await api("/submissions");
  state.submissions = sub.works || [];
  state.sponsorRequests = sub.sponsors || [];
  state.spaceLoadedUser = state.user.id;
}
function applyGuestLikesToWorks(worksList) {
  if (state.user) return worksList;
  const guestLikes = readGuestLikes();
  const guestSaves = readGuestSaves();
  return (worksList || []).map((w) => ({
    ...w,
    liked: Boolean(w.liked || guestLikes[w.id]),
    saved: Boolean(w.saved || guestSaves[w.id]),
  }));
}
function visitHeatMarkup() {
  const vTotal = Number(state.visits?.total || 20000).toLocaleString();
  const v24h = Number(state.visits?.last_24h || 1).toLocaleString();
  return `<span class="stats-badge"><span class="stats-dot"></span><span class="stats-label">${t("24h", "24小时")}</span><strong>${v24h}</strong></span><span class="stats-divider">/</span><span class="stats-badge"><span class="stats-label">${t("Total", "总访问")}</span><strong>${vTotal}</strong></span>`;
}
function renderHeaderActions() {
  const actionsEl = $("#header-actions");
  if (!actionsEl) return;
  const heat = visitHeatMarkup();
  document.querySelectorAll(".player-heat").forEach((el) => {
    el.innerHTML = heat;
  });
  const visitStatsHtml = `<div class="header-stats" title="${t("Visitors in last 24h / Total visitors", "过去 24 小时访问量 / 总访问量")}">${heat}</div>`;
  actionsEl.innerHTML = `${visitStatsHtml}<button class="language-button" data-action="language" aria-label="${t("Switch to Chinese", "切换到英文")}">${icon("globe")}${t("中文", "EN")}</button>${state.user ? `<details class="profile"><summary><span class="avatar">${esc((state.user.display_name || "U")[0].toUpperCase())}</span>${esc(state.user.display_name)}</summary><div class="profile-menu"><button data-space-jump="favorites">${t("Saved works", "我的收藏")}</button><button data-space-jump="submissions">${t("My submissions", "我的投稿")}</button><button data-space-jump="sponsors">${t("Spotlight requests", "赞助申请")}</button>${state.user.role === "admin" ? `<button data-action="admin">${t("Review desk", "审核后台")}</button>` : ""}<button data-action="logout">${t("Sign out", "退出登录")}</button></div></details>` : `<button class="text-button" data-action="login">${t("Sign in", "登录")}</button>`}${button(t("Submit a creation", "投稿作品"), "upload", "button-dark", "plus")}`;
}

async function load() {
  // Paint header immediately from cached session/visits while fresh data loads
  renderHeaderActions();

  const mePromise = api("/me").then((account) => {
    state.user = account.user;
    state.authProviders = account.auth || { google: false };
    writeHeaderCache(state.user, undefined);
    renderHeaderActions();
    return account;
  });

  const worksPromise = api("/works").then((collection) => {
    state.sandboxOrigin = collection.sandbox_origin;
    if (collection.visits) {
      state.visits = collection.visits;
      writeHeaderCache(undefined, collection.visits);
      renderHeaderActions();
    }
    return collection;
  });

  const [, collection] = await Promise.all([mePromise, worksPromise]);
  state.works = applyGuestLikesToWorks(collection.works);
  if (!state.user) {
    state.submissions = [];
    state.sponsorRequests = [];
    state.spaceLoadedUser = null;
  }
  if (!location.pathname.startsWith("/work/")) {
    state.view = parseViewFromLocation(location.pathname, location.hash);
    state.category = parseCategoryFromPathname(location.pathname);
    state.topic = parseTopicFromLocation(location.pathname, location.search);
  }
  render();

  // Load personal submissions/sponsors asynchronously so initial paint is never blocked
  if (state.user) {
    refreshSpaceData()
      .then(() => {
        if (state.view === "saved") render();
      })
      .catch(() => {
        state.submissions = [];
        state.sponsorRequests = [];
      });
  }
}
function render() {
  document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
  document.title = computeDocumentTitle();
  const navItems = [
    ["discover", "/", t("Discover", "发现")],
    ["leaderboard", "/leaderboard", t("Leaderboard", "排行榜")],
    ["preview", "/preview", t("HTML Preview", "HTML 预览")],
    ["saved", "/#saved", t("My space", "我的空间")],
  ];
  $("#main-nav").innerHTML =
    navItems
      .map(
        ([view, href, label]) =>
          `<a class="nav-link ${state.view === view ? "active" : ""}" href="${href}" data-view="${view}">${label}</a>`,
      )
      .join("") +
    `<a class="nav-link nav-link-seasonal" href="/card">${t("🎄 Cards", "🎄 贺卡")}</a>`;
  const mobileNav = $("#mobile-nav");
  if (mobileNav) {
    mobileNav.innerHTML = [
      `<a class="mobile-nav-item ${state.view === "discover" ? "active" : ""}" href="/" data-view="discover">${icon("grid")}<span>${t("Discover", "发现")}</span></a>`,
      `<a class="mobile-nav-item ${state.view === "leaderboard" ? "active" : ""}" href="/leaderboard" data-view="leaderboard">${icon("visual")}<span>${t("Top", "榜单")}</span></a>`,
      `<a class="mobile-nav-item ${state.view === "preview" ? "active" : ""}" href="/preview" data-view="preview">${icon("code")}<span>${t("Preview", "预览")}</span></a>`,
      `<a class="mobile-nav-item" href="/card"><span class="mobile-nav-emoji" aria-hidden="true">🎄</span><span>${t("Card", "贺卡")}</span></a>`,
      `<a class="mobile-nav-item ${state.view === "saved" ? "active" : ""}" href="/#saved" data-view="saved">${icon("bookmark")}<span>${t("Space", "空间")}</span></a>`,
    ].join("");
  }
  renderHeaderActions();
  const isPreview = state.view === "preview";
  const pathWorkMatch = location.pathname.match(/^\/work\/([a-z0-9-]+)$/);
  const onWorkDetailPage = Boolean(pathWorkMatch);
  const introEl = $("#category-seo-intro");
  const isTopicLanding = Boolean(introEl?.dataset.topicSlug && state.topic === introEl.dataset.topicSlug && state.view === "discover");
  const isLeaderboardLanding = Boolean(introEl?.dataset.leaderboard && state.view === "leaderboard");
  const isCategoryLanding = Boolean(introEl && !introEl.dataset.topicSlug && !introEl.dataset.leaderboard && state.category !== "all" && state.view === "discover");
  const hasSeoIntro = isTopicLanding || isLeaderboardLanding || isCategoryLanding;
  if ($("#hero")) $("#hero").hidden = state.view !== "discover" || onWorkDetailPage || hasSeoIntro;
  if ($("#work-showcase")) {
    $("#work-showcase").hidden = isPreview || !onWorkDetailPage;
    if (onWorkDetailPage && pathWorkMatch) {
      const showcaseWork = state.works.find((w) => w.id === pathWorkMatch[1]);
      if (showcaseWork) syncShowcaseActionButtons(showcaseWork);
    }
  }
  if (introEl) {
    introEl.hidden = isPreview || !hasSeoIntro;
  }
  if ($("#collection")) $("#collection").hidden = isPreview;
  if ($("#closing-note")) $("#closing-note").hidden = isPreview;
  if ($("#home-seo-overview")) $("#home-seo-overview").hidden = isPreview || onWorkDetailPage || state.view !== "discover" || hasSeoIntro;
  const holidayBannerEl = $("#holiday-card-banner");
  if (holidayBannerEl) {
    const showHolidayBanner = !isPreview && !onWorkDetailPage && state.view === "discover" && !hasSeoIntro;
    holidayBannerEl.hidden = !showHolidayBanner;
    if (showHolidayBanner) {
      holidayBannerEl.innerHTML = `<div class="holiday-banner-inner"><div class="holiday-banner-copy"><span class="holiday-badge">${t("🎄 Seasonal Special · Christmas · New Year 2027 · Lunar New Year (Feb 6)", "🎄 节日限定 · 圣诞 / 2027 元旦 / 春节（2.6）三波烟花贺卡")}</span><h2>${t("Create a Fullscreen HTML5 Fireworks Greeting Card in 30s", "30 秒做一张专属全屏烟花 HTML 贺卡")}</h2><p>${t("Enter a name and your wish to generate a shareable link — opens straight into 60fps interactive fireworks with a one-tap Make Your Own button & standalone HTML export.", "填上名字和祝福语，一键生成专属分享链接——对方点开即看 60fps 全屏互动烟花动画，还能导出单文件 HTML 永久收藏。")}</p><div class="holiday-wave-pills"><a class="holiday-pill" href="/card?t=xmas">${t("🎄 Christmas 2026", "🎄 圣诞节 2026")}</a><a class="holiday-pill" href="/card?t=newyear">${t("🎆 New Year 2027", "🎆 2027 元旦跨年")}</a><a class="holiday-pill" href="/card?t=spring">${t("🧧 Spring Festival (Feb 6)", "🧧 2027 春节（2月6日）")}</a></div></div><div class="holiday-banner-actions"><a class="holiday-cta-primary" href="/card">${t("✨ Make a Fireworks Card →", "✨ 免费制作烟花贺卡 →")}</a><a class="holiday-cta-secondary" href="/card?t=xmas&amp;to=${encodeURIComponent(t("Friend", "朋友"))}&amp;from=OneHTML&amp;msg=${encodeURIComponent(t("Wishing you a bright Christmas & sparkling 2027!", "愿圣诞与2027的烟花点亮你的每一天！"))}&amp;play=1">${t("▶ Watch Fullscreen Demo", "▶ 看全屏动画演示")}</a></div></div>`;
    }
  }
  if ($("#preview-seo-guide")) $("#preview-seo-guide").hidden = !isPreview;
  const pgSection = $("#preview-playground");
  if (pgSection) {
    pgSection.hidden = !isPreview;
    if (isPreview && (!pgSection.dataset.ready || pgSection.dataset.lang !== state.lang)) {
      createPlaygroundUI({ state, t, icon, toast, openUpload, openVersionUpload });
      pgSection.dataset.ready = "1";
      pgSection.dataset.lang = state.lang;
    }
  }
  const featured =
    state.works.find((work) => work.id === "saltline") ||
    state.works.find((work) => work.id === "tiny-sail") ||
    state.works[0];
  if ($("#hero")) $("#hero").innerHTML =
    `<div class="hero-copy"><span class="eyebrow"><span class="eyebrow-dot"></span>${t("Small files. Big possibilities. · Zero-Trust Sandbox", "一个 HTML，一整个新世界 · 零信任沙箱")}</span><h1>${t("Run, host &amp; share <em>single-file HTML5</em> &amp; AI web apps.", "单文件 HTML5 与 <em>AI 网页作品</em>，点开即玩、安全托管。")}</h1><p class="hero-description">${t("Drop the HTML file you just made. It opens in the sandbox on the next screen. The shelf below keeps the works already here.", "把刚做好的 HTML 文件拖到下面。下一屏就在沙箱里跑起来。再往下是已经收录的作品。")}</p><div class="hero-cta"><a class="button button-primary" href="/preview" data-view="preview">${t("Run HTML / AI Code Online →", "在线运行 HTML / AI 代码 →")}</a><button class="button button-outline" type="button" data-action="random-work">🎲 ${t("Play Random Gem", "随机试玩一个")}</button><button class="text-button" data-action="about">${t("What is OneHTML?", "认识 OneHTML")}${icon("arrow")}</button></div><div class="hero-drop" id="hero-drop"><strong>${t("Drop a .html file here", "把 .html 文件拖到这里")}</strong><span>${t("Claude, GPT, or your own editor. One file, up to 2 MB. Nothing is published until you submit it.", "Claude、GPT 或你自己的编辑器都行。一个文件，不超过 2 MB。你提交之前不会公开。")}</span></div><div class="hero-small"><span>${t("No installs. Just play.", "无需安装，点开即玩")}</span><span>${t("Made to be shared.", "好作品，值得被看见")}</span></div></div><div class="hero-feature"><a class="featured" href="/work/${esc(featured?.id || "tiny-sail")}" data-work="${esc(featured?.id || "tiny-sail")}"><div class="featured-art">${featured ? artwork(featured) : art.sail}</div><div class="featured-caption"><div><strong>${featured?.id === "saltline" ? t("A whole harbor. In 1.4 MB.", "1.4 MB，一个雨夜港口。") : featured ? esc(title(featured)) : t("A little escape, in your browser.", "给自己一场海上的小逃离。")}</strong><small>${featured ? esc(featured.credit) : "OneHTML Lab"}</small></div><span class="round-play">${icon("play")}</span></div><span class="featured-sticker">${icon("visual")}${t("PRESS", "点开")}<br>${t("PLAY", "看看")}</span></a></div>`;
  const savedCount = state.works.filter((work) => work.saved).length;
  const spaceCount =
    state.spaceTab === "favorites"
      ? savedCount
      : !state.user
        ? 0
        : state.spaceTab === "submissions"
          ? state.submissions.length
          : state.sponsorRequests.length;
  const visibleWorksCount =
    state.view === "saved"
      ? spaceCount
      : filteredWorks().length;
  $("#collection-heading").innerHTML =
    `<div class="section-title"><h2 id="collection-title">${state.view === "saved" ? t("My space", "我的空间") : state.view === "leaderboard" ? t("Community favorites", "大家都喜欢") : t("The good stuff", "有趣的，都在这里")}</h2><span class="count-badge">${visibleWorksCount}</span></div><span class="section-aside">${icon("leaf")}${state.view === "saved" ? t("Saved works, submissions & spotlight progress.", "收藏作品、投稿审核与赞助进度，一站查看。") : t("Small creations. A little joy.", "小小作品，大大乐趣。")}</span>`;
  const spaceTabs = [
    ["favorites", "bookmark", t("Saved", "我收藏的"), savedCount],
    ["submissions", "code", t("My submissions", "我的投稿"), state.submissions.length],
    ["sponsors", "visual", t("Spotlights", "赞助申请"), state.sponsorRequests.length],
  ];
  const topicPillsBar = `<div class="topic-pills" role="group" aria-label="${t("Curated topics", "精选主题标签")}">${TOPIC_PILLS.map((pill) => `<a class="topic-pill ${state.topic === pill.id ? "active" : ""}" href="${pill.path}" data-topic="${pill.id}" aria-pressed="${state.topic === pill.id}">${esc(state.lang === "zh" ? pill.label_zh : pill.label)}</a>`).join("")}</div>`;
  const authorFilterBar = state.author
    ? `<div class="author-filter-bar" role="status"><span class="author-filter-label">${t("Creator filter:", "当前筛选创作者：")} <strong>${esc(state.author)}</strong></span><button type="button" class="author-filter-clear" data-action="clear-author" aria-label="${t("Clear creator filter", "清除创作者筛选")}">${icon("close")}<span>${t("Show all creators", "显示全部创作者")}</span></button></div>`
    : "";
  const sortOptions = [
    ["featured", t("Sort: Featured", "排序：精选推荐")],
    ["plays", t("Sort: Most Played", "排序：最多试玩")],
    ["likes", t("Sort: Most Liked", "排序：最多点赞")],
    ["newest", t("Sort: Newest", "排序：最新上架")],
    ["smallest", t("Sort: Smallest KB", "排序：体积最小")],
  ];
  const sortSelectHtml = `<select id="sort-select" class="sort-select" aria-label="${t("Sort creations", "作品排序")}">${sortOptions.map(([val, label]) => `<option value="${val}"${state.sort === val ? " selected" : ""}>${esc(label)}</option>`).join("")}</select>`;
  const searchBoxClass = state.search ? "search-box has-value" : "search-box";
  const searchClearBtn = `<kbd class="search-kbd" aria-hidden="true">/</kbd><button type="button" class="search-clear" data-action="clear-search" aria-label="${t("Clear search", "清空搜索")}">×</button>`;
  const surpriseBtnHtml = `<button type="button" class="surprise-btn" data-action="random-work" title="${t("Launch a random playable creation", "随机打开并试玩一个作品")}">🎲 ${t("Surprise me", "手气不错")}</button>`;
  $("#toolbar").innerHTML = state.view === "saved"
    ? `<div class="toolbar-main"><div class="category-tabs">${spaceTabs.map(([tab, glyph, label, count]) => `<button class="category-tab ${state.spaceTab === tab ? "active" : ""}" data-space-tab="${tab}">${icon(glyph)}${label}${state.user || tab === "favorites" ? ` <span class="tab-count">${count}</span>` : ""}</button>`).join("")}</div><div class="search-sort"><label class="${searchBoxClass}">${icon("search")}<input id="search" type="search" placeholder="${t("Filter your space…", "筛选我的空间…")}" aria-label="${t("Filter my space", "筛选我的空间")}" value="${esc(state.search)}">${searchClearBtn}</label></div></div>`
    : `<div class="toolbar-main"><div class="category-tabs">${["all", "game", "visual", "tool"].map((category) => `<a class="category-tab ${state.category === category ? "active" : ""}" href="${getCategoryPath(category)}" data-category="${category}">${icon(category === "all" ? "grid" : category)}${categoryName(category)}</a>`).join("")}</div><div class="search-sort">${surpriseBtnHtml}${sortSelectHtml}<label class="${searchBoxClass}">${icon("search")}<input id="search" type="search" placeholder="${t("Find something fun…", "搜点有趣的…")}" aria-label="${t("Search creations", "搜索作品")}" value="${esc(state.search)}">${searchClearBtn}</label></div></div>${topicPillsBar}${authorFilterBar}<div id="active-filter-slot"></div>`;
  $("#sponsor-banner").innerHTML =
    `<aside class="sponsor-banner"><span class="sponsor-icon">✳</span><div><h3>${t("Ask for a 7-day spotlight. A person replies. This page does not charge you.", "申请首页 7 天置顶。人工回复。这个页面不收款。")}</h3><p>${t("Leave your email and the work you want featured. We confirm by email. There is no checkout.", "留下邮箱和想置顶的作品。我们用邮件确认。这里没有支付。")}</p></div>${button(t("Request a spotlight", "留言申请置顶"), "sponsor", "button-outline", "arrow")}</aside>`;
  $("#closing-note").innerHTML =
    `<span class="little-star">✳</span><p>${t("The internet could use a little more play.", "互联网，还可以再有趣一点。")}</p><small>${t("Made something delightful? There’s a little place for it here.", "如果你也做了点有意思的东西，这里给它留了一个位置。")}</small>`;
  $("#footer").innerHTML =
    `<a href="/" class="footer-brand">onehtml<span class="brand-dot">.</span></a><span class="footer-copy">${t("A small corner of the internet, made for discovery.", "互联网的一个小角落，留给发现与创造。")}</span><div class="footer-links"><a href="https://reap.onehtmlapp.com/" target="_blank" rel="noopener">${t("Reap · Process Cleaner ↗", "Reap 进程清理工具 ↗")}</a><a href="/games" data-category="game">${t("Games", "小游戏")}</a><a href="/experiments" data-category="visual">${t("Experiments", "交互实验")}</a><a href="/tools" data-category="tool">${t("Tools", "小工具")}</a><a href="/claude-artifacts-viewer">${t("Claude Artifacts", "Claude 托管")}</a><a href="/run-html-online">${t("Run HTML Online", "在线运行 HTML")}</a><a href="/offline-developer-tools">${t("Offline Dev Tools", "离线工具箱")}</a><a href="/launch">${t("Launch Hub", "首发大厅")}</a><a href="/leaderboard" data-view="leaderboard">${t("Leaderboard", "排行榜")}</a><a href="/card">${t("🎄 Holiday Card", "🎄 烟花贺卡")}</a><a href="/preview" data-view="preview">${t("Preview", "预览台")}</a><a href="/feed.xml">${t("RSS", "RSS 订阅")}</a><button data-action="about">${t("About", "关于")}</button><button data-action="guidelines">${t("Submission guide", "投稿指南")}</button><button data-action="sponsor">${t("Sponsor a spot", "赞助展示")}</button><button data-action="contact">${t("Contact Us", "联系我们")}</button></div>`;
  if (!isPreview) {
    renderWorks();
  }
}
function compareWorks(a, b) {
  if (state.sort === "plays") {
    const playsDiff = (b.plays || 0) - (a.plays || 0);
    if (playsDiff !== 0) return playsDiff;
  } else if (state.sort === "likes") {
    const likesDiff = (b.likes || 0) - (a.likes || 0);
    if (likesDiff !== 0) return likesDiff;
  } else if (state.sort === "newest") {
    const createdDiff = (b.created_at || 0) - (a.created_at || 0);
    if (createdDiff !== 0) return createdDiff;
  } else if (state.sort === "smallest") {
    const aBytes = Number(a.content_bytes) > 0 ? Number(a.content_bytes) : Number.MAX_SAFE_INTEGER;
    const bBytes = Number(b.content_bytes) > 0 ? Number(b.content_bytes) : Number.MAX_SAFE_INTEGER;
    if (aBytes !== bBytes) return aBytes - bBytes;
  }
  const sponsorDiff = (b.sponsor_amount_cents || 0) - (a.sponsor_amount_cents || 0);
  if (sponsorDiff !== 0) return sponsorDiff;
  const likesDiff = (b.likes || 0) - (a.likes || 0);
  if (likesDiff !== 0) return likesDiff;
  const playsDiff = (b.plays || 0) - (a.plays || 0);
  if (playsDiff !== 0) return playsDiff;
  const rankDiff = (a.featured_rank ?? 999) - (b.featured_rank ?? 999);
  if (rankDiff !== 0) return rankDiff;
  return (a.created_at || 0) - (b.created_at || 0);
}
function filteredWorks() {
  const query = state.search.trim().toLowerCase();
  const activeAuthor = (state.author || "").trim().toLowerCase();
  return state.works
    .filter(
      (work) =>
        (state.view === "saved" || state.category === "all" || work.category === state.category) &&
        (state.view !== "saved" || work.saved) &&
        (state.view === "saved" || matchesTopic(work, state.topic)) &&
        (state.view === "saved" || !activeAuthor || String(work.credit || "").trim().toLowerCase() === activeAuthor) &&
        (!query ||
          [
            work.title,
            work.title_zh,
            work.description,
            work.description_zh,
            work.credit,
            ...(Array.isArray(work.tags_en) ? work.tags_en : []),
            ...(Array.isArray(work.tags_zh) ? work.tags_zh : []),
            ...(Array.isArray(work.collections) ? work.collections : []),
          ]
            .join(" ")
            .toLowerCase()
            .includes(query)),
    )
    .sort(compareWorks);
}
function getAdjacentWork(currentWorkId, delta = 1) {
  const list = filteredWorks();
  const pool = list.length >= 2 ? list : [...state.works].sort(compareWorks);
  if (!pool.length) return null;
  const idx = pool.findIndex((w) => w.id === currentWorkId);
  if (idx === -1) return pool[0];
  const nextIdx = (idx + delta + pool.length) % pool.length;
  return pool[nextIdx] || null;
}
function getRelatedWorks(currentWork, limit = 6) {
  const pool = state.works.filter((item) => item.id !== currentWork.id);
  const byId = new Map(pool.map((w) => [w.id, w]));
  const picked = [];
  const used = new Set();
  const relIds = Array.isArray(currentWork.related_ids) ? currentWork.related_ids : [];
  for (const relId of relIds) {
    if (picked.length >= 3) break;
    const match = byId.get(relId);
    if (match && !used.has(match.id)) {
      picked.push(match);
      used.add(match.id);
    }
  }
  const rest = pool
    .filter((item) => !used.has(item.id))
    .sort((a, b) => {
      const aSame = a.category === currentWork.category ? 0 : 1;
      const bSame = b.category === currentWork.category ? 0 : 1;
      if (aSame !== bSame) return aSame - bSame;
      const rankDiff = (a.featured_rank ?? 999) - (b.featured_rank ?? 999);
      if (rankDiff !== 0) return rankDiff;
      return (b.created_at || 0) - (a.created_at || 0);
    });
  return [...picked, ...rest].slice(0, limit);
}
function renderRelatedWorksHtml(currentWork) {
  const related = getRelatedWorks(currentWork, 6);
  if (!related.length) return "";
  const cards = related
    .map(
      (item) =>
        `<a class="related-work-card" href="/work/${esc(item.id)}" data-work="${esc(item.id)}"><div class="related-work-art">${artwork(item)}</div><div class="related-work-body"><span class="related-work-category">${icon(item.category)}${esc(categoryName(item.category))} · ${esc(formatKb(item.content_bytes))}</span><h4 class="related-work-title">${esc(title(item))}</h4><p class="related-work-desc">${esc(description(item))}</p><span class="related-work-credit">${esc(item.credit)} · ▶ ${Number(item.plays) || 0} · ♥ ${Number(item.likes) || 0}</span></div></a>`,
    )
    .join("");
  return `<section class="related-works-section modal-related-works" aria-label="${t("Related Creations", "相关作品推荐")}"><div class="related-works-header"><h3>${t("Related Creations", "相关作品推荐")}</h3><span class="related-works-sub">${t("Same category prioritized · click to switch", "同分类优先推荐 · 点击无缝切换")}</span></div><div class="related-works-grid">${cards}</div></section>`;
}

function getClientWorkBilingualDetails(work) {
  const text = `${work.title || ""} ${work.description || ""} ${work.description_zh || ""}`.toLowerCase();
  const controlsEn = work.controls || (
    /wasd|fps|shooter|quake/.test(text)
      ? "WASD / Arrows + Mouse"
      : /touch|tap|drag|swipe|paint|draw/.test(text)
        ? "Mouse / Touch / Drag"
        : work.category === "game"
          ? "Keyboard & Mouse / Touch"
          : work.category === "tool"
            ? "Keyboard & Mouse / Clipboard"
            : "Interactive Mouse & Touch"
  );
  const controlsZh = work.controls_zh || (
    /wasd|fps|shooter|quake/.test(text)
      ? "WASD / 方向键 + 鼠标操作"
      : /touch|tap|drag|swipe|paint|draw/.test(text)
        ? "鼠标拖拽 / 触屏点击滑动"
        : work.category === "game"
          ? "键盘、鼠标 / 移动端触屏"
          : work.category === "tool"
            ? "键盘输入、鼠标交互 / 剪贴板复制"
            : "鼠标与触屏实时交互"
  );
  const highlightsEn = Array.isArray(work.highlights) && work.highlights.length
    ? work.highlights
    : [
        work.category === "game"
          ? "Self-contained 60fps HTML5 game loop with responsive controls"
          : work.category === "visual"
            ? "Real-time procedural visual rendering & interactive canvas simulation"
            : "Zero-dependency local web utility with instant client-side processing",
        "100% single-file HTML5 architecture with zero external dependencies",
        "Runs offline inside OneHTML's isolated zero-trust dual-domain sandbox",
      ];
  const highlightsZh = Array.isArray(work.highlights_zh) && work.highlights_zh.length
    ? work.highlights_zh
    : [
        work.category === "game"
          ? "自包含 60FPS HTML5 游戏主循环与低延迟操作反馈"
          : work.category === "visual"
            ? "实时程序化视觉渲染与高帧率画布物理交互模拟"
            : "零外部依赖的纯前端生产力工具，数据 100% 本地处理",
        "100% 单文件 HTML5 架构，无需构建工具与第三方脚本库",
        "运行于 OneHTML 双域零信任隔离沙箱，兼顾安全与离线可用",
      ];
  return {
    controls: state.lang === "zh" ? controlsZh : controlsEn,
    highlights: state.lang === "zh" ? highlightsZh : highlightsEn,
  };
}

function buildAiRemixPrompt(work) {
  if (!work) return "";
  const wTitle = title(work);
  const wDesc = description(work);
  const tags = getWorkTechTags(work).join(", ");
  const { controls } = getClientWorkBilingualDetails(work);
  if (state.lang === "zh") {
    return `请帮我编写一个完整的、零外部依赖的单文件 HTML5 网页应用/游戏（灵感来自 OneHTML 上的《${wTitle}》：${location.origin}/work/${work.id}）。\n\n核心需求：\n1. 功能定位：${wDesc}\n2. 技术栈标签：${tags}\n3. 交互控制：支持 ${controls}，自适应桌面端与移动端视口。\n4. 架构约束：所有 HTML、CSS (<style>) 和 JavaScript (<script>) 必须内联在单个 .html 文件中（小于 2MB），严禁引用任何外部 CDN、图片或网络请求，确保可在 OneHTML 零信任隔离沙箱中直接运行。`;
  }
  return `Build a complete, zero-dependency single-file HTML5 web creation inspired by "${wTitle}" on OneHTML (${location.origin}/work/${work.id}).\n\nRequirements:\n1. Concept & Overview: ${wDesc}\n2. Technical Stack: ${tags}\n3. Controls & UX: Support ${controls} with responsive desktop and mobile layout.\n4. Single-File Architecture: Inline all HTML, CSS (<style>), and JavaScript (<script>) inside one self-contained .html document (under 2MB) with zero external CDN imports or network requests so it runs cleanly inside OneHTML's isolated sandbox.`;
}

function syncShowcaseBilingualDetails(work) {
  const detailsArticle = $("#work-showcase .work-static-details");
  if (!detailsArticle) return;
  const isZh = state.lang === "zh";
  const aboutHeading = $("#showcase-about-heading");
  if (aboutHeading && work) {
    aboutHeading.textContent = isZh ? `关于《${title(work)}》` : `About ${title(work)}`;
  }
  const highlightsHeading = $("#showcase-highlights-heading");
  if (highlightsHeading) {
    highlightsHeading.textContent = isZh ? "核心亮点" : "Key Highlights";
  }
  const commentsHeading = $("#showcase-comments-heading");
  if (commentsHeading) {
    commentsHeading.textContent = isZh ? "聊聊这个作品" : "A little conversation";
  }
  const enDesc = $("#showcase-description-full");
  const zhDesc = $("#showcase-description-zh");
  if (enDesc && zhDesc) {
    enDesc.hidden = isZh;
    zhDesc.hidden = !isZh;
  }
  const enHi = $("#showcase-highlights-list");
  const zhHi = $("#showcase-highlights-zh");
  if (enHi && zhHi) {
    enHi.hidden = isZh;
    zhHi.hidden = !isZh;
  }
  const controlsValue = $("#showcase-controls-value");
  if (controlsValue) {
    const cEn = detailsArticle.dataset.controlsEn || "";
    const cZh = detailsArticle.dataset.controlsZh || "";
    if (cEn || cZh) {
      controlsValue.textContent = isZh ? (cZh || cEn) : (cEn || cZh);
    }
  }
  const commentHost = $("#showcase-comment-form-host");
  if (commentHost && work) {
    commentHost.innerHTML = state.user
      ? `<form id="showcase-comment-form" class="comment-form" data-work-id="${esc(work.id)}"><textarea name="body" maxlength="2000" placeholder="${t("What do you think?", "你觉得怎么样？")}" aria-label="${t("Your comment", "你的评论")}" required></textarea><button class="button button-dark" type="submit">${t("Post", "发送")}</button></form>`
      : `<p class="modal-copy"><button class="text-button" data-action="login">${t("Sign in to join the conversation →", "登录，加入讨论 →")}</button></p>`;
  }
}

function syncShowcaseActionButtons(work) {
  if (!work) return;
  document
    .querySelectorAll(`[data-showcase-plays="${work.id}"], [data-work-plays="${work.id}"]`)
    .forEach((el) => {
      el.textContent = String(work.plays || 0);
    });
  document
    .querySelectorAll(`[data-showcase-likes="${work.id}"]`)
    .forEach((el) => {
      el.textContent = String(work.likes || 0);
    });
  document
    .querySelectorAll(`[data-showcase-comments="${work.id}"]`)
    .forEach((el) => {
      el.textContent = String(work.comment_count || 0);
    });
  syncShowcaseBilingualDetails(work);
  const showcaseActions = $("#showcase-player-actions");
  if (!showcaseActions) return;
  const fullscreenBtn = showcaseActions.querySelector('[data-action="showcase-fullscreen"]');
  if (fullscreenBtn) {
    if (fullscreenBtn !== showcaseActions.firstElementChild) showcaseActions.prepend(fullscreenBtn);
    fullscreenBtn.textContent = t("Fullscreen", "全屏");
  }
  const prevBtn = showcaseActions.querySelector('[data-action="prev-work"] span');
  if (prevBtn) prevBtn.textContent = t("Prev", "上一个");
  const nextBtn = showcaseActions.querySelector('[data-action="next-work"] span');
  if (nextBtn) nextBtn.textContent = t("Next", "下一个");
  const reloadBtn = showcaseActions.querySelector('[data-action="showcase-reload-player"] span');
  if (reloadBtn) reloadBtn.textContent = t("Reload", "重载");
  const likeBtn = showcaseActions.querySelector(`[data-like="${work.id}"]`);
  if (likeBtn) {
    likeBtn.classList.toggle("active", Boolean(work.liked));
    likeBtn.setAttribute("aria-pressed", String(Boolean(work.liked)));
    likeBtn.innerHTML = `${icon("heart")}<span>${work.likes || 0}</span>`;
  }
  const saveBtn = showcaseActions.querySelector(`[data-save="${work.id}"]`);
  if (saveBtn) {
    saveBtn.classList.toggle("active", Boolean(work.saved));
    saveBtn.setAttribute("aria-pressed", String(Boolean(work.saved)));
    saveBtn.innerHTML = `${icon("bookmark")}<span>${work.saved ? t("Saved", "已收藏") : t("Save", "收藏")}</span>`;
  }
  const downloadBtn = showcaseActions.querySelector(`[data-download-work="${work.id}"]`);
  if (downloadBtn) {
    downloadBtn.textContent = t("⬇ Download .html", "⬇ 下载单文件 .html");
  }
  const promptBtn = showcaseActions.querySelector(`[data-copy-prompt="${work.id}"]`);
  if (promptBtn) {
    promptBtn.textContent = t("✨ Copy AI Prompt", "✨ 复制 AI 提示词");
  }
  document.querySelectorAll(`#work-showcase [data-sponsor-work="${work.id}"]`).forEach((btn) => {
    const inActionRow = Boolean(btn.closest("#showcase-player-actions"));
    btn.textContent = inActionRow
      ? `✳ ${t("Request a spotlight", "留言申请置顶")}`
      : `✳ ${t("Request a 7-day spotlight. This page does not charge.", "申请 7 天置顶。这个页面不收款。")}`;
  });
  const existingEditBtn = showcaseActions.querySelector("[data-showcase-edit]");
  if (canEditWork(work)) {
    if (existingEditBtn) {
      existingEditBtn.dataset.versionUpload = work.id;
      existingEditBtn.innerHTML = `${icon("code")}${t("Edit code", "修改代码")}`;
    } else {
      const previewLink = showcaseActions.querySelector(`[data-open-preview="${work.id}"]`);
      const editHtml = `<button class="button button-outline" type="button" data-version-upload="${esc(work.id)}" data-showcase-edit="1">${icon("code")}${t("Edit code", "修改代码")}</button>`;
      if (previewLink) {
        previewLink.insertAdjacentHTML("afterend", editHtml);
      } else {
        showcaseActions.insertAdjacentHTML("beforeend", editHtml);
      }
    }
  } else if (existingEditBtn) {
    existingEditBtn.remove();
  }
}

function updateWorkShowcaseDom(work) {
  const showcase = $("#work-showcase");
  if (!showcase) return;
  showcase.dataset.workId = work.id;
  const titleEl = showcase.querySelector(".work-title");
  if (titleEl) titleEl.textContent = title(work);
  const bylineStrong = showcase.querySelector(".work-byline strong");
  if (bylineStrong) bylineStrong.textContent = work.credit || "OneHTML Creator";
  const stage = showcase.querySelector(".player-stage");
  if (stage) {
    stage.dataset.workId = work.id;
    const launchBtn = stage.querySelector("[data-launch]");
    if (launchBtn) {
      launchBtn.dataset.launch = work.id;
      const span = launchBtn.querySelector("span");
      if (span) span.textContent = `${t("Play", "开始体验")} ${title(work)}`;
    }
    const previewLink = stage.querySelector('a[href*="/preview"]');
    if (previewLink) {
      previewLink.setAttribute("href", `/preview?work=${encodeURIComponent(work.id)}`);
      previewLink.dataset.openPreview = work.id;
    }
  }
  syncShowcaseActionButtons(work);
}
function renderSpaceTab(element) {
  const query = state.search.trim().toLowerCase();
  const locale = state.lang === "zh" ? "zh-CN" : "en-US";
  if (state.spaceTab === "submissions") {
    const items = state.submissions.filter((item) =>
      !query ||
      [item.title, item.title_zh, item.description, item.description_zh, item.credit, item.review_note]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
    if (!items.length) {
      element.innerHTML = `<div class="empty-state">${icon("code")}<h3>${query ? t("No matching submissions.", "没有找到匹配的投稿。") : t("No submissions yet.", "你还没有投稿过作品。")}</h3><p>${query ? t("Try another keyword, or clear the search box.", "换个关键词试试，或清空筛选条件。") : t("Upload a single HTML file to get reviewed and hosted on OneHTML.", "上传单个 HTML 文件即可提交审核，审核通过后将在社区展示。")}</p>${button(t("Submit a creation", "投稿作品"), "upload", "button-primary", "plus")}</div>`;
      return;
    }
    element.innerHTML = `<div class="space-list">${items
      .map((work) => {
        const isPublished = work.status === "published" && state.works.some((w) => w.id === work.id);
        return `<article class="space-card"><div class="space-card-head"><div class="space-card-title-group">${isPublished ? `<a class="space-card-title" href="/work/${esc(work.id)}" data-work="${work.id}">${esc(title(work))}</a>` : `<h3 class="space-card-heading">${esc(title(work))}</h3>`}<span class="status-badge status-${work.status}">${statusName(work.status)}</span>${work.category ? `<span class="space-chip">${categoryName(work.category)}</span>` : ""}${work.pending_versions ? `<span class="status-badge status-pending">${t("Pending version", "待审新版本")} (${work.pending_versions})</span>` : ""}</div><span class="space-card-date">${t("Submitted", "提交于")} ${new Date(work.created_at).toLocaleDateString(locale)}</span></div>${description(work) ? `<p class="space-card-desc">${esc(description(work))}</p>` : ""}${work.review_note ? `<div class="space-feedback"><strong>${t("Review feedback:", "审核反馈：")}</strong>${esc(work.review_note)}</div>` : ""}<div class="review-buttons">${isPublished ? `<a class="button button-outline" href="/work/${esc(work.id)}" data-work="${work.id}">${t("Open", "打开体验")}</a>` : ""}<a class="button button-outline" href="/preview?work=${encodeURIComponent(work.id)}" data-open-preview="${esc(work.id)}">${icon("code")}${t("Edit in Preview", "在预览台编辑")}</a><button class="button button-outline" data-versions="${work.id}">${t("Version history", "版本历史")}</button><button class="button button-primary" data-version-upload="${work.id}">${icon("code")}${t("Edit code", "修改代码")}</button>${isPublished ? `<button class="button button-soft" data-sponsor-work="${work.id}">✳ ${t("Request a spotlight", "留言申请置顶")}</button>` : ""}</div></article>`;
      })
      .join("")}<div class="space-footer-cta">${button(t("Submit another creation", "投稿新作品"), "upload", "button-dark", "plus")}</div></div>`;
    return;
  }
  if (state.spaceTab === "sponsors") {
    const items = state.sponsorRequests.filter((req) =>
      !query ||
      [req.work_title, req.work_title_zh, req.email, req.note]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
    if (!items.length) {
      element.innerHTML = `<div class="empty-state">${icon("visual")}<h3>${query ? t("No matching spotlight requests.", "没有找到匹配的赞助申请。") : t("No spotlight requests yet.", "还没有赞助展示申请。")}</h3><p>${query ? t("Try another keyword, or clear the search box.", "换个关键词试试，或清空筛选条件。") : t("Apply for a 7-day featured spotlight for any of your published works.", "你可以为已发布的作品申请首页与排行榜 7 天置顶展示位置。")}</p>${button(t("Get a little spotlight", "申请展示位置"), "sponsor", "button-primary", "arrow")}</div>`;
      return;
    }
    const hintText = (status) =>
      status === "contacted"
        ? t("Approved — currently featured at the top of Discover & Leaderboard.", "已通过审核，当前正在首页与排行榜置顶展示。")
        : status === "declined"
          ? t("Not approved. Feel free to reach out via Contact Us if you have questions.", "本次申请未通过，如有疑问可通过页面底部联系我们。")
          : t("In human review. No payment has been collected yet.", "等待管理员人工审核，审核前不会扣款。");
    element.innerHTML = `<div class="space-list">${items
      .map((req) => {
        const workTitle = state.lang === "zh" && req.work_title_zh ? req.work_title_zh : req.work_title;
        const canOpen = req.work_status === "published" && state.works.some((w) => w.id === req.work_id);
        return `<article class="space-card"><div class="space-card-head"><div class="space-card-title-group">${canOpen ? `<a class="space-card-title" href="/work/${esc(req.work_id)}" data-work="${req.work_id}">${esc(workTitle)}</a>` : `<h3 class="space-card-heading">${esc(workTitle)}</h3>`}<span class="status-badge status-${req.status}">${statusName(req.status)}</span><span class="space-chip">$${(req.amount_cents / 100).toFixed(2)} / 7 ${t("days", "天")}</span></div><span class="space-card-date">${t("Applied", "申请于")} ${new Date(req.created_at).toLocaleString(locale)}</span></div><p class="space-card-desc">${t("Contact email:", "联系邮箱：")}${esc(req.email)}${req.note ? ` · ${t("Note:", "说明：")}${esc(req.note)}` : ""}</p><div class="space-feedback">${hintText(req.status)}</div></article>`;
      })
      .join("")}<div class="space-footer-cta">${button(t("Apply for another spotlight", "发起新的展示位申请"), "sponsor", "button-outline", "arrow")}</div></div>`;
    return;
  }
}

function renderRecentPlaysStrip() {
  const strip = $("#recent-plays-strip");
  if (!strip) return;
  const pathWorkMatch = location.pathname.match(/^\/work\/([a-z0-9-]+)$/);
  if (state.view !== "discover" || pathWorkMatch || !state.works.length) {
    strip.hidden = true;
    strip.innerHTML = "";
    return;
  }
  const byId = new Map(state.works.map((w) => [w.id, w]));
  const recentWorks = readRecentPlays()
    .map((id) => byId.get(id))
    .filter(Boolean)
    .slice(0, 6);
  if (!recentWorks.length) {
    strip.hidden = true;
    strip.innerHTML = "";
    return;
  }
  strip.hidden = false;
  strip.innerHTML = `<div class="recent-plays-head"><span class="recent-plays-title">▶ ${t("Continue playing", "最近试玩")}</span><button type="button" class="recent-plays-clear" data-action="clear-recent-plays">${t("Clear", "清空记录")}</button></div><div class="recent-plays-list">${recentWorks
    .map(
      (w) =>
        `<a class="recent-play-chip" href="/work/${esc(w.id)}" data-work="${esc(w.id)}"><span class="recent-play-thumb">${artwork(w)}</span><span class="recent-play-name">${esc(title(w))}</span></a>`,
    )
    .join("")}</div>`;
}

function syncActiveFilterStrip(worksCount) {
  const countBadge = $("#collection-heading .count-badge");
  if (countBadge) countBadge.textContent = String(worksCount);
  const slot = $("#active-filter-slot");
  if (!slot) return;
  const hasFilter =
    Boolean(state.search.trim()) ||
    Boolean(state.topic) ||
    Boolean(state.author) ||
    state.category !== "all";
  if (!hasFilter) {
    slot.innerHTML = "";
    return;
  }
  const parts = [];
  if (state.category !== "all") parts.push(categoryName(state.category));
  if (state.topic) {
    const p = TOPIC_PILLS.find((tItem) => tItem.id === state.topic);
    if (p) parts.push(state.lang === "zh" ? p.label_zh : p.label);
  }
  if (state.author) parts.push(`${t("Creator", "创作者")}: ${state.author}`);
  if (state.search.trim()) parts.push(`"${state.search.trim()}"`);
  slot.innerHTML = `<div class="active-filter-strip" role="status"><span>${t("Showing", "当前匹配")} <strong>${worksCount}</strong> ${worksCount === 1 ? t("creation for ", "个作品 · 筛选：") : t("creations for ", "个作品 · 筛选：")}${esc(parts.join(" · "))}</span><button type="button" class="active-filter-reset" data-action="reset">× ${t("Reset filters", "重置筛选")}</button></div>`;
}

function remixChip(work) {
  const url = String(work.source_url || "");
  const match = url.match(/\/work\/([a-z0-9-]+)\/?$/);
  if (!match) return "";
  const parent = state.works.find((item) => item.id === match[1]);
  const label = parent ? title(parent) : match[1];
  return `<a class="remix-chip" href="/work/${esc(match[1])}" data-work="${esc(match[1])}">${t("Remixed from", "改编自")} ${esc(label)}</a>`;
}

function renderFreshStrip() {
  const strip = $("#fresh-works-strip");
  if (!strip) return;
  const onWorkPage = /^\/work\/[a-z0-9-]+$/.test(location.pathname);
  const browsing =
    onWorkPage ||
    state.view !== "discover" ||
    state.category !== "all" ||
    state.topic ||
    state.author ||
    state.search.trim();
  if (browsing) {
    strip.hidden = true;
    strip.innerHTML = "";
    return;
  }
  const weekAgo = Date.now() - 7 * 86400000;
  const byNewest = [...state.works].sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
  const thisWeek = byNewest.filter((work) => (work.created_at || 0) >= weekAgo);
  const fresh = (thisWeek.length ? thisWeek : byNewest).slice(0, 8);
  if (!fresh.length) {
    strip.hidden = true;
    strip.innerHTML = "";
    return;
  }
  const heading = thisWeek.length
    ? t("New this week", "本周新作")
    : t("Latest arrivals", "最新入库");
  const note = thisWeek.length
    ? t("These stay off the main order. The list below is unchanged.", "这些不插进主列表。下面的顺序保持原样。")
    : t("Nothing new in the last 7 days. These are the latest files on record.", "过去 7 天没有新作品。下面是最近收录的文件。");
  strip.hidden = false;
  strip.innerHTML = `<div class="fresh-works-head"><div><h2>${heading}</h2><p>${note}</p></div><a href="/feed.xml">${t("RSS", "订阅")}</a></div><div class="fresh-works-list">${fresh
    .map(
      (work) =>
        `<a class="fresh-card" href="/work/${esc(work.id)}" data-work="${esc(work.id)}"><span class="fresh-card-art">${artwork(work)}</span><span class="fresh-card-copy"><strong>${esc(title(work))}</strong><small>${esc(work.credit || "")}</small></span></a>`,
    )
    .join("")}</div>`;
}

function renderWorks() {
  renderRecentPlaysStrip();
  renderFreshStrip();
  const element = $("#works");
  if (state.view === "saved" && state.spaceTab !== "favorites") {
    if (!state.user) {
      element.innerHTML = `<div class="empty-state">${icon("bookmark")}<h3>${t("Sign in to access submissions & spotlights.", "登录后查看投稿审核与赞助申请。")}</h3><p>${t("Your saved favorites already work locally without signing in. Sign in to track submitted creations and spotlight requests.", "作品收藏已支持免登录本机保存；登录后可进一步查看投稿审核进度与赞助展示位申请。")}</p>${button(t("Sign in", "登录"), "login")}</div>`;
      return;
    }
    return renderSpaceTab(element);
  }
  const works = filteredWorks();
  syncActiveFilterStrip(works.length);
  if (!works.length) {
    element.innerHTML = `<div class="empty-state">${icon(state.view === "saved" ? "bookmark" : "search")}<h3>${t("Nothing here just yet.", "这里还空着。")}</h3><p>${state.view === "saved" ? (state.user ? t("Tap the bookmark on a creation to start your collection.", "点一下作品上的收藏图标，开始收集灵感。") : t("Tap the bookmark on any creation to save it locally in this browser — no sign-in required.", "点一下任意作品上的收藏图标，即可免登录保存到本机收藏夹。")) : t("Try another search, or share a creation of your own.", "换个关键词试试，或分享你自己的作品。")}</p>${button(t("Explore everything", "看看全部作品"), "reset", "button-outline")}</div>`;
    return;
  }
  if (state.view === "leaderboard") {
    element.innerHTML = `<div class="leader-list">${works.map((work, index) => `<article class="leader-row is-entering${work.sponsored ? " is-sponsored" : ""}" style="--stagger:${Math.min(index, 10)}"><span class="rank">${String(index + 1).padStart(2, "0")}</span><a class="leader-cover" href="/work/${esc(work.id)}" data-work="${work.id}" aria-label="${esc(title(work))}">${artwork(work)}</a><div class="leader-copy"><div class="leader-title-line"><a class="card-title" href="/work/${esc(work.id)}" data-work="${work.id}">${esc(title(work))}</a>${work.sponsored ? `<span class="leader-sponsored">✳ ${t("Sponsored", "赞助推荐")}</span>` : ""}<button type="button" class="author-chip" data-author="${esc(work.credit)}" title="${t("Filter by creator", "按该创作者筛选")}">${esc(work.credit)}</button><span class="kb-pill">${esc(formatKb(work.content_bytes))}</span><span class="plays-badge" title="${t("Total plays", "累计试玩")}">▶ <span data-work-plays="${work.id}">${Number(work.plays) || 0}</span></span></div><p>${esc(description(work))}</p></div><button class="mini-button ${work.liked ? "active" : ""}" data-like="${work.id}" aria-label="${t("Like", "点赞")} ${esc(title(work))}" aria-pressed="${Boolean(work.liked)}">${icon("heart")}<span>${work.likes}</span></button></article>`).join("")}</div>`;
    return;
  }
  const guestSavedBanner =
    state.view === "saved" && !state.user
      ? `<div class="guest-space-banner"><span>${icon("bookmark")} ${t("Saved locally in this browser (no login required).", "已保存在当前浏览器本地（无需登录）。")}</span><button type="button" class="text-button" data-action="login">${t("Sign in to sync across devices →", "登录以跨设备同步 →")}</button></div>`
      : "";
  element.innerHTML = guestSavedBanner + works
    .map(
      (work, index) =>
        `<article class="work-card is-entering${work.sponsored ? " is-sponsored" : ""}" style="--stagger:${Math.min(index, 11)}"><a class="cover-button" href="/work/${esc(work.id)}" data-work="${work.id}" aria-label="${t("Open", "打开")} ${esc(title(work))}">${artwork(work)}<span class="cover-tag">${icon(work.category)}${categoryName(work.category)}</span>${work.sponsored ? `<span class="cover-sponsored">✳ ${t("Sponsored", "赞助推荐")}</span>` : ""}<span class="cover-quick-play" aria-hidden="true">▶ ${t("Play", "试玩")}</span><span class="cover-play"><span>${icon("play")}</span></span></a><div class="card-content"><div class="card-title-row"><a class="card-title" href="/work/${esc(work.id)}" data-work="${work.id}">${esc(title(work))}</a><button class="bookmark ${work.saved ? "active" : ""}" data-save="${work.id}" aria-label="${work.saved ? t("Unsave", "取消收藏") : t("Save", "收藏")} ${esc(title(work))}" aria-pressed="${Boolean(work.saved)}">${icon("bookmark")}</button></div><p class="card-description">${esc(description(work))}</p>${remixChip(work)}<div class="card-footer"><button type="button" class="author author-filter-btn ${state.author === work.credit ? "active" : ""}" data-author="${esc(work.credit)}" title="${t("Filter by creator", "点击筛选该创作者的全部作品")}"><span class="avatar">${work.original ? "✳" : esc((work.credit || "O")[0].toUpperCase())}</span><span>${esc(work.credit)}</span></button><div class="card-interactions"><span class="mini-button kb-pill" title="${t("File size", "文件体积")}">${esc(formatKb(work.content_bytes))}</span><span class="mini-button plays-pill" title="${t("Plays", "试玩次数")}">▶ <span data-work-plays="${work.id}">${Number(work.plays) || 0}</span></span><button class="mini-button ${work.liked ? "active" : ""}" data-like="${work.id}" aria-label="${t("Like", "点赞")} ${esc(title(work))}" aria-pressed="${Boolean(work.liked)}">${icon("heart")}<span>${work.likes}</span></button><a class="mini-button" href="/work/${esc(work.id)}" data-work="${work.id}" aria-label="${t("Comments", "评论")} ${esc(title(work))}">${icon("chat")}<span>${work.comment_count}</span></a></div></div></div></article>`,
    )
    .join("");
}
function openModal(html, size = "", kind = "") {
  releasePlayer();
  modalEpoch++;
  state.sourceData = null;
  const dialog = $("#app-modal");
  $("#modal-content").innerHTML = html;
  dialog.className = size;
  state.modal = kind;
  if (!dialog.open) dialog.showModal();
}
function modalForm(heading, subtitle, content, size = "", kind = "") {
  openModal(
    `<div class="modal-body"><div class="modal-header"><div><h2>${heading}</h2><p>${subtitle}</p></div>${closeButton()}</div>${content}</div>`,
    size,
    kind,
  );
}
function closeModal({ restoreRoute = true } = {}) {
  if (!restoreRoute) {
    state.modal = null;
    state.work = null;
    state.previousPath = null;
  }
  const dialog = $("#app-modal");
  if (dialog?.open) dialog.close();
}
$("#app-modal").addEventListener("close", () => {
  const wasWorkModal = state.modal === "work" || Boolean(state.work);
  const closedWork = state.work;
  releasePlayer();
  modalEpoch++;
  state.sourceData = null;
  activeEditContext = null;
  $("#modal-content").innerHTML = "";
  state.modal = null;
  state.work = null;
  if (wasWorkModal || location.hash.startsWith("#work/")) {
    const onDirectShowcase = Boolean(
      $("#work-showcase") &&
      !$("#work-showcase").hidden &&
      location.pathname.startsWith("/work/"),
    );
    if (onDirectShowcase) {
      render();
      return;
    }
    const fallbackPath = state.topic
      ? `/topics/${state.topic}`
      : state.view === "leaderboard"
        ? "/leaderboard"
        : closedWork
          ? getCategoryPath(closedWork.category)
          : "/";
    const restorePath =
      state.previousPath && !state.previousPath.startsWith("/work/")
        ? state.previousPath
        : fallbackPath;
    state.previousPath = null;
    try {
      history.replaceState(null, "", restorePath);
    } catch {}
    const parsedUrl = new URL(restorePath, location.origin);
    state.view = parseViewFromLocation(parsedUrl.pathname, parsedUrl.hash);
    state.category = parseCategoryFromPathname(parsedUrl.pathname);
    state.topic = parseTopicFromLocation(parsedUrl.pathname, parsedUrl.search);
    if ($("#work-showcase")) {
      $("#work-showcase").hidden = true;
    }
    render();
  }
});
$("#app-modal").addEventListener("click", (event) => {
  if (event.target === $("#app-modal")) {
    const rect = event.target.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      closeModal();
  }
});

function openAuth(register = false) {
  modalForm(
    t(
      register ? "Make yourself at home." : "Welcome back.",
      register ? "给好奇心安个家。" : "欢迎回来。",
    ),
    t(
      "A little account for your creations and collections.",
      "收藏喜欢的作品，也分享自己的创造。",
    ),
    `<button class="google-button" data-action="google-login" ${state.authProviders.google ? "" : "disabled"}><img src="/google-g.svg" alt="" width="20" height="20"><span>${t("Continue with Google", "使用 Google 登录")}</span></button>${!state.authProviders.google ? `<p class="auth-provider-note">${t("Google sign-in is not available yet.", "Google 登录暂未开放。")}</p>` : ""}<div class="auth-divider"><span>${t("or use your username", "或使用用户名")}</span></div><form id="auth-form" data-mode="${register ? "register" : "login"}">${register ? field(t("Display name", "显示昵称"), `<input name="display_name" maxlength="40" placeholder="${t("What should we call you?", "怎么称呼你？")}" autocomplete="nickname" required>`) : ""}${field(t("Username", "用户名"), '<input name="handle" pattern="[A-Za-z0-9_]{3,24}" minlength="3" maxlength="24" autocomplete="username" required>', t("3–24 letters, numbers, or underscores.", "3–24 位英文字母、数字或下划线。"))}${field(t("Password", "密码"), `<input name="password" type="password" minlength="12" maxlength="128" autocomplete="${register ? "new-password" : "current-password"}" required>`, t("At least 12 characters. Keep it safe; email recovery is not available yet.", "至少 12 位。请妥善保存，目前暂不支持邮箱找回。"))}<button class="button button-primary form-full" type="submit">${t(register ? "Create account" : "Sign in", register ? "创建账号" : "登录")}${icon("arrow")}</button><div class="form-error" role="alert"></div></form><div class="auth-switch">${t(register ? "Already have an account?" : "New around here?", register ? "已经有账号了？" : "第一次来？")}<button data-action="${register ? "login" : "register"}">${t(register ? "Sign in" : "Create an account", register ? "去登录" : "创建账号")}</button></div>`,
    "",
    "auth",
  );
}
function htmlFields(isEdit = false) {
  return `<div class="upload-zone${isEdit ? " is-compact" : ""}"><p>${t(isEdit ? "Replace from .html file (drag & drop supported · max 2 MB)" : "Choose a single HTML file · up to 2 MB", isEdit ? "从本地 .html 文件替换（支持拖入 · 最大 2 MB）" : "选择单个 HTML 文件 · 最大 2 MB")}</p><input id="html-file" type="file" accept=".html,.htm,text/html" aria-label="${t("Choose HTML file", "选择 HTML 文件")}"></div><input name="original_filename" id="source-filename" type="hidden">${field(t("HTML code", "HTML 代码"), `<textarea class="code-input${isEdit ? " is-edit" : ""}" name="html" id="html-code" spellcheck="false" placeholder="<!doctype html>" required></textarea>`, t("Inline scripts, styles, and embedded assets are supported. External resources are blocked by the isolated player.", "支持内联脚本、样式和嵌入素材；隔离播放器会阻止外部资源。"))}<div id="upload-external-warning" class="upload-csp-warning" hidden role="status"></div>`;
}
function updateUploadCodeStats() {
  const codeEl = $("#html-code");
  if (!codeEl) return;
  const code = codeEl.value || "";
  const bytes = new TextEncoder().encode(code).length;
  const sizePill = $("#upload-size-pill");
  if (sizePill) {
    sizePill.textContent = `${formatUploadBytes(bytes)} / 2 MB`;
    sizePill.classList.toggle("is-over", bytes > 2 * 1024 * 1024);
  }
  const warningEl = $("#upload-external-warning");
  if (warningEl) {
    const extUrls = code ? detectExternalNetworkUrls(code) : [];
    if (extUrls.length) {
      warningEl.hidden = false;
      warningEl.textContent = t(
        `Warning: detected ${extUrls.length} external URL(s) (e.g. ${extUrls[0]}). The isolated sandbox blocks network calls (connect-src none), so external CDN scripts or assets will fail or render a blank screen. Inline them inside <script>/<style> instead.`,
        `注意：检测到 ${extUrls.length} 个外链资源（如 ${extUrls[0]}）。由于零信任沙箱禁用外部网络（connect-src none），外部 CDN 脚本或资源将被拦截并可能导致黑屏，请改为内联代码。`,
      );
    } else {
      warningEl.hidden = true;
      warningEl.textContent = "";
    }
  }
}
function sourceFields(work = {}, openByDefault = false) {
  const variant = work.variant === "adapted" ? "adapted" : "original";
  return `<details class="source-fields"${openByDefault ? " open" : ""}><summary>${t("Source and version · optional", "来源与版本 · 均为可选")}</summary><div class="form-grid">${field(t("Source URL", "来源链接"), `<input name="source_url" type="url" value="${esc(work.source_url || "")}" placeholder="https://" maxlength="500">`)}${field(t("Source version / commit", "来源版本 / 提交号"), `<input name="source_revision" value="${esc(work.source_revision || "")}" maxlength="120">`)}${field(t("License · optional", "许可 · 可留空"), `<input name="license" value="${esc(work.license || "")}" maxlength="120">`)}${field(t("Version type", "版本类型"), `<select name="variant"><option value="original"${variant === "original" ? " selected" : ""}>${t("Original", "原版")}</option><option value="adapted"${variant === "adapted" ? " selected" : ""}>${t("Adapted", "适配版")}</option></select>`)}</div>${field(t("Source notes", "来源备注"), `<textarea name="source_note" maxlength="600">${esc(work.source_note || "")}</textarea>`)}${field(t("Adaptation notes · if modified", "适配说明 · 修改过时填写"), `<textarea name="adaptation_note" maxlength="600">${esc(work.adaptation_note || "")}</textarea>`)}</details>`;
}
function openUpload(work = null, initialCode = "", remixPreset = null) {
  if (!requireUser()) return;
  const isExtractedOnly = Boolean(remixPreset?.isExtractedMeta);
  const isRealRemix = Boolean(remixPreset && !isExtractedOnly);
  const preset = remixPreset || work || {};
  const presetCat = preset.category || "game";
  const isAdmin = state.user?.role === "admin";
  const editToolbar = work
    ? `<div class="upload-toolbar"><span id="upload-size-pill" class="upload-size-pill">0 B / 2 MB</span><div class="upload-toolbar-actions"><button type="button" class="button button-outline" data-open-preview="${esc(work.id)}">${icon("code")}${t("Open in Preview", "在预览台分屏调试")}</button><button type="button" class="button button-outline" data-versions="${esc(work.id)}">${t("Version history", "版本历史")}</button></div></div>`
    : `<div class="upload-toolbar"><span id="upload-size-pill" class="upload-size-pill">0 B / 2 MB</span><span style="font-size:11px;color:#777a70;">${t("Single-file HTML · <= 2 MB", "单文件 HTML · 建议内联脚本")}</span></div>`;
  const metadataFields = work
    ? `<details class="source-fields" id="edit-meta-fields"><summary>${t("Edit title, category & description (updates immediately)", "修改作品名称、分类与简介（即时生效）")}</summary><div class="form-grid">${field(t("Creation name", "作品名称"), `<input name="title" maxlength="80" minlength="2" value="${esc(work.title || "")}" required>`)}${field(t("Category", "作品分类"), `<select name="category">${["game", "visual", "tool"].map((value) => `<option value="${value}"${presetCat === value ? " selected" : ""}>${categoryName(value)}</option>`).join("")}</select>`)}</div>${field(t("What does it do?", "作品介绍"), `<textarea name="description" minlength="10" maxlength="600" required>${esc(work.description || "")}</textarea>`)}${field(t("Original creator · optional", "原作者 · 可留空"), `<input name="credit" maxlength="80" value="${esc(work.credit || "")}">`)}</details>`
    : `<div class="form-grid">${field(t("Creation name", "作品名称"), `<input name="title" maxlength="80" minlength="2" required>`)}${field(t("Category", "作品分类"), `<select name="category">${["game", "visual", "tool"].map((value) => `<option value="${value}"${presetCat === value ? " selected" : ""}>${categoryName(value)}</option>`).join("")}</select>`)}</div>${field(t("What does it do?", "作品介绍"), `<textarea name="description" minlength="10" maxlength="600" required></textarea>`)}${field(t("Original creator · optional", "原作者 · 可留空"), `<input name="credit" maxlength="80">`)}`;
  const adminPublishOption =
    work && isAdmin
      ? `<label style="display:flex;align-items:center;gap:8px;margin:10px 0 14px;font-size:12px;color:#2e3a2f;cursor:pointer;"><input type="checkbox" name="publish_now" value="1" checked><span>${t("Publish code update immediately (skip pending queue)", "立即发布代码更新（跳过待审队列直接生效）")}</span></label>`
      : "";
  modalForm(
    work
      ? t("Edit code & details", "修改代码与作品信息")
      : isRealRemix
        ? t("Submit your Remix", "提交你的改编作品 (Remix)")
        : t("Add a creation", "收录一个作品"),
    work
      ? isAdmin
        ? t(
            `Editing "${esc(work.title)}". Admins can publish changes immediately or keep them pending.`,
            `正在编辑「${esc(work.title)}」。管理员可直接生效更新或存入待审版本。`,
          )
        : t(
            `Editing "${esc(work.title)}". Title & description save immediately; code changes create a new archived version while the live version stays up.`,
            `正在编辑「${esc(work.title)}」。名称/简介即时保存；代码改动会存入新版本，审核期间现网版本继续可用。`,
          )
      : isRealRemix
        ? t(
            "Pre-filled with upstream attribution. Describe your remix and send it for review.",
            "已自动填入原作来源与改编归属信息，补充介绍后即可提交审核。",
          )
        : isExtractedOnly
          ? t(
              "Metadata auto-extracted from your HTML. Review and publish your permanent /work link.",
              "已从源码自动提取标题、简介与分类，确认后即可发布永久链接。",
            )
          : t(
              "Upload one HTML file or paste code. Source and license details are optional.",
              "上传 HTML 或粘贴代码即可收录，来源和许可信息均可留空。",
            ),
    `<form id="${work ? "version-form" : "upload-form"}" ${work ? `data-work-id="${esc(work.id)}"` : ""}>${editToolbar}${work ? "" : metadataFields}${htmlFields(Boolean(work))}${work ? metadataFields : ""}${sourceFields(isRealRemix ? preset : (work || {}), isRealRemix)}${adminPublishOption}<button class="button button-primary form-full" type="submit">${work ? t("Save changes", "保存修改") : t("Send for review", "提交审核")}${icon("arrow")}</button><p class="form-note">${t("Source files and version records are kept. License information is optional.", "保留源文件和版本记录，许可信息不是收录前提。")}</p><div class="form-error" role="alert"></div></form>`,
    "medium",
    "upload",
  );
  activeEditContext = work
    ? {
        workId: work.id,
        originalHtml: initialCode || "",
        originalMeta: {
          title: work.title || "",
          category: work.category || "game",
          description: work.description || "",
          credit: work.credit || "",
          source_url: work.source_url || "",
          license: work.license || "",
        },
      }
    : null;
  if (!work && remixPreset) {
    const titleEl = $(`#upload-form input[name="title"]`);
    const descEl = $(`#upload-form textarea[name="description"]`);
    const creditEl = $(`#upload-form input[name="credit"]`);
    if (titleEl && remixPreset.title) titleEl.value = remixPreset.title;
    if (descEl && remixPreset.description) descEl.value = remixPreset.description;
    if (creditEl && remixPreset.credit) creditEl.value = remixPreset.credit;
  }
  const codeEl = $("#html-code");
  if (codeEl) {
    if (initialCode) codeEl.value = initialCode;
    codeEl.addEventListener("input", updateUploadCodeStats);
    codeEl.addEventListener("keydown", (event) => {
      if (event.key === "Tab") {
        event.preventDefault();
        const start = codeEl.selectionStart;
        const end = codeEl.selectionEnd;
        codeEl.value = codeEl.value.slice(0, start) + "  " + codeEl.value.slice(end);
        codeEl.selectionStart = codeEl.selectionEnd = start + 2;
        updateUploadCodeStats();
      }
    });
  }
  updateUploadCodeStats();
  if (isRealRemix) {
    const detailsEl = $(".source-fields");
    if (detailsEl) detailsEl.setAttribute("open", "");
  }
  const zone = $(".upload-zone");
  zone.addEventListener("dragover", (event) => event.preventDefault());
  zone.addEventListener("drop", (event) => {
    event.preventDefault();
    readUpload(event.dataTransfer.files[0]);
  });
}
async function readUpload(file) {
  if (!file) return;
  if (file.size > 2 * 1024 * 1024)
    return toast(t("Please keep your file under 2 MB.", "文件不能超过 2 MB。"));
  if (!/\.html?$/i.test(file.name))
    return toast(t("Please choose an HTML file.", "请选择 HTML 文件。"));
  const input = $("#html-code"),
    filename = $("#source-filename");
  const html = await file.text();
  if (!input?.isConnected) return;
  input.value = html;
  filename.value = file.name;
  updateUploadCodeStats();
  toast(t("HTML file loaded.", "HTML 文件已读取。"));
}
const WORK_TAGS_MAP = {
  q1k3: ["#WebGL", "#ThreeJS", "#HTML5Game", "#GameDev", "#WebAudio", "#SingleFileHTML"],
  underrun: ["#WebGL", "#Canvas", "#HTML5Game", "#GameDev", "#WebAudio", "#SingleFileHTML"],
  "canvas-tetris": ["#Canvas", "#HTML5Game", "#JavaScript", "#Arcade", "#HTML5", "#SingleFileHTML"],
  saltline: ["#ThreeJS", "#WebGL", "#HTML5Game", "#AIWebApps", "#FPS", "#SingleFileHTML"],
  mosswing: ["#ThreeJS", "#WebGL", "#GenerativeArt", "#AIWebApps", "#Procedural3D", "#SingleFileHTML"],
  "openai-asteroids": ["#Canvas", "#HTML5Game", "#AIWebApps", "#SpaceShooter", "#HTML5", "#SingleFileHTML"],
  "webgl-fluid": ["#WebGL", "#GLSL", "#Canvas", "#FluidSimulation", "#PhysicsEngine", "#SingleFileHTML"],
  "sand-spiel-lite": ["#Canvas", "#PhysicsEngine", "#CellularAutomata", "#Simulation", "#SingleFileHTML"],
  "london-railway": ["#ThreeJS", "#WebGL", "#Simulation", "#3DScene", "#AIWebApps", "#SingleFileHTML"],
  "openai-ocean": ["#ThreeJS", "#WebGL", "#Shader", "#Simulation", "#AIWebApps", "#SingleFileHTML"],
  "openai-solar": ["#ThreeJS", "#WebGL", "#3DAnimation", "#Educational", "#AIWebApps", "#SingleFileHTML"],
  "openai-lights": ["#Canvas", "#WebAudio", "#AudioAPI", "#GenerativeArt", "#AIWebApps", "#SingleFileHTML"],
  "markflow-mindmap": ["#WebTool", "#Productivity", "#SVG", "#Markdown", "#Mindmap", "#SingleFileHTML"],
  "json-regex-lab": ["#WebTool", "#Productivity", "#JSON", "#Regex", "#DevTools", "#SingleFileHTML"],
  "css-gradient-studio": ["#WebTool", "#Productivity", "#CSS", "#DesignTools", "#WCAG", "#SingleFileHTML"],
  "cellular-automata-sandbox": ["#ClaudeArtifacts", "#Canvas", "#CellularAutomata", "#Simulation", "#GenerativeArt", "#SingleFileHTML"],
  "web-audio-synth-studio": ["#WebTool", "#WebAudio", "#AudioAPI", "#Canvas", "#GameDev", "#SingleFileHTML"],
  "svg-path-bezier-editor": ["#WebTool", "#SVG", "#CSS", "#DesignTools", "#Productivity", "#SingleFileHTML"],
  "gravity-particle-constellation": ["#Canvas", "#ParticleSystem", "#GenerativeArt", "#Interactive", "#HTML5", "#SingleFileHTML"],
  "neon-pinball-physics": ["#Canvas", "#PhysicsEngine", "#HTML5Game", "#WebAudio", "#Arcade", "#SingleFileHTML"],
  "dungeon-rogue-13k": ["#Canvas", "#HTML5Game", "#13KBGems", "#WebAudio", "#Roguelike", "#SingleFileHTML"],
  "suika-merge-drop": ["#Canvas", "#PhysicsEngine", "#HTML5Game", "#AIWebApps", "#WebAudio", "#SingleFileHTML"],
  "mermaid-flow-studio": ["#WebTool", "#Productivity", "#SVG", "#Mermaid", "#Diagram", "#SingleFileHTML"],
  "csv-sql-pivot-bench": ["#WebTool", "#Productivity", "#CSV", "#SQL", "#DataAnalysis", "#SingleFileHTML"],
  "jwt-diff-cron-swissknife": ["#WebTool", "#DevTools", "#JWT", "#Diff", "#Cron", "#SingleFileHTML"],
  reap: ["#WebTool", "#DevTools", "#AIWebApps", "#OpenSource", "#ProcessCleaner", "#SingleFileHTML"],
  "micro-transformer-viz": ["#Canvas", "#AIWebApps", "#Transformer", "#MachineLearning", "#DataViz", "#SingleFileHTML"],
  "daily-grid-tactics": ["#Canvas", "#HTML5Game", "#Tactics", "#Roguelike", "#WebAudio", "#SingleFileHTML"],
  "glsl-raymarching-studio": ["#WebGL", "#GLSL", "#Raymarching", "#GenerativeArt", "#WebAudio", "#SingleFileHTML"],
};

function getWorkTechTags(work) {
  if (WORK_TAGS_MAP[work.id]) return WORK_TAGS_MAP[work.id];
  const text = `${work.title} ${work.description || ""} ${work.credit || ""}`.toLowerCase();
  const tags = new Set();
  if (/three(\.js)?|3d|orbit|scene|glsl/.test(text)) {
    tags.add("#ThreeJS");
    tags.add("#WebGL");
  } else if (/webgl|shader|rasterizer/.test(text)) {
    tags.add("#WebGL");
  }
  if (/canvas|2d|pixel|arcade|tetris/.test(text)) {
    tags.add("#Canvas");
  }
  if (/audio|sound|music|synthesizer|beat/.test(text)) {
    tags.add("#WebAudio");
    tags.add("#AudioAPI");
  }
  if (/gpt|openai|claude|ai|gemini|llm|deepseek/.test(text)) {
    tags.add("#AIWebApps");
  }
  if (work.category === "game") {
    tags.add("#HTML5Game");
    tags.add("#GameDev");
  } else if (work.category === "visual") {
    tags.add("#GenerativeArt");
    tags.add("#Canvas");
  } else {
    tags.add("#WebTool");
    tags.add("#Productivity");
  }
  tags.add("#HTML5");
  tags.add("#SingleFileHTML");
  if (!tags.has("#ThreeJS") && !tags.has("#Canvas") && !tags.has("#WebGL")) {
    tags.add("#Canvas");
  }
  return Array.from(tags);
}

function buildShareSnippets(work) {
  const workId = work?.id || location.pathname.match(/^\/work\/([a-z0-9-]+)$/)?.[1] || "";
  const workTitle = work ? title(work) : "OneHTML Creation";
  const canonicalUrl = workId ? `${location.origin}/work/${workId}` : `${location.origin}${location.pathname}`;
  const embedUrl = workId ? `${location.origin}/embed/${workId}` : canonicalUrl;
  const badgeUrl = workId ? `${location.origin}/badge/${workId}.svg` : `${location.origin}/favicon.svg`;
  const iframeEmbed = `<iframe src="${embedUrl}" width="100%" height="520" style="border:0;border-radius:12px;overflow:hidden;" allow="fullscreen; autoplay" loading="lazy" title="${esc(workTitle)} — OneHTML"></iframe>\n<p>Play <a href="${canonicalUrl}">${esc(workTitle)}</a> on <a href="${location.origin}/">OneHTML</a></p>`;
  const markdownBadge = `[![Play ${workTitle} on OneHTML](${badgeUrl})](${canonicalUrl})`;
  return { canonicalUrl, embedUrl, badgeUrl, iframeEmbed, markdownBadge, workTitle };
}

function renderSharePanelHtml(work) {
  const { canonicalUrl, badgeUrl, iframeEmbed, markdownBadge, workTitle } = buildShareSnippets(work);
  return `<div class="share-panel" id="share-panel" hidden>
    <div class="share-panel-head">
      <strong>${t("Share & Embed this creation", "分享与外部嵌入")}</strong>
      <button type="button" class="text-button" data-action="close-share">${icon("close")}</button>
    </div>
    <div class="share-panel-grid">
      <div class="share-row">
        <div class="share-row-label">${t("Canonical Link", "作品直达链接")}</div>
        <div class="share-row-control">
          <input type="text" readonly value="${esc(canonicalUrl)}" id="share-canonical-input" />
          <button type="button" class="button button-outline" data-copy-share="canonical">${icon("copy")}<span>${t("Copy Link", "复制链接")}</span></button>
        </div>
      </div>
      <div class="share-row">
        <div class="share-row-label">${t("Responsive Iframe Embed (with attribution)", "响应式 Iframe 嵌入代码（含归属外链）")}</div>
        <div class="share-row-control">
          <textarea readonly rows="2" id="share-embed-input">${esc(iframeEmbed)}</textarea>
          <button type="button" class="button button-outline" data-copy-share="embed">${icon("code")}<span>${t("Copy Embed", "复制嵌入代码")}</span></button>
        </div>
      </div>
      <div class="share-row">
        <div class="share-row-label-bar">
          <span class="share-row-label">${t("Live SVG Badge (GitHub / README)", "实时动态 SVG 徽章 (GitHub / 文档)")}</span>
          <a class="share-badge-preview-wrap" href="${esc(badgeUrl)}" target="_blank" rel="noopener" title="${t("Open live SVG badge", "打开动态 SVG 徽章")}">
            <img class="share-badge-preview" src="${esc(badgeUrl)}" alt="${esc(`OneHTML live badge for ${workTitle}`)}" loading="lazy" />
          </a>
        </div>
        <div class="share-row-control">
          <input type="text" readonly value="${esc(markdownBadge)}" id="share-markdown-input" />
          <button type="button" class="button button-outline" data-copy-share="markdown">${icon("copy")}<span>${t("Copy Markdown", "复制 Markdown")}</span></button>
        </div>
      </div>
    </div>
  </div>`;
}

function toggleSharePanel(work, containerEl) {
  const host = containerEl || $("#modal-content") || $("#work-showcase") || document.body;
  let panel = host.querySelector("#share-panel");
  if (!panel) {
    const actionsRow = host.querySelector(".player-actions");
    if (actionsRow) {
      actionsRow.insertAdjacentHTML("afterend", renderSharePanelHtml(work));
      panel = host.querySelector("#share-panel");
    }
  }
  if (!panel) return;
  const nextHidden = !panel.hidden;
  panel.hidden = nextHidden;
}

async function openWork(workId, { fromPopState = false } = {}) {
  const work = state.works.find((item) => item.id === workId);
  if (!work) return;
  const targetUrl = `/work/${work.id}`;
  if (!state.previousPath) {
    if (!location.pathname.startsWith("/work/")) {
      state.previousPath = location.pathname + location.search;
    } else if (state.topic) {
      state.previousPath = `/topics/${state.topic}`;
    } else if (state.view === "leaderboard") {
      state.previousPath = "/leaderboard";
    } else {
      state.previousPath = getCategoryPath(work.category);
    }
  }
  state.work = work;
  if (!fromPopState) {
    try {
      if (location.pathname === targetUrl && !location.hash) {
        history.replaceState(null, "", targetUrl);
      } else if (location.hash.startsWith("#work/")) {
        history.replaceState(null, "", targetUrl);
      } else {
        history.pushState(null, "", targetUrl);
      }
    } catch {}
  }
  document.title = computeDocumentTitle();
  updateWorkShowcaseDom(work);
  const tags = getWorkTechTags(work);
  const relatedHtml = renderRelatedWorksHtml(work);
  const { controls, highlights } = getClientWorkBilingualDetails(work);
  const sizeKb = formatKb(work.content_bytes);
  const playsCount = Number(work.plays) || 0;
  openModal(
    `<div class="player-header"><div class="player-heat" title="${t("Visitors in last 24h / Total visitors", "过去 24 小时访问量 / 总访问量")}">${visitHeatMarkup()}</div><div class="player-heading"><span class="player-badge">${artwork(work)}</span><div><h2>${esc(title(work))}</h2><p><button type="button" class="author-inline-filter" data-author="${esc(work.credit)}" title="${t("Filter by creator", "点击查看该创作者全部作品")}">${esc(work.credit)}</button> · ${categoryName(work.category)} · ${esc(sizeKb)} · ▶ <span data-work-plays="${esc(work.id)}">${playsCount}</span> ${t("plays", "次试玩")}${work.original ? " · " + t("Original demo", "本站原创示例") : ""}</p></div></div>${closeButton()}</div><div class="player-stage" id="player-stage" data-work-id="${esc(work.id)}"><div class="launch-overlay"><span class="button button-outline">${t("Loading sandbox…", "正在启动隔离沙箱…")}</span></div></div><div class="player-actions player-actions-grouped"><div class="player-actions-row is-primary">${button(t("Fullscreen", "全屏"), "fullscreen", "button-outline", "fullscreen")}<button class="button button-outline" type="button" data-action="prev-work" title="${t("Previous creation (Shift+←)", "上一个作品 (Shift+←)")}">← <span>${t("Prev", "上一个")}</span></button><button class="button button-outline" type="button" data-action="next-work" title="${t("Next creation (Shift+→)", "下一个作品 (Shift+→)")}"><span>${t("Next", "下一个")}</span> →</button><button class="button button-outline ${work.liked ? "active" : ""}" data-like="${work.id}" aria-pressed="${Boolean(work.liked)}">${icon("heart")}<span>${work.likes}</span></button><button class="button button-outline ${work.saved ? "active" : ""}" data-save="${work.id}" aria-pressed="${Boolean(work.saved)}">${icon("bookmark")}<span>${work.saved ? t("Saved", "已收藏") : t("Save", "收藏")}</span></button><button class="button button-outline" data-action="reload-player" title="${t("Reload sandbox (R)", "重载沙箱 (R)")}">${icon("reload")}<span>${t("Reload", "重载")}</span></button><button class="button button-outline" data-action="random-work" title="${t("Play a random creation", "随机切换下一个作品")}"><span>🎲 ${t("Random", "随机试玩")}</span></button>${button(t("Share", "分享"), "share", "button-outline", "share")}<button id="stop-player" class="button button-outline" data-action="stop-player" hidden>${t("End play", "结束试玩")}</button><span id="player-status" class="player-status" role="status"></span></div><div class="player-actions-row is-secondary"><a class="button button-outline" href="/preview?work=${encodeURIComponent(work.id)}" data-open-preview="${work.id}">${icon("code")}${t("Open in Preview", "在预览台打开调试")}</a><a class="button button-outline" href="/api/works/${esc(work.id)}/download" download="${esc(work.id)}.html" data-download-work="${esc(work.id)}">${t("⬇ Download .html", "⬇ 下载 .html")}</a><button class="button button-outline" type="button" data-copy-prompt="${esc(work.id)}">${t("✨ Copy AI Prompt", "✨ 复制 AI 提示词")}</button>${canEditWork(work) ? `<button class="button button-outline" data-version-upload="${work.id}">${icon("code")}${t("Edit code", "修改代码")}</button>` : ""}<button class="button button-outline" data-versions="${work.id}">${t("Version history", "版本历史")}</button><button class="button button-soft" data-sponsor-work="${work.id}">✳ ${t("Request a spotlight", "留言申请置顶")}</button><button class="report-button" data-action="report">${t("Report an issue", "举报问题")}</button></div></div>${renderSharePanelHtml(work)}<div class="detail-columns"><div><p class="detail-description">${esc(description(work))}</p><div class="work-highlights-section modal-highlights"><h4>${t("Key Highlights", "核心亮点")}</h4><ul class="work-highlights-list">${highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul></div><div class="work-tech-tags" style="margin-bottom:16px;">${Array.from(new Set([...tags, ...(Array.isArray(work.tags_en) ? work.tags_en : []), ...(state.lang === "zh" && Array.isArray(work.tags_zh) ? work.tags_zh : [])])).map((tg) => `<button type="button" class="tech-tag" data-tag-search="${esc(tg.replace(/^#/, ""))}">${esc(tg)}</button>`).join(" ")}</div><div class="detail-label">${t("A little conversation", "聊聊这个作品")}</div>${state.user ? `<form id="comment-form" class="comment-form"><textarea name="body" maxlength="2000" placeholder="${t("What do you think?", "你觉得怎么样？")}" aria-label="${t("Your comment", "你的评论")}" required></textarea><button class="button button-dark" type="submit">${t("Post", "发送")}</button></form>` : `<p class="modal-copy"><button class="text-button" data-action="login">${t("Sign in to join the conversation →", "登录，加入讨论 →")}</button></p>`}<div id="comments"><p class="no-comments">${t("Loading comments…", "正在加载评论…")}</p></div></div><aside class="detail-meta"><dl><div><dt>${t("Created by", "创作者")}</dt><dd><button type="button" class="author-inline-filter" data-author="${esc(work.credit)}">${esc(work.credit)}</button></dd></div><div><dt>${t("File Size", "文件体积")}</dt><dd>${esc(sizeKb)}</dd></div><div><dt>${t("Controls", "交互控制")}</dt><dd>${esc(controls)}</dd></div><div><dt>${t("Community Proof", "社区热度")}</dt><dd>▶ <strong data-work-plays="${esc(work.id)}">${playsCount}</strong> ${t("plays", "次试玩")} · ♥ <strong>${work.likes || 0}</strong></dd></div><div><dt>${t("License", "作品许可")}</dt><dd>${esc(work.license || t("Not specified", "未填写"))}</dd></div>${work.id === "reap" ? `<div><dt>${t("Official Website", "官方网站")}</dt><dd><a href="https://reap.onehtmlapp.com/" target="_blank" rel="noopener">https://reap.onehtmlapp.com/ ↗</a></dd></div>` : ""}<div><dt>${t("Source", "作品来源")}</dt><dd>${work.source_url ? `<a href="${esc(work.source_url)}" target="_blank" rel="noopener noreferrer">${t("Visit original source ↗", "查看原始来源 ↗")}</a>` : work.original ? t("OneHTML original example", "OneHTML 本站原创示例") : t("Submitted by creator", "创作者投稿")}</dd></div><div><dt>${t("Format", "作品格式")}</dt><dd>${t("One HTML · Runs in your browser", "单个 HTML · 浏览器运行")}</dd></div></dl><div class="detail-promote-box"><button class="button button-outline form-full" data-sponsor-work="${esc(work.id)}">✳ ${t("Request a 7-day spotlight. This page does not charge.", "申请 7 天置顶。这个页面不收款。")}</button></div></aside></div>${relatedHtml}`,
    "wide",
    "work",
  );
  $("#modal-content [data-like]").setAttribute(
    "aria-label",
    `${t("Like", "点赞")} ${title(work)}`,
  );

  const modalStage = $("#modal-content #player-stage") || $("#player-stage");
  if (state.sandboxOrigin && modalStage) {
    launch(modalStage, work, { countPlay: true }).catch(() => {});
  } else if (modalStage) {
    modalStage.innerHTML = `${artwork(work)}<div class="launch-overlay">${button(t("Let’s play", "开始体验"), "launch", "button-primary", "play")}</div>`;
  }
  await renderComments(work.id);
}
async function renderComments(workId) {
  const { comments } = await api(`/works/${workId}/comments`);
  const html = comments.length
    ? comments
        .map(
          (comment) =>
            `<article class="comment-item"><div class="comment-author"><span class="avatar">${esc(comment.display_name[0].toUpperCase())}</span>${esc(comment.display_name)}<time>${new Date(comment.created_at).toLocaleDateString(state.lang === "zh" ? "zh-CN" : "en-US")}</time></div><p>${esc(comment.body)}</p>${state.user && (state.user.id === comment.user_id || state.user.role === "admin") ? `<button data-delete-comment="${comment.id}">${t("Remove comment", "删除评论")}</button>` : ""}</article>`,
        )
        .join("")
    : `<p class="no-comments">${t("Be the first to leave a little thought.", "还没有评论，来留下第一条想法吧。")}</p>`;
  if (state.work?.id === workId && $("#comments")) {
    $("#comments").innerHTML = html;
  }
  if ($("#work-showcase")?.dataset.workId === workId && $("#showcase-comments")) {
    $("#showcase-comments").innerHTML = html;
  }
}
async function launch(targetStage = null, targetWork = null, { countPlay = true } = {}) {
  const stage =
    targetStage ||
    $("#modal-content #player-stage") ||
    $("#showcase-player-stage") ||
    $("#player-stage");
  if (!stage) return;
  const isShowcaseStage = stage.id === "showcase-player-stage";
  const workId = targetWork?.id || stage.dataset.workId || state.work?.id;
  const work =
    targetWork ||
    state.works.find((item) => item.id === workId) ||
    state.work || {
      id: workId,
      title: $("#work-showcase .work-title")?.textContent || workId,
      cover: "custom",
    };
  if (!work || !work.id) return;
  if (!state.sandboxOrigin)
    return toast(
      t("The isolated player is not configured yet.", "隔离播放器尚未配置。"),
    );
  if (activePlayer?.phase === "loading" && activePlayerStage === stage) return false;
  releasePlayer();
  activePlayerStage = stage;
  recordRecentPlay(work.id);
  renderRecentPlaysStrip();

  const stateWork = state.works.find((item) => item.id === work.id);
  if (countPlay) {
    const prevPlays = Number(stateWork?.plays ?? work.plays ?? 0);
    const nextPlays = prevPlays + 1;
    if (stateWork) stateWork.plays = nextPlays;
    work.plays = nextPlays;
    syncShowcaseActionButtons(stateWork || work);
  }

  let initialTicketConsumed = false;
  const player = createPlayer({
    container: stage,
    title: title(work),
    playOrigin: state.sandboxOrigin,
    requestTicket: async (signal) => {
      const shouldCount = countPlay && !initialTicketConsumed;
      initialTicketConsumed = true;
      const endpoint = shouldCount
        ? `/works/${work.id}/play`
        : `/works/${work.id}/play?count=0`;
      const res = await api(endpoint, { method: "POST", signal });
      if (typeof res.plays === "number") {
        if (stateWork) stateWork.plays = res.plays;
        work.plays = res.plays;
        syncShowcaseActionButtons(stateWork || work);
      }
      return res;
    },
    onState: (phase) => {
      if (activePlayer !== player) return;
      if (["idle", "error"].includes(phase)) {
        if (isShowcaseStage) {
          stage.innerHTML = `${artwork(work)}<div class="launch-overlay"><button class="button button-primary" data-launch="${esc(work.id)}">${icon("play")}<span>${phase === "error" ? t("Try again", "重新加载") : `${t("Play", "开始体验")} ${esc(title(work))}`}</span></button><a class="button button-outline" href="/preview?work=${encodeURIComponent(work.id)}" data-open-preview="${esc(work.id)}">${t("Open in Preview", "在预览台打开调试")}</a><small>${t("Click to start · Runs inside isolated sandbox", "点击即玩 · 独立沙盒安全运行")}</small></div>`;
        } else {
          stage.innerHTML = `${artwork(work)}<div class="launch-overlay">${button(phase === "error" ? t("Try again", "重新加载") : t("Let’s play", "开始体验"), "launch", "button-primary", "play")}</div>`;
        }
      }
      if (phase === "loading")
        stage.innerHTML = `<div class="launch-overlay"><span class="button button-outline">${t("Loading…", "正在加载…")}</span></div>`;
      const end = isShowcaseStage ? $("#showcase-stop-player") : $("#stop-player");
      if (end) end.hidden = phase === "idle";
      const status = isShowcaseStage ? $("#showcase-player-status") : $("#player-status");
      if (status)
        status.textContent =
          phase === "loading"
            ? t("Opening the player…", "正在打开试玩…")
            : phase === "error"
              ? t("Could not load. Please retry.", "加载未完成，请重试。")
              : "";
    },
    onError: (error) => toast(error.message),
  });
  activePlayer = player;
  return player.start();
}
async function interact(workId, operation) {
  if (operation !== "like" && operation !== "save" && !requireUser()) return;
  const work = state.works.find((item) => item.id === workId);
  if (!work) return;
  const property = operation === "like" ? "liked" : "saved";
  const nextActive = !work[property];
  const prevActive = Boolean(work[property]);
  const prevLikes = Number(work.likes) || 0;
  work[property] = nextActive;
  if (operation === "like") {
    work.likes = Math.max(0, prevLikes + (nextActive ? 1 : -1));
    if (!state.user) writeGuestLike(workId, nextActive);
  }
  if (operation === "save" && !state.user) {
    writeGuestSave(workId, nextActive);
  }
  syncShowcaseActionButtons(work);
  document
    .querySelectorAll(`[data-${operation}="${workId}"]`)
    .forEach((element) => {
      element.setAttribute("aria-pressed", String(nextActive));
      element.classList.toggle("active", nextActive);
      const label = element.querySelector("span");
      if (label)
        label.textContent =
          operation === "like"
            ? work.likes
            : nextActive
              ? t("Saved", "已收藏")
              : t("Save", "收藏");
    });
  if (operation === "save" && !state.user) {
    render();
    syncShowcaseActionButtons(work);
    toast(
      nextActive
        ? t(
            "Saved locally in this browser. Sign in anytime to sync.",
            "已收藏到本机浏览器，登录可跨设备同步。",
          )
        : t("Removed from your local collection.", "已从本机收藏中移除。"),
    );
    return;
  }
  try {
    const result = await api(`/works/${workId}/${operation}`, {
      method: "POST",
      body: { active: nextActive },
    });
    work[property] = result.active;
    work.likes = result.likes;
    if (operation === "like" && !state.user) {
      writeGuestLike(workId, result.active);
    }
    render();
    syncShowcaseActionButtons(work);
    document
      .querySelectorAll(`[data-${operation}="${workId}"]`)
      .forEach((element) => {
        element.setAttribute("aria-pressed", result.active);
        element.classList.toggle("active", result.active);
        const label = element.querySelector("span");
        if (label)
          label.textContent =
            operation === "like"
              ? result.likes
              : result.active
                ? t("Saved", "已收藏")
                : t("Save", "收藏");
      });
    if (operation === "save")
      toast(
        result.active
          ? t("Added to your collection.", "已加入收藏。")
          : t("Removed from your collection.", "已取消收藏。"),
      );
  } catch (err) {
    work[property] = prevActive;
    work.likes = prevLikes;
    if (operation === "like" && !state.user) {
      writeGuestLike(workId, prevActive);
    }
    syncShowcaseActionButtons(work);
    render();
    throw err;
  }
}

function openContact() {
  modalForm(
    t("Get in touch.", "联系我们。"),
    t(
      "Have an idea, partnership inquiry, or need help? We’d love to hear from you.",
      "有想法、商务合作或需要帮助？欢迎随时联系我们。",
    ),
    `<div class="modal-copy"><p>${t(
      "You can reach our team directly via email. Whether it's a product suggestion, creator feature, or business collaboration, we’re happy to connect.",
      "你可以直接通过电子邮件与我们取得联系。无论是功能建议、创作者入驻还是商业合作，我们都乐意沟通。",
    )}</p><div class="contact-card"><div class="contact-card-label">${t(
      "Official Contact Email",
      "官方联络邮箱",
    )}</div><div class="contact-email-row"><code class="contact-email-text" id="contact-email-value">www.lukasfemale@gmail.com</code><button type="button" class="contact-copy-btn" id="contact-copy-btn" aria-label="${t(
      "Copy email address",
      "复制邮箱地址",
    )}">${icon("copy")}<span>${t("Copy", "复制")}</span></button></div><a class="button button-primary form-full contact-action" href="mailto:www.lukasfemale@gmail.com?subject=OneHTML%20Inquiry" target="_blank" rel="noopener noreferrer">${icon(
      "mail",
    )}<span>${t("Open Email Client", "打开邮件客户端发送")}</span>${icon("arrow")}</a></div><div class="notice" style="margin-top:14px;margin-bottom:0;">${t(
      "We typically respond within 24 to 48 hours on business days.",
      "我们通常在 24–48 小时内回复邮件。",
    )}</div></div>`,
    "",
    "contact",
  );
  const copyBtn = $("#contact-copy-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const email = "www.lukasfemale@gmail.com";
      try {
        await navigator.clipboard.writeText(email);
        toast(t("Email address copied to clipboard.", "邮箱地址已复制到剪贴板。"));
      } catch {
        toast(email);
      }
    });
  }
}

function openInfo(guidelines = false) {
  modalForm(
    guidelines
      ? t("A small submission guide.", "投稿前，先看这里。")
      : t("A little more play.", "给互联网，多一点趣味。"),
    t(
      "OneHTML is a home for small, delightful creations.",
      "OneHTML 是一个收集小小创造的地方。",
    ),
    `<div class="modal-copy">${guidelines ? `<h3>${t("One file is enough.", "一个文件，就能收录。")}</h3><p>${t("Upload a single HTML file up to 2 MB, or paste the code. Games, interactive experiments, and small tools are welcome.", "上传不超过 2 MB 的单个 HTML 文件，或直接粘贴代码。欢迎小游戏、交互实验和实用工具。")}</p><h3>${t("Source details are optional.", "来源信息可以稍后补。")}</h3><p>${t("Source URL, original creator, revision, and license are optional. Keep original and adapted versions separate and describe changes when available.", "来源链接、原作者、版本号和许可信息均可留空。有适配修改时，可以另存新版本并补充说明。")}</p><h3>${t("Keep each version.", "每个版本，都留一份。")}</h3><p>${t("Files are archived with a content hash. New versions are reviewed separately while the published version stays available. Repeated submissions of the same HTML within 24 hours are detected.", "源文件会按内容哈希存档。更新版本单独审核，原已发布版本继续可用；24 小时内重复提交相同 HTML 会被识别。")}</p><h3>${t("Run it in the isolated player.", "在隔离播放器里运行。")}</h3><p>${t("Use inline scripts, styles, and embedded assets. Network calls, external dependencies, camera, and microphone are unavailable. Do not include credentials, private data, or phishing content.", "请使用内联脚本、样式和嵌入素材。播放器不开放网络请求、外部依赖、摄像头和麦克风；不要放入密钥、私人信息或钓鱼内容。")}</p>` : `<p>${t("A rain-soaked harbor. A miniature London. An ocean made of code. Explore games and experiments collected from their creators.", "一个雨夜港口，一座迷你伦敦，一片由代码生成的海。我们收录真实创作者发布的游戏与交互实验，点开就能体验。")}</p><p>${t("Discover, play, leave a thought, and save the ones you love. If you’ve made something delightful, there’s room for it here.", "你可以发现、试玩、讨论和收藏。如果你也创造了有趣的东西，这里欢迎你。")}</p><div class="notice">${t("Creator credits and source links identify each collected work. Official OpenAI examples and community projects are labeled individually. Original files and adaptation notes are available in version history. Likes and comments come from actual users.", "每件作品均标注创作者和来源，区分 OpenAI 官方示例与社区作品。版本历史保留原文件和适配说明，点赞与评论来自真实用户操作。")}</div><p>${t("Your account stores your submissions, votes, favorites, and comments. Sponsorship applications also store the contact email you provide. HTML code is delivered to visitors’ browsers and cannot be kept secret.", "账号会保存投稿、点赞、收藏与评论。赞助申请还会保存你填写的联系邮箱。HTML 会发送到访客浏览器，无法保密其中的代码。")}</p>`}</div>${button(t("Share a creation", "分享我的作品"), "upload", "button-primary", "plus")}`,
    "medium",
    "info",
  );
}
function openSponsor(preferredWorkId = "") {
  const owned = state.user
    ? state.works.filter((work) => work.author_id === state.user.id)
    : [];
  const isGuestOrAdmin = !state.user || state.user.role === "admin";
  const eligible = isGuestOrAdmin
    ? [
        ...owned,
        ...state.works.filter((work) => !owned.some((o) => o.id === work.id)),
      ]
    : owned.length
      ? owned
      : state.works;
  const preferredWork = preferredWorkId
    ? state.works.find((work) => work.id === preferredWorkId)
    : null;
  const selectedId =
    preferredWork && eligible.some((w) => w.id === preferredWork.id)
      ? preferredWork.id
      : eligible[0]?.id || "";
  const defaultMode = state.user && !owned.length ? "pro" : "sponsor";
  const guestNotice = !state.user
    ? `<div class="notice">${t(
        "No account needed. Leave an email and we reply. This form does not take payment.",
        "不用登录。留下邮箱，我们回复。这张表不收款。",
      )}</div>`
    : `<div class="notice">${t(
        "Request a 7-day spotlight or a Pro note. We confirm by email. Nothing is charged here.",
        "可以申请 7 天置顶，或登记 Pro 意向。邮件确认。这里不扣款。",
      )}</div>`;
  modalForm(
    t("Request a spotlight.", "申请置顶。"),
    t("Email us. A person confirms. No checkout on this page.", "留下邮箱。人工确认。这个页面没有支付。"),
    `${guestNotice}${eligible.length ? `<form id="sponsor-form">${field(t("Request Type", "申请类型"), `<select name="mode"><option value="sponsor"${defaultMode === "sponsor" ? " selected" : ""}>${t("7-day homepage spotlight (request only, no charge)", "7 天首页置顶（只登记，不收款）")}</option><option value="pro"${defaultMode === "pro" ? " selected" : ""}>${t("Pro Early-Bird Waitlist (Watermark-free Embed & Custom Domain)", "Pro 早鸟预订（无水印 iframe 嵌入 & 自定义域名）")}</option></select>`)}${field(t("Target creation (or reference work)", "关联作品（外部作品或 Pro 可选代表作）"), `<select name="work_id">${eligible.map((work) => `<option value="${work.id}"${work.id === selectedId ? " selected" : ""}>${esc(title(work))}</option>`).join("")}</select>`)}<div class="form-grid">${field(t("Contact email", "联系邮箱"), '<input type="email" name="email" maxlength="254" required>')}${field(t("Reference amount in USD (not charged, used only to order requests)", "参考金额（美元，不扣款，只用来排申请顺序）"), '<input type="number" name="amount" min="5" max="10000" step="0.01" value="5" required>')}</div>${field(t("Note / External URL / Pro Requirements", "补充说明 / 外部作品链接 / Pro 需求"), `<textarea name="note" maxlength="950" placeholder="${t("e.g., Launch Week Free Claim, external demo link, or Pro custom domain request…", "例如：申请首发月免费置顶、贴出外部单文件链接，或注明 Pro 自定义域名需求…")}"></textarea>`) }<button class="button button-primary form-full" type="submit">${t("Send request", "提交申请")}${icon("arrow")}</button><div class="form-error" role="alert"></div></form>` : `<p class="modal-copy">${t("No works available right now. Visit /launch to submit your request.", "暂无可选作品，请访问 /launch 页面直接登记。")}</p>`}<p class="form-note">${t("Sponsored placements are labeled and separated from organic likes. Visit /launch for full details.", "赞助展示明确标注且与自然点赞分开；完整活动页见 /launch。")}</p>`,
    "",
    "sponsor",
  );
}
async function openSubmissions() {
  if (!requireUser()) return;
  await refreshSpaceData();
  const works = state.submissions;
  const sponsors = state.sponsorRequests;
  modalForm(
    t("Your creations & spotlights.", "你的投稿与展示位申请。"),
    t(
      "Review status and feedback for your submissions and spotlight requests.",
      "查看投稿审核状态、反馈与赞助展示申请进度。",
    ),
    `${works.length ? works.map((work) => `<article class="submission-item"><h3>${esc(work.title)}</h3><span class="status-badge status-${work.status}">${statusName(work.status)}</span>${work.pending_versions ? `<p>${t("Versions awaiting review", "待审核版本")}：${work.pending_versions}</p>` : ""}${work.review_note ? `<p>${esc(work.review_note)}</p>` : ""}<p>${new Date(work.created_at).toLocaleDateString()}</p><div class="review-buttons"><button class="button button-outline" data-open-preview="${work.id}">${icon("code")}${t("Edit in Preview", "在预览台编辑")}</button><button class="button button-outline" data-versions="${work.id}">${t("Version history", "版本历史")}</button><button class="button button-primary" data-version-upload="${work.id}">${icon("code")}${t("Edit code", "修改代码")}</button></div></article>`).join("") : `<p class="modal-copy">${t("Your first little creation could go right here.", "你的第一个小作品，就从这里开始。")}</p>`}${sponsors.length ? `<h3 style="margin:20px 0 10px;font-size:15px;">${t("Spotlight requests", "赞助申请进度")}</h3>${sponsors.map((req) => `<article class="submission-item"><h3>${esc(req.work_title)}</h3><span class="status-badge status-${req.status}">${statusName(req.status)}</span><p>${(req.amount_cents / 100).toFixed(2)} / 7 ${t("days", "天")} · ${esc(req.email)}</p>${req.note ? `<p>${esc(req.note)}</p>` : ""}<p>${new Date(req.created_at).toLocaleString()}</p></article>`).join("")}` : ""}<div class="modal-footer-actions">${button(t("Submit another creation", "投稿作品"), "upload", "button-primary", "plus")}</div>`,
    "medium",
    "submissions",
  );
}
async function openVersions(workId) {
  const epoch = modalEpoch;
  const data = await api(`/works/${workId}/versions`);
  if (epoch !== modalEpoch) return;
  const cards = data.versions
    .map(
      (version) =>
        `<article class="submission-item"><h3>${version.variant === "adapted" ? t("Adapted version", "适配版") : t("Original version", "原版")} ${version.id === data.current_version_id ? `<span class="status-badge">${t("Current", "当前版本")}</span>` : ""} <span class="status-badge status-${version.status}">${statusName(version.status)}</span></h3><p>${new Date(version.created_at).toLocaleString()} · ${(version.content_bytes / 1024).toFixed(1)} KB</p><p>SHA-256：<code>${esc(version.sha256)}</code></p>${version.source_revision ? `<p>${t("Source version", "来源版本")}：${esc(version.source_revision)}</p>` : ""}${version.source_url ? `<p><a href="${esc(version.source_url)}" target="_blank" rel="noopener noreferrer">${esc(version.source_url)}</a></p>` : ""}${version.source_note ? `<p>${esc(version.source_note)}</p>` : ""}${version.adaptation_note ? `<p>${t("Adaptation notes", "适配说明")}：${esc(version.adaptation_note)}</p>` : ""}${version.review_note ? `<p>${t("Review feedback", "审核反馈")}：${esc(version.review_note)}</p>` : ""}<button class="button button-outline" data-version-source="${version.id}" data-work-id="${workId}">${t("View source / download", "查看源码 / 下载")}</button></article>`,
    )
    .join("");
  const isPublished = data.status === "published" && state.works.some((w) => w.id === workId);
  modalForm(
    t("Version history", "版本历史"),
    esc(data.title),
    `${cards}<div class="modal-footer-actions">${data.can_submit ? `<button class="button button-primary" data-version-upload="${workId}">${icon("code")}${t("Edit code / New version", "修改代码 / 提交新版本")}</button>` : ""}<button class="button button-outline" data-open-preview="${workId}">${icon("code")}${t("Open in Preview", "在预览台打开")}</button>${isPublished ? `<a class="button button-outline" href="/work/${esc(workId)}" data-work="${esc(workId)}">${t("Back to creation", "返回作品页")}</a>` : ""}</div>`,
    "medium",
    "versions",
  );
}
async function openVersionUpload(workId, initialCodeOverride = null) {
  if (!requireUser()) return;
  const epoch = modalEpoch,
    data = await api(`/works/${workId}/versions`);
  if (epoch !== modalEpoch) return;
  if (!data.can_submit)
    return toast(
      t(
        "Only the creator or an administrator can update this work.",
        "仅投稿者或管理员可以更新作品。",
      ),
    );
  const current =
    data.versions.find((version) => version.id === data.current_version_id) ||
    data.versions.find((version) => version.status === "published") ||
    data.versions[0] ||
    {};
  let existingHtml = typeof initialCodeOverride === "string" ? initialCodeOverride : "";
  if (initialCodeOverride === null && current.id) {
    try {
      const srcRes = await api(`/works/${workId}/versions/${current.id}/source`);
      if (epoch !== modalEpoch) return;
      existingHtml = srcRes.html || "";
    } catch {}
  }
  const existingWork = state.works.find((w) => w.id === workId) || state.submissions.find((w) => w.id === workId) || {};
  openUpload(
    {
      id: workId,
      author_id: data.author_id || existingWork.author_id || null,
      title: data.title || existingWork.title || "",
      description: data.description || existingWork.description || "",
      category: data.category || existingWork.category || "game",
      credit: data.credit || existingWork.credit || "",
      source_url: current.source_url ?? data.source_url ?? existingWork.source_url ?? "",
      license: current.license ?? data.license ?? existingWork.license ?? "",
      source_revision: current.source_revision || "",
      variant: current.variant || "original",
      source_note: current.source_note || "",
      adaptation_note: current.adaptation_note || "",
    },
    existingHtml,
  );
}
async function openVersionSource(workId, versionId) {
  const epoch = modalEpoch,
    data = await api(`/works/${workId}/versions/${versionId}/source`);
  if (epoch !== modalEpoch) return;
  modalForm(
    t("Archived HTML", "存档源码"),
    esc(data.filename),
    `<pre class="admin-code">${esc(data.html)}</pre><p class="modal-copy">SHA-256：${esc(data.sha256)}</p>${button(t("Download HTML", "下载 HTML"), "download-source", "button-primary")} <button class="button button-outline" data-versions="${workId}">${t("Back to versions", "返回版本历史")}</button>`,
    "medium",
    "source",
  );
  state.sourceData = data;
}
async function openAdmin() {
  const epoch = modalEpoch;
  const queue = await api("/admin/queue");
  if (epoch !== modalEpoch) return;
  queue.works = queue.works.map((work) => ({
    ...work,
    status: work.review_status || work.status,
    review_note: work.version_review_note ?? work.review_note,
  }));
  state.queue = queue;
  const tabs = [
    ["works", t("Creations", "作品审核")],
    ["reports", t("Reports", "举报处理")],
    ["sponsors", t("Sponsorships", "赞助申请")],
  ];
  let items;
  if (state.adminTab === "works")
    items = queue.works
      .map(
        (work) =>
          `<article class="review-item"><h3>${esc(work.title)} <span class="status-badge status-${work.status}">${statusName(work.status)}</span></h3><p>${esc(work.description)}</p><p>${esc(work.credit)}${work.license ? " · " + esc(work.license) : ""}</p>${work.sha256 ? `<p>SHA-256：${esc(work.sha256.slice(0, 16))}… · ${work.variant === "adapted" ? t("Adapted", "适配版") : t("Original", "原版")}${work.source_revision ? " · " + esc(work.source_revision) : ""}</p>` : ""}${work.adaptation_note ? `<p>${esc(work.adaptation_note)}</p>` : ""}${work.source_url ? `<p><a href="${esc(work.source_url)}" target="_blank" rel="noopener noreferrer">${esc(work.source_url)}</a></p>` : ""}<input class="review-note" data-note="${work.id}:${work.review_version_id || ""}" value="${esc(work.review_note)}" placeholder="${t("Review feedback (optional)", "审核反馈（可选）")}" maxlength="500"><div class="review-buttons"><button class="button button-outline" data-preview="${work.id}" data-version-id="${work.review_version_id || ""}">${t("Preview & code", "预览与代码")}</button><button class="button button-outline" data-version-upload="${work.id}">${icon("code")}${t("Edit code", "修改代码")}</button>${work.status !== "published" ? `<button class="button button-primary" data-review="${work.id}" data-version-id="${work.review_version_id || ""}" data-status="published">${t("Approve", "通过审核")}</button>` : ""}<button class="button button-outline" data-review="${work.id}" data-version-id="${work.review_version_id || ""}" data-status="rejected">${t(work.status === "published" ? "Unpublish" : "Decline", work.status === "published" ? "下架作品" : "拒绝投稿")}</button></div></article>`,
      )
      .join("");
  else if (state.adminTab === "reports")
    items = queue.reports
      .map(
        (report) =>
          `<article class="review-item"><h3>${esc(report.title)}</h3><p>${esc(report.reason)}</p><button class="button button-outline" data-resolve="${report.id}">${t("Mark resolved", "标记已处理")}</button></article>`,
      )
      .join("");
  else
    items = queue.sponsors
      .map((request) => {
        const isPro = String(request.note || "").startsWith("[PRO-RESERVE]");
        const isGuest = String(request.note || "").startsWith("[GUEST-CLAIM]");
        const kindBadge = isPro
          ? `<span class="status-badge">Pro Early-Bird</span>`
          : isGuest
            ? `<span class="status-badge">Guest Claim</span>`
            : "";
        const actions = isPro
          ? request.status === "pending"
            ? `<div class="review-buttons"><button class="button button-outline" data-sponsor-status="${request.id}" data-status="declined">${t("Mark handled (no spotlight)", "标记已登记（不触发置顶）")}</button></div>`
            : ""
          : request.status === "pending"
            ? `<div class="review-buttons"><button class="button button-primary" data-sponsor-status="${request.id}" data-status="contacted">${t("Approve spotlight", "通过并置顶展示")}</button><button class="button button-outline" data-sponsor-status="${request.id}" data-status="declined">${t("Decline", "不接受")}</button></div>`
            : request.status === "contacted"
              ? `<div class="review-buttons"><button class="button button-outline" data-sponsor-status="${request.id}" data-status="declined">${t("End spotlight", "结束展示")}</button></div>`
              : `<div class="review-buttons"><button class="button button-outline" data-sponsor-status="${request.id}" data-status="contacted">${t("Restore spotlight", "恢复展示")}</button></div>`;
        return `<article class="review-item"><h3>${esc(request.title)} <span class="status-badge status-${request.status}">${statusName(request.status)}</span> ${kindBadge}</h3><p>${esc(request.email)} · ${(request.amount_cents / 100).toFixed(2)} / 7 ${t("days", "天")}</p><p>${esc(request.note)}</p>${actions}</article>`;
      })
      .join("");
  modalForm(
    t("The review desk.", "审核工作台。"),
    t(
      "Review submissions, handle reports, and manage spotlight requests.",
      "审核作品、处理举报、管理赞助申请。",
    ),
    `<div class="admin-tabs">${tabs.map(([value, label]) => `<button data-admin-tab="${value}" class="${state.adminTab === value ? "active" : ""}">${label} (${queue[value].length})</button>`).join("")}</div>${items || `<p class="modal-copy">${t("All caught up.", "暂时没有待处理内容。")}</p>`}`,
    "medium",
    "admin",
  );
}

async function navigateAdjacentWork(delta = 1) {
  const currentId =
    state.work?.id ||
    $("#work-showcase")?.dataset.workId ||
    location.pathname.match(/^\/work\/([a-z0-9-]+)$/)?.[1];
  if (!currentId) return;
  const target = getAdjacentWork(currentId, delta);
  if (!target || target.id === currentId) return;
  await openWork(target.id);
}

document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented) return;
  if (event.key === "Escape" && event.target?.id === "search") {
    if (state.search) {
      event.preventDefault();
      state.search = "";
      event.target.value = "";
      event.target.closest(".search-box")?.classList.remove("has-value");
      renderWorks();
    } else {
      event.target.blur();
    }
    return;
  }
  if (
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(event.target?.tagName) ||
    event.target?.isContentEditable
  ) {
    return;
  }
  if (event.key === "/" && !$("#app-modal")?.open) {
    event.preventDefault();
    if (state.view === "preview") {
      state.view = "discover";
      try { history.pushState(null, "", "/"); } catch {}
      render();
    }
    const input = $("#search");
    if (input) {
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus();
      input.select();
    }
    return;
  }
  const isWorkActive =
    ($("#app-modal")?.open && state.modal === "work") ||
    location.pathname.startsWith("/work/");
  if (!isWorkActive) return;
  if (event.key === "ArrowLeft" && event.shiftKey) {
    event.preventDefault();
    navigateAdjacentWork(-1).catch(() => {});
  } else if (event.key === "ArrowRight" && event.shiftKey) {
    event.preventDefault();
    navigateAdjacentWork(1).catch(() => {});
  } else if ((event.key === "r" || event.key === "R") && !event.shiftKey) {
    event.preventDefault();
    const targetStage = $("#modal-content #player-stage") || $("#showcase-player-stage");
    const targetWork = state.work || state.works.find((w) => w.id === targetStage?.dataset.workId);
    if (targetStage && targetWork) launch(targetStage, targetWork, { countPlay: false }).catch(() => {});
  } else if ((event.key === "f" || event.key === "F") && !event.shiftKey) {
    event.preventDefault();
    const targetStage = $("#modal-content #player-stage") || $("#showcase-player-stage");
    if (targetStage) requestFullscreen(targetStage).catch(() => {});
  }
});

document.addEventListener("click", async (event) => {
  const brandLink = event.target.closest(".brand, .footer-brand");
  if (brandLink) {
    if (!isSimpleLeftClick(event)) return;
    event.preventDefault();
    releasePlayer();
    state.view = "discover";
    state.category = "all";
    state.topic = "";
    state.author = "";
    state.search = "";
    if ($("#work-showcase")) $("#work-showcase").hidden = true;
    try {
      history.pushState(null, "", "/");
    } catch (_) {}
    render();
    return;
  }
  const launchBtn = event.target.closest("[data-launch]");
  if (launchBtn) {
    event.preventDefault();
    const showcaseStage = launchBtn.closest("#showcase-player-stage");
    if (showcaseStage) {
      const workId = launchBtn.dataset.launch || showcaseStage.dataset.workId;
      const workObj = state.works.find((w) => w.id === workId);
      return await launch(showcaseStage, workObj);
    }
    return await openWork(launchBtn.dataset.launch);
  }
  const element = event.target.closest(
    "button,[data-view],[data-category],a[data-work],button[data-work],[data-open-preview],[data-sponsor-work],[data-topic],[data-author],[data-copy-share],[data-copy-prompt],[data-action]",
  );
  if (!element || element.matches("form")) return;
  if (element.tagName === "A" && !isSimpleLeftClick(event)) {
    return;
  }
  try {
    if (element.dataset.author) {
      event.preventDefault();
      const clickedAuthor = element.dataset.author.trim();
      const wasWorkModal = $("#app-modal")?.open && state.modal === "work";
      if (wasWorkModal) {
        closeModal({ restoreRoute: true });
      }
      state.author = state.author === clickedAuthor && !wasWorkModal ? "" : clickedAuthor;
      if (state.view !== "discover" && state.view !== "leaderboard") {
        state.view = "discover";
      }
      if ($("#work-showcase")) $("#work-showcase").hidden = true;
      syncAuthorUrl();
      render();
      $("#collection")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (element.dataset.copyPrompt) {
      event.preventDefault();
      const targetId = element.dataset.copyPrompt;
      const targetWork =
        state.works.find((w) => w.id === targetId) ||
        state.work || {
          id: targetId,
          title: $("#work-showcase .work-title")?.textContent || targetId,
          description: $("#showcase-description-full p")?.textContent || "",
          category: "game",
        };
      const promptText = buildAiRemixPrompt(targetWork);
      await navigator.clipboard.writeText(promptText);
      toast(
        t(
          "AI Remix Prompt copied! Paste it into Claude or ChatGPT.",
          "AI 创作提示词已复制！可直接粘贴到 Claude 或 ChatGPT 生成同类单文件作品。",
        ),
      );
      return;
    }
    if (element.dataset.copyShare) {
      const kind = element.dataset.copyShare;
      const activeWork =
        state.work ||
        state.works.find(
          (w) =>
            w.id ===
            ($("#work-showcase")?.dataset.workId ||
              location.pathname.match(/^\/work\/([a-z0-9-]+)$/)?.[1]),
        );
      const snippets = buildShareSnippets(activeWork);
      const textToCopy =
        kind === "embed"
          ? snippets.iframeEmbed
          : kind === "markdown"
            ? snippets.markdownBadge
            : snippets.canonicalUrl;
      await navigator.clipboard.writeText(textToCopy);
      toast(
        kind === "embed"
          ? t("Iframe embed code copied.", "Iframe 嵌入代码已复制。")
          : kind === "markdown"
            ? t("Markdown badge copied.", "Markdown 徽章已复制。")
            : t("Link copied. Share a little joy.", "链接已复制，把快乐分享出去。"),
      );
      return;
    }
    if (element.dataset.tagSearch) {
      event.preventDefault();
      const q = element.dataset.tagSearch;
      closeModal({ restoreRoute: false });
      if ($("#work-showcase")) $("#work-showcase").hidden = true;
      state.view = "discover";
      state.category = "all";
      state.topic = "";
      state.author = "";
      state.search = q;
      try { history.pushState(null, "", "/"); } catch {}
      render();
      $("#collection")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (element.dataset.sponsorWork) {
      event.preventDefault();
      openSponsor(element.dataset.sponsorWork);
      return;
    }
    if (element.dataset.topic) {
      event.preventDefault();
      const clickedTopic = element.dataset.topic;
      const nextTopic = state.topic === clickedTopic ? "" : clickedTopic;
      state.topic = nextTopic;
      if (state.view !== "discover" && state.view !== "leaderboard") {
        state.view = "discover";
      }
      if ($("#work-showcase")) $("#work-showcase").hidden = true;
      const nextPath = nextTopic
        ? `/topics/${nextTopic}`
        : state.view === "leaderboard"
          ? "/leaderboard"
          : getCategoryPath(state.category);
      try {
        if (location.pathname !== nextPath || location.search) {
          history.pushState(null, "", nextPath);
        }
      } catch (_) {}
      render();
      return;
    }
    if (element.dataset.openPreview) {
      event.preventDefault();
      const workId = element.dataset.openPreview;
      const workObj = state.works.find((w) => w.id === workId);
      releasePlayer();
      closeModal({ restoreRoute: false });
      state.view = "preview";
      try { history.pushState(null, "", `/preview?work=${encodeURIComponent(workId)}`); } catch(_) {}
      render();
      $("#preview-playground")?.scrollIntoView({ behavior: "smooth" });
      await loadWorkIntoPlayground({ workId, workObj, state, t, icon, toast });
      return;
    }
    if (element.dataset.work) {
      event.preventDefault();
      return await openWork(element.dataset.work);
    }
    if (element.dataset.versions)
      return await openVersions(element.dataset.versions);
    if (element.dataset.versionUpload)
      return await openVersionUpload(element.dataset.versionUpload);
    if (element.dataset.versionSource)
      return await openVersionSource(
        element.dataset.workId,
        element.dataset.versionSource,
      );
    if (element.dataset.like || element.dataset.save) {
      triggerPopAnimation(element);
      element.disabled = true;
      try {
        await interact(
          element.dataset.like || element.dataset.save,
          element.dataset.like ? "like" : "save",
        );
      } finally {
        element.disabled = false;
      }
      return;
    }
    if (element.dataset.spaceTab) {
      state.spaceTab = element.dataset.spaceTab;
      state.search = "";
      render();
      return;
    }
    if (element.dataset.spaceJump) {
      element.closest("details")?.removeAttribute("open");
      if (!requireUser()) return;
      releasePlayer();
      state.view = "saved";
      state.spaceTab = element.dataset.spaceJump;
      state.search = "";
      await refreshSpaceData();
      render();
      $("#collection")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (element.dataset.category) {
      event.preventDefault();
      releasePlayer();
      state.category = element.dataset.category;
      state.topic = "";
      if (state.view !== "discover" && state.view !== "leaderboard") {
        state.view = "discover";
      }
      const nextPath = state.view === "leaderboard" && state.category === "all"
        ? "/leaderboard"
        : getCategoryPath(state.category);
      if ($("#work-showcase")) $("#work-showcase").hidden = true;
      try {
        if (location.pathname !== nextPath || location.search) {
          history.pushState(null, "", nextPath);
        }
      } catch (_) {}
      render();
      return;
    }
    if (element.dataset.view) {
      event.preventDefault();
      releasePlayer();
      if (element.dataset.view === "saved" && state.user) {
        refreshSpaceData().then(() => render()).catch(() => {});
      }
      state.view = element.dataset.view;
      state.category = "all";
      state.topic = "";
      state.author = "";
      state.search = "";
      if ($("#work-showcase")) $("#work-showcase").hidden = true;
      if (state.view === "preview") {
        if (location.pathname !== "/preview" || location.search) {
          try { history.pushState(null, "", "/preview"); } catch(_) {}
        }
        render();
        $("#preview-playground")?.scrollIntoView({ behavior: "smooth" });
      } else if (state.view === "leaderboard") {
        if (location.pathname !== "/leaderboard" || location.search) {
          try { history.pushState(null, "", "/leaderboard"); } catch(_) {}
        }
        render();
        $("#collection")?.scrollIntoView({ behavior: "smooth" });
      } else if (state.view === "saved") {
        try { history.pushState(null, "", "/#saved"); } catch(_) {}
        render();
        $("#collection")?.scrollIntoView({ behavior: "smooth" });
      } else {
        if (location.pathname !== "/" || location.search || location.hash) {
          try { history.pushState(null, "", "/"); } catch(_) {}
        }
        render();
        $("#collection")?.scrollIntoView({ behavior: "smooth" });
      }
      return;
    }
    if (element.dataset.deleteComment) {
      const targetWork =
        state.work ||
        state.works.find((w) => w.id === $("#work-showcase")?.dataset.workId);
      await api(`/comments/${element.dataset.deleteComment}`, {
        method: "DELETE",
      });
      if (targetWork) {
        targetWork.comment_count = Math.max(0, (targetWork.comment_count || 1) - 1);
        syncShowcaseActionButtons(targetWork);
        await renderComments(targetWork.id);
      }
      renderWorks();
      return;
    }
    if (element.dataset.adminTab) {
      state.adminTab = element.dataset.adminTab;
      return await openAdmin();
    }
    if (element.dataset.review) {
      const note = document.querySelector(
        `[data-note="${element.dataset.review}:${element.dataset.versionId || ""}"]`,
      ).value;
      await api(`/admin/works/${element.dataset.review}`, {
        method: "POST",
        body: {
          status: element.dataset.status,
          note,
          version_id: element.dataset.versionId,
        },
      });
      await load();
      await openAdmin();
      return;
    }
    if (element.dataset.preview) {
      const workId = element.dataset.preview,
        versionId = element.dataset.versionId;
      modalForm(
        t("Review preview", "审核预览"),
        t(
          "Check the experience and its source before approving.",
          "确认体验和代码后，再决定是否发布。",
        ),
        `<div class="preview-frame" id="review-stage"></div><div class="review-buttons">${button(t("End preview", "结束预览"), "stop-player", "button-outline")}${button(t("Reload preview", "重新预览"), "retry-player", "button-outline")}</div><details><summary class="text-button">${t("View HTML source", "查看 HTML 源码")}</summary><pre class="admin-code" id="review-source">${t("Loading source…", "正在读取源码…")}</pre></details>${button(t("Back to review desk", "返回审核台"), "admin", "button-outline")}`,
        "medium",
        "review",
      );
      const stage = $("#review-stage");
      const player = createPlayer({
        container: stage,
        title: t("Review preview", "审核预览"),
        playOrigin: state.sandboxOrigin,
        frameId: "review-player",
        requestTicket: (signal) =>
          api(`/admin/works/${workId}/play`, {
            method: "POST",
            body: { version_id: versionId },
            signal,
          }),
        onState: (phase) => {
          if (activePlayer !== player) return;
          if (phase !== "playing")
            stage.textContent =
              phase === "loading"
                ? t("Loading…", "正在加载…")
                : phase === "error"
                  ? t(
                      "Could not load. Retry the preview.",
                      "加载未完成，可以重新预览。",
                    )
                  : t("Preview ended.", "预览已结束。");
        },
        onError: (error) => toast(error.message),
      });
      activePlayer = player;
      activePlayerStage = stage;
      player.start();
      const epoch = modalEpoch;
      const result = await api(
        `/admin/preview/${workId}${versionId ? "?version=" + encodeURIComponent(versionId) : ""}`,
      );
      if (epoch === modalEpoch && $("#review-source"))
        $("#review-source").textContent = result.html;
      return;
    }
    if (element.dataset.resolve) {
      await api(`/admin/reports/${element.dataset.resolve}`, {
        method: "POST",
        body: { status: "resolved" },
      });
      return await openAdmin();
    }
    if (element.dataset.sponsorStatus) {
      await api(`/admin/sponsors/${element.dataset.sponsorStatus}`, {
        method: "POST",
        body: { status: element.dataset.status },
      });
      await load();
      return await openAdmin();
    }
    switch (element.dataset.action) {
      case "language":
        state.lang = state.lang === "en" ? "zh" : "en";
        localStorage.setItem("onehtml.lang", state.lang);
        render();
        if (state.modal === "work" && state.work) {
          openWork(state.work.id, { fromPopState: true });
        }
        break;
      case "login":
        openAuth();
        break;
      case "register":
        openAuth(true);
        break;
      case "google-login": {
        const epoch = modalEpoch;
        element.disabled = true;
        try {
          const result = await api("/auth/google/start", { method: "POST" });
          if (epoch !== modalEpoch) break;
          const target = new URL(result.authorization_url);
          if (
            target.origin !== "https://accounts.google.com" ||
            target.pathname !== "/o/oauth2/v2/auth"
          )
            throw new Error(
              t("Could not open Google sign-in.", "无法打开 Google 登录。"),
            );
          location.assign(target.href);
        } finally {
          if (element.isConnected) element.disabled = false;
        }
        break;
      }
      case "logout":
        await api("/auth/logout", { method: "POST", body: {} });
        state.user = null;
        writeHeaderCache(null, undefined);
        renderHeaderActions();
        await load();
        closeModal();
        break;
      case "upload":
        openUpload();
        break;
      case "close":
        closeModal();
        break;
      case "about":
        openInfo();
        break;
      case "guidelines":
        openInfo(true);
        break;
      case "contact":
        openContact();
        break;
      case "explore":
        $("#collection").scrollIntoView({ behavior: "smooth" });
        break;
      case "clear-author":
        state.author = "";
        syncAuthorUrl();
        render();
        break;
      case "reset":
        state.view = "discover";
        state.category = "all";
        state.topic = "";
        state.author = "";
        state.search = "";
        state.sort = "featured";
        try {
          if (location.pathname !== "/") history.pushState(null, "", "/");
        } catch (_) {}
        render();
        break;
      case "launch":
        await launch();
        break;
      case "prev-work":
        await navigateAdjacentWork(-1);
        break;
      case "next-work":
        await navigateAdjacentWork(1);
        break;
      case "reload-player": {
        const modalStage = $("#modal-content #player-stage") || $("#player-stage");
        await launch(modalStage, state.work, { countPlay: false });
        break;
      }
      case "showcase-reload-player": {
        const showcaseStage = $("#showcase-player-stage");
        if (!showcaseStage) break;
        const workId = element.dataset.targetWork || showcaseStage.dataset.workId;
        const workObj = state.works.find((w) => w.id === workId);
        await launch(showcaseStage, workObj, { countPlay: false });
        break;
      }
      case "clear-search": {
        state.search = "";
        const input = $("#search");
        if (input) {
          input.value = "";
          input.closest(".search-box")?.classList.remove("has-value");
          input.focus();
        }
        renderWorks();
        break;
      }
      case "clear-recent-plays":
        clearRecentPlays();
        renderRecentPlaysStrip();
        toast(t("Cleared recently played history.", "已清空最近试玩记录。"));
        break;
      case "random-work": {
        const recentSet = new Set(readRecentPlays());
        const unplayed = state.works.filter((w) => w.id !== state.work?.id && !recentSet.has(w.id));
        const candidates = unplayed.length
          ? unplayed
          : state.works.filter((w) => w.id !== state.work?.id);
        const pool = candidates.length ? candidates : state.works;
        if (!pool.length) break;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        await openWork(pick.id);
        break;
      }
      case "stop-player":
      case "showcase-stop-player":
        activePlayer?.stop();
        break;
      case "retry-player":
        await activePlayer?.start();
        break;
      case "download-source": {
        if (!state.sourceData) break;
        const url = URL.createObjectURL(
          new Blob([state.sourceData.html], {
            type: "text/html;charset=utf-8",
          }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = /\.html?$/i.test(state.sourceData.filename)
          ? state.sourceData.filename
          : state.sourceData.filename + ".html";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        break;
      }
      case "fullscreen": {
        const modalStage = $("#modal-content #player-stage") || $("#player-stage");
        if (wantsBrowserDocument()) {
          await openWorkLikeABrowser(workForStage(modalStage) || state.work, {
            countPlay: !stageAlreadyCounts(modalStage),
          });
          break;
        }
        if (!$("#player")) await launch(modalStage, state.work, { countPlay: false });
        await requestFullscreen(modalStage);
        break;
      }
      case "showcase-fullscreen": {
        const showcaseStage = $("#showcase-player-stage");
        if (!showcaseStage) break;
        if (wantsBrowserDocument()) {
          await openWorkLikeABrowser(workForStage(showcaseStage), {
            countPlay: !stageAlreadyCounts(showcaseStage),
          });
          break;
        }
        const workId = element.dataset.targetWork || showcaseStage.dataset.workId;
        const workObj = state.works.find((w) => w.id === workId);
        if (!showcaseStage.querySelector("iframe")) {
          await launch(showcaseStage, workObj);
        }
        await requestFullscreen(showcaseStage);
        break;
      }
      case "share": {
        const targetWorkId =
          element.dataset.shareWork ||
          state.work?.id ||
          $("#work-showcase")?.dataset.workId ||
          location.pathname.match(/^\/work\/([a-z0-9-]+)$/)?.[1];
        const targetWork =
          state.works.find((w) => w.id === targetWorkId) || state.work;
        const shareUrl = targetWork?.id
          ? `${location.origin}/work/${targetWork.id}`
          : `${location.origin}${location.pathname}`;
        const hostContainer = element.closest("#modal-content") || element.closest("#work-showcase");
        if (hostContainer) {
          toggleSharePanel(targetWork, hostContainer);
        }
        try {
          await navigator.clipboard.writeText(shareUrl);
          toast(
            t("Link copied · Share & Embed panel opened.", "链接已复制 · 已展开多格式分享与嵌入面板。"),
          );
        } catch {
          toast(shareUrl);
        }
        break;
      }
      case "close-share": {
        const panel = element.closest("#share-panel");
        if (panel) panel.hidden = true;
        break;
      }
      case "sponsor":
        openSponsor(state.work?.id || "");
        break;
      case "submissions":
        await openSubmissions();
        break;
      case "admin":
        await openAdmin();
        break;
      case "report": {
        if (!requireUser()) break;
        const workId = state.work.id;
        modalForm(
          t("Something not quite right?", "发现了什么问题？"),
          esc(title(state.work)),
          `<form id="report-form" data-work-id="${workId}">${field(t("Describe the issue", "描述问题"), '<textarea name="reason" minlength="5" maxlength="1000" required></textarea>')}<button class="button button-primary form-full" type="submit">${t("Send report", "提交举报")}</button><div class="form-error" role="alert"></div></form>`,
          "",
          "report",
        );
        break;
      }
      case "reload":
        location.reload();
        break;
    }
  } catch (error) {
    toast(error.message);
  }
});
document.addEventListener("input", (event) => {
  if (event.target.id === "search") {
    state.search = event.target.value;
    event.target.closest(".search-box")?.classList.toggle("has-value", Boolean(state.search));
    renderWorks();
  }
});
document.addEventListener("change", (event) => {
  if (event.target.id === "html-file")
    readUpload(event.target.files[0]).catch((error) => toast(error.message));
  if (event.target.id === "sort-select") {
    state.sort = event.target.value || "featured";
    renderWorks();
  }
});
document.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.target;
  const data = Object.fromEntries(new FormData(form));
  const submit = form.querySelector('[type="submit"]');
  if (!submit) return;
  submit.disabled = true;
  const errorField = form.querySelector(".form-error");
  if (errorField) errorField.textContent = "";
  try {
    switch (form.id) {
      case "auth-form": {
        await api(`/auth/${form.dataset.mode}`, { method: "POST", body: data });
        await load();
        closeModal();
        toast(t("You’re right at home.", "登录成功，欢迎。"));
        const pendingDraft = consumePendingSubmitDraft();
        if (pendingDraft && state.user) {
          openUpload(null, pendingDraft.code, pendingDraft.preset || null);
        }
        break;
      }
      case "upload-form":
        await api("/submissions", {
          method: "POST",
          body: data,
        });
        clearPendingSubmitDraft();
        closeModal({ restoreRoute: false });
        await refreshSpaceData();
        state.view = "saved";
        state.spaceTab = "submissions";
        state.search = "";
        render();
        $("#collection")?.scrollIntoView({ behavior: "smooth" });
        toast(
          t(
            "Submitted. A human will take a look.",
            "投稿已保存，等待人工审核。",
          ),
        );
        break;
      case "version-form": {
        const workId = form.dataset.workId || form.dataset.work;
        const origHtml = activeEditContext?.workId === workId ? activeEditContext.originalHtml : null;
        const origMeta = activeEditContext?.workId === workId ? activeEditContext.originalMeta : null;
        const htmlChanged = origHtml === null ? true : data.html !== origHtml;
        const metaChanged = Boolean(
          origMeta && (
            (data.title || "") !== (origMeta.title || "") ||
            (data.category || "") !== (origMeta.category || "") ||
            (data.description || "") !== (origMeta.description || "") ||
            (data.credit || "") !== (origMeta.credit || "") ||
            (data.source_url || "") !== (origMeta.source_url || "") ||
            (data.license || "") !== (origMeta.license || "")
          ),
        );
        if (!htmlChanged && !metaChanged) {
          toast(t("No changes detected.", "未检测到代码或信息修改。"));
          break;
        }
        if (metaChanged) {
          await api(`/works/${workId}`, {
            method: "PATCH",
            body: {
              title: data.title,
              category: data.category,
              description: data.description,
              credit: data.credit,
              source_url: data.source_url,
              license: data.license,
            },
          });
        }
        let versionRes = null;
        if (htmlChanged) {
          const publishNow = Boolean(form.querySelector('[name="publish_now"]')?.checked);
          versionRes = await api(`/works/${workId}/versions`, {
            method: "POST",
            body: {
              ...data,
              publish_now: publishNow,
            },
          });
        }
        const wasPreviewView = state.view === "preview";
        const onDirectShowcase = Boolean(
          $("#work-showcase") &&
          !$("#work-showcase").hidden &&
          location.pathname === `/work/${workId}`,
        );
        closeModal({ restoreRoute: false });
        await load();
        if (wasPreviewView && state.playground) {
          state.view = "preview";
          if (state.playground.activeWork?.id === workId) {
            state.playground.code = data.html;
            state.playground.loadedWorkHtml = data.html;
            state.playground.dirtyDraft = false;
            if (data.title) state.playground.activeWork.origTitle = data.title;
            if (data.title) state.playground.activeWork.title = data.title;
            if (data.category) state.playground.activeWork.category = data.category;
            if (data.credit) state.playground.activeWork.credit = data.credit;
          }
          render();
          renderWorkBanner({ state, t, icon });
        } else if (onDirectShowcase && (!versionRes || versionRes.status === "published")) {
          const refreshedWork = state.works.find((w) => w.id === workId);
          if (refreshedWork) updateWorkShowcaseDom(refreshedWork);
        } else {
          state.view = "saved";
          state.spaceTab = "submissions";
          state.search = "";
          render();
          $("#collection")?.scrollIntoView({ behavior: "smooth" });
        }
        if (versionRes?.status === "published") {
          toast(t("Changes published live!", "修改已立即发布生效！"));
        } else if (htmlChanged && metaChanged) {
          toast(t("Details updated & new code version submitted for review.", "作品信息已更新，新代码版本已提交审核。"));
        } else if (htmlChanged) {
          toast(t("New version saved for review.", "新版本代码已存档，等待审核。"));
        } else {
          toast(t("Creation details updated!", "作品信息修改已保存生效！"));
        }
        break;
      }
      case "comment-form":
      case "showcase-comment-form": {
        const targetWorkId =
          form.dataset.workId ||
          form.dataset.work ||
          state.work?.id ||
          $("#work-showcase")?.dataset.workId;
        const targetWork =
          state.works.find((w) => w.id === targetWorkId) || state.work;
        if (!targetWorkId) break;
        await api(`/works/${targetWorkId}/comments`, {
          method: "POST",
          body: { body: data.body },
        });
        form.reset();
        if (targetWork) {
          targetWork.comment_count = (targetWork.comment_count || 0) + 1;
          syncShowcaseActionButtons(targetWork);
        }
        await renderComments(targetWorkId);
        renderWorks();
        break;
      }
      case "sponsor-form":
        await api("/sponsors", {
          method: "POST",
          body: {
            mode: data.mode || "sponsor",
            work_id: data.work_id || "",
            email: data.email,
            note: data.note || "",
            amount_cents:
              data.mode === "pro"
                ? 500
                : Math.max(500, Math.round(Number(data.amount || 5) * 100)),
          },
        });
        closeModal({ restoreRoute: false });
        if (state.user) {
          await refreshSpaceData();
          state.view = "saved";
          state.spaceTab = "sponsors";
          state.search = "";
          render();
          $("#collection")?.scrollIntoView({ behavior: "smooth" });
        }
        toast(
          t(
            "Reservation saved! No payment was collected.",
            "预约申请已保存！未产生任何扣款。",
          ),
        );
        break;
      case "report-form":
        await api(`/works/${form.dataset.workId || form.dataset.work}/report`, {
          method: "POST",
          body: data,
        });
        closeModal();
        toast(
          t("Report saved. Thank you for helping.", "举报已保存，感谢反馈。"),
        );
        break;
    }
  } catch (error) {
    if (errorField) errorField.textContent = error.message;
    else toast(error.message);
  } finally {
    submit.disabled = false;
  }
});
window.addEventListener("pagehide", () => {
  activePlayer?.stop();
  releasePlayer();
});
document.addEventListener("visibilitychange", () => {
  if (
    document.visibilityState === "hidden" &&
    activePlayer?.phase === "loading"
  )
    activePlayer.stop();
});
window.addEventListener("popstate", () => {
  releasePlayer();
  const workPathMatch = location.pathname.match(/^\/work\/([a-z0-9-]+)$/);
  if (workPathMatch) {
    if ($("#work-showcase") && $("#work-showcase").dataset.workId === workPathMatch[1]) {
      if ($("#app-modal")?.open && state.modal === "work") closeModal();
      render();
      return;
    }
    openWork(workPathMatch[1], { fromPopState: true }).catch((error) =>
      toast(error.message),
    );
    return;
  }
  if ($("#app-modal")?.open && state.modal === "work") {
    closeModal({ restoreRoute: false });
  }
  const nextView = parseViewFromLocation(location.pathname, location.hash);
  const nextCategory = parseCategoryFromPathname(location.pathname);
  const nextTopic = parseTopicFromLocation(location.pathname, location.search);
  const nextAuthor = parseAuthorFromLocation();
  if (
    state.view !== nextView ||
    state.category !== nextCategory ||
    state.topic !== nextTopic ||
    state.author !== nextAuthor
  ) {
    state.view = nextView;
    state.category = nextCategory;
    state.topic = nextTopic;
    state.author = nextAuthor;
    render();
  }
  if (nextView === "preview") {
    if (location.hash.startsWith("#code=")) {
      loadSharedCodeFromHash({ hash: location.hash, state, t, icon, toast });
    } else {
      const workParam = new URLSearchParams(location.search).get("work");
      if (workParam) {
        const workObj = state.works.find((w) => w.id === workParam);
        loadWorkIntoPlayground({ workId: workParam, workObj, state, t, icon, toast });
      }
    }
  }
});
window.addEventListener("hashchange", () => {
  if (location.hash.startsWith("#code=")) {
    state.view = "preview";
    render();
    loadSharedCodeFromHash({ hash: location.hash, state, t, icon, toast });
    return;
  }
  const match = location.hash.match(/^#work\/([a-z0-9-]+)$/);
  if (match) {
    const id = match[1];
    try {
      history.replaceState(null, "", `/work/${id}`);
    } catch {}
    openWork(id).catch((error) => toast(error.message));
  } else if ($("#app-modal").open && state.modal === "work" && !location.pathname.startsWith("/work/")) {
    closeModal();
  }
});
load()
  .then(async () => {
    const url = new URL(location.href);
    const error = url.searchParams.get("auth_error");
    const signedIn = url.searchParams.get("auth") === "google";
    if (error || signedIn) {
      url.searchParams.delete("auth_error");
      url.searchParams.delete("auth");
      history.replaceState(null, "", url.pathname + url.search + url.hash);
      if (error) {
        openAuth();
        const messages = {
          cancelled: t(
            "Google sign-in was cancelled. You can try again.",
            "已取消 Google 登录，可以重新尝试。",
          ),
          expired: t(
            "This sign-in attempt expired. Please start again.",
            "本次登录已过期，请重新发起。",
          ),
          unavailable: t(
            "Google sign-in is temporarily unavailable. Please try again later.",
            "Google 登录暂不可用，请稍后重试。",
          ),
          invalid: t(
            "Google sign-in could not be completed. Please try again.",
            "Google 登录未完成，请重新尝试。",
          ),
        };
        $("#auth-form .form-error").textContent =
          messages[error] || messages.invalid;
      } else if (state.user) {
        toast(t("Signed in with Google.", "已使用 Google 登录。"));
        const pendingDraft = consumePendingSubmitDraft();
        if (pendingDraft) {
          setTimeout(() => openUpload(null, pendingDraft.code, pendingDraft.preset || null), 50);
        }
      }
    }
    if (
      location.pathname === "/preview" ||
      location.hash === "#preview" ||
      location.hash.startsWith("#code=")
    ) {
      state.view = "preview";
      render();
      if (location.hash.startsWith("#code=")) {
        await loadSharedCodeFromHash({ hash: location.hash, state, t, icon, toast });
      } else {
        const workParam = new URLSearchParams(location.search).get("work") || new URLSearchParams(location.search).get("from");
        if (workParam) {
          const workObj = state.works.find((w) => w.id === workParam);
          await loadWorkIntoPlayground({ workId: workParam, workObj, state, t, icon, toast });
        }
      }
    }
    const pathMatch = location.pathname.match(/^\/work\/([a-z0-9-]+)$/);
    const match = location.hash.match(/^#work\/([a-z0-9-]+)$/);
    if (match) {
      const id = match[1];
      try {
        history.replaceState(null, "", `/work/${id}`);
      } catch {}
      return openWork(id);
    }
    if (pathMatch && $("#work-showcase") && $("#hero")) {
      $("#hero").innerHTML = "";
      $("#hero").hidden = true;
      const showcaseWork = state.works.find((w) => w.id === pathMatch[1]);
      if (showcaseWork) {
        syncShowcaseActionButtons(showcaseWork);
        const showcaseStage = $("#showcase-player-stage");
        if (
          state.sandboxOrigin &&
          showcaseStage &&
          !showcaseStage.dataset.autoLaunched
        ) {
          showcaseStage.dataset.autoLaunched = "1";
          launch(showcaseStage, showcaseWork, { countPlay: true }).catch(() => {});
        }
        renderComments(showcaseWork.id).catch(() => {});
      }
    }
  })
  .catch((error) => {
    $("#works").innerHTML =
      `<div class="empty-state"><h3>${t("The gallery is taking a moment.", "画廊暂时没有连接上。")}</h3><p>${esc(error.message)}</p><button class="button button-primary" data-action="reload">${t("Try again", "重新连接")}</button></div>`;
  });


const prefersReducedMotion = () =>
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function triggerPopAnimation(el) {
  if (!el || prefersReducedMotion()) return;
  el.classList.remove("is-popping");
  void el.offsetWidth;
  el.classList.add("is-popping");
  setTimeout(() => el.classList.remove("is-popping"), 460);
}

const backToTopBtn = $("#back-to-top");
const siteHeaderEl = $("#site-header") || $(".site-header");
const scrollProgressEl = $("#scroll-progress");
let scrollRaf = 0;

function syncScrollChrome() {
  scrollRaf = 0;
  const y = window.scrollY || document.documentElement.scrollTop || 0;
  if (siteHeaderEl) siteHeaderEl.classList.toggle("is-scrolled", y > 12);
  if (backToTopBtn) backToTopBtn.classList.toggle("visible", y > 560);
  if (scrollProgressEl) {
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    const ratio = Math.min(1, Math.max(0, y / maxScroll));
    scrollProgressEl.style.setProperty("--scroll-progress", ratio.toFixed(4));
  }
}
window.addEventListener(
  "scroll",
  () => {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(syncScrollChrome);
  },
  { passive: true },
);
window.addEventListener("resize", () => {
  if (!scrollRaf) scrollRaf = requestAnimationFrame(syncScrollChrome);
}, { passive: true });
syncScrollChrome();
backToTopBtn?.addEventListener("click", () => {
  window.scrollTo({
    top: 0,
    behavior: prefersReducedMotion() ? "auto" : "smooth",
  });
});

// Subtle GPU-accelerated 3D tilt on Hero featured card (desktop fine pointer only)
if (
  window.matchMedia &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches
) {
  let activeTiltCard = null;
  document.addEventListener(
    "pointermove",
    (event) => {
      if (prefersReducedMotion()) return;
      const card = event.target?.closest?.(".featured");
      if (card !== activeTiltCard) {
        if (activeTiltCard) {
          activeTiltCard.classList.remove("is-tilting");
          activeTiltCard.style.setProperty("--tilt-x", "0deg");
          activeTiltCard.style.setProperty("--tilt-y", "0deg");
        }
        activeTiltCard = card || null;
      }
      if (!activeTiltCard) return;
      const rect = activeTiltCard.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      activeTiltCard.classList.add("is-tilting");
      activeTiltCard.style.setProperty("--tilt-x", (-ny * 4.2).toFixed(2) + "deg");
      activeTiltCard.style.setProperty("--tilt-y", (nx * 4.8).toFixed(2) + "deg");
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", () => {
    if (!activeTiltCard) return;
    activeTiltCard.classList.remove("is-tilting");
    activeTiltCard.style.setProperty("--tilt-x", "0deg");
    activeTiltCard.style.setProperty("--tilt-y", "0deg");
    activeTiltCard = null;
  });
}

// Gentle IntersectionObserver scroll-reveal for lower page sections (zero LCP impact)
let revealObserver = null;
function initRevealObserver() {
  if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            revealObserver.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 },
    );
  }
  const targets = document.querySelectorAll(
    "#sponsor-banner .sponsor-banner, #closing-note, #home-seo-overview, .related-works-section",
  );
  for (const el of targets) {
    if (el.classList.contains("is-revealed") || el.hidden) continue;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      el.classList.add("is-revealed");
      continue;
    }
    el.classList.add("reveal-section");
    revealObserver.observe(el);
  }
}
const motionMutationTarget = $("#main-content");
if (motionMutationTarget && typeof MutationObserver !== "undefined") {
  let revealTimer = 0;
  new MutationObserver(() => {
    clearTimeout(revealTimer);
    revealTimer = setTimeout(initRevealObserver, 40);
  }).observe(motionMutationTarget, { childList: true, subtree: true });
}
initRevealObserver();

document.addEventListener("dragover", (event) => {
  const zone = event.target?.closest?.("#hero-drop");
  if (!zone) return;
  event.preventDefault();
  zone.classList.add("is-hot");
});
document.addEventListener("dragleave", (event) => {
  const zone = event.target?.closest?.("#hero-drop");
  if (!zone) return;
  zone.classList.remove("is-hot");
});
document.addEventListener("drop", async (event) => {
  const zone = event.target?.closest?.("#hero-drop");
  if (!zone) return;
  event.preventDefault();
  zone.classList.remove("is-hot");
  const file = event.dataTransfer?.files?.[0];
  if (!file) return;
  const looksHtml = /\.html?$/i.test(file.name) || file.type === "text/html";
  if (!looksHtml) {
    toast(t("Drop a .html file.", "请拖入 .html 文件。"));
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    toast(t("That file is over 2 MB.", "文件超过 2 MB。"));
    return;
  }
  const text = await file.text();
  try {
    sessionStorage.setItem("onehtml.preview-import", text);
  } catch {
    toast(t("This browser could not hold the file. Open Preview and drop it there.", "浏览器存不下这个文件。请打开预览台再拖一次。"));
    return;
  }
  location.assign("/preview");
});
