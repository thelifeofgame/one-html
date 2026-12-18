const body = document.body;
const WAVES = JSON.parse(body.dataset.waves);
const byId = (id) => document.getElementById(id);
const scene = byId("scene");
const elTo = byId("input-to");
const elFrom = byId("input-from");
const elMsg = byId("input-msg");
const elBtnSound = byId("btn-sound");
const siteOrigin = body.dataset.siteOrigin || location.origin;

function detectInitialLang() {
  const explicit = body.dataset.explicitLang;
  if (explicit === "zh" || explicit === "en") return explicit;
  if (body.dataset.initialMode === "playback") {
    return body.dataset.initialLang === "zh" ? "zh" : "en";
  }
  try {
    const saved = localStorage.getItem("onehtml.lang");
    if (saved === "zh" || saved === "en") return saved;
  } catch {}
  return navigator.language?.toLowerCase().startsWith("zh") ? "zh" : "en";
}

const state = {
  lang: detectInitialLang(),
  waveId: WAVES[body.dataset.initialWave] ? body.dataset.initialWave : "xmas",
  mode: body.dataset.initialMode === "playback" ? "playback" : "studio",
  to: elTo.value.trim(),
  from: elFrom.value.trim(),
  msg: elMsg.value.trim(),
  wishIndex: 0,
  soundOn: false,
  audioCtx: null,
};

const t = (en, zh) => (state.lang === "zh" ? zh : en);
const elToast = byId("card-toast");
let toastTimer;
function showToast(text) {
  elToast.textContent = text;
  elToast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elToast.classList.remove("is-visible"), 2600);
}

// Web Audio procedural festive chime + firework boom (zero external files)
function ensureAudio() {
  if (!state.audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) state.audioCtx = new AudioCtx();
  }
  if (state.audioCtx && state.audioCtx.state === "suspended") {
    state.audioCtx.resume().catch(() => {});
  }
  return state.audioCtx;
}

function playBoomSound(intensity = 1) {
  if (!state.soundOn) return;
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;

  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(115 + Math.random() * 40, now);
  osc.frequency.exponentialRampToValueAtTime(28, now + 0.24);
  gain.gain.setValueAtTime(0.11 * intensity, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.29);

  const dur = 0.22;
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    const env = Math.pow(1 - i / data.length, 2.2);
    data[i] = (Math.random() * 2 - 1) * env * 0.25;
  }
  const noise = ac.createBufferSource();
  noise.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800 + Math.random() * 1400;
  const nGain = ac.createGain();
  nGain.gain.setValueAtTime(0.08 * intensity, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ac.destination);
  noise.start(now);
}

function playFestiveChime() {
  if (!state.soundOn) return;
  const ac = ensureAudio();
  if (!ac) return;
  const notes =
    state.waveId === "xmas"
      ? [523.25, 659.25, 783.99, 1046.5]
      : state.waveId === "spring"
        ? [523.25, 587.33, 659.25, 783.99, 1046.5]
        : [587.33, 739.99, 880.0, 1174.66];
  const now = ac.currentTime;
  notes.forEach((freq, idx) => {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now + idx * 0.09);
    g.gain.setValueAtTime(0.0001, now + idx * 0.09);
    g.gain.linearRampToValueAtTime(0.055, now + idx * 0.09 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.45);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now + idx * 0.09);
    osc.stop(now + idx * 0.09 + 0.48);
  });
}

