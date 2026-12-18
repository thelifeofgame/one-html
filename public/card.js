const WAVES = {
  xmas: {
    id: "xmas",
    emoji: "🎄",
    nameEn: "Christmas",
    nameZh: "圣诞节",
    badgeEn: "🎄 Christmas 2026 · Starlight Fireworks Card",
    badgeZh: "🎄 2026 圣诞限定 · 星雪烟花贺卡",
    targetIso: "2026-12-25T00:00:00+08:00",
    targetLabelEn: "Countdown to Christmas 2026",
    targetLabelZh: "距离 2026 圣诞节",
    arrivedLabelEn: "🎄 Merry Christmas 2026!",
    arrivedLabelZh: "🎄 圣诞快乐 · Merry Christmas 2026!",
    defaultToEn: "Dear Friend",
    defaultToZh: "亲爱的朋友",
    defaultFromEn: "Your Friend",
    defaultFromZh: "你的好友",
    wishesEn: [
      "May starlight, warm snow, and bright fireworks fill your Christmas with joy and peace!",
      "Jingle all the way! Sending you a sky full of holiday sparks, warmth, and laughter.",
      "Wishing you a cozy, glowing Christmas night and a magical start to the season!",
      "May your holidays sparkle with love, good health, and unforgettable moments.",
    ],
    wishesZh: [
      "愿圣诞夜的星光与烟花点亮你的冬天，平安喜乐，万事顺意！",
      "铃儿响叮当，烟花为你放！祝你圣诞快乐，温暖常伴左右。",
      "把最闪亮的圣诞树和漫天星火送给你，愿你岁岁平安，天天开心！",
      "愿圣诞的雪花带来好运，烟花点亮心愿，温暖与惊喜如期而至！",
    ],
    palette: ["#ffd166", "#ff5c77", "#34d399", "#fff3c4", "#f97316", "#60a5fa"],
    ambient: "snow",
    bgFade: "rgba(6, 19, 28, 0.22)",
  },
  newyear: {
    id: "newyear",
    emoji: "🎆",
    nameEn: "New Year 2027",
    nameZh: "2027 元旦",
    badgeEn: "🎆 Happy New Year 2027 · Fullscreen Fireworks",
    badgeZh: "🎆 2027 跨年元旦 · 全屏烟花盛典",
    targetIso: "2027-01-01T00:00:00+08:00",
    targetLabelEn: "Countdown to New Year 2027",
    targetLabelZh: "距离 2027 元旦跨年",
    arrivedLabelEn: "🎆 Happy New Year 2027!",
    arrivedLabelZh: "🎆 2027 元旦快乐 · Happy New Year 2027!",
    defaultToEn: "Dear You",
    defaultToZh: "亲爱的你",
    defaultFromEn: "A Fellow Dreamer",
    defaultFromZh: "一路同行的朋友",
    wishesEn: [
      "Cheers to 2027! Wishing you bold adventures, bright nights, and everything you dream of.",
      "May 2027 bring you bug-free code, brilliant ideas, and a sky full of celebration!",
      "Here’s to fresh beginnings, happy surprises, and a sparkling 2027 ahead.",
      "Happy New Year 2027! May every chapter this year shine brighter than the last.",
    ],
    wishesZh: [
      "告别 2026，奔赴闪耀的 2027！愿新的一年灵感不断，所愿皆成真！",
      "2027 第一束烟花为你盛开：愿你代码无 Bug，生活有星光，前路皆坦途！",
      "新年快乐！愿 2027 的每一天都像今晚的烟花一样绚烂热烈。",
      "辞旧迎新，愿 2027 顺风顺水，所行皆坦途，所遇皆温暖！",
    ],
    palette: ["#ffd166", "#38bdf8", "#f472b6", "#a78bfa", "#34d399", "#fb7185"],
    ambient: "stars",
    bgFade: "rgba(8, 9, 31, 0.22)",
  },
  spring: {
    id: "spring",
    emoji: "🧧",
    nameEn: "Lunar New Year",
    nameZh: "2027 春节",
    badgeEn: "🧧 Lunar New Year 2027 (Feb 6) · Lantern Fireworks",
    badgeZh: "🧧 2027 丁未新春（2月6日）· 锦绣烟花贺卡",
    targetIso: "2027-02-06T00:00:00+08:00",
    targetLabelEn: "Countdown to Lunar New Year (Feb 6, 2027)",
    targetLabelZh: "距离 2027 农历春节（2月6日）",
    arrivedLabelEn: "🧧 Happy Lunar New Year 2027!",
    arrivedLabelZh: "🧧 2027 新春大吉 · 阖家团圆万事兴！",
    defaultToEn: "Family & Friends",
    defaultToZh: "亲朋好友",
    defaultFromEn: "Warmest Wishes",
    defaultFromZh: "送上新春祝福的你",
    wishesEn: [
      "Happy Lunar New Year 2027 (Feb 6)! Wishing you radiant lanterns, good fortune, and joy all year!",
      "May golden fireworks and warm lanterns bring prosperity, health, and peace to your home!",
      "Wishing you boundless luck, happiness, and success throughout the 2027 Lunar New Year!",
      "Warmest Spring Festival wishes — may every wish take flight under tonight’s fireworks!",
    ],
    wishesZh: [
      "2027 新春大吉！烟花向星辰，所愿皆成真，祝你阖家安康、财源广进、喜气洋洋！",
      "爆竹声声辞旧岁，漫天金焰迎新春！祝你 2027 福气满满，好事连连！",
      "灯火可亲，烟花璀璨。愿新的一年三餐四季平安顺遂，所得皆所期！",
      "恭贺新禧！愿 2027 春风得意，事业长虹，平安喜乐常相随！",
    ],
    palette: ["#ffd76a", "#ff4d4f", "#ff9f43", "#ffeaa7", "#ff6b81", "#feca57"],
    ambient: "lanterns",
    bgFade: "rgba(28, 5, 8, 0.24)",
  },
};

