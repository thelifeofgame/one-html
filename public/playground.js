// OneHTML Playground & Live Sandbox Preview Module
import { unwrapAiHtmlArtifact, extractWorkMetaFromHtml, detectExternalNetworkUrls } from "./ai-unwrap.js?v=20261211b";

const PENDING_SUBMIT_DRAFT_KEY = "onehtml.pending_submit_draft";
const MAX_PENDING_SUBMIT_BYTES = 512 * 1024;

export function savePendingSubmitDraft(code, preset = null) {
  try {
    const payload = JSON.stringify({ code, preset, savedAt: Date.now() });
    if (new TextEncoder().encode(payload).length > MAX_PENDING_SUBMIT_BYTES) {
      return false;
    }
    localStorage.setItem(PENDING_SUBMIT_DRAFT_KEY, payload);
    return true;
  } catch {
    return false;
  }
}

export function consumePendingSubmitDraft() {
  try {
    const raw = localStorage.getItem(PENDING_SUBMIT_DRAFT_KEY);
    if (!raw) return null;
    localStorage.removeItem(PENDING_SUBMIT_DRAFT_KEY);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.code !== "string" || !parsed.code.trim()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingSubmitDraft() {
  try {
    localStorage.removeItem(PENDING_SUBMIT_DRAFT_KEY);
  } catch {}
}
export const PLAYGROUND_TEMPLATES = {
  particles: `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Particle Constellation</title>
<style>
  html, body { margin:0; padding:0; width:100%; height:100%; overflow:hidden; background:#0f172a; font-family:-apple-system,BlinkMacSystemFont,sans-serif; }
  canvas { display:block; width:100%; height:100%; }
  #info { position:absolute; bottom:16px; left:16px; color:#94a3b8; font-size:12px; pointer-events:none; }
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="info">✨ Move mouse or touch to interact with particles</div>
<script>
const c = document.getElementById('c'), ctx = c.getContext('2d');
let w, h, pts = [], mouse = { x: -1000, y: -1000 };
function resize() { w = c.width = window.innerWidth; h = c.height = window.innerHeight; }
window.addEventListener('resize', resize);
resize();
const colors = ['#38bdf8','#818cf8','#c084fc','#f472b6'];
for(let i=0; i<70; i++) {
  pts.push({
    x: Math.random()*w, y: Math.random()*h,
    vx: (Math.random()-0.5)*1.5, vy: (Math.random()-0.5)*1.5,
    r: Math.random()*2+1.5,
    color: colors[Math.floor(Math.random()*colors.length)]
  });
}
window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
window.addEventListener('touchmove', e => { if(e.touches[0]){ mouse.x = e.touches[0].clientX; mouse.y = e.touches[0].clientY; }});
function loop() {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
  ctx.fillRect(0,0,w,h);
  for(let i=0; i<pts.length; i++) {
    let p = pts[i];
    p.x += p.vx; p.y += p.vy;
    if(p.x<0||p.x>w) p.vx*=-1;
    if(p.y<0||p.y>h) p.vy*=-1;
    let dx = mouse.x - p.x, dy = mouse.y - p.y, dist = Math.hypot(dx, dy);
    if(dist < 140) { p.x += dx*0.03; p.y += dy*0.03; }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
    ctx.fillStyle = p.color;
    ctx.fill();
    for(let j=i+1; j<pts.length; j++) {
      let p2 = pts[j], d = Math.hypot(p.x-p2.x, p.y-p2.y);
      if(d < 110) {
        ctx.strokeStyle = 'rgba(148, 163, 184, ' + (1 - d/110)*0.35 + ')';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    }
  }
  requestAnimationFrame(loop);
}
loop();
</script>
</body>
</html>`,

  arcade: `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Mini Arcade Game Starter</title>
<style>
  html, body { margin:0; padding:0; width:100%; height:100%; overflow:hidden; background:#090d16; color:#f8fafc; font-family:system-ui,sans-serif; user-select:none; }
  canvas { display:block; width:100%; height:100%; }
  #hud { position:absolute; top:14px; left:16px; right:16px; display:flex; justify-content:space-between; font-weight:700; font-size:14px; pointer-events:none; }
</style>
</head>
<body>
<div id="hud"><span>🚀 SCORE: <b id="score">0</b></span><span>Move: Mouse / Touch / Arrows</span></div>
<canvas id="c"></canvas>
<script>
const c = document.getElementById('c'), ctx = c.getContext('2d');
let w, h, score = 0, playerX = 200, orbs = [];
function resize(){ w = c.width = window.innerWidth; h = c.height = window.innerHeight; playerX = w / 2; }
window.addEventListener('resize', resize); resize();
window.addEventListener('pointermove', e => { playerX = e.clientX; });
window.addEventListener('keydown', e => {
  if(e.key === 'ArrowLeft' || e.key === 'a') playerX -= 28;
  if(e.key === 'ArrowRight' || e.key === 'd') playerX += 28;
});
function spawnOrb(){
  orbs.push({ x: Math.random()*(w-40)+20, y: -20, vy: 2.5 + Math.random()*2.5, r: 10, good: Math.random() > 0.25 });
}
setInterval(spawnOrb, 550);
function loop(){
  ctx.fillStyle = 'rgba(9, 13, 22, 0.35)';
  ctx.fillRect(0, 0, w, h);
  playerX = Math.max(30, Math.min(w - 30, playerX));
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.roundRect(playerX - 28, h - 36, 56, 14, 7);
  ctx.fill();
  for(let i = orbs.length - 1; i >= 0; i--){
    const o = orbs[i];
    o.y += o.vy;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
    ctx.fillStyle = o.good ? '#22c55e' : '#f43f5e';
    ctx.fill();
    if(Math.abs(o.y - (h - 29)) < 18 && Math.abs(o.x - playerX) < 36){
      score = Math.max(0, score + (o.good ? 10 : -15));
      document.getElementById('score').textContent = score;
      orbs.splice(i, 1);
    } else if(o.y > h + 30){
      orbs.splice(i, 1);
    }
  }
  requestAnimationFrame(loop);
}
loop();
</script>
</body>
</html>`,

  utility: `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Local Utility Tool Starter</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; padding:24px; background:#f8fafc; color:#0f172a; font-family:system-ui,-apple-system,sans-serif; }
  .card { max-width:680px; margin:0 auto; background:#fff; border:1px solid #e2e8f0; border-radius:14px; padding:20px; box-shadow:0 4px 16px rgba(15,23,42,0.04); }
  h2 { margin:0 0 6px; font-size:18px; }
  p { margin:0 0 14px; font-size:13px; color:#64748b; }
  textarea { width:100%; height:130px; padding:12px; border:1px solid #cbd5e1; border-radius:8px; font-family:ui-monospace,monospace; font-size:13px; resize:vertical; }
  .actions { display:flex; gap:8px; margin:12px 0; flex-wrap:wrap; }
  button { padding:7px 13px; border-radius:7px; border:1px solid #cbd5e1; background:#f1f5f9; font-weight:600; font-size:12px; cursor:pointer; }
  button.primary { background:#ea580c; color:#fff; border-color:#ea580c; }
  .stats { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-top:12px; }
  .stat { background:#f8fafc; border:1px solid #e2e8f0; padding:10px; border-radius:8px; text-align:center; }
  .stat b { display:block; font-size:18px; color:#ea580c; }
  .stat span { font-size:11px; color:#64748b; }
</style>
</head>
<body>
<div class="card">
  <h2>🛠️ Local Text & JSON Workbench Starter</h2>
  <p>100% client-side single-file utility template. Type or paste text below:</p>
  <textarea id="input" placeholder="Paste text or JSON here...">{"project":"OneHTML","mode":"Single-File Sandbox","offline":true}</textarea>
  <div class="actions">
    <button class="primary" onclick="formatJson()">Prettify JSON</button>
    <button onclick="toUpper()">UPPERCASE</button>
    <button onclick="toBase64()">Base64 Encode</button>
  </div>
  <div class="stats">
    <div class="stat"><b id="chars">0</b><span>Characters</span></div>
    <div class="stat"><b id="words">0</b><span>Words</span></div>
    <div class="stat"><b id="lines">0</b><span>Lines</span></div>
  </div>
</div>
<script>
const el = document.getElementById('input');
function updateStats(){
  const v = el.value;
  document.getElementById('chars').textContent = v.length;
  document.getElementById('words').textContent = v.trim() ? v.trim().split(/\\s+/).length : 0;
  document.getElementById('lines').textContent = v ? v.split(/\\n/).length : 0;
}
function formatJson(){
  try { el.value = JSON.stringify(JSON.parse(el.value), null, 2); updateStats(); }
  catch(e) { alert('Invalid JSON: ' + e.message); }
}
function toUpper(){ el.value = el.value.toUpperCase(); updateStats(); }
function toBase64(){ try { el.value = btoa(unescape(encodeURIComponent(el.value))); updateStats(); } catch(e){} }
el.addEventListener('input', updateStats);
updateStats();
</script>
</body>
</html>`,

  clock: `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Neon Cyber Clock</title>
<style>
  html, body {
    margin:0; padding:0; width:100%; height:100%; display:flex; align-items:center; justify-content:center;
    background: radial-gradient(circle at center, #1e293b, #090d16);
    color: #f8fafc; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; user-select: none;
  }
</style>
</head>
<body>
<div style="text-align:center; padding:32px 40px; background:rgba(30,41,59,0.7); border:1px solid #334155; border-radius:24px; box-shadow:0 20px 50px rgba(0,0,0,0.5); backdrop-filter:blur(10px);">
  <div style="font-size:12px; letter-spacing:3px; color:#38bdf8; margin-bottom:12px; text-transform:uppercase;">OneHTML System Time</div>
  <div id="clock" style="font-size:46px; font-weight:700; color:#e2e8f0; text-shadow:0 0 20px #38bdf888; margin-bottom:20px;">00:00:00</div>
  <div style="border-top:1px dashed #475569; padding-top:18px;">
    <div style="font-size:11px; color:#94a3b8; margin-bottom:8px; letter-spacing:1px;">STOPWATCH</div>
    <div id="timer" style="font-size:30px; color:#f43f5e; text-shadow:0 0 15px #f43f5e88; margin-bottom:16px;">00:00.00</div>
    <div style="display:flex; gap:10px; justify-content:center;">
      <button id="startBtn" onclick="toggleTimer()" style="background:#f43f5e; color:#fff; border:none; padding:8px 20px; border-radius:8px; font-weight:600; cursor:pointer; font-family:inherit;">START</button>
      <button onclick="resetTimer()" style="background:#334155; color:#cbd5e1; border:none; padding:8px 20px; border-radius:8px; font-weight:600; cursor:pointer; font-family:inherit;">RESET</button>
    </div>
  </div>
</div>
<script>
function updateClock(){
  const d = new Date();
  document.getElementById('clock').textContent = d.toTimeString().split(' ')[0];
}
setInterval(updateClock, 1000); updateClock();
let startTime = 0, elapsed = 0, timerId = null;
function toggleTimer(){
  const btn = document.getElementById('startBtn');
  if(!timerId){
    startTime = Date.now() - elapsed;
    timerId = setInterval(()=>{
      elapsed = Date.now() - startTime;
      const m = Math.floor(elapsed/60000), s = Math.floor((elapsed%60000)/1000), ms = Math.floor((elapsed%1000)/10);
      document.getElementById('timer').textContent = String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0') + '.' + String(ms).padStart(2,'0');
    }, 16);
    btn.textContent = 'PAUSE'; btn.style.background = '#eab308';
  } else {
    clearInterval(timerId); timerId = null;
    btn.textContent = 'START'; btn.style.background = '#f43f5e';
  }
}
function resetTimer(){
  clearInterval(timerId); timerId = null; elapsed = 0;
  document.getElementById('timer').textContent = '00:00.00';
  document.getElementById('startBtn').textContent = 'START';
  document.getElementById('startBtn').style.background = '#f43f5e';
}
</script>
</body>
</html>`,

  physics: `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Bouncing Physics Balls</title>
<style>
  html, body { margin:0; padding:0; width:100%; height:100%; overflow:hidden; background:#18181b; font-family:-apple-system,BlinkMacSystemFont,sans-serif; }
  canvas { display:block; width:100%; height:100%; }
  #tip { position:absolute; top:16px; left:16px; color:#a1a1aa; font-size:13px; pointer-events:none; }
</style>
</head>
<body>
<canvas id="c"></canvas>
<div id="tip">⚽ Click or Tap to spawn bouncing physics balls</div>
<script>
const c = document.getElementById('c'), ctx = c.getContext('2d');
let w, h;
function resize(){ w = c.width = window.innerWidth; h = c.height = window.innerHeight; }
window.addEventListener('resize', resize); resize();
const balls = [];
const colors = ['#f43f5e','#ec4899','#d946ef','#a855f7','#6366f1','#3b82f6','#06b6d4','#10b981','#eab308','#f97316'];
function addBall(x, y){
  balls.push({
    x: x || w/2, y: y || 80,
    vx: (Math.random()-0.5)*12, vy: (Math.random()-0.5)*8,
    r: Math.random()*16 + 10,
    color: colors[Math.floor(Math.random()*colors.length)],
    bounce: 0.78
  });
}
for(let i=0; i<6; i++) addBall(w*0.3 + i*45, 60 + i*18);
window.addEventListener('pointerdown', e => addBall(e.clientX, e.clientY));
const gravity = 0.35, friction = 0.99;
function update(){
  ctx.clearRect(0,0,w,h);
  for(let i=0; i<balls.length; i++){
    const b = balls[i];
    b.vy += gravity;
    b.vx *= friction;
    b.x += b.vx;
    b.y += b.vy;
    if(b.y + b.r > h){ b.y = h - b.r; b.vy *= -b.bounce; }
    if(b.x - b.r < 0){ b.x = b.r; b.vx *= -b.bounce; }
    if(b.x + b.r > w){ b.x = w - b.r; b.vx *= -b.bounce; }
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI*2);
    ctx.fillStyle = b.color;
    ctx.shadowBlur = 12; ctx.shadowColor = b.color;
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  requestAnimationFrame(update);
}
update();
</script>
</body>
</html>`,

  blank: `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>New HTML Document</title>
<style>
  body {
    margin: 0;
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: #ffffff;
    color: #1c1917;
    font-family: system-ui, sans-serif;
  }
  h1 { margin: 0 0 8px 0; font-size: 28px; }
  p { margin: 0; color: #78716c; }
</style>
</head>
<body>
  <h1>Hello, OneHTML!</h1>
  <p>Start editing on the left to see instant updates.</p>
</body>
</html>`
};

const MAX_HTML_BYTES = 2 * 1024 * 1024;
let debounceTimer = null;
let renderTimeout = null;
let currentMessageListener = null;

export function formatByteSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function bytesToBase64Url(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(str) {
  const normalized = String(str ?? "")
    .trim()
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  if (!normalized || /[^A-Za-z0-9+/=]/.test(normalized)) {
    throw new Error("Invalid Base64URL payload");
  }
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function encodePlaygroundCode(code) {
  const text = String(code ?? "");
  if (!text) return "";
  if (typeof CompressionStream === "undefined") {
    throw new Error("CompressionStream is not supported in this browser");
  }
  const inputBytes = new TextEncoder().encode(text);
  const stream = new Blob([inputBytes])
    .stream()
    .pipeThrough(new CompressionStream("deflate-raw"));
  const compressedBuffer = await new Response(stream).arrayBuffer();
  return bytesToBase64Url(new Uint8Array(compressedBuffer));
}

export async function decodePlaygroundCode(encodedOrHash) {
  let raw = String(encodedOrHash ?? "").trim();
  if (!raw) return "";
  if (raw.startsWith("#")) raw = raw.slice(1);
  if (raw.startsWith("code=")) raw = raw.slice("code=".length);
  if (!raw) return "";
  if (typeof DecompressionStream === "undefined") {
    throw new Error("DecompressionStream is not supported in this browser");
  }
  const compressedBytes = base64UrlToBytes(raw);
  const stream = new Blob([compressedBytes])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  const decompressedBuffer = await new Response(stream).arrayBuffer();
  if (decompressedBuffer.byteLength > MAX_HTML_BYTES) {
    throw new Error("Shared HTML exceeds maximum allowed size (2 MB)");
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(decompressedBuffer);
}

const DRAFT_STORAGE_KEY = "onehtml.playground.draft";

export function savePlaygroundDraft(code) {
  try {
    const trimmed = (code || "").trim();
    const isDefault = !trimmed || Object.values(PLAYGROUND_TEMPLATES).some((tpl) => tpl.trim() === trimmed);
    if (isDefault) localStorage.removeItem(DRAFT_STORAGE_KEY);
    else localStorage.setItem(DRAFT_STORAGE_KEY, code);
  } catch {}
}

export function readPlaygroundDraft() {
  try {
    return localStorage.getItem(DRAFT_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function isUnsavedCustomDraft(state, incomingHtml = "") {
  const saved = readPlaygroundDraft();
  const candidate = (saved || state.playground?.code || "").trim();
  if (!candidate) return false;
  if (Object.values(PLAYGROUND_TEMPLATES).some((tpl) => tpl.trim() === candidate)) return false;
  if (state.playground?.loadedWorkHtml && state.playground.loadedWorkHtml.trim() === candidate) return false;
  if (incomingHtml && incomingHtml.trim() === candidate) return false;
  return Boolean(saved) || Boolean(state.playground?.dirtyDraft);
}

const PREVIEW_IMPORT_KEY = "onehtml.preview-import";

function takePreviewImport() {
  try {
    const text = sessionStorage.getItem(PREVIEW_IMPORT_KEY);
    if (!text) return "";
    sessionStorage.removeItem(PREVIEW_IMPORT_KEY);
    return text;
  } catch {
    return "";
  }
}

export function initPlaygroundState(state) {
  const imported = takePreviewImport();
  const savedDraft = imported || readPlaygroundDraft();
  if (imported) {
    try {
      localStorage.setItem("onehtml.playground.draft", imported);
    } catch {}
  }
  if (!state.playground) {
    state.playground = {
      code: savedDraft || PLAYGROUND_TEMPLATES.particles,
      autoRun: true,
      device: "desktop",
      status: "ready",
      statusText: "",
      errorMsg: "",
      activeWork: null,
      loadedWorkHtml: "",
      dirtyDraft: Boolean(savedDraft),
    };
  } else if (!state.playground.code) {
    state.playground.code = savedDraft || PLAYGROUND_TEMPLATES.particles;
    if (savedDraft) state.playground.dirtyDraft = true;
  }
}

export function createPlaygroundUI({ state, t, icon, toast, openUpload, openVersionUpload }) {
  initPlaygroundState(state);

  const container = document.getElementById("preview-playground");
  if (!container) return;

  const currentCode = state.playground.code || "";
  const codeBytes = new TextEncoder().encode(currentCode).length;

  container.innerHTML = `
    <div class="playground-hero">
      <div class="playground-hero-copy">
        <span class="eyebrow"><span class="eyebrow-dot"></span>${t("Interactive Sandbox", "交互式演练沙箱")}</span>
        <h2>${t("HTML Live Playground", "HTML 实时预览工作台")}</h2>
        <p>${t("Paste or drop any single-file HTML code on the left and see it run securely in the right-side sandbox.", "左侧直接粘贴、编写或拖入单文件 HTML 代码，右侧独立沙箱即时秒级渲染。")}</p>
      </div>
      <div class="playground-hero-stats">
        <span class="pill-tag">${icon("visual")}${t("Dual-domain Isolation", "双域沙箱安全隔离")}</span>
        <span class="pill-tag">${icon("game")}${t("Zero-install 60FPS", "零安装极速运行")}</span>
      </div>
    </div>
    <div id="pg-work-banner" class="pg-work-banner" hidden></div>
    <div id="pg-draft-confirm" class="pg-draft-confirm" hidden></div>

    <div class="playground-layout">
      <!-- Left Pane: Editor -->
      <section class="playground-pane playground-editor-pane" aria-label="${t("Code Editor", "代码编辑区")}">
        <div class="pane-header">
          <div class="pane-title-group">
            <span class="pane-title">${icon("code")}<span>${t("HTML Source", "HTML 源代码")}</span></span>
            <span class="code-size-badge" id="playground-size-badge" title="${currentCode.length} chars · ${formatByteSize(codeBytes)}">${formatByteSize(codeBytes)}</span>
          </div>
          <div class="pane-actions">
            <select class="playground-select" id="playground-template-select" title="${t("Choose template", "选择模板")}">
              <option value="">${t("Templates…", "示例模板…")}</option>
              <option value="arcade">${t("Mini Arcade Game Starter", "街机小游戏起步模板")}</option>
              <option value="utility">${t("Local Utility Tool Starter", "本地实用小工具起步模板")}</option>
              <option value="particles">${t("Particles (Canvas)", "粒子流光星空")}</option>
              <option value="clock">${t("Neon Cyber Clock", "极客霓虹时钟")}</option>
              <option value="physics">${t("Physics Balls", "弹性重力球物理")}</option>
              <option value="blank">${t("Blank Canvas", "空白画布")}</option>
            </select>
            <label class="playground-icon-btn" title="${t("Import .html file (or drag & drop into editor)", "导入 .html 文件（也支持直接拖入编辑器）")}" style="cursor:pointer;">
              ${icon("download")}<span>${t("Import .html", "导入 .html")}</span>
              <input type="file" id="pg-file-input" accept=".html,.htm,text/html" hidden>
            </label>
            <button class="playground-icon-btn" id="pg-btn-ai-paste" title="${t("Paste & unwrap Claude/GPT HTML (strips markdown fences & warns on external links)", "智能粘贴并清洗 Claude/GPT 代码（自动剥离 Markdown 围栏并检测外链）")}"><span>✨ ${t("Paste AI Code", "粘贴 AI 代码")}</span></button>
            <button class="playground-icon-btn" id="pg-btn-share" title="${t("Compress HTML into a shareable /preview#code=... snapshot link", "将当前 HTML 压缩为可分享的 /preview#code=... 快照链接")}">${icon("share")}<span>${t("Share Link", "分享链接")}</span></button>
            <button class="playground-icon-btn" id="pg-btn-copy" title="${t("Copy code", "复制代码")}">${icon("copy")}<span>${t("Copy", "复制")}</span></button>
            <button class="playground-icon-btn" id="pg-btn-clear" title="${t("Clear", "清空")}">${icon("close")}<span>${t("Clear", "清空")}</span></button>
          </div>
        </div>

        <div class="pg-ai-notice" id="pg-ai-notice" hidden role="status"></div>
        <div class="editor-wrapper" id="pg-editor-dropzone">
          <textarea
            id="playground-textarea"
            class="playground-textarea"
            spellcheck="false"
            autocomplete="off"
            autocorrect="off"
            autocapitalize="off"
            placeholder="${t("<!-- Paste single-file HTML code or drag an .html file here (supports inline <style> and <script>) -->", "<!-- 在此粘贴单文件 HTML 代码或拖入 .html 文件（支持内联 <style> 和 <script>） -->")}"
          >${escapeHtml(currentCode)}</textarea>
          <div class="pg-drop-hint" aria-hidden="true">${t("Drop .html file to import & preview", "释放鼠标以导入 .html 文件并即时预览")}</div>
        </div>

        <div class="pane-footer">
          <label class="auto-run-toggle">
            <input type="checkbox" id="pg-autorun-check" ${state.playground.autoRun ? "checked" : ""}>
            <span>${t("Live Auto-Run (400ms)", "实时自动渲染 (400ms)")}</span>
          </label>
          <div class="pane-footer-right">
            <span class="pg-autosave-badge" id="pg-autosave-badge" hidden></span><span class="pg-char-count" id="pg-char-count">${currentCode.length.toLocaleString()} ${t("chars", "字符")}</span>
            <button class="button button-primary" id="pg-btn-run">
              ${icon("play")}<span>${t("Run", "运行预览")}</span>
              <kbd class="shortcut-kbd">Ctrl+Enter</kbd>
            </button>
          </div>
        </div>
      </section>

      <!-- Right Pane: Live Sandbox -->
      <section class="playground-pane playground-preview-pane" aria-label="${t("Preview Sandbox", "沙箱预览区")}">
        <div class="pane-header">
          <div class="pane-title-group">
            <span class="pane-title">${icon("play")}<span>${t("Live Sandbox", "沙箱实时渲染")}</span></span>
            <div class="status-indicator ready" id="pg-status-indicator">
              <span class="status-dot"></span>
              <span class="status-label" id="pg-status-label">${t("Ready", "已就绪")}</span>
            </div>
          </div>
          <div class="pane-actions">
            <div class="device-switch" role="group" aria-label="${t("Device viewport", "视口尺寸")}">
              <button class="device-btn ${state.playground.device === "desktop" ? "active" : ""}" data-device="desktop" title="${t("Desktop (100%)", "桌面端 (100%)")}">${icon("monitor")}</button>
              <button class="device-btn ${state.playground.device === "tablet" ? "active" : ""}" data-device="tablet" title="${t("Tablet (768px)", "平板端 (768px)")}">${icon("grid")}</button>
              <button class="device-btn ${state.playground.device === "mobile" ? "active" : ""}" data-device="mobile" title="${t("Mobile (375px)", "移动端 (375px)")}">${icon("mobile")}</button>
            </div>
            <button class="playground-icon-btn" id="pg-btn-fullscreen" title="${t("Fullscreen", "全屏预览")}">${icon("fullscreen")}</button>
            <button class="playground-icon-btn" id="pg-btn-download" title="${t("Download HTML", "下载 HTML 文件")}">${icon("download")}</button>
            <button class="playground-icon-btn button-accent" id="pg-btn-submit" title="${t("Submit to OneHTML", "一键投稿至画廊")}">${icon("plus")}<span>${t("Submit", "一键投稿")}</span></button>
          </div>
        </div>

        <div class="stage-viewport device-${state.playground.device}" id="pg-stage-viewport">
          <div class="stage-frame-container" id="pg-frame-container"></div>
        </div>
      </section>
    </div>
    <details class="pg-faq-details">
      <summary>${t("How to host Claude Artifacts, ChatGPT & Cursor HTML in OneHTML Preview", "如何将 Claude Artifacts / ChatGPT / Cursor 生成的 HTML 一键预览与托管？")}</summary>
      <div class="pg-faq-grid">
        <div>
          <h4>${t("1. Smart AI Fence Unwrapping", "1. AI 代码围栏自动清洗")}</h4>
          <p>${t("Paste directly from Claude or ChatGPT — OneHTML automatically strips ```html fences, explanatory prose, and wraps bare fragments into a valid HTML5 document.", "直接从对话窗口复制粘贴即可，系统会自动剥离 ```html 代码围栏与多余文字，并为局部片段补全标准 HTML5 外壳。")}</p>
        </div>
        <div>
          <h4>${t("2. Zero-Trust Sandbox Execution", "2. 双域零信任安全沙箱")}</h4>
          <p>${t("Your preview runs on an isolated sandbox domain with strict CSP (connect-src 'none'). External CDN scripts are blocked for privacy and offline portability.", "预览代码运行在独立沙箱域名下并启用严格 CSP（禁用外网请求），保障隐私与单文件离线可移植性。")}</p>
        </div>
        <div>
          <h4>${t("3. Instant Snapshot vs Permanent /work Link", "3. 即时快照链接 vs 永久托管页")}</h4>
          <p>${t("Click Share Link for an instant /preview#code= URL, or click Submit to auto-fill title & category and publish a permanent /work/:slug & /embed/:id page.", "点击「分享链接」生成免登录代码快照，或点击「一键投稿」自动提取标题与分类发布永久 /work/:slug 与可嵌入 /embed/:id 页面。")}</p>
        </div>
      </div>
    </details>
  `;

  bindPlaygroundEvents({ state, t, icon, toast, openUpload, openVersionUpload });
  renderWorkBanner({ state, t, icon });
  executeRender({ state, t });
}

function isWorkEditableByUser(w, state) {
  if (!w) return false;
  if (w.canEdit) return true;
  if (!state?.user) return false;
  return state.user.role === "admin" || (w.author_id && state.user.id === w.author_id);
}

export function renderWorkBanner({ state, t, icon }) {
  const banner = document.getElementById("pg-work-banner");
  const submitSpan = document.querySelector("#pg-btn-submit span");
  const w = state.playground?.activeWork;
  const editable = isWorkEditableByUser(w, state);
  if (submitSpan) {
    submitSpan.textContent = editable
      ? t("Save update", "保存修改")
      : t("Submit", "一键投稿");
  }
  if (!banner) return;
  if (!w) {
    banner.hidden = true;
    banner.innerHTML = "";
    return;
  }
  banner.hidden = false;
  banner.innerHTML = `<div class="pg-work-banner-copy">${icon("code")}<span>${editable ? t("Editing work:", "正在编辑作品：") : t("Debugging work:", "正在调试作品：")} <strong>${escapeHtml(w.title)}</strong></span></div><div class="pg-draft-actions">${editable ? `<button type="button" class="button button-primary" id="pg-btn-save-edit">${icon("code")}<span>${t("Save changes to work", "保存修改到原作品")}</span></button><button type="button" class="button button-outline" id="pg-btn-remix-edit">${t("Save as new Remix", "另存为新作品 (Remix)")}</button>` : ""}<a class="playground-icon-btn" href="/work/${encodeURIComponent(w.id)}">${t("Back to work page", "返回作品详情页")}</a></div>`;
}

export async function loadSharedCodeFromHash({ hash = location.hash, state, t, icon, toast }) {
  const rawHash = String(hash ?? "");
  if (!rawHash.startsWith("#code=")) return false;
  initPlaygroundState(state);
  try {
    const html = await decodePlaygroundCode(rawHash);
    if (!html || !html.trim()) {
      throw new Error(t("Shared code link is empty.", "分享链接中的代码为空。"));
    }
    const applySharedCode = () => {
      state.playground.code = html;
      state.playground.loadedWorkHtml = html;
      state.playground.dirtyDraft = false;
      state.playground.activeWork = null;
      const textarea = document.getElementById("playground-textarea");
      if (textarea) textarea.value = html;
      updateSizeBadge(html);
      renderWorkBanner({ state, t, icon });
      const confirmBar = document.getElementById("pg-draft-confirm");
      if (confirmBar) {
        confirmBar.hidden = true;
        confirmBar.innerHTML = "";
      }
      executeRender({ state, t });
      toast?.(t("Loaded shared HTML snapshot into sandbox.", "已从分享链接载入 HTML 快照并渲染。"));
    };

    if (isUnsavedCustomDraft(state, html)) {
      const confirmBar = document.getElementById("pg-draft-confirm");
      if (confirmBar) {
        confirmBar.hidden = false;
        confirmBar.innerHTML = `<span>${t(
          "You have an unsaved local draft. Replace it with the shared HTML snapshot from URL?",
          "检测到本地有未保存的草稿，是否使用分享链接中的 HTML 快照覆盖当前代码？",
        )}</span><div class="pg-draft-actions"><button type="button" class="button button-primary" id="pg-confirm-overwrite">${t(
          "Load Shared Snapshot",
          "载入分享快照",
        )}</button><button type="button" class="button button-outline" id="pg-confirm-keep">${t(
          "Keep My Draft",
          "保留我的草稿",
        )}</button></div>`;
        document.getElementById("pg-confirm-overwrite")?.addEventListener("click", () => {
          savePlaygroundDraft(html);
          applySharedCode();
        });
        document.getElementById("pg-confirm-keep")?.addEventListener("click", () => {
          confirmBar.hidden = true;
          confirmBar.innerHTML = "";
          setStatus("ready", t("Kept local draft", "已保留本地草稿"));
        });
        setStatus("ready", t("Draft confirmation needed", "等待确认是否覆盖草稿"));
        return true;
      }
    }
    applySharedCode();
    return true;
  } catch (err) {
    setStatus("error", t("Invalid share link", "分享链接解析失败"));
    toast?.(
      t(
        "Could not decode shared #code= link. The link may be truncated or corrupted.",
        "无法解析 #code= 分享链接，链接可能不完整或已损坏。",
      ),
    );
    return false;
  }
}

export async function loadWorkIntoPlayground({ workId, workObj, state, t, icon, toast }) {
  if (!workId) return;
  initPlaygroundState(state);
  try {
    setStatus("rendering", t("Loading work source…", "正在加载作品源码…"));
    const versionsRes = await fetch(`/api/works/${encodeURIComponent(workId)}/versions`);
    if (!versionsRes.ok) throw new Error(t("Could not load work versions.", "无法加载作品版本。"));
    const versionsData = await versionsRes.json();
    const targetVersion =
      versionsData.versions?.find((v) => v.id === versionsData.current_version_id) ||
      versionsData.versions?.find((v) => v.status === "published") ||
      versionsData.versions?.[0];
    const targetVersionId = targetVersion?.id || versionsData.current_version_id;
    if (!targetVersionId) throw new Error(t("No archived source found for this work.", "该作品暂无可用源码存档。"));
    const srcRes = await fetch(`/api/works/${encodeURIComponent(workId)}/versions/${encodeURIComponent(targetVersionId)}/source`);
    if (!srcRes.ok) throw new Error(t("Could not load work source.", "无法读取作品源码。"));
    const srcData = await srcRes.json();
    const html = srcData.html || "";
    const origTitle = workObj?.title || versionsData.title || workId;
    const displayTitle = (state.lang === "zh" && workObj?.title_zh) ? workObj.title_zh : origTitle;

    const applyWorkSource = () => {
      state.playground.code = html;
      state.playground.loadedWorkHtml = html;
      state.playground.dirtyDraft = false;
      state.playground.activeWork = {
        id: workId,
        author_id: workObj?.author_id ?? versionsData.author_id ?? null,
        canEdit: Boolean(versionsData.can_submit),
        title: displayTitle,
        origTitle,
        category: workObj?.category || versionsData.category || "game",
        credit: workObj?.credit || versionsData.credit || "",
        license: workObj?.license || targetVersion?.license || versionsData.license || "",
        source_url: workObj?.source_url || targetVersion?.source_url || versionsData.source_url || "",
      };
      savePlaygroundDraft("");
      const textarea = document.getElementById("playground-textarea");
      if (textarea) textarea.value = html;
      updateSizeBadge(html);
      renderWorkBanner({ state, t, icon });
      const confirmBar = document.getElementById("pg-draft-confirm");
      if (confirmBar) { confirmBar.hidden = true; confirmBar.innerHTML = ""; }
      executeRender({ state, t });
      toast?.(t(`Loaded ${displayTitle} into sandbox.`, `已载入「${displayTitle}」到预览沙箱。`));
    };

    if (isUnsavedCustomDraft(state, html)) {
      const confirmBar = document.getElementById("pg-draft-confirm");
      if (confirmBar) {
        confirmBar.hidden = false;
        confirmBar.innerHTML = `<span>${t(`You have an unsaved local draft. Replace it with "${displayTitle}"?`, `检测到本地有未保存的自写草稿，是否用「${displayTitle}」覆盖当前代码？`)}</span><div class="pg-draft-actions"><button type="button" class="button button-primary" id="pg-confirm-overwrite">${t("Load & Replace Draft", "确认载入并覆盖")}</button><button type="button" class="button button-outline" id="pg-confirm-keep">${t("Keep My Draft", "保留我的草稿")}</button></div>`;
        document.getElementById("pg-confirm-overwrite")?.addEventListener("click", applyWorkSource);
        document.getElementById("pg-confirm-keep")?.addEventListener("click", () => {
          confirmBar.hidden = true;
          confirmBar.innerHTML = "";
          setStatus("ready", t("Kept local draft", "已保留本地草稿"));
        });
        setStatus("ready", t("Draft confirmation needed", "等待确认是否覆盖草稿"));
        return;
      }
    }
    applyWorkSource();
  } catch (err) {
    setStatus("error", err.message || t("Failed to load work", "加载失败"));
    toast?.(err.message || t("Could not load work into preview.", "加载作品源码失败。"));
  }
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function updateSizeBadge(code) {
  const badge = document.getElementById("playground-size-badge");
  const charCount = document.getElementById("pg-char-count");
  const len = (code || "").length;
  const bytes = new TextEncoder().encode(code || "").length;
  if (badge) {
    badge.textContent = formatByteSize(bytes);
    badge.title = `${len} chars · ${formatByteSize(bytes)}`;
    if (bytes > MAX_HTML_BYTES) {
      badge.classList.add("size-overflow");
    } else {
      badge.classList.remove("size-overflow");
    }
  }
  if (charCount) {
    const unit = document.documentElement.lang?.startsWith("zh") ? "字符" : "chars";
    charCount.textContent = `${len.toLocaleString()} ${unit}`;
  }
}

function setStatus(status, text = "") {
  const indicator = document.getElementById("pg-status-indicator");
  const label = document.getElementById("pg-status-label");
  if (!indicator || !label) return;
  indicator.className = `status-indicator ${status}`;
  label.textContent = text;
}

export function executeRender({ state, t }) {
  const container = document.getElementById("pg-frame-container");
  if (!container) return;

  clearTimeout(renderTimeout);
  renderTimeout = null;

  if (currentMessageListener) {
    window.removeEventListener("message", currentMessageListener);
    currentMessageListener = null;
  }

  const code = (state.playground.code || "").trim();
  const aiNotice = document.getElementById("pg-ai-notice");
  if (aiNotice) {
    const extUrls = code ? detectExternalNetworkUrls(code) : [];
    if (extUrls.length) {
      aiNotice.hidden = false;
      aiNotice.className = "pg-ai-notice is-warning";
      aiNotice.textContent = t(
        `Detected ${extUrls.length} external URL(s) (e.g. ${extUrls[0]}) — sandbox blocks network calls (connect-src none), so external CDN scripts will fail or render a blank screen. Inline them instead.`,
        `检测到 ${extUrls.length} 个外链资源（如 ${extUrls[0]}）— 零信任沙箱禁用外网请求，外部 CDN 脚本会加载失败导致黑屏，请改为内联代码。`
      );
    } else if (!aiNotice.dataset.keepMsg) {
      aiNotice.hidden = true;
      aiNotice.textContent = "";
    }
  }
  if (!code) {
    container.innerHTML = `
      <div class="pg-standby-placeholder">
        <span class="placeholder-icon">✳</span>
        <h3>${t("Waiting for HTML code", "等待输入代码…")}</h3>
        <p>${t("Paste single-file HTML or pick a template above.", "在左侧编辑框粘贴单文件 HTML，或从上方选择示例。")}</p>
      </div>
    `;
    setStatus("ready", t("Empty", "空白"));
    return;
  }

  setStatus("rendering", t("Rendering…", "正在渲染…"));
  container.innerHTML = "";

  const frame = document.createElement("iframe");
  frame.id = "pg-live-frame";
  frame.className = "playground-iframe";
  frame.setAttribute("sandbox", "allow-scripts allow-pointer-lock allow-modals allow-downloads");
  frame.setAttribute("allow", "fullscreen; autoplay");
  frame.referrerPolicy = "no-referrer";
  frame.title = "OneHTML Live Sandbox";

  let hasSent = false;

  if (state.sandboxOrigin) {
    renderTimeout = setTimeout(() => {
      if (!hasSent) {
        setStatus("error", t("Sandbox timeout — click Run to retry", "沙箱加载超时，请点击运行重试"));
      }
    }, 10000);

    currentMessageListener = (event) => {
      // Strictly verify the message originates from this exact iframe instance
      if (event.source !== frame.contentWindow) return;
      // Sandboxed iframes without allow-same-origin report opaque origin "null"
      if (
        event.origin !== "null" &&
        event.origin !== state.sandboxOrigin &&
        event.origin !== location.origin
      ) {
        return;
      }

      if (event.data?.type === "onehtml:preview:ready" && !hasSent) {
        hasSent = true;
        try {
          // Opaque sandbox origin requires "*" targetOrigin; event.source check above secures the channel
          frame.contentWindow.postMessage(
            { type: "onehtml:preview:render", html: code },
            "*",
          );
        } catch (err) {
          clearTimeout(renderTimeout);
          setStatus("error", t("Communication error", "通信异常"));
        }
      } else if (event.data?.type === "onehtml:preview:rendered") {
        clearTimeout(renderTimeout);
        const now = new Date();
        const timeStr = now.toTimeString().split(" ")[0];
        setStatus("ready", `${t("Rendered", "已渲染")} ${timeStr}`);
      } else if (event.data?.type === "onehtml:preview:runtime-error") {
        clearTimeout(renderTimeout);
        setStatus("error", `${t("Runtime Error", "报错")}: ${event.data.message || ""}`);
      } else if (event.data?.type === "onehtml:preview:error") {
        clearTimeout(renderTimeout);
        setStatus("error", event.data.message || t("Render failed", "渲染失败"));
      }
    };

    window.addEventListener("message", currentMessageListener);
    frame.src = `${state.sandboxOrigin}/preview?_t=${Date.now()}`;
  } else {
    frame.addEventListener(
      "load",
      () => {
        const now = new Date();
        const timeStr = now.toTimeString().split(" ")[0];
        setStatus("ready", `${t("Rendered", "已渲染")} ${timeStr}`);
      },
      { once: true },
    );
    frame.srcdoc = code;
  }

  container.appendChild(frame);
}

function bindPlaygroundEvents({ state, t, icon, toast, openUpload, openVersionUpload }) {
  const textarea = document.getElementById("playground-textarea");
  const dropzone = document.getElementById("pg-editor-dropzone");
  const fileInput = document.getElementById("pg-file-input");
  const templateSelect = document.getElementById("playground-template-select");
  const btnRun = document.getElementById("pg-btn-run");
  const btnAiPaste = document.getElementById("pg-btn-ai-paste");
  const aiNotice = document.getElementById("pg-ai-notice");
  const btnShare = document.getElementById("pg-btn-share");
  const btnCopy = document.getElementById("pg-btn-copy");
  const btnClear = document.getElementById("pg-btn-clear");
  const autorunCheck = document.getElementById("pg-autorun-check");
  const btnFullscreen = document.getElementById("pg-btn-fullscreen");
  const btnDownload = document.getElementById("pg-btn-download");
  const btnSubmit = document.getElementById("pg-btn-submit");
  const stageViewport = document.getElementById("pg-stage-viewport");

  if (!textarea) return;

  async function loadHtmlFile(file) {
    if (!file) return;
    if (file.size > MAX_HTML_BYTES) {
      toast(t("Please keep your file under 2 MB.", "文件不能超过 2 MB。"));
      return;
    }
    if (!/\.html?$/i.test(file.name) && file.type !== "text/html") {
      toast(t("Please choose an HTML file.", "请选择 HTML 文件。"));
      return;
    }
    const text = await file.text();
    state.playground.code = text;
    state.playground.dirtyDraft = true;
    state.playground.activeWork = null;
    savePlaygroundDraft(text);
    renderWorkBanner({ state, t, icon });
    textarea.value = text;
    updateSizeBadge(text);
    executeRender({ state, t });
    toast(t(`Loaded ${file.name}`, `已导入 ${file.name}`));
  }

  fileInput?.addEventListener("change", (e) => {
    loadHtmlFile(e.target.files?.[0]);
    e.target.value = "";
  });

  dropzone?.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("drag-over");
  });
  dropzone?.addEventListener("dragleave", () => {
    dropzone.classList.remove("drag-over");
  });
  dropzone?.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("drag-over");
    loadHtmlFile(e.dataTransfer.files?.[0]);
  });

  // Handle Tab key and Ctrl/Cmd+Enter in textarea
  textarea.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      textarea.value = textarea.value.substring(0, start) + "  " + textarea.value.substring(end);
      textarea.selectionStart = textarea.selectionEnd = start + 2;
      triggerInput();
    } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      executeRender({ state, t });
    } else if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) {
      e.preventDefault();
      btnDownload?.click();
    }
  });

  function triggerInput() {
    state.playground.code = textarea.value;
    state.playground.dirtyDraft = true;
    savePlaygroundDraft(state.playground.code);
    const saveBadge = document.getElementById("pg-autosave-badge");
    if (saveBadge) {
      saveBadge.hidden = false;
      saveBadge.textContent = t("Draft saved", "草稿已自动保存");
    }
    updateSizeBadge(state.playground.code);

    if (state.playground.autoRun) {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        executeRender({ state, t });
      }, 400);
    }
  }

  function showAiNotice(result) {
    if (!aiNotice) return;
    const msgs = [];
    if (result.strippedFence) {
      msgs.push(t("Stripped Markdown fences/prose from AI output.", "已自动剥离 AI 回复中的 Markdown 代码围栏与说明文字。"));
    }
    if (result.wrappedShell) {
      msgs.push(t("Wrapped partial snippet in a responsive HTML5 shell.", "已为局部片段自动补全响应式 HTML5 文档外壳。"));
    }
    if (result.hasExternalNetwork) {
      msgs.push(t(`Detected ${result.externalUrls.length} external URL(s) — sandbox blocks network calls (connect-src 'none').`, `检测到 ${result.externalUrls.length} 个外链资源 — 零信任沙箱已禁用外网请求（connect-src 'none'）。`));
    }
    if (!msgs.length) {
      aiNotice.hidden = true;
      aiNotice.textContent = "";
      return;
    }
    aiNotice.hidden = false;
    aiNotice.className = result.hasExternalNetwork ? "pg-ai-notice is-warning" : "pg-ai-notice";
    aiNotice.textContent = msgs.join(" ");
  }

  function applyUnwrappedCode(rawText, { onlyIfWrapped = false } = {}) {
    const result = unwrapAiHtmlArtifact(rawText);
    if (onlyIfWrapped && !result.strippedFence && !result.wrappedShell) {
      if (result.hasExternalNetwork) showAiNotice(result);
      return false;
    }
    state.playground.code = result.html;
    state.playground.dirtyDraft = true;
    state.playground.activeWork = null;
    savePlaygroundDraft(result.html);
    renderWorkBanner({ state, t, icon });
    textarea.value = result.html;
    updateSizeBadge(result.html);
    executeRender({ state, t });
    showAiNotice(result);
    return true;
  }

  textarea.addEventListener("paste", (e) => {
    const pasted = e.clipboardData?.getData("text/plain");
    if (!pasted) return;
    const replacingAll =
      !textarea.value.trim() ||
      (textarea.selectionStart === 0 && textarea.selectionEnd === textarea.value.length);
    if (!replacingAll) return;
    if (applyUnwrappedCode(pasted, { onlyIfWrapped: true })) {
      e.preventDefault();
      toast(t("AI HTML unwrapped and rendered!", "已自动清洗 AI 代码并渲染预览！"));
    }
  });

  btnAiPaste?.addEventListener("click", async () => {
    let raw = "";
    try {
      raw = await navigator.clipboard.readText();
    } catch {
      raw = "";
    }
    if (!raw || !raw.trim()) {
      raw = textarea.value;
    }
    if (!raw || !raw.trim()) {
      toast(t("Clipboard is empty. Paste AI code into the editor first.", "剪贴板为空，请先复制 AI 代码或直接粘贴到编辑器。"));
      return;
    }
    applyUnwrappedCode(raw, { onlyIfWrapped: false });
    toast(t("AI HTML cleaned & ready in sandbox!", "AI 代码已清洗并在沙箱运行！"));
  });

  textarea.addEventListener("input", triggerInput);

  autorunCheck?.addEventListener("change", (e) => {
    state.playground.autoRun = e.target.checked;
    if (state.playground.autoRun) {
      executeRender({ state, t });
    }
  });

  btnRun?.addEventListener("click", () => {
    executeRender({ state, t });
  });

  templateSelect?.addEventListener("change", (e) => {
    const key = e.target.value;
    if (!key) return;
    if (PLAYGROUND_TEMPLATES[key] !== undefined) {
      state.playground.code = PLAYGROUND_TEMPLATES[key];
      state.playground.dirtyDraft = false;
      state.playground.activeWork = null;
      savePlaygroundDraft("");
      renderWorkBanner({ state, t, icon });
      textarea.value = state.playground.code;
      updateSizeBadge(state.playground.code);
      executeRender({ state, t });
      toast(t("Preset sample loaded.", "预设示例已载入。"));
    }
    e.target.value = "";
  });

  btnShare?.addEventListener("click", async () => {
    const code = textarea.value;
    if (!code || !code.trim()) {
      toast(t("Please write or paste HTML code before sharing.", "请先编写或粘贴 HTML 代码再生成分享链接。"));
      return;
    }
    try {
      const encoded = await encodePlaygroundCode(code);
      const sharePath = `/preview#code=${encoded}`;
      const shareUrl = `${location.origin}${sharePath}`;
      try {
        history.replaceState(null, "", sharePath);
      } catch {}
      try {
        await navigator.clipboard.writeText(shareUrl);
        toast(
          t(
            "Shareable snapshot link copied to clipboard!",
            "可分享的代码快照链接已复制到剪贴板！",
          ),
        );
      } catch {
        toast(shareUrl);
      }
    } catch (err) {
      toast(
        err.message ||
          t("Could not generate share link in this browser.", "当前浏览器暂不支持生成压缩分享链接。"),
      );
    }
  });

  btnCopy?.addEventListener("click", async () => {
    const code = textarea.value;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      toast(t("HTML code copied to clipboard.", "HTML 代码已复制到剪贴板。"));
    } catch {
      toast(t("Copy failed, please select and copy manually.", "复制失败，请手动选择复制。"));
    }
  });

  btnClear?.addEventListener("click", () => {
    state.playground.code = "";
    state.playground.dirtyDraft = false;
    state.playground.activeWork = null;
    savePlaygroundDraft("");
    renderWorkBanner({ state, t, icon });
    textarea.value = "";
    updateSizeBadge("");
    executeRender({ state, t });
    toast(t("Editor cleared.", "编辑框已清空。"));
  });

  document.querySelectorAll(".device-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".device-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const dev = btn.dataset.device;
      state.playground.device = dev;
      if (stageViewport) {
        stageViewport.className = `stage-viewport device-${dev}`;
      }
    });
  });

  const showDocumentView = (target, on) => {
    target.classList.toggle("is-document-view", on);
    target.querySelector(".document-exit")?.remove();
    document.documentElement.classList.toggle("pg-document-open", on);
    if (!on) {
      if (target._restoreParent) {
        target._restoreParent.appendChild(target);
        target._restoreParent = null;
      }
      return;
    }
    if (target.parentElement !== document.body) {
      target._restoreParent = target.parentElement;
      document.body.appendChild(target);
    }
    const exit = document.createElement("button");
    exit.type = "button";
    exit.className = "document-exit";
    exit.textContent = t("Back", "返回");
    exit.addEventListener("click", (event) => {
      event.stopPropagation();
      showDocumentView(target, false);
    });
    target.appendChild(exit);
  };

  btnFullscreen?.addEventListener("click", () => {
    const target = stageViewport || document.getElementById("pg-frame-container");
    if (!target) return;
    const phone = window.matchMedia("(hover: none) and (pointer: coarse), (max-width: 800px)").matches;
    if (phone) {
      showDocumentView(target, !target.classList.contains("is-document-view"));
      return;
    }
    if (!document.fullscreenElement) {
      const request = target.requestFullscreen?.({ navigationUI: "hide" }) || target.webkitRequestFullscreen?.();
      if (request?.catch) request.catch(() => showDocumentView(target, true));
    } else {
      document.exitFullscreen?.() || document.webkitExitFullscreen?.();
    }
  });

  btnDownload?.addEventListener("click", () => {
    const code = state.playground.code;
    if (!code.trim()) {
      toast(t("Please input HTML code first.", "请先编写或粘贴代码。"));
      return;
    }
    const blob = new Blob([code], { type: "text/html;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "onehtml-playground.html";
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast(t("Downloading onehtml-playground.html…", "正在下载单文件 HTML…"));
  });

  function submitAsNewOrRemix() {
    const code = state.playground.code || "";
    if (!code.trim()) {
      toast(t("Please write or paste code first.", "请先编写或粘贴 HTML 代码。"));
      return;
    }
    const byteLength = new TextEncoder().encode(code).length;
    if (byteLength > MAX_HTML_BYTES) {
      toast(t("The HTML file must be smaller than 2 MB.", "HTML 文件不能超过 2 MB。"));
      return;
    }
    let uploadPreset = null;
    const origWork = state.playground.activeWork;
    if (origWork && origWork.id) {
      const fullWork = state.works?.find((w) => w.id === origWork.id) || origWork;
      const origTitle = origWork.origTitle || origWork.title || fullWork.title || origWork.id;
      const origSourceUrl = fullWork.source_url || origWork.source_url || "";
      uploadPreset = {
        id: origWork.id,
        title: `${origTitle} (Remix)`.slice(0, 80),
        category: fullWork.category || origWork.category || "game",
        credit: fullWork.credit || origWork.credit || "",
        license: fullWork.license || origWork.license || "",
        variant: "adapted",
        source_url: `${location.origin}/work/${origWork.id}`,
        adaptation_note: `Remixed from "${origTitle}" (${location.origin}/work/${origWork.id}) in OneHTML Live Playground.`,
        source_note: origSourceUrl ? `Original upstream source: ${origSourceUrl}` : "",
      };
    } else {
      const extracted = extractWorkMetaFromHtml(code);
      uploadPreset = {
        title: extracted.title || "",
        description: extracted.description || "",
        category: extracted.category || "visual",
        isExtractedMeta: true,
      };
    }
    if (!state.user) {
      savePendingSubmitDraft(code, uploadPreset);
      toast(t("Draft saved locally! Sign in to auto-fill and publish.", "代码与元数据已暂存本地！登录后将自动回填投稿表单。"));
    }
    if (typeof openUpload === "function") {
      openUpload(null, code, uploadPreset);
    }
  }

  function submitCurrentWorkOrNew() {
    const code = state.playground.code || "";
    if (!code.trim()) {
      toast(t("Please write or paste code first.", "请先编写或粘贴 HTML 代码。"));
      return;
    }
    const byteLength = new TextEncoder().encode(code).length;
    if (byteLength > MAX_HTML_BYTES) {
      toast(t("The HTML file must be smaller than 2 MB.", "HTML 文件不能超过 2 MB。"));
      return;
    }
    const origWork = state.playground.activeWork;
    if (origWork && origWork.id && isWorkEditableByUser(origWork, state) && typeof openVersionUpload === "function") {
      openVersionUpload(origWork.id, code);
      return;
    }
    submitAsNewOrRemix();
  }

  btnSubmit?.addEventListener("click", submitCurrentWorkOrNew);
  document.getElementById("pg-work-banner")?.addEventListener("click", (e) => {
    if (e.target.closest("#pg-btn-save-edit")) {
      submitCurrentWorkOrNew();
    } else if (e.target.closest("#pg-btn-remix-edit")) {
      submitAsNewOrRemix();
    }
  });
}
