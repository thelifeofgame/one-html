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
    dateLabel: "2026.12.25",
    targetIso: "2026-12-25T00:00:00+08:00",
    badgeEn: "🎄 Christmas 2026 · Starlight Fireworks Card",
    badgeZh: "🎄 2026 圣诞限定 · 星雪烟花贺卡",
    defaultToEn: "Dear Friend",
    defaultToZh: "亲爱的朋友",
    defaultFromEn: "Your Friend",
    defaultFromZh: "你的好友",
    defaultMsgEn: "May starlight, warm snow, and bright fireworks fill your Christmas with joy and peace!",
    defaultMsgZh: "愿圣诞夜的星光与烟花点亮你的冬天，平安喜乐，万事顺意！",
  },
  {
    id: "newyear",
    emoji: "🎆",
    nameEn: "New Year 2027",
    nameZh: "2027 元旦",
    dateLabel: "2027.01.01",
    targetIso: "2027-01-01T00:00:00+08:00",
    badgeEn: "🎆 Happy New Year 2027 · Fullscreen Fireworks",
    badgeZh: "🎆 2027 跨年元旦 · 全屏烟花盛典",
    defaultToEn: "Dear You",
    defaultToZh: "亲爱的你",
    defaultFromEn: "A Fellow Dreamer",
    defaultFromZh: "一路同行的朋友",
    defaultMsgEn: "Cheers to 2027! Wishing you bold adventures, bright nights, and everything you dream of.",
    defaultMsgZh: "告别 2026，奔赴闪耀的 2027！愿新的一年灵感不断，所愿皆成真！",
  },
  {
    id: "spring",
    emoji: "🧧",
    nameEn: "Lunar New Year",
    nameZh: "2027 春节",
    dateLabel: "2027.02.06",
    targetIso: "2027-02-06T00:00:00+08:00",
    badgeEn: "🧧 Lunar New Year 2027 (Feb 6) · Lantern Fireworks",
    badgeZh: "🧧 2027 丁未新春（2月6日）· 锦绣烟花贺卡",
    defaultToEn: "Family & Friends",
    defaultToZh: "亲朋好友",
    defaultFromEn: "Warmest Wishes",
    defaultFromZh: "送上新春祝福的你",
    defaultMsgEn: "Happy Lunar New Year 2027 (Feb 6)! Wishing you radiant lanterns, good fortune, and joy all year!",
    defaultMsgZh: "2027 新春大吉！烟花向星辰，所愿皆成真，祝你阖家安康、财源广进、喜气洋洋！",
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
  const waveId = HOLIDAY_WAVE_MAP[rawTheme] ? rawTheme : getDefaultHolidayWaveId();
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

export function renderHolidayCardPage(url, siteOrigin, mainCsp, assetVersion = "20261218b") {
  const { wave, waveId, to, from, msg, isPlayback, lang, explicitLang } = parseCardParams(url);
  const isZh = lang === "zh";

  const canonicalUrl = `${siteOrigin}/card`;
  const shareUrl = `${siteOrigin}${url.pathname}${url.search}`;
  const ogImage = `${siteOrigin}/covers/default-og.png`;

  const displayTo = to || (isZh ? wave.defaultToZh : wave.defaultToEn);
  const displayFrom = from || (isZh ? wave.defaultFromZh : wave.defaultFromEn);
  const displayMsg = msg || (isZh ? wave.defaultMsgZh : wave.defaultMsgEn);
  const badgeText = isZh ? wave.badgeZh : wave.badgeEn;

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
      `<button type="button" class="wave-tab${w.id === waveId ? " is-active" : ""}" data-wave="${w.id}" aria-pressed="${w.id === waveId ? "true" : "false"}"><span class="wave-emoji">${w.emoji}</span><span class="wave-meta"><strong data-wave-label="${w.id}">${htmlEscape(isZh ? w.nameZh : w.nameEn)}</strong><small>${htmlEscape(w.dateLabel)}</small></span></button>`,
  ).join("\n            ");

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
    <link rel="stylesheet" href="/card.css?v=${htmlEscape(assetVersion)}" />
    <script type="application/ld+json">${JSON.stringify(schema)}</script>
    <script type="module" src="/card.js?v=${htmlEscape(assetVersion)}"></script>
  </head>
  <body class="card-body theme-${htmlEscape(waveId)}${isPlayback ? " mode-playback" : " mode-studio"}" data-initial-wave="${htmlEscape(waveId)}" data-initial-mode="${isPlayback ? "playback" : "studio"}" data-initial-lang="${htmlEscape(lang)}" data-explicit-lang="${htmlEscape(explicitLang)}" data-site-origin="${htmlEscape(siteOrigin)}">
    <canvas id="fireworks-canvas" aria-hidden="true"></canvas>

    <header class="card-topbar">
      <a class="card-brand" href="/" aria-label="Back to OneHTML">
        <span class="brand-mark">✳</span>
        <span>onehtml<span class="brand-dot">.</span></span>
      </a>
      <div class="card-topbar-controls">
        <button type="button" class="icon-pill" id="btn-lang" title="${isZh ? "Switch to English" : "切换到中文"}">🌐 <span id="btn-lang-label">${isZh ? "EN" : "中文"}</span></button>
        <button type="button" class="icon-pill" id="btn-salvo" title="${isZh ? "放一波大烟花" : "Launch fireworks"}">🎆 <span id="btn-salvo-label">${isZh ? "放烟花" : "Fireworks"}</span></button>
        <button type="button" class="icon-pill" id="btn-sound" aria-pressed="false" title="${isZh ? "开启节日音效" : "Toggle festive sound"}">🔇 <span id="btn-sound-label">${isZh ? "音效关" : "Sound Off"}</span></button>
        <button type="button" class="icon-pill" id="btn-toggle-studio" title="${isZh ? "切换编辑面板" : "Toggle editor"}">${isPlayback ? (isZh ? "✨ 制作我的" : "✨ Make Mine") : (isZh ? "👀 全屏预览" : "👀 Fullscreen")}</button>
      </div>
    </header>

    <main class="card-stage" id="card-stage">
      <!-- Recipient Fullscreen Greeting Display -->
      <section class="playback-overlay" id="playback-overlay" aria-live="polite">
        <div class="greeting-glass">
          <div class="greeting-badge" id="display-badge">${htmlEscape(badgeText)}</div>
          <div class="greeting-countdown" id="display-countdown"></div>
          <p class="greeting-to"><span id="label-display-to">To</span> <strong id="display-to">${htmlEscape(displayTo)}</strong></p>
          <h1 class="greeting-message" id="display-msg">${htmlEscape(displayMsg)}</h1>
          <p class="greeting-from">— <span id="display-from">${htmlEscape(displayFrom)}</span></p>
          <p class="greeting-tap-hint" id="display-tap-hint">${isZh ? "点击屏幕任意位置，绽放专属烟花 ✨" : "Tap anywhere on screen to launch fireworks ✨"}</p>
        </div>
      </section>

      <!-- Creator Studio Panel -->
      <section class="studio-panel" id="studio-panel" aria-label="Holiday HTML5 Fireworks Card Studio">
        <div class="studio-head">
          <span class="studio-eyebrow" id="studio-eyebrow">${isZh ? "🎄 圣诞 · 🎆 2027 元旦 · 🧧 春节（2.6）三波连发" : "🎄 Christmas · 🎆 New Year 2027 · 🧧 Lunar New Year (Feb 6)"}</span>
          <h1 class="studio-title" id="studio-title">${isZh ? "制作专属全屏烟花 HTML 贺卡" : "Create a Fullscreen HTML5 Fireworks Card"}</h1>
          <p class="studio-sub" id="studio-sub">${isZh ? "填名字和祝福语，生成专属链接发给 TA——点开即看全屏动画，也能下载单文件 HTML。" : "Enter a name and your wish to get an instant fullscreen fireworks link — or download as a standalone HTML file."}</p>
        </div>

        <div class="wave-tabs" role="tablist" aria-label="Select holiday theme">
            ${waveButtonsHtml}
        </div>

        <form class="studio-form" id="card-form" autocomplete="off">
          <div class="field-row">
            <label class="field-group" for="input-to">
              <span id="label-input-to">${isZh ? "收件人名字 (To)" : "Recipient Name (To)"}</span>
              <input id="input-to" name="to" type="text" maxlength="40" placeholder="${isZh ? "例如：小明 / Alex / 爸妈" : "e.g. Alex / Mom / Sarah"}" value="${htmlEscape(to)}" />
            </label>
            <label class="field-group" for="input-from">
              <span id="label-input-from">${isZh ? "你的署名 (From)" : "Your Name (From)"}</span>
              <input id="input-from" name="from" type="text" maxlength="40" placeholder="${isZh ? "例如：老王 / Sam" : "e.g. Sam / Jamie"}" value="${htmlEscape(from)}" />
            </label>
          </div>

          <label class="field-group" for="input-msg">
            <span class="field-label-row">
              <span id="label-input-msg">${isZh ? "祝福语" : "Your Greeting Message"}</span>
              <button type="button" class="text-chip" id="btn-random-wish">${isZh ? "🎲 换一句精选祝福" : "🎲 Random Wish"}</button>
            </span>
            <textarea id="input-msg" name="msg" rows="3" maxlength="240" placeholder="${isZh ? "写下想对 TA 说的新年 / 圣诞 / 春节祝福…" : "Write your Christmas, New Year 2027, or Lunar New Year wish…"}">${htmlEscape(msg)}</textarea>
          </label>

          <div class="studio-actions">
            <button type="submit" class="btn-primary-festive" id="btn-copy-link">${isZh ? "🔗 生成并复制专属链接" : "🔗 Generate &amp; Copy Share Link"}</button>
            <button type="button" class="btn-secondary-festive" id="btn-preview-play">${isZh ? "▶ 全屏播放效果" : "▶ Fullscreen Preview"}</button>
            <button type="button" class="btn-ghost-festive" id="btn-download-html">${isZh ? "⬇️ 导出单文件 HTML" : "⬇️ Download Single HTML"}</button>
          </div>

          <div class="share-output" id="share-output" hidden>
            <label class="share-output-label" id="share-output-label" for="share-url-input">${isZh ? "专属链接已生成（发给好友点开即全屏放烟花）：" : "Shareable link ready (opens straight into fullscreen fireworks):"}</label>
            <div class="share-url-row">
              <input id="share-url-input" type="text" readonly />
              <button type="button" class="btn-copy-mini" id="btn-copy-again">${isZh ? "复制" : "Copy"}</button>
            </div>
          </div>
        </form>
      </section>
    </main>

    <!-- Viral Growth Bottom Bar -->
    <aside class="viral-bottom-bar" id="viral-bottom-bar" aria-label="Make your own holiday card">
      <div class="viral-bar-inner">
        <button type="button" class="btn-make-own" id="btn-make-own">${isZh ? "✨ 我也做一个" : "✨ Make Your Own"}</button>
        <button type="button" class="btn-share-current" id="btn-share-current">${isZh ? "📤 转发这张贺卡" : "📤 Share Card"}</button>
        <a class="viral-home-link" id="viral-home-link" href="/">${isZh ? "✳ OneHTML · 发现更多单文件 HTML 作品 →" : "✳ OneHTML · Explore Single-File HTML5 Apps →"}</a>
      </div>
    </aside>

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