const ALL_PRESET_WISHES = new Set(
  Object.values(WAVES).flatMap((w) => [...w.wishesEn, ...w.wishesZh]),
);

const body = document.body;
const canvas = document.getElementById("fireworks-canvas");
const ctx = canvas.getContext("2d");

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
  to: document.getElementById("input-to")?.value?.trim() || "",
  from: document.getElementById("input-from")?.value?.trim() || "",
  msg: document.getElementById("input-msg")?.value?.trim() || "",
  wishIndex: 0,
  soundOn: false,
  audioCtx: null,
};

const t = (en, zh) => (state.lang === "zh" ? zh : en);
const waveWishes = (wave) => (state.lang === "zh" ? wave.wishesZh : wave.wishesEn);
const waveDefaultTo = (wave) => (state.lang === "zh" ? wave.defaultToZh : wave.defaultToEn);
const waveDefaultFrom = (wave) => (state.lang === "zh" ? wave.defaultFromZh : wave.defaultFromEn);

const siteOrigin = body.dataset.siteOrigin || location.origin;

// Elements
const elTo = document.getElementById("input-to");
const elFrom = document.getElementById("input-from");
const elMsg = document.getElementById("input-msg");
const elDisplayBadge = document.getElementById("display-badge");
const elDisplayCountdown = document.getElementById("display-countdown");
const elDisplayTo = document.getElementById("display-to");
const elDisplayMsg = document.getElementById("display-msg");
const elDisplayFrom = document.getElementById("display-from");
const elDisplayTapHint = document.getElementById("display-tap-hint");
const elShareOutput = document.getElementById("share-output");
const elShareUrlInput = document.getElementById("share-url-input");
const elBtnToggleStudio = document.getElementById("btn-toggle-studio");
const elBtnSound = document.getElementById("btn-sound");
const elBtnLang = document.getElementById("btn-lang");
const elToast = document.getElementById("card-toast");

let toastTimer;
function showToast(text) {
  if (!elToast) return;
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

// Canvas Engine
let W = 0;
let H = 0;
let dpr = 1;
const rockets = [];
const particles = [];
const ambients = [];
let lastAutoLaunch = 0;

function resizeCanvas() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = Math.floor(W * dpr);
  canvas.height = Math.floor(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  seedAmbients();
}

function seedAmbients() {
  ambients.length = 0;
  const count = W < 640 ? 34 : 58;
  for (let i = 0; i < count; i += 1) {
    ambients.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 1.5 + Math.random() * 3.2,
      vx: (Math.random() - 0.5) * 0.45,
      vy: 0.35 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.25 + Math.random() * 0.6,
    });
  }
}

