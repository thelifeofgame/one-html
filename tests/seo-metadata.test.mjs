import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import worker from "../src/worker.js";
import { openStore } from "../scripts/local-store.mjs";
import { issuePlayTicket } from "../src/play-tickets.js";
import { importCollection } from "../scripts/import-collection.mjs";
import { getWorkEnrichedDetails } from "../src/seo-meta.js";
import { TOPIC_LIST } from "../src/topics-meta.js";

const origin = "https://onehtmlapp.com";
const sandboxOrigin = "https://sandbox.onehtmlapp.com";

async function readCatalogCount() {
  const catalogJson = JSON.parse(
    await readFile(new URL("../collections/catalog.json", import.meta.url), "utf8"),
  );
  return catalogJson.length;
}

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), "onehtml-seo-test-"));
  const store = await openStore(directory);
  await importCollection(store, { replaceDemos: true });
  t.after(async () => {
    store.close();
    await rm(directory, { recursive: true, force: true });
  });

  const env = {
    ...store,
    SITE_ORIGIN: origin,
    SANDBOX_ORIGIN: sandboxOrigin,
    PLAY_TOKEN_SECRET: "test-play-secret-key-for-seo-tests-123456",
    ASSETS: {
      fetch: async (request) => {
        try {
          const url = new URL(request.url);
          const path = url.pathname === "/" ? "/index.html" : url.pathname;
          return new Response(
            await readFile(new URL(`../public${path}`, import.meta.url)),
          );
        } catch {
          return new Response("Not found", { status: 404 });
        }
      },
    },
  };

  async function request(path, { method = "GET", sandbox = false, body, headers = {} } = {}) {
    const base = sandbox ? env.SANDBOX_ORIGIN : env.SITE_ORIGIN;
    return worker.fetch(
      new Request(`${base}${path}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(method !== "GET" ? { Origin: base } : {}),
          ...headers,
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
      { ...env, DEMO_ONLY: sandbox ? "true" : "false" },
    );
  }

  return { env, store, request };
}

test("Homepage TDK & metadata optimization conforms to specification", async (t) => {
  const f = await fixture(t);
  const response = await f.request("/");
  assert.equal(response.status, 200);

  const html = await response.text();

  // 1. Title verification
  const expectedTitle = "OneHTML - Run, Host & Share Single-File HTML5 & AI Web Apps Online";
  assert.match(
    html,
    new RegExp(`<title>${expectedTitle.replace(/&/g, "&(?:amp;)?")}<\\/title>`, "i"),
    "Homepage Title must match standard brand + feature combination",
  );

  // 2. Meta Description covers Single-File HTML, Host & Share, AI Web Apps
  assert.match(
    html,
    /<meta\s+name=["']description["']\s+content=["'][^"']*Single-File HTML5[^"']*AI web apps[^"']*["']/i,
    "Meta Description must cover key search terms",
  );
  assert.match(html, /Host &amp; Share|host & share/i, "Description must cover Host & Share");

  // 3. Canonical tag
  assert.match(
    html,
    new RegExp(`<link\\s+rel=["']canonical["']\\s+href=["']${origin}/?["']\\s*\\/?>`),
    "Canonical tag must point to site origin canonical URL",
  );

  // 4. RSS Feed discovery link
  assert.match(
    html,
    new RegExp(`<link\\s+rel=["']alternate["']\\s+type=["']application/rss\\+xml["'][^>]*href=["']${origin}/feed\\.xml["']`),
    "Homepage must include RSS 2.0 discovery link tag",
  );

  // 5. OpenGraph and Twitter Cards
  assert.match(html, /<meta\s+property=["']og:title["']/);
  assert.match(html, /<meta\s+property=["']og:description["']/);
  assert.match(html, /<meta\s+property=["']og:image["']/);
  assert.match(html, /<meta\s+property=["']og:url["']/);
  assert.match(html, /<meta\s+name=["']twitter:card["']\s+content=["']summary_large_image["']/);
  assert.match(html, /<meta\s+name=["']twitter:title["']/);
  assert.match(html, /<meta\s+name=["']twitter:description["']/);
  assert.match(html, /<meta\s+name=["']twitter:image["']/);
});

test("Sandbox domain strictly enforces X-Robots-Tag: noindex, nofollow across all endpoints", async (t) => {
  const f = await fixture(t);

  // 1. Sandbox robots.txt
  const robotsRes = await f.request("/robots.txt", { sandbox: true });
  assert.equal(robotsRes.status, 200);
  const robotsHeader = robotsRes.headers.get("x-robots-tag");
  assert.ok(robotsHeader, "Sandbox robots.txt must have X-Robots-Tag");
  assert.match(robotsHeader, /noindex/i);
  assert.match(robotsHeader, /nofollow/i);

  // 2. Sandbox 404 (any unmapped path)
  const notFoundRes = await f.request("/random-page", { sandbox: true });
  assert.equal(notFoundRes.status, 404);
  const notFoundHeader = notFoundRes.headers.get("x-robots-tag");
  assert.ok(notFoundHeader, "Sandbox 404 must have X-Robots-Tag");
  assert.match(notFoundHeader, /noindex/i);
  assert.match(notFoundHeader, /nofollow/i);

  // 3. Sandbox root /
  const rootRes = await f.request("/", { sandbox: true });
  assert.equal(rootRes.status, 404);
  const rootHeader = rootRes.headers.get("x-robots-tag");
  assert.ok(rootHeader, "Sandbox / must have X-Robots-Tag");
  assert.match(rootHeader, /noindex/i);
  assert.match(rootHeader, /nofollow/i);

  // 4. Sandbox play ticket
  const work = await f.store.DB.prepare("SELECT * FROM works WHERE id='q1k3'").first();
  const version = await f.store.DB.prepare("SELECT * FROM work_versions WHERE id=?").bind(work.current_version_id).first();
  const ticket = await issuePlayTicket(f.env.PLAY_TOKEN_SECRET, {
    work,
    version,
    audience: "public",
    siteOrigin: origin,
  });

  const playRes = await f.request(`/play/${ticket.ticket}`, { sandbox: true });
  assert.equal(playRes.status, 200);
  const playHeader = playRes.headers.get("x-robots-tag");
  assert.ok(playHeader, "Sandbox play response must have X-Robots-Tag");
  assert.match(playHeader, /noindex/i);
  assert.match(playHeader, /nofollow/i);

  // 5. Main site /play/ endpoint must reject with 403 and X-Robots-Tag
  const mainPlayRes = await f.request(`/play/${ticket.ticket}`, { sandbox: false });
  assert.equal(mainPlayRes.status, 403);
  const mainPlayHeader = mainPlayRes.headers.get("x-robots-tag");
  assert.ok(mainPlayHeader);
  assert.match(mainPlayHeader, /noindex/i);
  assert.match(mainPlayHeader, /nofollow/i);

  // 6. Sandbox domain requests to /games, /experiments, /tools, /topics/*, /leaderboard, /llms.txt, /feed.xml, /embed/:id must return 404 + X-Robots-Tag: noindex
  for (const blockedPath of [
    "/games",
    "/experiments",
    "/tools",
    "/topics/ai-artifacts",
    "/topics/dev-productivity",
    "/leaderboard",
    "/llms.txt",
    "/feed.xml",
    "/embed/q1k3",
  ]) {
    const blockedRes = await f.request(blockedPath, { sandbox: true });
    assert.equal(blockedRes.status, 404, `Sandbox ${blockedPath} must return 404`);
    const blockedRobots = blockedRes.headers.get("x-robots-tag");
    assert.ok(blockedRobots, `Sandbox ${blockedPath} must include X-Robots-Tag`);
    assert.match(blockedRobots, /noindex/i);
    assert.match(blockedRobots, /nofollow/i);

    // Also verify when DEMO_ONLY is not "true" but request origin matches SANDBOX_ORIGIN
    const hostInterceptRes = await worker.fetch(
      new Request(`${f.env.SANDBOX_ORIGIN}${blockedPath}`),
      { ...f.env, DEMO_ONLY: "false" },
    );
    assert.equal(hostInterceptRes.status, 404);
    assert.match(hostInterceptRes.headers.get("x-robots-tag") || "", /noindex/i);
  }
});

test("Curated work page contains crawler-readable static text, 3~5 sentence descriptions, tech tags, social proof, JSON-LD interactionStatistic/fileSize, and visible same-category prioritized related works", async (t) => {
  const f = await fixture(t);

  // Test Q1K3 (game category)
  const res = await f.request("/work/q1k3");
  assert.equal(res.status, 200);
  const html = await res.text();

  // Canonical tag check & RSS discovery link
  assert.match(
    html,
    new RegExp(`<link\\s+rel=["']canonical["']\\s+href=["']${origin}/work/q1k3["']\\s*\\/?>`),
    "Work page must have canonical tag pointing to standard work URL",
  );
  assert.match(
    html,
    new RegExp(`<link\\s+rel=["']alternate["']\\s+type=["']application/rss\\+xml["'][^>]*href=["']${origin}/feed\\.xml["']`),
    "Work page must include RSS 2.0 discovery link tag",
  );

  // OpenGraph and Twitter Cards
  assert.match(html, /<meta\s+property=["']og:title["']\s+content=["']Q1K3[^"']*—\s*OneHTML["']/);
  assert.match(html, /<meta\s+property=["']og:description["']/);
  assert.match(html, /<meta\s+property=["']og:url["']\s+content=["']https:\/\/onehtmlapp\.com\/work\/q1k3["']/);
  assert.match(html, /<meta\s+property=["']og:image["']\s+content=["']https:\/\/onehtmlapp\.com\/covers\/q1k3\.png["']/);
  assert.match(html, /<meta\s+name=["']twitter:card["']\s+content=["']summary_large_image["']/);
  assert.match(html, /<meta\s+name=["']twitter:title["']/);
  assert.match(html, /<meta\s+name=["']twitter:description["']/);
  assert.match(html, /<meta\s+name=["']twitter:image["']/);

  // Crawler-readable static text area: NOT inside noscript
  assert.match(html, /<section class=["']work-showcase container["']/);
  assert.match(html, /<article class=["']work-static-details["']/);

  // Title & author in DOM
  assert.match(html, /<h1 class=["']work-title["']>Q1K3 - 13KB WebGL 3D FPS<\/h1>/);
  assert.match(html, /Dominic Szablewski · PhobosLab/);

  // Social proof (including plays), file size, license, controls, download, copy prompt, and promote hook in SSR HTML
  assert.match(html, /data-showcase-plays=["']q1k3["']>\d+<\/strong>\s*plays/i);
  assert.match(html, /data-showcase-likes=["']q1k3["']>\d+<\/strong>\s*likes/i);
  assert.match(html, /data-showcase-comments=["']q1k3["']>\d+<\/strong>\s*comments/i);
  assert.match(html, /Size:\s*<strong>\d+(?:\.\d+)?\s*KB<\/strong>/);
  assert.match(html, /License:\s*<strong>MIT<\/strong>/);
  assert.match(html, /<dt>Controls<\/dt>/);
  assert.match(html, /data-sponsor-work=["']q1k3["']/);
  assert.match(html, /data-download-work=["']q1k3["']/);
  assert.match(html, /data-copy-prompt=["']q1k3["']/);
  assert.match(html, /id=["']showcase-player-actions["']/);

  // JSON-LD interactionStatistic (PlayAction, LikeAction, CommentAction), featureList and fileSize
  assert.match(html, /"interactionStatistic":\[/);
  assert.match(html, /PlayAction/);
  assert.match(html, /LikeAction/);
  assert.match(html, /CommentAction/);
  assert.match(html, /"featureList":\[/);
  assert.match(html, /"fileSize":"\d+(?:\.\d+)? KB"/);

  // Technical tags present (e.g. #WebGL, #ThreeJS, etc.)
  assert.match(html, /#WebGL/);
  assert.match(html, /#ThreeJS/);
  assert.match(html, /class=["']tech-tag["']/);

  // 3~5 sentences functional description in work-description-full
  const details = getWorkEnrichedDetails({ id: "q1k3", title: "Q1K3" });
  assert.ok(details.sentences.length >= 3 && details.sentences.length <= 5, "Must have 3~5 sentences");
  for (const sentence of details.sentences) {
    assert.ok(html.includes(sentence.replace(/'/g, "&#39;").replace(/"/g, "&quot;")), `HTML must contain sentence: ${sentence.slice(0, 30)}`);
  }

  // Visible Related Creations section (NOT wrapped in <noscript>)
  assert.doesNotMatch(html, /<div class="related-works-prerender">\s*<noscript>/);
  assert.match(html, /<section class="related-works-section"/);
  const relatedCardMatches = [...html.matchAll(/class="related-work-card"\s+href="https:\/\/onehtmlapp\.com\/work\/([a-z0-9-]+)"/g)];
  assert.equal(relatedCardMatches.length, 6, "Must render up to 6 visible related work cards");
  const relatedIds = relatedCardMatches.map((m) => m[1]);
  assert.ok(!relatedIds.includes("q1k3"), "Related works must not include current work");

  // Check same-category priority for a tool work
  const allTools = (
    await f.store.DB.prepare("SELECT id FROM works WHERE status='published' AND category='tool' AND id != 'markflow-mindmap'").all()
  ).results.map((r) => r.id);
  const toolRes = await f.request("/work/markflow-mindmap");
  assert.equal(toolRes.status, 200);
  const toolHtml = await toolRes.text();
  const toolRelatedIds = [...toolHtml.matchAll(/class="related-work-card"\s+href="https:\/\/onehtmlapp\.com\/work\/([a-z0-9-]+)"/g)].map((m) => m[1]);
  assert.equal(toolRelatedIds.length, 6);
  const expectedToolSliceCount = Math.min(6, allTools.length);
  for (const rId of toolRelatedIds.slice(0, expectedToolSliceCount)) {
    assert.ok(allTools.includes(rId), `Expected ${rId} to be a same-category tool work`);
  }
});

test("User-submitted work dynamically gets 3~5 sentence description, tech tags, and SEO tags", async (t) => {
  const f = await fixture(t);

  // Create an author and a custom user submission
  const userId = "user-" + crypto.randomUUID();
  const workId = "custom-canvas-game-" + crypto.randomUUID().slice(0, 8);
  const versionId = "ver-" + crypto.randomUUID();
  const now = Date.now();

  await f.store.DB.prepare(
    "INSERT INTO users (id, handle, display_name, password_hash, password_salt, role, created_at) VALUES (?, ?, ?, ?, ?, 'member', ?)",
  )
    .bind(userId, "indie_dev", "Indie Creator", "dummy", "dummy", now)
    .run();

  await f.store.DB.prepare(
    `INSERT INTO works (id, title, description, category, author_id, credit, source_url, license, status, object_key, current_version_id, sha256, cover, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, 'custom', ?)`,
  )
    .bind(
      workId,
      "Super Orbital Canvas Runner",
      "A fast-paced neon runner built with ThreeJS and Canvas 2D audio beat synthesizer.",
      "game",
      userId,
      "Indie Creator",
      "https://github.com/example/runner",
      "MIT",
      "archive/" + workId + "/code.html",
      versionId,
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      now,
    )
    .run();

  const res = await f.request(`/work/${workId}`);
  assert.equal(res.status, 200);
  const html = await res.text();

  // Canonical tag check
  assert.match(html, new RegExp(`<link\\s+rel=["']canonical["']\\s+href=["']${origin}/work/${workId}["']\\s*\\/?>`));

  // Author & Title check
  assert.match(html, /Super Orbital Canvas Runner/);
  assert.match(html, /Indie Creator/);

  // Technical tags automatically generated from keywords
  assert.match(html, /#ThreeJS/);
  assert.match(html, /#Canvas/);
  assert.match(html, /#SingleFileHTML/);

  // 3~5 sentence functional description check
  const details = getWorkEnrichedDetails({
    id: workId,
    title: "Super Orbital Canvas Runner",
    description: "A fast-paced neon runner built with ThreeJS and Canvas 2D audio beat synthesizer.",
    credit: "Indie Creator",
    category: "game",
  });
  assert.ok(details.sentences.length >= 3 && details.sentences.length <= 5, "Dynamic sentences count must be between 3 and 5");
  assert.match(html, /<div class=["']work-description-full["']/);
});

test("/preview serves independent SSR TDK, canonical, WebApplication JSON-LD, and noscript guidance", async (t) => {
  const f = await fixture(t);
  const res = await f.request("/preview");
  assert.equal(res.status, 200);
  const html = await res.text();

  assert.match(
    html,
    /<title>Online HTML Preview &amp; AI Artifact Sandbox Runner — OneHTML<\/title>/i,
  );
  assert.match(html, /Claude Artifacts/i);
  assert.match(
    html,
    new RegExp(`<link\\s+rel=["']canonical["']\\s+href=["']${origin}/preview["']\\s*\\/?>`),
  );
  assert.match(
    html,
    new RegExp(`<meta\\s+property=["']og:url["']\\s+content=["']${origin}/preview["']`),
  );
  assert.match(
    html,
    new RegExp(`<meta\\s+property=["']og:image["']\\s+content=["']${origin}/covers/default-og\\.png["']`),
  );
  assert.match(html, /"@type":"WebApplication"/);
  assert.match(html, /<noscript>[\s\S]*OneHTML Online HTML5/i);
});

test("/games, /experiments, and /tools serve SSR category landing pages with CollectionPage + ItemList JSON-LD and canonical tags", async (t) => {
  const f = await fixture(t);

  const cases = [
    {
      path: "/games",
      category: "game",
      expectedWork: "q1k3",
      excludedWork: "markflow-mindmap",
      titleKeyword: "Games",
    },
    {
      path: "/experiments",
      category: "visual",
      expectedWork: "webgl-fluid",
      excludedWork: "q1k3",
      titleKeyword: "Experiments",
    },
    {
      path: "/tools",
      category: "tool",
      expectedWork: "markflow-mindmap",
      excludedWork: "q1k3",
      titleKeyword: "Tools",
    },
  ];

  for (const c of cases) {
    const res = await f.request(c.path);
    assert.equal(res.status, 200, `${c.path} must return 200`);
    const html = await res.text();

    assert.match(html, new RegExp(`<title>[^<]*${c.titleKeyword}[^<]*<\\/title>`, "i"));
    assert.match(
      html,
      new RegExp(`<link\\s+rel=["']canonical["']\\s+href=["']${origin}${c.path}["']\\s*\\/?>`),
    );
    assert.match(
      html,
      new RegExp(`<meta\\s+property=["']og:url["']\\s+content=["']${origin}${c.path}["']`),
    );
    assert.match(html, /"@type":"CollectionPage"/);
    assert.match(html, /"@type":"ItemList"/);
    assert.match(html, new RegExp(`${origin}/work/${c.expectedWork}`));
    assert.doesNotMatch(html, new RegExp(`${origin}/work/${c.excludedWork}`));
    assert.match(html, /class="category-seo-intro container"/);
  }
});

test("/topics/:slug and /leaderboard serve independent SSR landing pages with CollectionPage + ItemList JSON-LD, visible work cards, and 404 on unknown slugs", async (t) => {
  const f = await fixture(t);

  for (const topic of TOPIC_LIST) {
    const res = await f.request(topic.path);
    assert.equal(res.status, 200, `${topic.path} must return 200`);
    const html = await res.text();
    assert.match(
      html,
      new RegExp(`<link\\s+rel=["']canonical["']\\s+href=["']${origin}${topic.path}["']\\s*\\/?>`),
    );
    assert.match(html, /"@type":"CollectionPage"/);
    assert.match(html, /"@type":"ItemList"/);
    assert.match(html, /class="related-work-card topic-work-card"/);
  }

  const unknownTopic = await f.request("/topics/unknown-nonexistent-topic");
  assert.equal(unknownTopic.status, 404);

  const lbRes = await f.request("/leaderboard");
  assert.equal(lbRes.status, 200);
  const lbHtml = await lbRes.text();
  assert.match(
    lbHtml,
    new RegExp(`<link\\s+rel=["']canonical["']\\s+href=["']${origin}/leaderboard["']\\s*\\/?>`),
  );
  assert.match(lbHtml, /"@type":"CollectionPage"/);
  assert.match(lbHtml, /"@type":"ItemList"/);
  assert.match(lbHtml, /class="related-work-card leaderboard-work-card"/);
});

test("GET /llms.txt returns structured Markdown index with core entrances, /leaderboard, /topics/*, /feed.xml, and all published works", async (t) => {
  const f = await fixture(t);
  const res = await f.request("/llms.txt");
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") || "", /text\/plain;\s*charset=utf-8/i);

  const text = await res.text();
  assert.match(text, /^# OneHTML/m);
  assert.match(text, new RegExp(`\\(${origin}/leaderboard\\)`));
  assert.match(text, new RegExp(`\\(${origin}/preview\\)`));
  assert.match(text, new RegExp(`\\(${origin}/games\\)`));
  assert.match(text, new RegExp(`\\(${origin}/experiments\\)`));
  assert.match(text, new RegExp(`\\(${origin}/tools\\)`));
  assert.match(text, new RegExp(`\\(${origin}/feed\\.xml\\)`));

  for (const topic of TOPIC_LIST) {
    assert.match(text, new RegExp(`\\(${origin}${topic.path}\\)`));
  }

  for (const id of ["q1k3", "saltline", "webgl-fluid", "london-railway", "markflow-mindmap", "json-regex-lab", "css-gradient-studio", "cellular-automata-sandbox", "web-audio-synth-studio", "svg-path-bezier-editor", "7ff64f93-a1a6-4f4c-9618-23763484e1f2"]) {
    assert.match(text, new RegExp(`${origin}/work/${id}`));
  }
});

test("GET /robots.txt includes Sitemap, # LLMs, and # Feed annotations on main site", async (t) => {
  const f = await fixture(t);
  const res = await f.request("/robots.txt");
  assert.equal(res.status, 200);
  const text = await res.text();
  assert.match(text, new RegExp(`Sitemap:\\s*${origin}/sitemap\\.xml`));
  assert.match(text, new RegExp(`# LLMs:\\s*${origin}/llms\\.txt`));
  assert.match(text, new RegExp(`# Feed:\\s*${origin}/feed\\.xml`));
});

test("GET /feed.xml returns valid RSS 2.0 XML feed with atom:link, items, categories, and RFC 2822 pubDate", async (t) => {
  const f = await fixture(t);
  const res = await f.request("/feed.xml");
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") || "", /application\/rss\+xml;\s*charset=utf-8/i);

  const xml = await res.text();
  assert.match(xml, /<rss version="2\.0" xmlns:atom="http:\/\/www\.w3\.org\/2005\/Atom">/);
  assert.match(xml, /<title>OneHTML — Single-File HTML5 Games, Visual Experiments &amp; Web Tools<\/title>/);
  assert.match(xml, new RegExp(`<atom:link href="${origin}/feed\\.xml" rel="self" type="application/rss\\+xml"\\s*/>`));
  assert.match(xml, new RegExp(`<link>${origin}/work/q1k3</link>`));
  assert.match(xml, new RegExp(`<guid isPermaLink="true">${origin}/work/q1k3</guid>`));
  assert.match(xml, /<category>Games<\/category>/);
  assert.match(xml, /<pubDate>[A-Z][a-z]{2},\s+\d{2}\s+[A-Z][a-z]{2}\s+\d{4}/);

  const itemCount = (xml.match(/<item>/g) || []).length;
  const catalogCount = await readCatalogCount();
  assert.equal(itemCount, Math.min(100, catalogCount));
});

test("GET /embed/:id serves external embed shell with frame-ancestors * CSP and 404s on unknown works", async (t) => {
  const f = await fixture(t);

  // 1. Valid published work
  const res = await f.request("/embed/q1k3");
  assert.equal(res.status, 200);
  const csp = res.headers.get("content-security-policy") || "";
  assert.match(csp, /frame-ancestors \*/);
  assert.match(csp, new RegExp(`frame-src 'self' ${sandboxOrigin}`));
  assert.equal(res.headers.get("x-frame-options"), null, "Embed response must not have restrictive X-Frame-Options");

  const html = await res.text();
  assert.match(html, new RegExp(`<link rel="canonical" href="${origin}/work/q1k3"`));
  assert.match(html, /data-work-id="q1k3"/);
  assert.match(html, /id="embed-play-btn"/);
  assert.match(html, /▶ Play in Sandbox/);
  assert.match(html, new RegExp(`href="${origin}/work/q1k3"[^>]*target="_blank"`));
  assert.match(html, /Hosted on OneHTML/);
  assert.match(html, new RegExp(`href="${origin}/preview\\?work=q1k3"[^>]*target="_blank"`));

  // 2. Non-existent work returns 404
  const missingRes = await f.request("/embed/non-existent-work-id");
  assert.equal(missingRes.status, 404);
});

test("/sitemap.xml includes /leaderboard, /preview, /games, /experiments, /tools, all 5 /topics/*, and all curated works", async (t) => {
  const f = await fixture(t);
  const res = await f.request("/sitemap.xml");
  assert.equal(res.status, 200);
  const xml = await res.text();

  assert.match(xml, new RegExp(`<loc>${origin}/leaderboard</loc>`));
  assert.match(xml, new RegExp(`<loc>${origin}/preview</loc>`));
  assert.match(xml, new RegExp(`<loc>${origin}/games</loc>\\s*<changefreq>daily</changefreq>\\s*<priority>0\\.9</priority>`));
  assert.match(xml, new RegExp(`<loc>${origin}/experiments</loc>\\s*<changefreq>daily</changefreq>\\s*<priority>0\\.9</priority>`));
  assert.match(xml, new RegExp(`<loc>${origin}/tools</loc>\\s*<changefreq>daily</changefreq>\\s*<priority>0\\.9</priority>`));

  for (const topic of TOPIC_LIST) {
    assert.match(xml, new RegExp(`<loc>${origin}${topic.path}</loc>`));
  }

  for (const id of ["markflow-mindmap", "json-regex-lab", "css-gradient-studio", "cellular-automata-sandbox", "web-audio-synth-studio", "svg-path-bezier-editor", "7ff64f93-a1a6-4f4c-9618-23763484e1f2"]) {
    assert.match(xml, new RegExp(`<loc>${origin}/work/${id}</loc>`));
  }
  const locCount = (xml.match(/<loc>/g) || []).length;
  const catalogCount = await readCatalogCount();
  const staticCount = 6 + TOPIC_LIST.length; // /, /leaderboard, /preview, /games, /experiments, /tools + 5 topics
  assert.equal(locCount, staticCount + catalogCount, `Sitemap must contain ${staticCount} static/topic pages + ${catalogCount} works`);
});

test("Work without custom cover falls back to default-og.png and work detail includes Open in Preview link", async (t) => {
  const f = await fixture(t);

  const userId = "user-" + crypto.randomUUID();
  const workId = "custom-no-cover-" + crypto.randomUUID().slice(0, 8);
  const versionId = "ver-" + crypto.randomUUID();
  const now = Date.now();

  await f.store.DB.prepare(
    "INSERT INTO users (id, handle, display_name, password_hash, password_salt, role, created_at) VALUES (?, ?, ?, ?, ?, 'member', ?)",
  )
    .bind(userId, "maker_one", "Maker One", "dummy", "dummy", now)
    .run();

  await f.store.DB.prepare(
    `INSERT INTO works (id, title, description, category, author_id, credit, source_url, license, status, object_key, current_version_id, sha256, cover, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, 'custom', ?)`,
  )
    .bind(
      workId,
      "Gravity Toy",
      "An interactive orbital gravity particle toy in a single HTML file.",
      "visual",
      userId,
      "Maker One",
      "",
      "MIT",
      "archive/" + workId + "/code.html",
      versionId,
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      now,
    )
    .run();

  const customRes = await f.request(`/work/${workId}`);
  assert.equal(customRes.status, 200);
  const customHtml = await customRes.text();
  assert.match(
    customHtml,
    new RegExp(`<meta\\s+property=["']og:image["']\\s+content=["']${origin}/covers/default-og\\.png["']`),
  );
  assert.doesNotMatch(customHtml, /og:image["']\s+content=["'][^"']*favicon\.svg/);
  assert.match(customHtml, new RegExp(`href="${origin}/preview\\?work=${workId}"`));

  for (const toolId of ["markflow-mindmap", "json-regex-lab", "css-gradient-studio"]) {
    const toolRes = await f.request(`/work/${toolId}`);
    assert.equal(toolRes.status, 200);
    const toolHtml = await toolRes.text();
    assert.match(toolHtml, /#WebTool/);
    assert.match(toolHtml, /#Productivity/);
    assert.match(toolHtml, new RegExp(`href="${origin}/preview\\?work=${toolId}"`));
  }
});
