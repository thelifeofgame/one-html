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
    nameZh: "圣诞节",
    nameEn: "Christmas",
    dateLabel: "2026.12.25",
    targetIso: "2026-12-25T00:00:00+08:00",
    badgeZh: "🎄 2026 圣诞限定 · 星雪烟花贺卡",
    badgeEn: "🎄 Christmas 2026 · Starlight Fireworks Card",
    defaultToZh: "亲爱的朋友",
    defaultFromZh: "你的好友",
    defaultMsgZh: "愿圣诞夜的星光与烟花点亮你的冬天，平安喜乐，万事顺意！",
    defaultMsgEn: "May starlight, warm snow, and bright fireworks fill your Christmas with joy and peace!",
  },
  {
    id: "newyear",
    emoji: "🎆",
    nameZh: "2027 元旦",
    nameEn: "New Year 2027",
    dateLabel: "2027.01.01",
    targetIso: "2027-01-01T00:00:00+08:00",
    badgeZh: "🎆 2027 跨年元旦 · 全屏烟花盛典",
    badgeEn: "🎆 Happy New Year 2027 · Fullscreen Fireworks",
    defaultToZh: "亲爱的你",
    defaultFromZh: "一路同行的朋友",
    defaultMsgZh: "告别 2026，奔赴闪耀的 2027！愿新的一年灵感不断，所愿皆成真！",
    defaultMsgEn: "Cheers to 2027! Wishing you bold adventures, bright nights, and everything you dream of.",
  },
  {
    id: "spring",
    emoji: "🧧",
    nameZh: "2027 春节",
    nameEn: "Spring Festival",
    dateLabel: "2027.02.06",
    targetIso: "2027-02-06T00:00:00+08:00",
    badgeZh: "🧧 2027 丁未新春（2月6日）· 锦绣烟花贺卡",
    badgeEn: "🧧 Lunar New Year 2027 (Feb 6) · Lantern Fireworks",
    defaultToZh: "亲朋好友",
    defaultFromZh: "送上新春祝福的你",
    defaultMsgZh: "2027 新春大吉！烟花向星辰，所愿皆成真，祝你阖家安康、财源广进、喜气洋洋！",
    defaultMsgEn: "Happy Lunar New Year 2027 (Feb 6)! Wishing you radiant lanterns, good fortune, and joy all year!",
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
  return {
    wave,
    waveId,
    to,
    from,
    msg,
    isPlayback,
  };
}

export function renderHomepageHolidayBanner(siteOrigin) {
  return `<section class="holiday-banner container" id="holiday-card-banner" aria-label="Holiday HTML5 Fireworks Greeting Card Maker">
        <div class="holiday-banner-inner">
          <div class="holiday-banner-copy">
            <span class="holiday-badge">🎄 节日限定 · 圣诞 / 2027 元旦 / 春节（2.6）三波烟花贺卡</span>
            <h2>30 秒做一张专属全屏烟花 HTML 贺卡</h2>
            <p>填上名字和祝福语，一键生成专属分享链接——对方点开即看 60fps 全屏互动烟花动画，还能导出单文件 HTML 永久收藏。</p>
            <div class="holiday-wave-pills">
              <a class="holiday-pill" href="${siteOrigin}/card?t=xmas">🎄 圣诞节 2026</a>
              <a class="holiday-pill" href="${siteOrigin}/card?t=newyear">🎆 2027 元旦跨年</a>
              <a class="holiday-pill" href="${siteOrigin}/card?t=spring">🧧 2027 春节（2月6日）</a>
            </div>
          </div>
          <div class="holiday-banner-actions">
            <a class="holiday-cta-primary" href="${siteOrigin}/card">✨ 免费制作烟花贺卡 →</a>
            <a class="holiday-cta-secondary" href="${siteOrigin}/card?t=xmas&amp;to=%E6%9C%8B%E5%8F%8B&amp;from=OneHTML&amp;msg=%E6%84%BF%E5%9C%A3%E8%AF%9E%E4%B8%8E2027%E7%9A%84%E7%83%9F%E8%8A%B1%E7%82%B9%E4%BA%AE%E4%BD%A0%E7%9A%84%E6%AF%8F%E4%B8%80%E5%A4%A9%EF%BC%81&amp;play=1">▶ 看全屏动画演示</a>
          </div>
        </div>
      </section>`;
}

