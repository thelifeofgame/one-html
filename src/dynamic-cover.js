function xmlEscape(str) {
  return String(str ?? "").replace(/[<>&"']/g, (char) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    '"': "&quot;",
    "'": "&apos;",
  })[char]);
}

const CATEGORY_THEMES = {
  game: {
    label: "PLAYABLE HTML5 GAME",
    bg1: "#090f1f",
    bg2: "#161d36",
    accent1: "#ff6b4a",
    accent2: "#ffd166",
    glow: "#ff6b4a",
  },
  visual: {
    label: "INTERACTIVE EXPERIMENT",
    bg1: "#0b0a1f",
    bg2: "#1d1438",
    accent1: "#38bdf8",
    accent2: "#c084fc",
    glow: "#818cf8",
  },
  tool: {
    label: "SINGLE-FILE WEB TOOL",
    bg1: "#071516",
    bg2: "#11282a",
    accent1: "#34d399",
    accent2: "#60a5fa",
    glow: "#10b981",
  },
};

function isVividHex(hex) {
  const m = hex.match(/^#([0-9a-f]{6})$/i);
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
  return max - min >= 42 && lum >= 0.22 && lum <= 0.86;
}

function extractPalette(html, fallback) {
  if (!html || typeof html !== "string") return [fallback.accent1, fallback.accent2];
  const sample = html.slice(0, 18000);
  const matches = sample.match(/#[0-9a-fA-F]{6}\b/g) || [];
  const counts = new Map();
  for (const raw of matches) {
    const hex = raw.toLowerCase();
    if (!isVividHex(hex)) continue;
    counts.set(hex, (counts.get(hex) || 0) + 1);
  }
  const top = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([hex]) => hex);
  return [top[0] || fallback.accent1, top[1] || fallback.accent2];
}

function detectTechPills(html, work) {
  const pills = [];
  const src = typeof html === "string" ? html : "";
  if (/webgl|three\.|gl_FragColor|getContext\(['"]webgl/i.test(src)) pills.push("WebGL");
  else if (/<canvas\b/i.test(src)) pills.push("HTML5 Canvas");
  if (/AudioContext|webkitAudioContext/i.test(src)) pills.push("Web Audio");
  if (/<svg\b/i.test(src) && pills.length < 2) pills.push("SVG");
  const kb = Number(work.content_bytes) > 0 ? `${(Number(work.content_bytes) / 1024).toFixed(1)} KB` : "Single HTML";
  pills.push(kb);
  if (pills.length < 2) pills.unshift("Zero-Build HTML5");
  return pills.slice(0, 3);
}

function splitTitleLines(rawTitle) {
  const clean = String(rawTitle || "Untitled OneHTML Work").replace(/\s+/g, " ").trim();
  const hasCjkOrRtl = /[\u0600-\u06FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/.test(clean);
  const maxPerLine = hasCjkOrRtl ? 18 : 24;
  if (clean.length <= maxPerLine) return [clean];
  const words = clean.split(" ");
  if (words.length > 1) {
    let line1 = "";
    let line2 = "";
    for (const w of words) {
      if (!line1) {
        line1 = w;
      } else if ((line1 + " " + w).length <= maxPerLine) {
        line1 += " " + w;
      } else if (!line2) {
        line2 = w;
      } else if ((line2 + " " + w).length <= maxPerLine) {
        line2 += " " + w;
      } else {
        line2 = line2.slice(0, Math.max(1, maxPerLine - 1)) + "…";
        break;
      }
    }
    return line2 ? [line1, line2] : [line1];
  }
  return [
    clean.slice(0, maxPerLine),
    clean.length > maxPerLine * 2
      ? clean.slice(maxPerLine, maxPerLine * 2 - 1) + "…"
      : clean.slice(maxPerLine),
  ];
}

export function renderDynamicCoverSvg(work, html = "") {
  const theme = CATEGORY_THEMES[work.category] || CATEGORY_THEMES.game;
  const [accent1, accent2] = extractPalette(html, theme);
  const lines = splitTitleLines(work.title || work.id);
  const descRaw = String(work.description || "Interactive single-file HTML5 creation hosted on OneHTML.")
    .replace(/\s+/g, " ")
    .trim();
  const desc = descRaw.length > 92 ? descRaw.slice(0, 91) + "…" : descRaw;
  const credit = String(work.credit || "OneHTML Creator").slice(0, 36);
  const pills = detectTechPills(html, work);

  // Deterministic subtle geometry seed from work.id
  let hash = 2166136261;
  for (const ch of String(work.id || "work")) {
    hash ^= ch.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  const orbX = 860 + (Math.abs(hash) % 190);
  const orbY = 140 + (Math.abs(hash >> 5) % 180);

  const titleSize = lines.length > 1 ? 52 : 60;
  const titleSvg = lines
    .map(
      (line, idx) =>
        `<text x="84" y="${238 + idx * (titleSize + 14)}" fill="#ffffff" font-family="system-ui,-apple-system,Segoe UI,PingFang SC,Noto Sans Arabic,sans-serif" font-size="${titleSize}" font-weight="800" letter-spacing="-0.02em">${xmlEscape(line)}</text>`,
    )
    .join("\n  ");

  const descY = lines.length > 1 ? 356 : 308;

  let pillX = 84;
  const pillsSvg = pills
    .map((pill) => {
      const w = Math.max(92, pill.length * 10 + 36);
      const x = pillX;
      pillX += w + 12;
      return `<g transform="translate(${x}, 488)">
      <rect width="${w}" height="38" rx="19" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.2)"/>
      <text x="${Math.round(w / 2)}" y="24" text-anchor="middle" fill="#f8fafc" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="15" font-weight="600">${xmlEscape(pill)}</text>
    </g>`;
    })
    .join("\n  ");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="${xmlEscape(work.title || "OneHTML creation")}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${theme.bg1}"/>
      <stop offset="100%" stop-color="${theme.bg2}"/>
    </linearGradient>
    <radialGradient id="glow1" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="${accent1}" stop-opacity="0.42"/>
      <stop offset="100%" stop-color="${accent1}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="${accent2}" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="${accent2}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="accentBar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${accent1}"/>
      <stop offset="100%" stop-color="${accent2}"/>
    </linearGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1"/>
    </pattern>
  </defs>

  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <circle cx="${orbX}" cy="${orbY}" r="300" fill="url(#glow1)"/>
  <circle cx="240" cy="540" r="260" fill="url(#glow2)"/>

  <!-- Decorative live preview frame motif -->
  <g transform="translate(835, 130)" opacity="0.9">
    <rect width="290" height="360" rx="22" fill="rgba(10,16,30,0.62)" stroke="rgba(255,255,255,0.16)" stroke-width="1.5"/>
    <circle cx="26" cy="24" r="5.5" fill="${accent1}"/>
    <circle cx="46" cy="24" r="5.5" fill="${accent2}"/>
    <circle cx="66" cy="24" r="5.5" fill="rgba(255,255,255,0.35)"/>
    <line x1="0" y1="46" x2="290" y2="46" stroke="rgba(255,255,255,0.1)"/>
    <rect x="24" y="72" width="242" height="148" rx="14" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)"/>
    <polygon points="126,118 126,174 176,146" fill="url(#accentBar)"/>
    <rect x="24" y="242" width="164" height="12" rx="6" fill="rgba(255,255,255,0.28)"/>
    <rect x="24" y="268" width="224" height="10" rx="5" fill="rgba(255,255,255,0.14)"/>
    <rect x="24" y="290" width="188" height="10" rx="5" fill="rgba(255,255,255,0.12)"/>
    <rect x="24" y="318" width="96" height="22" rx="11" fill="url(#accentBar)" opacity="0.9"/>
  </g>

  <!-- Category pill -->
  <rect x="84" y="96" width="268" height="36" rx="18" fill="rgba(255,255,255,0.08)" stroke="${accent1}" stroke-opacity="0.55"/>
  <circle cx="106" cy="114" r="5" fill="${accent1}"/>
  <text x="122" y="120" fill="${accent2}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="14" font-weight="700" letter-spacing="0.08em">${xmlEscape(theme.label)}</text>

  <!-- Accent divider -->
  <rect x="84" y="158" width="76" height="5" rx="2.5" fill="url(#accentBar)"/>

  <!-- Title -->
  ${titleSvg}

  <!-- Description -->
  <text x="84" y="${descY}" fill="rgba(226,232,240,0.82)" font-family="system-ui,-apple-system,Segoe UI,PingFang SC,Noto Sans Arabic,sans-serif" font-size="22" font-weight="400">${xmlEscape(desc)}</text>

  <!-- Tech pills -->
  ${pillsSvg}

  <!-- Footer brand + creator -->
  <text x="84" y="578" fill="rgba(255,255,255,0.74)" font-family="system-ui,-apple-system,sans-serif" font-size="18" font-weight="600">by ${xmlEscape(credit)}</text>
  <text x="1116" y="578" text-anchor="end" fill="#ffffff" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="800">✳ onehtml<tspan fill="${accent1}">.</tspan></text>
</svg>`;

  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=1800",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