// Keep the renderer self-contained so a downloaded card can run it offline too.
function createSky(canvas, onBurst = () => {}) {
  const ctx = canvas.getContext("2d");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const colors = {
    xmas: ["#ffcf85", "#abdfff", "#ffedb5", "#ffc08c"],
    newyear: ["#ffc775", "#d6acff", "#ff90c7", "#87caff"],
    spring: ["#ffb851", "#ff7767", "#ffde86", "#ffa372"],
  };
  let w, h, skyWidth, theme, palette, stars, nextLaunch, frameId;
  let shells = [];
  let side = 0;

  function resize() {
    const scale = Math.min(devicePixelRatio, 2);
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    const nextSky = canvas.parentElement.clientWidth;
    if (nextWidth === w && nextHeight === h && nextSky === skyWidth) return;
    w = nextWidth;
    h = nextHeight;
    skyWidth = nextSky;
    canvas.width = w * scale;
    canvas.height = h * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    stars = Array.from({length: Math.min(550, w * h / 2800)}, () => ({
      x: Math.random() * w, y: Math.random() * h,
      size: Math.pow(Math.random(), 3) * 1.6 + .45,
      phase: Math.random() * 6.28,
    }));
    reset(theme);
  }

  function launch(x, y, delay = 0, radius = 1) {
    if (!w || !h) return;
    const t = performance.now() + (motion.matches ? -650 : delay);
    const r = Math.min(skyWidth * .18, h * .19, 210) * radius;
    const color = palette[delay < 0 ? shells.length % palette.length : Math.floor(Math.random() * palette.length)];
    const count = w < 600 ? 70 : 124;
    const rays = Array.from({length: count}, (_, i) => {
      const angle = i * Math.PI * 2 / count + Math.random() * .07;
      const speed = r * (i % 3 ? .72 + .3 * Math.random() : .3 + .45 * Math.random());
      return {
        dx: Math.cos(angle) * speed,
        dy: Math.sin(angle) * speed,
        life: 1.35 + Math.random() * 1.25,
        thickness: .5 + Math.random() * .95,
      };
    });
    shells.push({x, y, t, r, color, rays, sounded: delay < 0});
    if (shells.length > 9) shells.shift();
    requestFrame();
  }

  function autoLaunch(delay = 0) {
    const left = side++ % 2 === 0;
    const edge = .06 + Math.random() * .09;
    launch((left ? edge : 1 - edge) * skyWidth,
      (.18 + Math.random() * .23) * h, delay, .72 + Math.random() * .43);
  }

  function reset(id) {
    theme = id;
    palette = colors[id];
    shells = [];
    if (!w) return;
    launch(skyWidth * .105, h * .24, -490, .92);
    launch(skyWidth * .89, h * .41, -180, .82);
    nextLaunch = performance.now() + 800;
  }

  function salvo() {
    resize();
    for (let i = 0; i < 5; i++) {
      launch((.1 + i * .2) * skyWidth, (.14 + Math.random() * .22) * h, 500 + i * 190);
    }
  }

  function glow(x, y, radius, color) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color + "00");
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function burst(shell, age) {
    const { x, y, color, rays, r } = shell;
    if (age < 0) {
      if (age < -.5) return;
      const trail = age * age * (h * .75 - y) * 4;
      ctx.globalAlpha = 1 + age * 2;
      ctx.fillStyle = color;
      ctx.fillRect(x, y + trail, 1, 16);
      glow(x, y + trail, 4, color);
      return;
    }
    if (!shell.sounded) {
      onBurst();
      shell.sounded = true;
    }
    ctx.globalAlpha = Math.max(0, .26 - age * .2);
    glow(x, y, r, color);
    ctx.globalAlpha = Math.max(0, 1 - age * 1.3);
    glow(x, y, r * .22, "#fff2be");
    // Exponential drag on the radial blast, then a gentle fall with gravity.
    const distance = 1 - Math.exp(-age * 2.8);
    const fall = age * age * r * .12;
    ctx.strokeStyle = ctx.fillStyle = color;
    for (const ray of rays) {
      if (age >= ray.life) continue;
      const px = x + ray.dx * distance;
      const py = y + ray.dy * distance + fall;
      const bright = Math.min(1, (ray.life - age) * .8);
      ctx.lineWidth = ray.thickness;
      ctx.globalAlpha = bright * .63;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(x + ray.dx * distance * .7, y + ray.dy * distance * .7 + fall * .24,
        x + ray.dx * distance * .23, y + ray.dy * distance * .23);
      ctx.stroke();
      ctx.globalAlpha = bright * (.76 + .24 * Math.cos(age * 9 + ray.dx));
      ctx.fillRect(px, py, ray.thickness * 1.55, ray.thickness * 1.55);
      for (let j = 0; j < 4; j++) {
        const f = .24 + .76 * ((j * .26 + ray.life) % 1);
        ctx.fillRect(x + ray.dx * distance * f, y + ray.dy * distance * f + fall * f ** 3, 1.2, 1.2);
      }
    }
  }

  function requestFrame() {
    if (!frameId) frameId = requestAnimationFrame(draw);
  }

  function draw(now) {
    frameId = 0;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    const clock = motion.matches ? 0 : now / 1000;
    for (const s of stars) {
      const snow = theme === "xmas" && s.size > 1.45;
      const x = s.x + (snow ? Math.sin(clock + s.phase) * 7 : 0);
      const y = snow ? (s.y + clock * s.size * 7) % h : s.y;
      if (!snow && y > h * .7) continue;
      ctx.globalAlpha = .48 + Math.cos(s.phase + clock * 1.2) * .32;
      ctx.fillStyle = "#fff4db";
      ctx.fillRect(x, y, s.size, s.size);
      if (s.size > 1.88) {
        glow(x, y, 5, "#ffdc93");
        ctx.fillRect(x - 3, y, 7, .7);
        ctx.fillRect(x, y - 4, .7, 9);
      }
    }
    if (!motion.matches && now > nextLaunch) {
      autoLaunch(500);
      nextLaunch = now + 1120;
    }
    shells = shells.filter(shell => now - shell.t < 2600);
    for (const shell of shells) burst(shell, (now - shell.t) / 1000);
    ctx.globalAlpha = 1;
    if (!motion.matches) requestFrame();
  }

  motion.addEventListener("change", requestFrame);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(canvas.parentElement);
  canvas.parentElement.addEventListener("click", (event) => {
    const bounds = canvas.getBoundingClientRect();
    launch(event.clientX - bounds.left, event.clientY - bounds.top, 450);
  });
  return { reset, salvo, autoLaunch };
}

