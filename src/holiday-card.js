function htmlEscape(str) {
  return String(str ?? "").replace(/[<>&"']/g, (char) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

export const HOLIDAY_WAVES = [
  {
    id: "xmas",
    emoji: "🎄",
    nameEn: "Christmas",
    nameZh: "圣诞节",
    greeting: "Merry Christmas",
    dateLabel: "2026.12.25",
    targetIso: "2026-12-25T00:00:00+08:00",
    defaultToEn: "My Dear Friend",
    defaultToZh: "亲爱的朋友",
    defaultFromEn: "Your Friend",
    defaultFromZh: "你的好友",
    wishesEn: [
      "May your Christmas be filled with quiet joy, warm lights, and the people you love.",
      "Jingle all the way! Sending you a sky full of holiday sparks, warmth, and laughter.",
      "Wishing you a cozy, glowing Christmas night and a magical start to the season!",
      "May your holidays sparkle with love, good health, and unforgettable moments.",
    ],
    wishesZh: [
      "愿圣诞夜的星光与烟花，\n照亮你的冬天，温暖每一天。",
      "铃儿响叮当，烟花为你放！祝你圣诞快乐，温暖常伴左右。",
      "把最闪亮的圣诞树和漫天星火送给你，愿你岁岁平安，天天开心！",
      "愿圣诞的雪花带来好运，烟花点亮心愿，温暖与惊喜如期而至！",
    ],
  },
  {
    id: "newyear",
    emoji: "🎆",
    nameEn: "New Year",
    nameZh: "元旦",
    greeting: "Happy New Year",
    dateLabel: "2027.01.01",
    targetIso: "2027-01-01T00:00:00+08:00",
    defaultToEn: "My Friend",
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
      "新年的第一束烟花，为你而放。\n愿你所行皆坦途，所遇皆温暖。",
      "2027 第一束烟花为你盛开：愿你代码无 Bug，生活有星光，前路皆坦途！",
      "新年快乐！愿 2027 的每一天都像今晚的烟花一样绚烂热烈。",
      "辞旧迎新，愿 2027 顺风顺水，所行皆坦途，所遇皆温暖！",
    ],
  },
  {
    id: "spring",
    emoji: "🧧",
    nameEn: "Lunar New Year",
    nameZh: "春节",
    greeting: "Happy Lunar New Year",
    greetingZh: "新春快乐",
    dateLabel: "2027.02.06",
    targetIso: "2027-02-06T00:00:00+08:00",
    defaultToEn: "Family & Friends",
    defaultToZh: "亲朋好友",
    defaultFromEn: "Warmest Wishes",
    defaultFromZh: "你的好友",
    wishesEn: [
      "May the lanterns light your way to a year of happiness, good health, and good fortune.",
      "May golden fireworks and warm lanterns bring prosperity, health, and peace to your home!",
      "Wishing you boundless luck, happiness, and success throughout the 2027 Lunar New Year!",
      "Warmest Spring Festival wishes — may every wish take flight under tonight’s fireworks!",
    ],
    wishesZh: [
      "愿新岁，家人闲坐，灯火可亲。\n愿四季，平安喜乐，万事顺遂。",
      "爆竹声声辞旧岁，漫天金焰迎新春！祝你 2027 福气满满，好事连连！",
      "灯火可亲，烟花璀璨。愿新的一年三餐四季平安顺遂，所得皆所期！",
      "恭贺新禧！愿 2027 春风得意，事业长虹，平安喜乐常相随！",
    ],
  },
];

export const HOLIDAY_WAVE_MAP = Object.fromEntries(
  HOLIDAY_WAVES.map((w) => [w.id, w]),
);

export function getDefaultHolidayWaveId(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  if (y === 2026 && m === 12 && day >= 27) return "newyear";
  if (y >= 2027) {
    if (m === 1 && day <= 4) return "newyear";
    if (m === 1 || (m === 2 && day <= 20)) return "spring";
  }
  return "xmas";
}

function cleanParam(raw, maxLen) {
  return String(raw ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

function hasChineseChars(text) {
  return /[\u4E00-\u9FFF]/.test(String(text || ""));
}

export function parseCardParams(url) {
  const sp = url.searchParams;
  const rawTheme = cleanParam(sp.get("t") || sp.get("theme"), 20).toLowerCase();
  const waveId = Object.hasOwn(HOLIDAY_WAVE_MAP, rawTheme) ? rawTheme : getDefaultHolidayWaveId();
  const wave = HOLIDAY_WAVE_MAP[waveId];
  const to = cleanParam(sp.get("to"), 40);
  const from = cleanParam(sp.get("from"), 40);
  const msg = cleanParam(sp.get("msg"), 240);
  const playFlag = sp.get("play") === "1" || sp.get("mode") === "play";
  const isPlayback = Boolean(playFlag || to || msg);

  const rawLang = cleanParam(sp.get("lang"), 10).toLowerCase();
  const explicitLang = rawLang === "zh" || rawLang === "en" ? rawLang : "";
  let lang = explicitLang;
  if (!lang) {
    lang = hasChineseChars(`${to}${from}${msg}`) ? "zh" : "en";
  }

  return {
    wave,
    waveId,
    to,
    from,
    msg,
    isPlayback,
    lang,
    explicitLang,
  };
}

export function renderHomepageHolidayBanner(siteOrigin) {
  return `<section class="holiday-banner container" id="holiday-card-banner" aria-label="Holiday HTML5 Fireworks Greeting Card Maker">
        <div class="holiday-banner-inner">
          <div class="holiday-banner-copy">
            <span class="holiday-badge">🎄 Seasonal Special · Christmas · New Year 2027 · Lunar New Year (Feb 6)</span>
            <h2>Create a Fullscreen HTML5 Fireworks Greeting Card in 30s</h2>
            <p>Enter a name and your wish to generate a shareable link — opens straight into 60fps interactive fireworks with a one-tap Make Your Own button &amp; standalone HTML export.</p>
            <div class="holiday-wave-pills">
              <a class="holiday-pill" href="${siteOrigin}/card?t=xmas">🎄 Christmas 2026</a>
              <a class="holiday-pill" href="${siteOrigin}/card?t=newyear">🎆 New Year 2027</a>
              <a class="holiday-pill" href="${siteOrigin}/card?t=spring">🧧 Lunar New Year (Feb 6)</a>
            </div>
          </div>
          <div class="holiday-banner-actions">
            <a class="holiday-cta-primary" href="${siteOrigin}/card">✨ Make a Fireworks Card →</a>
            <a class="holiday-cta-secondary" href="${siteOrigin}/card?t=xmas&amp;to=Friend&amp;from=OneHTML&amp;msg=Wishing+you+a+bright+Christmas+%26+sparkling+2027!&amp;lang=en&amp;play=1">▶ Watch Fullscreen Demo</a>
          </div>
        </div>
      </section>`;
}

const icons = {
  logo: '<path stroke-width="2.4" d="M12 1v22M1 12h22M4.2 4.2l15.6 15.6m0-15.6L4.2 19.8"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.3" ry="9.5"/><path d="M2.5 12h19"/>',
  fireworks: '<path d="M9 21c0-6.5 5.5-9 9-9M9 21c0-5-3-8-7-8m7 8c0-6 0-10-3-13m5 3 1-3m3 8 1 1M4 17l-2 1M2 5v.1M11 2v.1M21 15v.1M18 2c.4 3 1 3.6 4 4-3 .4-3.6 1-4 4-.4-3-1-3.6-4-4 3-.4 3.6-1 4-4Z"/>',
  muted: '<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM16 10l5 5m0-5-5 5"/>',
  volume: '<path d="M11 4 5.5 9H2v6h3.5l5.5 5zM15 9q3 3 0 6m3-10q7 7 0 14"/>',
  expand: '<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.8-1.8"/>',
  edit: '<path d="M15 5l4 4M3 21l5-1L21 7a2.8 2.8 0 0 0-4-4L4 16z"/>',
  share: '<path d="M12 15V2m-5 5 5-5 5 5M7 10H4v11h16V10h-3"/>',
  check: '<path stroke-width="2.7" d="m5 12 4 4 10-10"/>',
  shuffle: '<path d="M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-7q1-2 3-2h3m-3-3 3 3-3 3"/>',
  shine: '<path fill="currentColor" stroke="none" d="M10 3C11.3 10 12 11 19 12c-7 1-7.7 2-9 9-1.3-7-2-8-9-9 7-1 7.7-2 9-9Zm9-3c.6 3.7 1.2 4.3 5 5-3.8.7-4.4 1.3-5 5-.7-3.7-1.3-4.3-5-5 3.7-.7 4.3-1.3 5-5Zm0 15c.5 3 1 3.5 4 4-3 .5-3.5 1-4 4-.5-3-1-3.5-4-4 3-.5 3.5-1 4-4Z"/>',
  star: '<path fill="currentColor" stroke="none" d="M12 0q.8 8.5 2.2 9.8T24 12q-8.5.8-9.8 2.2T12 24q-.8-8.5-2.2-9.8T0 12q8.5-.8 9.8-2.2T12 0"/>',
};
function icon(name) {
  return `<svg class="icon icon-${name}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">${icons[name]}</svg>`;
}

export function renderHolidayCardPage(url, siteOrigin, mainCsp, assetVersion = "20261218d") {
  const { wave, waveId, to, from, msg, isPlayback, lang, explicitLang } = parseCardParams(url);
  const isZh = lang === "zh";

  const canonicalUrl = `${siteOrigin}/card`;
  const shareUrl = `${siteOrigin}${url.pathname}${url.search}`;
  const ogImage = `${siteOrigin}/card-art/${wave.id}.webp`;

  const displayTo = to || (isZh ? wave.defaultToZh : wave.defaultToEn);
  const displayFrom = from || (isZh ? wave.defaultFromZh : wave.defaultFromEn);
  const displayMsg = msg || (isZh ? wave.wishesZh[0] : wave.wishesEn[0]);
  const label = (en, zh) =>
    `<span data-en="${htmlEscape(en)}" data-zh="${htmlEscape(zh)}">${htmlEscape(isZh ? zh : en)}</span>`;

  const titleText = isPlayback && to
    ? isZh
      ? `${wave.emoji} 送给 ${displayTo} 的${wave.nameZh}烟花贺卡${from ? ` · 来自 ${displayFrom}` : ""} | OneHTML`
      : `${wave.emoji} ${wave.nameEn} Fireworks Card for ${displayTo}${from ? ` from ${displayFrom}` : ""} | OneHTML`
    : isZh
      ? "节日 HTML 烟花贺卡生成器 — 圣诞 · 2027 元旦 · 春节（2.6）| OneHTML"
      : "Holiday HTML5 Fireworks Greeting Card Maker — Christmas, 2027 & Lunar New Year | OneHTML";

  const descText = isPlayback && msg
    ? isZh
      ? `${displayTo}，${displayMsg.slice(0, 96)} — 点开查看全屏互动烟花动画，免费制作专属贺卡。`
      : `For ${displayTo}: ${displayMsg.slice(0, 96)} — Open fullscreen HTML5 fireworks & make your own.`
    : "Create a fullscreen HTML5 fireworks greeting card for Christmas, New Year 2027 & Spring Festival (2027-02-06). Share an instant link or single HTML.";

  const schema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "OneHTML Holiday Fireworks Greeting Card Maker",
    url: canonicalUrl,
    applicationCategory: "EntertainmentApplication",
    operatingSystem: "Any",
    description:
      "Create a fullscreen HTML5 fireworks greeting card for Christmas, New Year 2027 & Spring Festival (2027-02-06). Share an instant link or single HTML.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  const waveButtonsHtml = HOLIDAY_WAVES.map(
    (w) =>
      `<button type="button" class="wave-tab" data-wave="${w.id}" title="${w.dateLabel}" aria-pressed="${w.id === waveId}">
        <canvas aria-hidden="true"></canvas>
        ${icon("check")}${label(w.nameEn, w.nameZh)}
      </button>`,
  ).join("");

  const html = `<!doctype html>
<html lang="${isZh ? "zh-CN" : "en"}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
    <meta name="theme-color" content="#0b1020" />
    <title>${htmlEscape(titleText)}</title>
    <meta name="description" content="${htmlEscape(descText)}" />
    <link rel="canonical" href="${htmlEscape(canonicalUrl)}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${htmlEscape(titleText)}" />
    <meta property="og:description" content="${htmlEscape(descText)}" />
    <meta property="og:url" content="${htmlEscape(shareUrl)}" />
    <meta property="og:image" content="${htmlEscape(ogImage)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${htmlEscape(titleText)}" />
    <meta name="twitter:description" content="${htmlEscape(descText)}" />
    <meta name="twitter:image" content="${htmlEscape(ogImage)}" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="preload" href="/card-art/${isZh && wave.greetingZh ? "spring-title.woff" : "great-vibes.woff"}" as="font" crossorigin />
    <link rel="stylesheet" href="/card.css?v=${htmlEscape(assetVersion)}" />
    <script type="application/ld+json">${JSON.stringify(schema)}</script>
    <link rel="modulepreload" href="/card-scene.js" />
    <script type="module" src="/card.js?v=${htmlEscape(assetVersion)}"></script>
  </head>
  <body class="card-body theme-${htmlEscape(waveId)}${isPlayback ? " mode-playback" : " mode-studio"}" data-waves="${htmlEscape(JSON.stringify(HOLIDAY_WAVE_MAP))}" data-initial-wave="${htmlEscape(waveId)}" data-initial-mode="${isPlayback ? "playback" : "studio"}" data-initial-lang="${htmlEscape(lang)}" data-explicit-lang="${htmlEscape(explicitLang)}" data-site-origin="${htmlEscape(siteOrigin)}">
    <header class="card-topbar">
      <a class="card-brand" href="/" aria-label="OneHTML">${icon("logo")}<span>onehtml<span class="brand-dot">.</span></span></a>
      <div class="tools">
        <button type="button" id="btn-salvo">${icon("fireworks")}${label("Fireworks","放烟花")}</button>
        <button type="button" id="btn-sound" aria-pressed="false">${icon("muted")}${icon("volume")}${label("Sound","音效")}</button>
        <button type="button" id="btn-lang">${icon("globe")}${label("中文","EN")}</button>
      </div>
    </header>
    <main class="card-stage">
      <section class="scene" id="scene" aria-label="Greeting card">
        <canvas class="landscape" aria-hidden="true"></canvas>
        <canvas id="fireworks-canvas" aria-hidden="true"></canvas>
        <div class="letter">
          <div class="greeting">
            <p class="occasion"><span id="display-date">${wave.dateLabel}</span></p>
            <h1 id="display-title">${isZh && wave.greetingZh ? wave.greetingZh : wave.greeting}</h1>
            <div class="flourish">${icon("star")}${icon("star")}${icon("star")}</div>
            <p class="greeting-to">${label("To", "致")} <bdi id="display-to">${htmlEscape(displayTo)}</bdi></p>
            <p id="display-msg" dir="auto">${htmlEscape(displayMsg)}</p>
            <p class="greeting-from">— &nbsp;<bdi id="display-from">${htmlEscape(displayFrom)}</bdi></p>
          </div>
        </div>
        <div class="countdown" id="display-countdown"></div>
      </section>
      <div class="editor-dock">
        <section class="studio-panel" aria-labelledby="studio-title">
          <h2 id="studio-title">${label("Create a card","制作烟花贺卡")}${icon("shine")}</h2>
          <div class="themes" role="group" aria-labelledby="theme-label">
            <div id="theme-label">${label("Choose a theme", "选择主题")}</div>
            <div class="wave-tabs">${waveButtonsHtml}</div>
          </div>
          <form id="card-form" autocomplete="off">
            <div class="field-row">
              <label>${label("To","收件人")}
                <input id="input-to" name="to" type="text" maxlength="40" placeholder="${isZh ? "对方的名字" : "Their name"}" value="${htmlEscape(to)}" />
              </label>
              <label>${label("From","你的署名")}
                <input id="input-from" name="from" type="text" maxlength="40" placeholder="${isZh ? "你的名字" : "Your name"}" value="${htmlEscape(from)}" />
              </label>
            </div>
            <div class="message-field">
              <div class="field-label-row">
                <label for="input-msg">${label("Message","祝福语")}</label>
                <button type="button" id="btn-random-wish">${icon("shuffle")}${label("New wish","换一句")}</button>
              </div>
              <div class="writing-pad">
                <textarea id="input-msg" name="msg" rows="3" maxlength="240" dir="auto">${htmlEscape(msg)}</textarea>
                <span id="char-count" aria-hidden="true"></span>
              </div>
            </div>
            <div class="studio-actions">
              <button type="submit" class="primary" id="btn-copy-link">${icon("link")}${label("Copy share link","生成并复制链接")}</button>
              <button type="button" id="btn-preview-play">${icon("expand")}${label("Preview","全屏预览")}</button>
              <button type="button" id="btn-download-html">${icon("download")}${label("Save HTML","导出 HTML")}</button>
            </div>
          </form>
        </section>
      </div>
    </main>
    <aside class="playback-actions">
      <p>${icon("fireworks")}${label("Tap anywhere for fireworks", "轻点屏幕，绽放烟花")}</p>
      <div>
        <button type="button" class="primary" id="btn-toggle-studio">${icon("edit")}${label("Edit card","继续编辑")}</button>
        <button type="button" class="primary" id="btn-make-own">${icon("shine")}${label("Make Your Own","我也做一个")}</button>
        <button type="button" id="btn-share-current">${icon("share")}${label("Share card","分享贺卡")}</button>
      </div>
    </aside>
    <dialog id="share-output" aria-labelledby="share-label">
      <form method="dialog">
        <label id="share-label" for="share-url-input">${label("Your card link","贺卡链接")}</label>
        <input id="share-url-input" type="text" readonly />
        <button class="primary">${label("Done","完成")}</button>
      </form>
    </dialog>
    <div class="card-toast" id="card-toast" role="status" aria-live="polite"></div>
  </body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": mainCsp,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Cache-Control": isPlayback ? "public, max-age=60" : "public, max-age=300, s-maxage=600",
    },
  });
}