function pickColor() {
  const pal = WAVES[state.waveId].palette;
  return pal[Math.floor(Math.random() * pal.length)];
}

function explode(x, y, style = "burst") {
  const primary = pickColor();
  const secondary = pickColor();
  const count = style === "grand" ? 96 : style === "ring" ? 64 : 68;
  playBoomSound(style === "grand" ? 1.15 : 0.85);

  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.08;
    let speed = 1.6 + Math.random() * 5.2;
    if (style === "ring") {
      speed = 4.2 + (Math.random() - 0.5) * 0.6;
    } else if (style === "heart") {
      const a = (Math.PI * 2 * i) / count;
      const hx = 16 * Math.pow(Math.sin(a), 3);
      const hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
      particles.push({
        x,
        y,
        vx: hx * 0.22 + (Math.random() - 0.5) * 0.4,
        vy: hy * 0.22 + (Math.random() - 0.5) * 0.4,
        color: i % 3 === 0 ? "#ffd166" : "#ff5c77",
        alpha: 1,
        decay: 0.011 + Math.random() * 0.008,
        size: 2.2 + Math.random() * 1.6,
        gravity: 0.032,
        twinkle: true,
      });
      continue;
    }
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color: i % 3 === 0 ? secondary : primary,
      alpha: 1,
      decay: 0.011 + Math.random() * 0.012,
      size: 1.7 + Math.random() * 2.1,
      gravity: 0.052,
      twinkle: Math.random() > 0.45,
    });
  }
}

function launchRocket(targetX, targetY, forcedStyle = null) {
  const tx = targetX ?? W * (0.14 + Math.random() * 0.72);
  const ty = targetY ?? H * (0.12 + Math.random() * 0.42);
  const sx = tx + (Math.random() - 0.5) * 140;
  const sy = H + 12;
  const styles = ["burst", "ring", "grand", "heart"];
  const style = forcedStyle || styles[Math.floor(Math.random() * styles.length)];
  const frames = 26 + Math.floor(Math.random() * 14);
  rockets.push({
    x: sx,
    y: sy,
    vx: (tx - sx) / frames,
    vy: (ty - sy) / frames,
    tx,
    ty,
    framesLeft: frames,
    color: pickColor(),
    style,
    trail: [],
  });
}

function launchSalvo(count = 5) {
  for (let i = 0; i < count; i += 1) {
    setTimeout(() => {
      launchRocket(
        W * (0.15 + (0.7 * i) / Math.max(1, count - 1)) + (Math.random() - 0.5) * 40,
        H * (0.16 + Math.random() * 0.3),
        i === Math.floor(count / 2) ? "grand" : null,
      );
    }, i * 140);
  }
}