const sky = createSky(byId("fireworks-canvas"), playBoomSound);
const wave = () => WAVES[state.waveId];
const wishes = () => t(wave().wishesEn, wave().wishesZh);
const defaultTo = () => t(wave().defaultToEn, wave().defaultToZh);
const defaultFrom = () => t(wave().defaultFromEn, wave().defaultFromZh);
const presets = new Set(Object.values(WAVES).flatMap(w => [...w.wishesEn, ...w.wishesZh]));

function updateCountdown() {
  if (state.mode !== "playback") return;
  const seconds = Math.floor((Date.parse(wave().targetIso) - Date.now()) / 1000);
  const days = Math.floor(seconds / 86400);
  const clock = [seconds / 3600, seconds / 60, seconds]
    .map((n, i) => String(Math.floor(n) % (i ? 60 : 24)).padStart(2, "0")).join(":");
  byId("display-countdown").textContent = seconds > 0
    ? t(`${days}d ${clock} until ${wave().nameEn}`, `距离${wave().nameZh}还有 ${days} 天 ${clock}`)
    : "";
}

function syncGreeting() {
  byId("display-to").textContent = state.to || defaultTo();
  byId("display-from").textContent = state.from || defaultFrom();
  const message = state.msg || wishes()[0];
  byId("display-msg").textContent = message;
  const long = message.length > 100 || message.split("\n").length > 4 ||
    (message.length > 55 && /[一-鿿]/.test(message));
  scene.querySelector(".greeting").classList.toggle("long", long);
  byId("char-count").textContent = `${elMsg.value.length} / ${elMsg.maxLength}`;
}