export function renderHolidayCardPage(url, siteOrigin, mainCsp, assetVersion = "20261218a") {
  const { wave, waveId, to, from, msg, isPlayback } = parseCardParams(url);

  const canonicalUrl = `${siteOrigin}/card`;
  const shareUrl = `${siteOrigin}${url.pathname}${url.search}`;
  const ogImage = `${siteOrigin}/covers/default-og.png`;

  const displayTo = to || wave.defaultToZh;
  const displayFrom = from || wave.defaultFromZh;
  const displayMsg = msg || wave.defaultMsgZh;

  const titleText = isPlayback && to
    ? `${wave.emoji} 送给 ${displayTo} 的${wave.nameZh}烟花贺卡${from ? ` · 来自 ${displayFrom}` : ""} | OneHTML`
    : "节日 HTML 烟花贺卡生成器 — 圣诞 · 2027 元旦 · 春节（2.6）| OneHTML";

  const descText = isPlayback && msg
    ? `${displayTo}，${displayMsg.slice(0, 110)} — 点开查看全屏互动烟花动画，也能免费制作你的专属贺卡。`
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
      `<button type="button" class="wave-tab${w.id === waveId ? " is-active" : ""}" data-wave="${w.id}" aria-pressed="${w.id === waveId ? "true" : "false"}"><span class="wave-emoji">${w.emoji}</span><span class="wave-meta"><strong>${htmlEscape(w.nameZh)}</strong><small>${htmlEscape(w.dateLabel)}</small></span></button>`,
  ).join("\n            ");

  const html = `<!doctype html>
<html lang="zh-CN">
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
  <body class="card-body theme-${htmlEscape(waveId)}${isPlayback ? " mode-playback" : " mode-studio"}" data-initial-wave="${htmlEscape(waveId)}" data-initial-mode="${isPlayback ? "playback" : "studio"}" data-site-origin="${htmlEscape(siteOrigin)}">
    <canvas id="fireworks-canvas" aria-hidden="true"></canvas>

    <header class="card-topbar">
      <a class="card-brand" href="/" aria-label="Back to OneHTML">
        <span class="brand-mark">✳</span>
        <span>onehtml<span class="brand-dot">.</span></span>
      </a>
      <div class="card-topbar-controls">
        <button type="button" class="icon-pill" id="btn-salvo" title="放一波大烟花">🎆 <span>放烟花</span></button>
        <button type="button" class="icon-pill" id="btn-sound" aria-pressed="false" title="开启节日音效">🔇 <span>音效关</span></button>
        <button type="button" class="icon-pill" id="btn-toggle-studio" title="切换编辑面板">${isPlayback ? "✨ 制作我的" : "👀 全屏预览"}</button>
      </div>
    </header>

    <main class="card-stage" id="card-stage">
      <!-- Recipient Fullscreen Greeting Display -->
      <section class="playback-overlay" id="playback-overlay" aria-live="polite">
        <div class="greeting-glass">
          <div class="greeting-badge" id="display-badge">${htmlEscape(wave.badgeZh)}</div>
          <div class="greeting-countdown" id="display-countdown"></div>
          <p class="greeting-to">To <strong id="display-to">${htmlEscape(displayTo)}</strong></p>
          <h1 class="greeting-message" id="display-msg">${htmlEscape(displayMsg)}</h1>
          <p class="greeting-from">— <span id="display-from">${htmlEscape(displayFrom)}</span></p>
          <p class="greeting-tap-hint">点击屏幕任意位置，绽放专属烟花 ✨</p>
        </div>
      </section>

      <!-- Creator Studio Panel -->
      <section class="studio-panel" id="studio-panel" aria-label="节日烟花贺卡制作台">
        <div class="studio-head">
          <span class="studio-eyebrow">🎄 圣诞 · 🎆 2027 元旦 · 🧧 春节（2.6）三波连发</span>
          <h1 class="studio-title">制作专属全屏烟花 HTML 贺卡</h1>
          <p class="studio-sub">填名字和祝福语，生成专属链接发给 TA——点开即看全屏动画，也能下载单文件 HTML。</p>
        </div>

        <div class="wave-tabs" role="tablist" aria-label="选择节日主题">
            ${waveButtonsHtml}
        </div>

        <form class="studio-form" id="card-form" autocomplete="off">
          <div class="field-row">
            <label class="field-group" for="input-to">
              <span>收件人名字 (To)</span>
              <input id="input-to" name="to" type="text" maxlength="40" placeholder="例如：小明 / Alex / 爸妈" value="${htmlEscape(to)}" />
            </label>
            <label class="field-group" for="input-from">
              <span>你的署名 (From)</span>
              <input id="input-from" name="from" type="text" maxlength="40" placeholder="例如：老王 / Sam" value="${htmlEscape(from)}" />
            </label>
          </div>

          <label class="field-group" for="input-msg">
            <span class="field-label-row">
              <span>祝福语</span>
              <button type="button" class="text-chip" id="btn-random-wish">🎲 换一句精选祝福</button>
            </span>
            <textarea id="input-msg" name="msg" rows="3" maxlength="240" placeholder="写下想对 TA 说的新年 / 圣诞 / 春节祝福…">${htmlEscape(msg)}</textarea>
          </label>

          <div class="studio-actions">
            <button type="submit" class="btn-primary-festive" id="btn-copy-link">🔗 生成并复制专属链接</button>
            <button type="button" class="btn-secondary-festive" id="btn-preview-play">▶ 全屏播放效果</button>
            <button type="button" class="btn-ghost-festive" id="btn-download-html">⬇️ 导出单文件 HTML</button>
          </div>

          <div class="share-output" id="share-output" hidden>
            <label class="share-output-label" for="share-url-input">专属链接已生成（发给好友点开即全屏放烟花）：</label>
            <div class="share-url-row">
              <input id="share-url-input" type="text" readonly />
              <button type="button" class="btn-copy-mini" id="btn-copy-again">复制</button>
            </div>
          </div>
        </form>
      </section>
    </main>

    <!-- Viral Growth Bottom Bar -->
    <aside class="viral-bottom-bar" id="viral-bottom-bar" aria-label="我也制作一张">
      <div class="viral-bar-inner">
        <button type="button" class="btn-make-own" id="btn-make-own">✨ 我也做一个</button>
        <button type="button" class="btn-share-current" id="btn-share-current">📤 转发这张贺卡</button>
        <a class="viral-home-link" href="/">✳ OneHTML · 发现更多单文件 HTML 作品 →</a>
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