function drawXmasTreeSilhouette(now) {
  const cx = W * 0.5;
  const baseY = H - 24;
  const treeH = Math.min(H * 0.36, 280);
  ctx.save();
  ctx.globalAlpha = 0.22;
  for (let layer = 0; layer < 4; layer += 1) {
    const ratio = layer / 4;
    const topY = baseY - treeH + ratio * treeH * 0.6;
    const botY = topY + treeH * 0.36;
    const halfW = (34 + layer * 30) * (W < 640 ? 0.8 : 1);
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx - halfW, botY);
    ctx.lineTo(cx + halfW, botY);
    ctx.closePath();
    ctx.fillStyle = "#0f3d32";
    ctx.fill();
  }
  ctx.globalAlpha = 0.65 + Math.sin(now * 0.004) * 0.25;
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(cx, baseY - treeH - 4, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAmbients(now) {
  const mode = WAVES[state.waveId].ambient;
  ctx.save();
  for (const a of ambients) {
    if (mode === "snow") {
      a.y += a.vy;
      a.x += Math.sin(now * 0.001 + a.phase) * 0.55;
      if (a.y > H + 10) {
        a.y = -10;
        a.x = Math.random() * W;
      }
      ctx.fillStyle = `rgba(255, 250, 240, ${a.alpha * 0.72})`;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === "lanterns") {
      a.y -= a.vy * 0.62;
      a.x += Math.sin(now * 0.0012 + a.phase) * 0.35;
      if (a.y < -28) {
        a.y = H + 28;
        a.x = Math.random() * W;
      }
      const lw = a.r * 3.1;
      const lh = a.r * 4.1;
      const grad = ctx.createRadialGradient(a.x, a.y, 1, a.x, a.y, lh);
      grad.addColorStop(0, `rgba(255, 224, 120, ${a.alpha * 0.8})`);
      grad.addColorStop(0.55, `rgba(235, 58, 46, ${a.alpha * 0.65})`);
      grad.addColorStop(1, "rgba(235, 58, 46, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(a.x, a.y, lw, lh, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(now * 0.003 + a.phase));
      ctx.fillStyle = `rgba(220, 238, 255, ${twinkle})`;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function frame(now) {
  const wave = WAVES[state.waveId];
  ctx.fillStyle = wave.bgFade;
  ctx.fillRect(0, 0, W, H);

  if (state.waveId === "xmas") drawXmasTreeSilhouette(now);
  drawAmbients(now);

  const autoInterval = state.mode === "playback" ? 880 : 1450;
  if (now - lastAutoLaunch > autoInterval) {
    lastAutoLaunch = now;
    launchRocket();
    if (state.mode === "playback" && Math.random() > 0.58) {
      setTimeout(() => launchRocket(), 210);
    }
  }

  for (let i = rockets.length - 1; i >= 0; i -= 1) {
    const r = rockets[i];
    r.trail.push({ x: r.x, y: r.y });
    if (r.trail.length > 7) r.trail.shift();
    r.x += r.vx;
    r.y += r.vy;
    r.framesLeft -= 1;

    ctx.beginPath();
    for (let j = 0; j < r.trail.length; j += 1) {
      const pt = r.trail[j];
      if (j === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
    ctx.fill();

    if (r.framesLeft <= 0) {
      explode(r.x, r.y, r.style);
      rockets.splice(i, 1);
    }
  }

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.976;
    p.vy = p.vy * 0.976 + p.gravity;
    p.alpha -= p.decay;
    if (p.alpha <= 0.02) {
      particles.splice(i, 1);
      continue;
    }
    const flicker = p.twinkle ? 0.65 + Math.random() * 0.35 : 1;
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * flicker));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  requestAnimationFrame(frame);
}

// UI State & Bilingual Sync
function updateCountdown() {
  if (!elDisplayCountdown) return;
  const wave = WAVES[state.waveId];
  const target = Date.parse(wave.targetIso);
  const diff = target - Date.now();
  if (Number.isNaN(target) || diff <= 0) {
    elDisplayCountdown.textContent = t(wave.arrivedLabelEn, wave.arrivedLabelZh);
    return;
  }
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  if (state.lang === "zh") {
    elDisplayCountdown.textContent = `${wave.targetLabelZh}：${days}天 ${String(hours).padStart(2, "0")}时 ${String(mins).padStart(2, "0")}分 ${String(secs).padStart(2, "0")}秒`;
  } else {
    elDisplayCountdown.textContent = `${wave.targetLabelEn}: ${days}d ${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
  }
}

function syncStaticLabels() {
  document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";

  const setText = (id, en, zh) => {
    const el = document.getElementById(id);
    if (el) el.textContent = t(en, zh);
  };

  setText("btn-lang-label", "中文", "EN");
  if (elBtnLang) {
    elBtnLang.title = t("切换到中文", "Switch to English");
  }
  setText("btn-salvo-label", "Fireworks", "放烟花");
  if (elBtnSound) {
    elBtnSound.innerHTML = state.soundOn
      ? `🔊 <span id="btn-sound-label">${t("Sound On", "音效开")}</span>`
      : `🔇 <span id="btn-sound-label">${t("Sound Off", "音效关")}</span>`;
  }
  setText(
    "studio-eyebrow",
    "🎄 Christmas · 🎆 New Year 2027 · 🧧 Lunar New Year (Feb 6)",
    "🎄 圣诞 · 🎆 2027 元旦 · 🧧 春节（2.6）三波连发",
  );
  setText(
    "studio-title",
    "Create a Fullscreen HTML5 Fireworks Card",
    "制作专属全屏烟花 HTML 贺卡",
  );
  setText(
    "studio-sub",
    "Enter a name and your wish to get an instant fullscreen fireworks link — or download as a standalone HTML file.",
    "填名字和祝福语，生成专属链接发给 TA——点开即看全屏动画，也能下载单文件 HTML。",
  );
  setText("label-input-to", "Recipient Name (To)", "收件人名字 (To)");
  setText("label-input-from", "Your Name (From)", "你的署名 (From)");
  setText("label-input-msg", "Your Greeting Message", "祝福语");
  setText("btn-random-wish", "🎲 Random Wish", "🎲 换一句精选祝福");
  setText("btn-copy-link", "🔗 Generate & Copy Share Link", "🔗 生成并复制专属链接");
  setText("btn-preview-play", "▶ Fullscreen Preview", "▶ 全屏播放效果");
  setText("btn-download-html", "⬇️ Download Single HTML", "⬇️ 导出单文件 HTML");
  setText(
    "share-output-label",
    "Shareable link ready (opens straight into fullscreen fireworks):",
    "专属链接已生成（发给好友点开即全屏放烟花）：",
  );
  setText("btn-copy-again", "Copy", "复制");
  setText("btn-make-own", "✨ Make Your Own", "✨ 我也做一个");
  setText("btn-share-current", "📤 Share Card", "📤 转发这张贺卡");
  setText(
    "viral-home-link",
    "✳ OneHTML · Explore Single-File HTML5 Apps →",
    "✳ OneHTML · 发现更多单文件 HTML 作品 →",
  );
  if (elDisplayTapHint) {
    elDisplayTapHint.textContent = t(
      "Tap anywhere on screen to launch fireworks ✨",
      "点击屏幕任意位置，绽放专属烟花 ✨",
    );
  }
  if (elTo) elTo.placeholder = t("e.g. Alex / Mom / Sarah", "例如：小明 / Alex / 爸妈");
  if (elFrom) elFrom.placeholder = t("e.g. Sam / Jamie", "例如：老王 / Sam");
  if (elMsg) {
    elMsg.placeholder = t(
      "Write your Christmas, New Year 2027, or Lunar New Year wish…",
      "写下想对 TA 说的新年 / 圣诞 / 春节祝福…",
    );
  }
  document.querySelectorAll("[data-wave-label]").forEach((el) => {
    const w = WAVES[el.dataset.waveLabel];
    if (w) el.textContent = t(w.nameEn, w.nameZh);
  });
}

function syncDisplay() {
  const wave = WAVES[state.waveId];
  body.classList.remove("theme-xmas", "theme-newyear", "theme-spring");
  body.classList.add(`theme-${state.waveId}`);
  body.classList.toggle("mode-playback", state.mode === "playback");
  body.classList.toggle("mode-studio", state.mode !== "playback");

  syncStaticLabels();

  if (elDisplayBadge) elDisplayBadge.textContent = t(wave.badgeEn, wave.badgeZh);
  if (elDisplayTo) elDisplayTo.textContent = state.to || waveDefaultTo(wave);
  if (elDisplayMsg) elDisplayMsg.textContent = state.msg || waveWishes(wave)[0];
  if (elDisplayFrom) elDisplayFrom.textContent = state.from || waveDefaultFrom(wave);
  if (elBtnToggleStudio) {
    elBtnToggleStudio.textContent =
      state.mode === "playback"
        ? t("✨ Make Mine", "✨ 制作我的")
        : t("👀 Fullscreen", "👀 全屏预览");
  }

  document.querySelectorAll(".wave-tab").forEach((btn) => {
    const active = btn.dataset.wave === state.waveId;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });

  updateCountdown();
}

function buildShareUrl() {
  const wave = WAVES[state.waveId];
  const url = new URL(`${siteOrigin}/card`);
  url.searchParams.set("t", state.waveId);
  url.searchParams.set("to", state.to || waveDefaultTo(wave));
  if (state.from) url.searchParams.set("from", state.from);
  url.searchParams.set("msg", state.msg || waveWishes(wave)[0]);
  url.searchParams.set("lang", state.lang);
  url.searchParams.set("play", "1");
  return url.toString();
}

async function copyShareLink(urlText) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(urlText);
      showToast(
        t(
          "✨ Link copied! Anyone who opens it gets fullscreen fireworks.",
          "✨ 专属烟花贺卡链接已复制！发给 TA 点开即看全屏动画",
        ),
      );
      return true;
    }
  } catch {}
  if (elShareUrlInput) {
    elShareUrlInput.value = urlText;
    elShareUrlInput.focus();
    elShareUrlInput.select();
    try {
      document.execCommand("copy");
      showToast(t("✨ Share link copied!", "✨ 专属链接已复制！"));
      return true;
    } catch {}
  }
  showToast(
    t(
      "Link generated — copy it from the box below.",
      "链接已生成，请长按复制输入框里的链接",
    ),
  );
  return false;
}

function escapeHtml(str) {
  return String(str ?? "").replace(/[<>&"']/g, (ch) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);
}

function downloadStandaloneHtml() {
  const wave = WAVES[state.waveId];
  const toVal = state.to || waveDefaultTo(wave);
  const fromVal = state.from || waveDefaultFrom(wave);
  const msgVal = state.msg || waveWishes(wave)[0];
  const badgeVal = t(wave.badgeEn, wave.badgeZh);
  const makeOwnUrl = `${siteOrigin}/card?t=${encodeURIComponent(state.waveId)}&lang=${encodeURIComponent(state.lang)}`;
  const palJson = JSON.stringify(wave.palette);
  const bgTop = state.waveId === "spring" ? "#1c0508" : state.waveId === "newyear" ? "#08091f" : "#06131c";
  const bgBot = state.waveId === "spring" ? "#470a10" : state.waveId === "newyear" ? "#1c1242" : "#132c2c";
  const docTitle = t(
    `${wave.emoji} ${wave.nameEn} Fireworks Card for ${toVal}`,
    `${wave.emoji} 送给 ${toVal} 的${wave.nameZh}烟花贺卡`,
  );
  const tapHint = t(
    "Tap anywhere on screen to launch fireworks ✨",
    "点击屏幕任意位置，绽放专属烟花 ✨",
  );
  const makeOwnText = t("✨ Make Your Own · OneHTML", "✨ 我也做一个 · OneHTML");

  const standalone = `<!doctype html>
<html lang="${state.lang === "zh" ? "zh-CN" : "en"}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(docTitle)}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:100%;height:100%;overflow:hidden;background:radial-gradient(circle at 50% 25%,${bgBot},${bgTop} 75%);color:#fffaf0;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}
canvas{position:fixed;inset:0;width:100%;height:100%;display:block;cursor:crosshair}
.wrap{position:relative;z-index:2;height:100%;display:flex;align-items:center;justify-content:center;padding:24px;pointer-events:none}
.card{max-width:640px;width:100%;text-align:center;padding:34px 26px;border-radius:26px;background:rgba(10,14,26,.46);border:1px solid rgba(255,215,106,.35);backdrop-filter:blur(8px);box-shadow:0 24px 70px rgba(0,0,0,.45)}
.badge{display:inline-block;padding:6px 14px;border-radius:999px;font-size:13px;font-weight:700;color:#ffd166;background:rgba(255,209,102,.15);border:1px solid rgba(255,209,102,.35);margin-bottom:16px}
.to{font-size:17px;opacity:.88;margin-bottom:12px}.to strong{color:#ffd166;font-size:22px}
h1{font-size:clamp(24px,4.5vw,38px);line-height:1.45;margin-bottom:18px;text-shadow:0 4px 24px rgba(255,198,92,.4);white-space:pre-line}
.from{font-size:16px;font-weight:700;color:#ffd166;margin-bottom:12px}
.hint{font-size:12px;opacity:.68}
.cta{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:3;display:inline-flex;align-items:center;gap:8px;padding:10px 22px;border-radius:999px;background:linear-gradient(135deg,#ef4444,#f59e0b);color:#fff;font-weight:800;font-size:14px;text-decoration:none;box-shadow:0 10px 28px rgba(0,0,0,.4)}
</style>
</head>
<body>
<canvas id="c"></canvas>
<main class="wrap"><section class="card"><div class="badge">${escapeHtml(badgeVal)}</div><p class="to">To <strong>${escapeHtml(toVal)}</strong></p><h1>${escapeHtml(msgVal)}</h1><p class="from">— ${escapeHtml(fromVal)}</p><p class="hint">${escapeHtml(tapHint)}</p></section></main>
<a class="cta" href="${escapeHtml(makeOwnUrl)}" target="_blank" rel="noopener">${escapeHtml(makeOwnText)}</a>
<script>
const c=document.getElementById("c"),x=c.getContext("2d"),P=${palJson},R=[],S=[];let W=0,H=0,L=0;
function rs(){const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;c.width=W*d;c.height=H*d;x.setTransform(d,0,0,d,0,0)}
addEventListener("resize",rs);rs();
function boom(px,py){const col=P[Math.random()*P.length|0],col2=P[Math.random()*P.length|0];for(let i=0;i<70;i++){const a=Math.PI*2*i/70+(Math.random()-.5)*.1,sp=1.6+Math.random()*5;S.push({x:px,y:py,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,c:i%3?col:col2,a:1,d:.012+Math.random()*.01,r:1.8+Math.random()*2})}}
function fire(tx,ty){tx=tx??W*(.15+Math.random()*.7);ty=ty??H*(.14+Math.random()*.38);const sx=tx+(Math.random()-.5)*120,sy=H+10,f=28;R.push({x:sx,y:sy,vx:(tx-sx)/f,vy:(ty-sy)/f,f,c:P[Math.random()*P.length|0]})}
c.addEventListener("pointerdown",e=>fire(e.clientX,e.clientY));
function loop(t){x.fillStyle="rgba(8,10,22,.22)";x.fillRect(0,0,W,H);if(t-L>900){L=t;fire()}
for(let i=R.length-1;i>=0;i--){const r=R[i];r.x+=r.vx;r.y+=r.vy;r.f--;x.fillStyle="#fff";x.beginPath();x.arc(r.x,r.y,2.4,0,Math.PI*2);x.fill();if(r.f<=0){boom(r.x,r.y);R.splice(i,1)}}
x.save();x.globalCompositeOperation="lighter";for(let i=S.length-1;i>=0;i--){const p=S[i];p.x+=p.vx;p.y+=p.vy;p.vx*=.975;p.vy=p.vy*.975+.05;p.a-=p.d;if(p.a<=.02){S.splice(i,1);continue}x.globalAlpha=p.a;x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,p.r,0,Math.PI*2);x.fill()}x.restore();requestAnimationFrame(loop)}
for(let i=0;i<4;i++)setTimeout(()=>fire(),i*180);requestAnimationFrame(loop);
</script>
</body>
</html>`;

  const blob = new Blob([standalone], { type: "text/html;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `onehtml-${state.waveId}-card.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  showToast(
    t(
      "⬇️ Downloaded standalone HTML card (works offline anywhere!)",
      "⬇️ 已导出单文件 HTML 烟花贺卡（离线双击也能打开）",
    ),
  );
}

// Event Bindings
elBtnLang?.addEventListener("click", () => {
  const prevWasPreset = !state.msg || ALL_PRESET_WISHES.has(state.msg);
  state.lang = state.lang === "zh" ? "en" : "zh";
  try {
    localStorage.setItem("onehtml.lang", state.lang);
  } catch {}
  if (prevWasPreset && elMsg) {
    state.msg = waveWishes(WAVES[state.waveId])[0];
    elMsg.value = state.msg;
  }
  if (elShareOutput && !elShareOutput.hidden && elShareUrlInput) {
    elShareUrlInput.value = buildShareUrl();
  }
  syncDisplay();
});

document.querySelectorAll(".wave-tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    const nextWave = btn.dataset.wave;
    if (!WAVES[nextWave]) return;
    state.waveId = nextWave;
    state.wishIndex = 0;
    const isDefaultOrEmpty = !state.msg || ALL_PRESET_WISHES.has(state.msg);
    if (isDefaultOrEmpty && elMsg) {
      state.msg = waveWishes(WAVES[nextWave])[0];
      elMsg.value = state.msg;
    }
    syncDisplay();
    launchSalvo(4);
    playFestiveChime();
  });
});

elTo?.addEventListener("input", () => {
  state.to = elTo.value.trim();
  syncDisplay();
});
elFrom?.addEventListener("input", () => {
  state.from = elFrom.value.trim();
  syncDisplay();
});
elMsg?.addEventListener("input", () => {
  state.msg = elMsg.value.trim();
  syncDisplay();
});

document.getElementById("btn-random-wish")?.addEventListener("click", () => {
  const list = waveWishes(WAVES[state.waveId]);
  state.wishIndex = (state.wishIndex + 1) % list.length;
  state.msg = list[state.wishIndex];
  if (elMsg) elMsg.value = state.msg;
  syncDisplay();
  launchRocket();
});

document.getElementById("card-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const shareUrl = buildShareUrl();
  if (elShareOutput && elShareUrlInput) {
    elShareUrlInput.value = shareUrl;
    elShareOutput.hidden = false;
  }
  await copyShareLink(shareUrl);
  launchSalvo(5);
  playFestiveChime();
});

document.getElementById("btn-copy-again")?.addEventListener("click", async () => {
  if (elShareUrlInput?.value) {
    await copyShareLink(elShareUrlInput.value);
  }
});

document.getElementById("btn-preview-play")?.addEventListener("click", () => {
  state.mode = "playback";
  const shareUrl = buildShareUrl();
  try {
    history.replaceState(null, "", shareUrl);
  } catch {}
  syncDisplay();
  launchSalvo(6);
  playFestiveChime();
});

document.getElementById("btn-download-html")?.addEventListener("click", () => {
  downloadStandaloneHtml();
});

elBtnToggleStudio?.addEventListener("click", () => {
  state.mode = state.mode === "playback" ? "studio" : "playback";
  if (state.mode === "studio") {
    try {
      history.replaceState(
        null,
        "",
        `/card?t=${encodeURIComponent(state.waveId)}&lang=${encodeURIComponent(state.lang)}`,
      );
    } catch {}
  }
  syncDisplay();
  if (state.mode === "playback") launchSalvo(5);
});

document.getElementById("btn-make-own")?.addEventListener("click", () => {
  state.mode = "studio";
  if (elTo) {
    elTo.value = "";
    state.to = "";
  }
  if (elFrom) {
    elFrom.value = "";
    state.from = "";
  }
  if (elMsg) {
    state.msg = waveWishes(WAVES[state.waveId])[0];
    elMsg.value = state.msg;
  }
  try {
    history.replaceState(
      null,
      "",
      `/card?t=${encodeURIComponent(state.waveId)}&lang=${encodeURIComponent(state.lang)}`,
    );
  } catch {}
  syncDisplay();
  elTo?.focus();
  launchSalvo(3);
});

document.getElementById("btn-share-current")?.addEventListener("click", async () => {
  const shareUrl = buildShareUrl();
  if (navigator.share) {
    try {
      await navigator.share({
        title: document.title,
        text: t(
          `${WAVES[state.waveId].emoji} I made a fullscreen fireworks card for you!`,
          `${WAVES[state.waveId].emoji} 给你发了一张全屏烟花贺卡，点开看看！`,
        ),
        url: shareUrl,
      });
      return;
    } catch {}
  }
  await copyShareLink(shareUrl);
});

document.getElementById("btn-salvo")?.addEventListener("click", () => {
  launchSalvo(6);
  playFestiveChime();
});

elBtnSound?.addEventListener("click", () => {
  state.soundOn = !state.soundOn;
  elBtnSound.setAttribute("aria-pressed", state.soundOn ? "true" : "false");
  syncStaticLabels();
  if (state.soundOn) {
    ensureAudio();
    playFestiveChime();
    showToast(t("🔊 Festive sound enabled", "🔊 节日音效已开启"));
  }
});

canvas.addEventListener("pointerdown", (e) => {
  launchRocket(e.clientX, e.clientY);
});

window.addEventListener("resize", resizeCanvas);

// Boot
resizeCanvas();
if (!state.msg && elMsg && state.mode === "studio") {
  state.msg = waveWishes(WAVES[state.waveId])[0];
  elMsg.value = state.msg;
}
syncDisplay();
setInterval(updateCountdown, 1000);
launchSalvo(state.mode === "playback" ? 6 : 3);
requestAnimationFrame(frame);