function syncDisplay() {
  document.documentElement.lang = t("en", "zh-CN");
  body.className = `card-body theme-${state.waveId} mode-${state.mode}`;
  document.querySelectorAll("[data-en]").forEach(el => {
    el.textContent = el.dataset[state.lang];
  });
  document.querySelectorAll(".wave-tab").forEach(button => {
    button.setAttribute("aria-pressed", button.dataset.wave === state.waveId);
  });
  elBtnSound.title = t("Toggle sound", "切换音效");
  byId("btn-lang").title = t("切换到中文", "Switch to English");
  scene.setAttribute("aria-label", t("Greeting card", "贺卡"));
  elTo.placeholder = t("Their name", "对方的名字");
  elFrom.placeholder = t("Your name", "你的名字");
  elMsg.placeholder = t("Write a wish…", "写下你的祝福…");
  elMsg.value = state.msg;
  byId("display-title").textContent = t(wave().greeting, wave().greetingZh || wave().greeting);
  byId("display-date").textContent = wave().dateLabel;
  scene.querySelector("img").src = `/card-art/${state.waveId}.webp`;
  syncGreeting();
  updateCountdown();
}

function buildShareUrl() {
  const url = new URL("/card", siteOrigin);
  url.searchParams.set("t", state.waveId);
  url.searchParams.set("to", state.to || defaultTo());
  if (state.from) url.searchParams.set("from", state.from);
  url.searchParams.set("msg", state.msg || wishes()[0]);
  url.searchParams.set("lang", state.lang);
  url.searchParams.set("play", "1");
  return url.toString();
}

function studioUrl() {
  return `${siteOrigin}/card?t=${state.waveId}&lang=${state.lang}`;
}

async function copyShareLink() {
  const text = buildShareUrl();
  try {
    await navigator.clipboard.writeText(text);
    showToast(t("Card link copied", "贺卡链接已复制"));
  } catch {
    const field = byId("share-url-input");
    field.value = text;
    byId("share-output").showModal();
    field.select();
  }
}

async function fetchText(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not load ${path}`);
  return response.text();
}

async function inlineFile(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not load ${path}`);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function downloadStandaloneHtml() {
  const button = byId("btn-download-html");
  button.disabled = true;
  const id = state.waveId;
  const lang = document.documentElement.lang;
  const titleFont = lang === "zh-CN" && wave().greetingZh ? "spring-title.woff" : "great-vibes.woff2";
  const titleLicense = titleFont.split(".")[0] + "-LICENSE.txt";
  const offlineScene = scene.cloneNode(true);
  offlineScene.querySelector(".countdown").remove();
  offlineScene.querySelector("canvas").removeAttribute("width");
  offlineScene.querySelector("canvas").removeAttribute("height");
  const cta = document.createElement("a");
  cta.href = studioUrl();
  cta.className = "primary";
  cta.textContent = t("Make Your Own · OneHTML", "我也做一个 · OneHTML");
  try {
    const [stylesheet, art, scriptFont, uiFont, headingLicense, uiLicense] = await Promise.all([
      fetchText(document.querySelector('link[rel="stylesheet"]').href),
      inlineFile(offlineScene.querySelector("img").src),
      inlineFile(`/card-art/${titleFont}`),
      inlineFile("/card-art/inter.woff2"),
      fetchText(`/card-art/${titleLicense}`),
      fetchText("/card-art/inter-LICENSE.txt"),
    ]);
    const css = stylesheet
      .replace(`/card-art/${titleFont}`, scriptFont)
      .replace("/card-art/inter.woff2", uiFont);
    offlineScene.querySelector("img").src = art;
    const html = `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${offlineScene.querySelector("h1").textContent} · OneHTML</title>
<style>/* ${headingLicense}
${uiLicense} */
${css}</style></head>
<body class="mode-playback theme-${id}">
<main class="card-stage">${offlineScene.outerHTML}</main>
<aside class="playback-actions"><div>${cta.outerHTML}</div></aside>
<script>(${createSky})(document.getElementById("fireworks-canvas")).reset("${id}");</script>
</body></html>`;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([html], {type: "text/html;charset=utf-8"}));
    link.download = `onehtml-${id}-card.html`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    showToast(t("Offline card saved", "已导出离线贺卡"));
  } catch {
    showToast(t("Unable to save the card. Please try again.", "贺卡导出失败，请重试"));
  } finally {
    button.disabled = false;
  }
}

function playSalvo() {
  sky.salvo();
  playFestiveChime();
}

function updateAddress() {
  const url = new URL(state.mode === "studio" ? studioUrl() : buildShareUrl());
  history.replaceState(null, "", url.pathname + url.search);
}

let editorScroll = 0;
function switchMode(mode) {
  if (mode === "playback") editorScroll = window.scrollY;
  state.mode = mode;
  syncDisplay();
  updateAddress();
  window.scrollTo(0, mode === "playback" ? 0 : editorScroll);
  if (mode === "playback") {
    requestAnimationFrame(playSalvo);
    byId("btn-toggle-studio").focus({preventScroll: true});
  } else {
    byId("btn-preview-play").focus({preventScroll: true});
  }
}

byId("btn-lang").addEventListener("click", () => {
  const selectedWish = wishes().indexOf(state.msg);
  if (selectedWish !== -1) state.wishIndex = selectedWish;
  state.lang = t("zh", "en");
  try {
    localStorage.setItem("onehtml.lang", state.lang);
  } catch {}
  if (!state.msg || presets.has(state.msg)) state.msg = wishes()[state.wishIndex];
  syncDisplay();
  updateAddress();
});

document.querySelectorAll(".wave-tab").forEach(button => {
  button.addEventListener("click", () => {
    if (button.dataset.wave === state.waveId) return;
    state.waveId = button.dataset.wave;
    state.wishIndex = 0;
    if (!state.msg || presets.has(state.msg)) state.msg = wishes()[0];
    syncDisplay();
    updateAddress();
    sky.reset(state.waveId);
    playFestiveChime();
  });
});

byId("card-form").addEventListener("input", () => {
  state.to = elTo.value.trim();
  state.from = elFrom.value.trim();
  state.msg = elMsg.value.trim();
  syncGreeting();
});

byId("btn-random-wish").addEventListener("click", () => {
  state.wishIndex = (state.wishIndex + 1) % wishes().length;
  elMsg.value = state.msg = wishes()[state.wishIndex];
  syncGreeting();
  sky.autoLaunch(420);
});

byId("card-form").addEventListener("submit", e => {
  e.preventDefault();
  copyShareLink();
  playSalvo();
});
byId("btn-download-html").addEventListener("click", downloadStandaloneHtml);
byId("btn-preview-play").addEventListener("click", () => switchMode("playback"));
byId("btn-toggle-studio").addEventListener("click", () => switchMode("studio"));
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && state.mode === "playback" && body.dataset.initialMode === "studio" && !byId("share-output").open) {
    switchMode("studio");
  }
});

byId("btn-make-own").addEventListener("click", () => {
  body.dataset.initialMode = "studio";
  elTo.value = elFrom.value = state.to = state.from = "";
  state.wishIndex = 0;
  state.msg = wishes()[0];
  switchMode("studio");
});

byId("btn-share-current").addEventListener("click", async () => {
  if (navigator.share) {
    try {
      await navigator.share({title: wave().greeting, url: buildShareUrl()});
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
    }
  }
  await copyShareLink();
});

byId("btn-salvo").addEventListener("click", playSalvo);
elBtnSound.addEventListener("click", () => {
  state.soundOn = !state.soundOn;
  elBtnSound.setAttribute("aria-pressed", state.soundOn);
  if (state.soundOn) playFestiveChime();
});

if (!state.msg && state.mode === "studio") state.msg = wishes()[0];
syncDisplay();
sky.reset(state.waveId);
setInterval(updateCountdown, 1000);
