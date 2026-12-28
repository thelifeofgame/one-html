import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import worker, { slugifyWorkTitle } from "../src/worker.js";
import { openStore } from "../scripts/local-store.mjs";
import { issuePlayTicket } from "../src/play-tickets.js";
import { importCollection } from "../scripts/import-collection.mjs";
import {
  migrateGravitySlug,
  buildGravityMigrationSql,
  OLD_GRAVITY_WORK_ID,
  NEW_GRAVITY_WORK_ID,
} from "../scripts/migrate-gravity-slug.mjs";
import { getWorkEnrichedDetails, isWorkIndexable, CURATED_WORK_METADATA } from "../src/seo-meta.js";
import { TOPIC_LIST } from "../src/topics-meta.js";
import { GUIDE_LIST } from "../src/guides-meta.js";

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

  return { env, store, request, directory };
}

test("Homepage TDK & metadata optimization conforms to specification and renders visible SSR work cards directly inside #works", async (t) => {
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

  // 6. Day 8 Proposal 1: SSR visible work cards inside #works without <noscript> or .loading-state
  assert.doesNotMatch(html, /<noscript>/i, "Homepage SSR must not use <noscript> fallback");
  assert.doesNotMatch(html, /class="loading-state"/, "Homepage SSR must replace .loading-state with visible work cards");
  const catalogCount = await readCatalogCount();
  const ssrCardMatches = [...html.matchAll(/<article class="work-card(?:\s+is-sponsored)?"\s+data-ssr-work="([a-z0-9-]+)"/g)];
  assert.equal(ssrCardMatches.length, catalogCount, `Homepage #works must contain all ${catalogCount} visible SSR work cards`);
  assert.match(html, /class="mini-button kb-pill"[^>]*>\d+(?:\.\d+)?\s*KB<\/span>/, "SSR work cards must display KB pill");

  // 7. Crawlable <a href="..."> links in #main-nav, .category-tabs, .topic-pills, and #footer
  assert.match(html, /<a\s+class="nav-link[^"]*"\s+href="\/leaderboard"\s+data-view="leaderboard">/);
  assert.match(html, /<a\s+class="nav-link[^"]*"\s+href="\/preview"\s+data-view="preview">/);
  assert.match(html, /<a\s+class="category-tab[^"]*"\s+href="\/games"\s+data-category="game">/);
  assert.match(html, /<a\s+class="category-tab[^"]*"\s+href="\/experiments"\s+data-category="visual">/);
  assert.match(html, /<a\s+class="category-tab[^"]*"\s+href="\/tools"\s+data-category="tool">/);
  assert.match(html, /<a\s+class="topic-pill"\s+href="\/topics\/ai-artifacts"\s+data-topic="ai-artifacts">/);
  assert.match(html, /<a\s+class="topic-pill"\s+href="\/topics\/13kb-demoscene"\s+data-topic="13kb-demoscene">/);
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

  // 6. Sandbox domain requests to /games, /experiments, /tools, /topics/*, /category/*, /tag/*, /leaderboard, /llms.txt, /feed.xml, /embed/:id must return 404 + X-Robots-Tag: noindex
  for (const blockedPath of [
    "/games",
    "/experiments",
    "/tools",
    "/topics/ai-artifacts",
    "/topics/dev-productivity",
    "/category/game",
    "/tag/webgl",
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
  assert.match(html, /data-action=["']prev-work["']/);
  assert.match(html, /data-action=["']next-work["']/);
  assert.match(html, /id=["']showcase-comments["']/);
  assert.match(html, /id=["']showcase-comment-form-host["']/);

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

test("User-submitted work dynamically gets 3~5 sentence description, tech tags, SEO tags, and accurate content_bytes fallback from work_versions", async (t) => {
  const f = await fixture(t);

  // Create an author and a custom user submission where works.content_bytes = 0 but work_versions.content_bytes = 4096
  const userId = "user-" + crypto.randomUUID();
  const workId = "custom-canvas-game-" + crypto.randomUUID().slice(0, 8);
  const versionId = "ver-" + crypto.randomUUID();
  const now = Date.now();
  const objectKey = "archive/" + workId + "/code.html";

  await f.store.DB.prepare(
    "INSERT INTO users (id, handle, display_name, password_hash, password_salt, role, created_at) VALUES (?, ?, ?, ?, ?, 'member', ?)",
  )
    .bind(userId, "indie_dev", "Indie Creator", "dummy", "dummy", now)
    .run();

  await f.store.DB.prepare(
    `INSERT INTO works (id, title, description, category, author_id, credit, source_url, license, status, object_key, current_version_id, sha256, cover, created_at, content_bytes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, 'custom', ?, 0)`,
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
      objectKey,
      versionId,
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      now,
    )
    .run();

  await f.store.DB.prepare(
    `INSERT INTO work_versions (id, work_id, sha256, content_bytes, object_key, original_filename, source_url, source_revision, source_note, license, variant, adaptation_note, base_version_id, created_by, created_at, reviewed_at, status, review_note)
     VALUES (?, ?, ?, 4096, ?, 'runner.html', '', '', '', 'MIT', 'original', '', NULL, ?, ?, ?, 'published', '')`,
  )
    .bind(
      versionId,
      workId,
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      objectKey,
      userId,
      now,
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

  // Content_bytes fallback check: 4096 bytes -> 4.0 KB in SSR and API
  assert.match(html, /Size:\s*<strong>4\.0 KB<\/strong>/);
  assert.match(html, /"fileSize":"4\.0 KB"/);
  const apiWork = await (await f.request(`/api/works/${workId}`)).json();
  assert.equal(apiWork.work.content_bytes, 4096);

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

test("/games, /experiments, and /tools serve SSR category landing pages with CollectionPage + ItemList JSON-LD, canonical tags, and visible SSR cards in #works", async (t) => {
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
    assert.doesNotMatch(html, /class="loading-state"/);
    assert.match(html, new RegExp(`data-ssr-work="${c.expectedWork}"`));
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
    assert.doesNotMatch(html, /class="loading-state"/);
    assert.match(html, /<article class="work-card/);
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
  assert.doesNotMatch(lbHtml, /class="loading-state"/);
  assert.match(lbHtml, /<article class="work-card/);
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

  for (const id of [
    "q1k3",
    "saltline",
    "webgl-fluid",
    "london-railway",
    "markflow-mindmap",
    "json-regex-lab",
    "css-gradient-studio",
    "cellular-automata-sandbox",
    "web-audio-synth-studio",
    "svg-path-bezier-editor",
    "gravity-particle-constellation",
    "daily-grid-tactics",
  ]) {
    assert.match(text, new RegExp(`${origin}/work/${id}`));
  }
  assert.doesNotMatch(text, new RegExp(OLD_GRAVITY_WORK_ID));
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
  assert.match(html, new RegExp(`href="${origin}/work/q1k3(?:\\?[^"]*)?"[^>]*target="_blank"`));
  assert.match(html, /Hosted on OneHTML/);
  assert.match(html, new RegExp(`href="${origin}/preview\\?work=q1k3(?:&amp;[^"]*)?"[^>]*target="_blank"`));

  // 2. Non-existent work returns 404
  const missingRes = await f.request("/embed/non-existent-work-id");
  assert.equal(missingRes.status, 404);
});

test("/sitemap.xml includes /leaderboard, /preview, /games, /experiments, /tools, all 6 /topics/*, and all curated works with semantic slugs", async (t) => {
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

  for (const id of [
    "markflow-mindmap",
    "json-regex-lab",
    "css-gradient-studio",
    "cellular-automata-sandbox",
    "web-audio-synth-studio",
    "svg-path-bezier-editor",
    "gravity-particle-constellation",
    "daily-grid-tactics",
  ]) {
    assert.match(xml, new RegExp(`<loc>${origin}/work/${id}</loc>`));
  }
  assert.doesNotMatch(xml, new RegExp(OLD_GRAVITY_WORK_ID));

  const locCount = (xml.match(/<loc>/g) || []).length;
  const catalogCount = await readCatalogCount();
  assert.match(xml, new RegExp(`<loc>${origin}/launch</loc>`));
  assert.match(xml, new RegExp(`<loc>${origin}/card</loc>`));
  const staticCount = 8 + TOPIC_LIST.length + GUIDE_LIST.length; // /, /launch, /leaderboard, /preview, /card, /games, /experiments, /tools + topics + guides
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

test("P0-1: Gravity particle constellation serves 200 on semantic slug and 301 redirects legacy UUID across /work, /embed, /preview, and resolves API calls", async (t) => {
  const f = await fixture(t);

  // 1. Canonical semantic slug returns 200 SSR detail page
  const workRes = await f.request(`/work/${NEW_GRAVITY_WORK_ID}`);
  assert.equal(workRes.status, 200);
  const workHtml = await workRes.text();
  assert.match(workHtml, /Gravity — Interactive Particle Constellation/);
  assert.match(
    workHtml,
    new RegExp(`<link\\s+rel=["']canonical["']\\s+href=["']${origin}/work/${NEW_GRAVITY_WORK_ID}["']\\s*\\/?>`),
  );
  assert.match(workHtml, /#Canvas/);
  assert.match(workHtml, /#ParticleSystem/);

  // 2. Legacy UUID /work/:oldId returns 301 to /work/gravity-particle-constellation
  const legacyWorkRes = await f.request(`/work/${OLD_GRAVITY_WORK_ID}`);
  assert.equal(legacyWorkRes.status, 301);
  assert.equal(
    legacyWorkRes.headers.get("location"),
    `${origin}/work/${NEW_GRAVITY_WORK_ID}`,
  );

  // 3. Legacy UUID /embed/:oldId returns 301 to /embed/gravity-particle-constellation
  const legacyEmbedRes = await f.request(`/embed/${OLD_GRAVITY_WORK_ID}`);
  assert.equal(legacyEmbedRes.status, 301);
  assert.equal(
    legacyEmbedRes.headers.get("location"),
    `${origin}/embed/${NEW_GRAVITY_WORK_ID}`,
  );

  // 4. Legacy UUID /preview?work=:oldId returns 301 to /preview?work=gravity-particle-constellation
  const legacyPreviewRes = await f.request(`/preview?work=${OLD_GRAVITY_WORK_ID}`);
  assert.equal(legacyPreviewRes.status, 301);
  assert.equal(
    legacyPreviewRes.headers.get("location"),
    `${origin}/preview?work=${NEW_GRAVITY_WORK_ID}`,
  );

  // 5. API calls with legacy UUID transparently resolve to gravity-particle-constellation
  const apiWorkRes = await f.request(`/api/works/${OLD_GRAVITY_WORK_ID}`);
  assert.equal(apiWorkRes.status, 200);
  const apiWorkData = await apiWorkRes.json();
  assert.equal(apiWorkData.work.id, NEW_GRAVITY_WORK_ID);

  const apiDownloadRes = await f.request(`/api/works/${OLD_GRAVITY_WORK_ID}/download`);
  assert.equal(apiDownloadRes.status, 200);
  assert.equal(
    apiDownloadRes.headers.get("content-disposition"),
    `attachment; filename="${NEW_GRAVITY_WORK_ID}.html"`,
  );
});

test("P0-1 Migration Script: scripts/migrate-gravity-slug.mjs idempotently migrates legacy UUID row and all FK relations", async (t) => {
  const tempDir = await mkdtemp(join(tmpdir(), "onehtml-migrate-test-"));
  const store = await openStore(tempDir);
  t.after(async () => {
    store.close();
    await rm(tempDir, { recursive: true, force: true });
  });

  const now = Date.now();
  const authorId = "331c4073-7069-4b11-8fe9-9e5d0ef5e650";
  const versionId = "7feee4ff-d63b-4038-aa23-d5ee43c6a93c";
  const sha = "a92a25fb7ddae28e64da3ff5aa513870e9012f28e8583804e32f040b3aa1fd61";
  const objectKey = `versions/${OLD_GRAVITY_WORK_ID}/${versionId}.html`;

  await store.DB.prepare(
    "INSERT INTO users (id, handle, display_name, password_hash, password_salt, role, created_at) VALUES (?, ?, ?, 'dummy', 'dummy', 'member', ?)",
  )
    .bind(authorId, "sunmeng", "孙猛", now)
    .run();

  await store.DB.prepare(
    `INSERT INTO works (
      id, author_id, credit, title, title_zh, description, description_zh,
      category, source_url, license, status, builtin_path, object_key, cover,
      created_at, reviewed_at, review_note, current_version_id, sha256, content_bytes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'visual', '', 'MIT / Open Web', 'published', NULL, ?, 'custom', ?, ?, 'Approved', ?, ?, 2627)`,
  )
    .bind(
      OLD_GRAVITY_WORK_ID,
      authorId,
      "孙猛",
      "Gravity — Interactive Particle Constellation",
      "引力 — 交互式粒子星座",
      "An interactive HTML5 canvas particle constellation.",
      "交互式 HTML5 画布粒子星座。",
      objectKey,
      now - 100000,
      now - 50000,
      versionId,
      sha,
    )
    .run();

  await store.DB.prepare(
    `INSERT INTO work_versions (
      id, work_id, sha256, content_bytes, object_key, original_filename,
      source_url, source_revision, source_note, license, variant, adaptation_note,
      base_version_id, created_by, created_at, reviewed_at, status, review_note
    ) VALUES (?, ?, ?, 2627, ?, 'gravity.html', '', '', '', 'MIT / Open Web', 'original', '', NULL, ?, ?, ?, 'published', '')`,
  )
    .bind(versionId, OLD_GRAVITY_WORK_ID, sha, objectKey, authorId, now - 100000, now - 50000)
    .run();

  await store.DB.prepare(
    "INSERT INTO votes (user_id, work_id, created_at) VALUES (?, ?, ?)",
  )
    .bind(authorId, OLD_GRAVITY_WORK_ID, now)
    .run();

  await store.DB.prepare(
    "INSERT INTO favorites (user_id, work_id, created_at) VALUES (?, ?, ?)",
  )
    .bind(authorId, OLD_GRAVITY_WORK_ID, now)
    .run();

  await store.DB.prepare(
    "INSERT INTO comments (id, user_id, work_id, body, status, created_at) VALUES (?, ?, ?, 'Awesome particle simulation!', 'visible', ?)",
  )
    .bind("comment-1", authorId, OLD_GRAVITY_WORK_ID, now)
    .run();

  await store.DB.prepare(
    "INSERT INTO reports (id, user_id, work_id, reason, status, created_at) VALUES (?, ?, ?, 'Test report row', 'resolved', ?)",
  )
    .bind("report-1", authorId, OLD_GRAVITY_WORK_ID, now)
    .run();

  await store.DB.prepare(
    "INSERT INTO sponsor_requests (id, user_id, work_id, email, amount_cents, note, status, created_at) VALUES (?, ?, ?, 'test@example.com', 500, 'Sponsor', 'pending', ?)",
  )
    .bind("sponsor-1", authorId, OLD_GRAVITY_WORK_ID, now)
    .run();

  await store.DB.prepare(
    "INSERT INTO visit_counts (id, count, updated_at) VALUES (?, 42, ?)",
  )
    .bind(`play:${OLD_GRAVITY_WORK_ID}`, now)
    .run();

  // Simulate catalog import running BEFORE migration (creating newId alongside oldId)
  await importCollection(store, { replaceDemos: true });

  // Run migration first time
  const firstRun = migrateGravitySlug(store.sqlite);
  assert.equal(firstRun.ok, true);
  assert.equal(firstRun.oldRemoved, true);
  assert.equal(firstRun.work.id, NEW_GRAVITY_WORK_ID);
  assert.equal(firstRun.work.author_id, authorId);
  assert.equal(firstRun.work.credit, "孙猛");

  // Run migration second time to verify idempotency
  const secondRun = migrateGravitySlug(store.sqlite);
  assert.equal(secondRun.ok, true);
  assert.equal(secondRun.oldRemoved, true);
  assert.equal(secondRun.work.id, NEW_GRAVITY_WORK_ID);
  assert.equal(secondRun.work.author_id, authorId);

  // Verify all foreign-key tables and visit_counts migrated cleanly
  const votesCount = await store.DB.prepare("SELECT COUNT(*) AS c FROM votes WHERE work_id=?").bind(NEW_GRAVITY_WORK_ID).first();
  assert.equal(votesCount.c, 1);
  const favCount = await store.DB.prepare("SELECT COUNT(*) AS c FROM favorites WHERE work_id=?").bind(NEW_GRAVITY_WORK_ID).first();
  assert.equal(favCount.c, 1);
  const commentCount = await store.DB.prepare("SELECT COUNT(*) AS c FROM comments WHERE work_id=?").bind(NEW_GRAVITY_WORK_ID).first();
  assert.equal(commentCount.c, 1);
  const reportCount = await store.DB.prepare("SELECT COUNT(*) AS c FROM reports WHERE work_id=?").bind(NEW_GRAVITY_WORK_ID).first();
  assert.equal(reportCount.c, 1);
  const sponsorCount = await store.DB.prepare("SELECT COUNT(*) AS c FROM sponsor_requests WHERE work_id=?").bind(NEW_GRAVITY_WORK_ID).first();
  assert.equal(sponsorCount.c, 1);
  const playVisits = await store.DB.prepare("SELECT count FROM visit_counts WHERE id=?").bind(`play:${NEW_GRAVITY_WORK_ID}`).first();
  assert.equal(playVisits.count, 42);
  const oldPlayVisits = await store.DB.prepare("SELECT count FROM visit_counts WHERE id=?").bind(`play:${OLD_GRAVITY_WORK_ID}`).first();
  assert.equal(oldPlayVisits, null);

  assert.match(buildGravityMigrationSql(), /gravity-particle-constellation/);
});

test("P0-2: POST /api/submissions auto-generates semantic URL slugs, handles duplicate title collisions, and falls back to work-xxxxxxxx for non-ASCII or reserved titles", async (t) => {
  const f = await fixture(t);

  // Register a user to get session cookie
  const regRes = await f.request("/api/auth/register", {
    method: "POST",
    body: {
      handle: "slug_tester",
      display_name: "Slug Tester",
      password: "super-secret-password-123",
    },
  });
  assert.equal(regRes.status, 200);
  const cookie = regRes.headers.get("set-cookie")?.split(";")[0] || "";

  // 1. Standard English title -> semantic slug
  const sub1 = await f.request("/api/submissions", {
    method: "POST",
    headers: { Cookie: cookie },
    body: {
      title: "Solar Wind Synth",
      description: "An interactive WebAudio and Canvas solar wind synthesizer.",
      category: "visual",
      html: "<!doctype html><html><body><h1>Solar Wind Synth 1</h1><script>console.log(1)</script></body></html>",
    },
  });
  assert.equal(sub1.status, 201);
  const sub1Data = await sub1.json();
  assert.equal(sub1Data.id, "solar-wind-synth");

  // 2. Duplicate title -> automatic -2 suffix collision resolution
  const sub2 = await f.request("/api/submissions", {
    method: "POST",
    headers: { Cookie: cookie },
    body: {
      title: "Solar Wind Synth!",
      description: "Second edition of the interactive solar wind synthesizer.",
      category: "visual",
      html: "<!doctype html><html><body><h1>Solar Wind Synth 2</h1><script>console.log(2)</script></body></html>",
    },
  });
  assert.equal(sub2.status, 201);
  const sub2Data = await sub2.json();
  assert.equal(sub2Data.id, "solar-wind-synth-2");

  // 3. Pure Chinese title -> fallback to work-xxxxxxxx
  const sub3 = await f.request("/api/submissions", {
    method: "POST",
    headers: { Cookie: cookie },
    body: {
      title: "星际流体模拟器",
      description: "纯中文标题的单文件 HTML5 交互式粒子流体模拟器作品。",
      category: "visual",
      html: "<!doctype html><html><body><h1>星际流体模拟器</h1><script>console.log(3)</script></body></html>",
    },
  });
  assert.equal(sub3.status, 201);
  const sub3Data = await sub3.json();
  assert.match(sub3Data.id, /^work-[a-f0-9]{8}$/);

  // 4. Unit checks on slugifyWorkTitle reserved words
  assert.match(slugifyWorkTitle("Leaderboard"), /^work-[a-f0-9]{8}$/);
  assert.match(slugifyWorkTitle("Games"), /^work-[a-f0-9]{8}$/);
});

test("P1: /category/* and /tag/* return 301 permanent redirects on main site and 404 on unknown paths", async (t) => {
  const f = await fixture(t);

  const redirectCases = [
    ["/category/game", "/games"],
    ["/category/games", "/games"],
    ["/category/games/", "/games"],
    ["/category/visual", "/experiments"],
    ["/category/visuals", "/experiments"],
    ["/category/experiment", "/experiments"],
    ["/category/experiments", "/experiments"],
    ["/category/tool", "/tools"],
    ["/category/tools", "/tools"],
    ["/category/utility", "/tools"],
    ["/category/utilities", "/tools"],
    ["/tag/webgl", "/experiments"],
    ["/tag/shader", "/experiments"],
    ["/tag/threejs", "/experiments"],
    ["/tag/ai", "/topics/ai-artifacts"],
    ["/tag/claude", "/topics/ai-artifacts"],
    ["/tag/claude-artifacts", "/topics/ai-artifacts"],
    ["/tag/openai-showcase", "/topics/ai-artifacts"],
    ["/tag/retro", "/games"],
    ["/tag/fps", "/games"],
    ["/tag/js13k", "/topics/13kb-demoscene"],
    ["/tag/13kb", "/topics/13kb-demoscene"],
    ["/tag/devtools", "/topics/dev-productivity"],
    ["/tag/developer-tools", "/topics/dev-productivity"],
    ["/tag/physics", "/topics/physics-simulation"],
    ["/tag/particles/", "/topics/physics-simulation"],
    ["/tag/webaudio", "/topics/webaudio-synth"],
    ["/tag/synth", "/topics/webaudio-synth"],
  ];

  const verifiedTargets = new Set();
  for (const [fromPath, toPath] of redirectCases) {
    const res = await f.request(fromPath);
    assert.equal(res.status, 301, `Expected 301 for ${fromPath}`);
    assert.equal(
      res.headers.get("location"),
      `${origin}${toPath}`,
      `Expected ${fromPath} to redirect to ${origin}${toPath}`,
    );
    if (!verifiedTargets.has(toPath)) {
      const targetRes = await f.request(toPath);
      assert.equal(targetRes.status, 200, `Redirect target ${toPath} must return 200`);
      verifiedTargets.add(toPath);
    }
  }

  for (const unknownPath of ["/category/unknown", "/tag/unknown", "/category", "/tag"]) {
    const res = await f.request(unknownPath);
    assert.equal(res.status, 404, `Expected 404 for ${unknownPath}`);
  }
});

test("Reap showcase and footer link expose crawlable internal and subdomain links to https://reap.onehtmlapp.com/", async (t) => {
  const f = await fixture(t);

  const homeRes = await f.request("/");
  assert.equal(homeRes.status, 200);
  const homeHtml = await homeRes.text();
  assert.match(homeHtml, /href="https:\/\/reap\.onehtmlapp\.com\/"/);
  assert.match(homeHtml, /href="\/work\/reap"/);

  const workRes = await f.request("/work/reap");
  assert.equal(workRes.status, 200);
  const workHtml = await workRes.text();
  assert.match(workHtml, /<link rel="canonical" href="https:\/\/onehtmlapp\.com\/work\/reap" \/>/);
  assert.match(workHtml, /"sameAs":"https:\/\/reap\.onehtmlapp\.com\/"/);
  assert.match(workHtml, /href="https:\/\/reap\.onehtmlapp\.com\/"/);
  assert.match(workHtml, /href="https:\/\/github\.com\/thelifeofgame\/reap"/);
  assert.match(workHtml, /#ProcessCleaner/);
});

test("NanoGPT Attention Lens (micro-transformer-viz) and ChronoGrid (daily-grid-tactics) serve 200 SSR detail pages with bilingual metadata and are indexed in sitemap & llms.txt", async (t) => {
  const f = await fixture(t);
  for (const [id, titlePattern, tagPattern] of [
    ["micro-transformer-viz", /NanoGPT Attention Lens/, /#Transformer/],
    ["daily-grid-tactics", /ChronoGrid — Daily Micro Mech Tactics/, /#DailyPuzzle/],
  ]) {
    const res = await f.request(`/work/${id}`);
    assert.equal(res.status, 200, `/work/${id} must return 200`);
    const html = await res.text();
    assert.match(html, titlePattern);
    assert.match(html, tagPattern);
    assert.match(html, new RegExp(`<link rel="canonical" href="${origin}/work/${id}" \\/>`));
  }
  const sitemap = await (await f.request("/sitemap.xml")).text();
  assert.match(sitemap, new RegExp(`<loc>${origin}/work/micro-transformer-viz</loc>`));
  assert.match(sitemap, new RegExp(`<loc>${origin}/work/daily-grid-tactics</loc>`));
  const llms = await (await f.request("/llms.txt")).text();
  assert.match(llms, new RegExp(`${origin}/work/micro-transformer-viz`));
  assert.match(llms, new RegExp(`${origin}/work/daily-grid-tactics`));
});

test("Day 9: /launch SSR, /collections/:slug 301, catalog curation fields, guest/Pro sponsor leads, /preview FAQPage, /embed viral bar, and 29th work glsl-raymarching-studio", async (t) => {
  const f = await fixture(t);

  // 1. /launch SSR returns 200 on main site, 404 + noindex on sandbox
  const launchRes = await f.request("/launch");
  assert.equal(launchRes.status, 200);
  const launchHtml = await launchRes.text();
  assert.match(launchHtml, new RegExp(`<link rel="canonical" href="${origin}/launch" \/>`));
  assert.match(launchHtml, /id="launch-lead-form"/);
  assert.match(launchHtml, /\/topics\/weekend-arcade/);
  assert.match(launchHtml, /\/topics\/ai-physics-lens/);
  assert.match(launchHtml, /\/topics\/geek-miracles/);
  assert.match(launchHtml, /\/topics\/zero-upload-devkit/);
  assert.doesNotMatch(launchHtml, /onclick=/i);

  const sandboxLaunchRes = await f.request("/launch", { sandbox: true });
  assert.equal(sandboxLaunchRes.status, 404);
  assert.match(sandboxLaunchRes.headers.get("x-robots-tag") || "", /noindex/i);

  // 2. /collections/:slug redirects 301 to /topics/:slug
  const colRedirect = await f.request("/collections/weekend-arcade");
  assert.equal(colRedirect.status, 301);
  assert.equal(colRedirect.headers.get("location"), `${origin}/topics/weekend-arcade`);
  const unknownCol = await f.request("/collections/does-not-exist");
  assert.equal(unknownCol.status, 404);

  // 3. /api/works includes catalog curation metadata
  const worksJson = await (await f.request("/api/works")).json();
  assert.equal(worksJson.works.length, await readCatalogCount());
  const shaderWork = worksJson.works.find((w) => w.id === "glsl-raymarching-studio");
  assert.ok(shaderWork, "glsl-raymarching-studio must be published");
  assert.ok(Array.isArray(shaderWork.collections) && shaderWork.collections.includes("ai-physics-lens"));
  assert.equal(typeof shaderWork.featured_rank, "number");
  assert.ok(Array.isArray(shaderWork.related_ids) && shaderWork.related_ids.length > 0);
  assert.ok(Array.isArray(shaderWork.tags_en) && shaderWork.tags_en.length > 0);

  // 4. Guest Spotlight Claim & Pro Early-Bird Waitlist on POST /api/sponsors (no 401, payment_collected: false)
  const guestClaimRes = await f.request("/api/sponsors", {
    method: "POST",
    body: {
      mode: "sponsor",
      work_id: "glsl-raymarching-studio",
      email: "guest-creator@example.test",
      amount_cents: 500,
      note: "Launch Week Free Claim",
    },
  });
  assert.equal(guestClaimRes.status, 201);
  assert.equal((await guestClaimRes.json()).payment_collected, false);

  const proReserveRes = await f.request("/api/sponsors", {
    method: "POST",
    body: {
      mode: "pro",
      work_id: "glsl-raymarching-studio",
      email: "pro-buyer@example.test",
      note: "Need custom domain",
    },
  });
  assert.equal(proReserveRes.status, 201);
  assert.equal((await proReserveRes.json()).payment_collected, false);

  // Guest placeholder user cannot log in
  const guestLoginAttempt = await f.request("/api/auth/login", {
    method: "POST",
    body: { handle: "guest_launch_lead", password: "any-password" },
  });
  assert.equal(guestLoginAttempt.status, 401);

  // Admin cannot accidentally promote [PRO-RESERVE] as contacted spotlight
  const adminToken = "a".repeat(64);
  const adminId = "admin-" + crypto.randomUUID();
  const encoder = new TextEncoder();
  const tokenHash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(adminToken))))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  await f.store.DB.prepare(
    "INSERT INTO users (id, handle, display_name, password_hash, password_salt, role, created_at) VALUES (?, 'admin_test', 'Admin', 'x', 'y', 'admin', ?)",
  ).bind(adminId, Date.now()).run();
  await f.store.DB.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
  ).bind(tokenHash, adminId, Date.now() + 86400000).run();

  const queueData = await (await f.request("/api/admin/queue", {
    headers: { Cookie: `onehtml_session=${adminToken}` },
  })).json();
  const proRow = queueData.sponsors.find((s) => s.email === "pro-buyer@example.test");
  assert.ok(proRow && proRow.note.startsWith("[PRO-RESERVE]"));
  const promoteProRes = await f.request(`/api/admin/sponsors/${proRow.id}`, {
    method: "POST",
    headers: { Cookie: `onehtml_session=${adminToken}` },
    body: { status: "contacted" },
  });
  assert.equal(promoteProRes.status, 400);

  // 5. /preview includes FAQPage JSON-LD
  const previewHtml = await (await f.request("/preview")).text();
  assert.match(previewHtml, /"@type":"FAQPage"/);

  // 6. /embed/:id includes Copy Embed button, UTM links, and Remix in Preview
  const embedHtml = await (await f.request("/embed/glsl-raymarching-studio")).text();
  assert.match(embedHtml, /id="embed-copy-iframe-btn"/);
  assert.match(embedHtml, /utm_source=embed/);
  assert.match(embedHtml, /Remix in Preview/);

  // 7. 29th work /work/glsl-raymarching-studio SSR & sitemap & llms.txt
  const workHtml = await (await f.request("/work/glsl-raymarching-studio")).text();
  assert.match(workHtml, /ShaderToy Studio/);
  assert.match(workHtml, /#Raymarching/);
  const sitemap = await (await f.request("/sitemap.xml")).text();
  assert.match(sitemap, new RegExp(`<loc>${origin}/work/glsl-raymarching-studio</loc>`));
  const llms = await (await f.request("/llms.txt")).text();
  assert.match(llms, new RegExp(`${origin}/work/glsl-raymarching-studio`));
});

test("All curated and dynamic work pages enforce concise <=155 char single-line meta descriptions", async (t) => {
  const f = await fixture(t);

  for (const id of Object.keys(CURATED_WORK_METADATA)) {
    const details = getWorkEnrichedDetails({ id, title: id, category: "visual" });
    assert.ok(details.metaDescription.length > 0 && details.metaDescription.length <= 155,
      `Curated work ${id} metaDescription must be <=155 chars (got ${details.metaDescription.length})`);
    assert.doesNotMatch(details.metaDescription, /[\r\n]/, `Curated work ${id} metaDescription must have no newlines`);
  }

  const dynDetails = getWorkEnrichedDetails({
    id: "custom-long-title-experiment",
    title: "Extremely Long Interactive Procedural Shader Particle Laboratory Demo",
    description: "First line with lots of detail about WebGL shaders\nand second line explaining zero-dependency single-file HTML5 portability across desktop and mobile browsers.",
    credit: "Independent Creator",
    category: "visual",
  });
  assert.ok(dynDetails.metaDescription.length <= 155, `Dynamic metaDescription must be <=155 chars (got ${dynDetails.metaDescription.length})`);
  assert.doesNotMatch(dynDetails.metaDescription, /[\r\n]/);

  const reapRes = await f.request("/work/reap");
  assert.equal(reapRes.status, 200);
  const reapHtml = await reapRes.text();
  const metaMatch = reapHtml.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i);
  assert.ok(metaMatch, "reap page must have meta description");
  assert.ok(metaMatch[1].length <= 155, `/work/reap meta description must be <=155 chars (got ${metaMatch[1].length})`);
});

test("Quality gate excludes low-quality or random-slug submissions from sitemap, feed, llms.txt and enforces noindex, nofollow", async (t) => {
  const f = await fixture(t);
  const now = Date.now();
  const userId = "user-" + crypto.randomUUID();
  const lowQualId = "work-6bff4288";
  const versionId = "ver-" + crypto.randomUUID();

  assert.equal(isWorkIndexable({
    id: lowQualId,
    title: "我的世界。",
    description: "我的世界.\n我的世界，我的世界，我的世界",
  }), false);
  assert.equal(isWorkIndexable({
    id: "semantic-thin-spam",
    title: "Test",
    description: "Test test test test test test test test test test",
  }), false);
  assert.equal(isWorkIndexable({
    id: "valid-community-shader",
    title: "Aurora Shader Lab",
    description: "Interactive GPU aurora borealis simulation built in single-file HTML5 WebGL2 with zero dependencies.",
  }), true);

  await f.store.DB.prepare(
    "INSERT INTO users (id, handle, display_name, password_hash, password_salt, role, created_at) VALUES (?, ?, ?, ?, ?, 'member', ?)",
  ).bind(userId, "spam_test", "10天1", "dummy", "dummy", now).run();

  await f.store.DB.prepare(
    `INSERT INTO works (id, title, description, category, author_id, credit, source_url, license, status, object_key, current_version_id, sha256, cover, created_at, content_bytes)
     VALUES (?, ?, ?, 'game', ?, '10天1', '', 'MIT', 'published', ?, ?, ?, 'custom', ?, 1024)`,
  ).bind(
    lowQualId,
    "我的世界。",
    "我的世界.\n我的世界，我的世界，我的世界",
    userId,
    "archive/" + lowQualId + "/code.html",
    versionId,
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    now,
  ).run();

  const sitemap = await (await f.request("/sitemap.xml")).text();
  assert.doesNotMatch(sitemap, new RegExp(`/work/${lowQualId}`));

  const feed = await (await f.request("/feed.xml")).text();
  assert.doesNotMatch(feed, new RegExp(`/work/${lowQualId}`));

  const llms = await (await f.request("/llms.txt")).text();
  assert.doesNotMatch(llms, new RegExp(`/work/${lowQualId}`));

  const workRes = await f.request(`/work/${lowQualId}`);
  assert.equal(workRes.status, 200);
  assert.equal(workRes.headers.get("x-robots-tag"), "noindex, nofollow");
  const workHtml = await workRes.text();
  assert.match(workHtml, /<meta\s+name=["']robots["']\s+content=["']noindex,\s*nofollow["']/i);
  assert.doesNotMatch(workHtml, /<link\s+rel=["']canonical["']/i);

  const embedRes = await f.request(`/embed/${lowQualId}`);
  assert.equal(embedRes.status, 200);
  assert.equal(embedRes.headers.get("x-robots-tag"), "noindex, nofollow");
  const embedHtml = await embedRes.text();
  assert.match(embedHtml, /<meta\s+name=["']robots["']\s+content=["']noindex,\s*nofollow["']/i);

  const missingWorkRes = await f.request("/work/nonexistent-work-404");
  assert.equal(missingWorkRes.status, 404);
  assert.equal(missingWorkRes.headers.get("x-robots-tag"), "noindex, nofollow");
});

test("Day 10: oklch-wcag-palette-lab reaches 30 curated works (10/10/10) with zero external URLs and valid SEO metadata", async (t) => {
  const f = await fixture(t);

  const worksRes = await f.request("/api/works");
  assert.equal(worksRes.status, 200);
  const { works } = await worksRes.json();
  const catalogCount = await readCatalogCount();
  assert.equal(works.length, catalogCount, "Curated catalog must match catalog.json count");
  assert.ok(works.length >= 34, "Curated catalog must contain at least 34 works");

  const counts = works.reduce((acc, w) => {
    acc[w.category] = (acc[w.category] || 0) + 1;
    return acc;
  }, {});
  assert.ok(counts.game >= 12 && counts.visual >= 12 && counts.tool >= 10, "Each category must have >= 10 curated works");

  const oklch = works.find((w) => w.id === "oklch-wcag-palette-lab");
  assert.ok(oklch, "oklch-wcag-palette-lab must be published");
  assert.equal(oklch.category, "tool");
  assert.equal(oklch.cover, "/covers/oklch-wcag-palette-lab.png");
  assert.equal(isWorkIndexable(oklch), true);

  const meta = getWorkEnrichedDetails(oklch);
  assert.ok(meta.metaDescription.length > 50 && meta.metaDescription.length <= 155);

  const htmlSource = await readFile(
    new URL("../collections/sources/oklch-wcag-palette-lab.html", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(htmlSource, /https?:\/\//i, "Tool HTML must have zero external URLs");

  const coverBytes = await readFile(
    new URL("../public/covers/oklch-wcag-palette-lab.png", import.meta.url),
  );
  assert.equal(coverBytes.readUInt32BE(16), 1200);
  assert.equal(coverBytes.readUInt32BE(20), 630);

  const devTopicHtml = await (await f.request("/topics/dev-productivity")).text();
  assert.match(devTopicHtml, /oklch-wcag-palette-lab/);
  const devkitHtml = await (await f.request("/topics/zero-upload-devkit")).text();
  assert.match(devkitHtml, /oklch-wcag-palette-lab/);

  const sitemapXml = await (await f.request("/sitemap.xml")).text();
  assert.match(sitemapXml, /https:\/\/onehtmlapp\.com\/work\/oklch-wcag-palette-lab/);
  const locCount = [...sitemapXml.matchAll(/<loc>/g)].length;
  const expectedStatic = 8 + TOPIC_LIST.length + GUIDE_LIST.length;
  assert.equal(locCount, expectedStatic + catalogCount, "Sitemap should match all static + curated canonical URLs");
});

test("Day 10: GET/HEAD /badge/:id.svg serves XML-safe dynamic SVG with live plays, enforces sandbox/404/reserved slug rules", async (t) => {
  const f = await fixture(t);

  // Reserved slug & wrangler route protection
  assert.notEqual(slugifyWorkTitle("badge"), "badge");
  const wranglerCfg = JSON.parse(
    await readFile(new URL("../wrangler.json", import.meta.url), "utf8"),
  );
  assert.ok(
    wranglerCfg.assets.run_worker_first.includes("/badge/*"),
    "wrangler.json must include /badge/* in run_worker_first",
  );

  // Initial badge (0 plays)
  const res1 = await f.request("/badge/oklch-wcag-palette-lab.svg");
  assert.equal(res1.status, 200);
  assert.equal(res1.headers.get("content-type"), "image/svg+xml; charset=utf-8");
  assert.equal(res1.headers.get("cache-control"), "public, max-age=300");
  assert.equal(res1.headers.get("x-robots-tag"), "noindex");
  assert.equal(res1.headers.get("x-content-type-options"), "nosniff");
  const svg1 = await res1.text();
  assert.match(svg1, /^<svg\s+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg1, /OneHTML/);
  assert.match(svg1, /Play · \d+(?:\.\d+)? KB/);
  assert.match(svg1, /OKLCH &amp; WCAG Palette Lab/);

  // HEAD request
  const headRes = await f.request("/badge/oklch-wcag-palette-lab.svg", { method: "HEAD" });
  assert.equal(headRes.status, 200);
  assert.equal(headRes.headers.get("content-type"), "image/svg+xml; charset=utf-8");
  assert.equal(await headRes.text(), "");

  // Increment plays and verify live count reflected in badge
  const playRes = await f.request("/api/works/oklch-wcag-palette-lab/play", { method: "POST" });
  assert.equal(playRes.status, 200);
  const res2 = await f.request("/badge/oklch-wcag-palette-lab.svg");
  assert.equal(res2.status, 200);
  const svg2 = await res2.text();
  assert.match(svg2, /1 play · \d+(?:\.\d+)? KB/);

  // XML injection escaping check
  await f.store.DB.prepare(
    `INSERT INTO works (id, title, description, category, credit, license, status, object_key, created_at, content_bytes)
     VALUES ('xml-escape-test', 'Test <script>&"bad"</script>', 'Safe desc', 'tool', 'Tester', 'MIT', 'published', 'archive/xml-escape-test/v1.html', ?, 2048)`,
  ).bind(Date.now()).run();
  const escRes = await f.request("/badge/xml-escape-test.svg");
  assert.equal(escRes.status, 200);
  const escSvg = await escRes.text();
  assert.doesNotMatch(escSvg, /<script>/i);
  assert.match(escSvg, /&lt;script&gt;&amp;&quot;bad&quot;&lt;\/script&gt;/);

  // Unpublished work & missing work return 404
  await f.store.DB.prepare(
    `INSERT INTO works (id, title, description, category, credit, license, status, object_key, created_at, content_bytes)
     VALUES ('pending-badge-work', 'Pending', 'Desc', 'tool', 'Tester', 'MIT', 'pending', 'archive/pending-badge-work/v1.html', ?, 2048)`,
  ).bind(Date.now()).run();
  const pendRes = await f.request("/badge/pending-badge-work.svg");
  assert.equal(pendRes.status, 404);
  assert.equal(pendRes.headers.get("x-robots-tag"), "noindex");

  const missRes = await f.request("/badge/does-not-exist-404.svg");
  assert.equal(missRes.status, 404);

  // Legacy UUID redirect
  const redirRes = await f.request(`/badge/${OLD_GRAVITY_WORK_ID}.svg`);
  assert.equal(redirRes.status, 301);
  assert.equal(redirRes.headers.get("location"), `${origin}/badge/${NEW_GRAVITY_WORK_ID}.svg`);

  // Sandbox domain strictly blocks /badge/*.svg with 404 + noindex
  const sbRes = await f.request("/badge/oklch-wcag-palette-lab.svg", { sandbox: true });
  assert.equal(sbRes.status, 404);
  assert.match(sbRes.headers.get("x-robots-tag") || "", /noindex/i);
});

test("GSC SEO Upgrade: Homepage SSR renders visible keyword-rich H1 and #home-seo-overview; /preview aligns visible H1 & FAQ with FAQPage JSON-LD", async (t) => {
  const f = await fixture(t);

  // 1. Homepage visible H1 + #home-seo-overview links to all 4 guide pages
  const homeHtml = await (await f.request("/")).text();
  assert.match(homeHtml, /<section class="hero container" id="hero">[\s\S]*<h1>[\s\S]*single-file HTML5[\s\S]*<\/h1>/i);
  assert.match(homeHtml, /id="home-seo-overview"/);
  for (const guide of GUIDE_LIST) {
    assert.match(homeHtml, new RegExp(`href="${origin}${guide.path}"`));
  }

  // 2. /preview visible H1, zero .loading-state, and 1-to-1 visible FAQ matching FAQPage JSON-LD
  const previewHtml = await (await f.request("/preview")).text();
  assert.doesNotMatch(previewHtml, /class="loading-state"/);
  assert.match(previewHtml, /id="preview-seo-guide"/);
  assert.match(previewHtml, /<section class="preview-seo-guide container"[\s\S]*<h1>Online HTML5 Preview &amp; AI Artifact Sandbox Runner<\/h1>/);
  const ldMatch = previewHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(ldMatch, "/preview must emit JSON-LD");
  const ld = JSON.parse(ldMatch[1]);
  const faqNode = ld["@graph"].find((n) => n["@type"] === "FAQPage");
  assert.ok(faqNode && faqNode.mainEntity.length >= 4, "/preview FAQPage must have >=4 Q&As");
  for (const qa of faqNode.mainEntity) {
    assert.ok(
      previewHtml.includes(`<h3>${qa.name}</h3>`),
      `/preview visible DOM must contain FAQ heading: ${qa.name}`,
    );
  }
});

test("GSC SEO Upgrade: All 30 curated works expose search-intent seoTitle and render it in SSR <title> and og:title", async (t) => {
  const f = await fixture(t);

  const ids = Object.keys(CURATED_WORK_METADATA);
  assert.equal(ids.length, await readCatalogCount());
  for (const id of ids) {
    const meta = CURATED_WORK_METADATA[id];
    assert.ok(meta.seoTitle && meta.seoTitle.endsWith("— OneHTML"), `${id} must define seoTitle ending with — OneHTML`);
    assert.ok(meta.seoTitle.length >= 45 && meta.seoTitle.length <= 72, `${id} seoTitle length out of range: ${meta.seoTitle.length}`);
  }

  const jsonHtml = await (await f.request("/work/json-regex-lab")).text();
  assert.match(jsonHtml, /<title>Online JSON Formatter, Tree Viewer &amp; Regex Tester Offline — OneHTML<\/title>/);
  assert.match(jsonHtml, /<meta property="og:title" content="Online JSON Formatter, Tree Viewer &amp; Regex Tester Offline — OneHTML" \/>/);

  const mermaidHtml = await (await f.request("/work/mermaid-flow-studio")).text();
  assert.match(mermaidHtml, /<title>Free Online Mermaid Flowchart &amp; Sequence Diagram Editor — OneHTML<\/title>/);
});

test("GSC SEO Upgrade: 4 high-intent guide landing pages serve 200 SSR with FAQPage/ItemList, 404+noindex on sandbox, and appear in sitemap, llms.txt, and wrangler.json", async (t) => {
  const f = await fixture(t);

  const wranglerCfg = JSON.parse(
    await readFile(new URL("../wrangler.json", import.meta.url), "utf8"),
  );
  const sitemapXml = await (await f.request("/sitemap.xml")).text();
  const llmsTxt = await (await f.request("/llms.txt")).text();

  assert.equal(GUIDE_LIST.length, 4);
  for (const guide of GUIDE_LIST) {
    assert.ok(
      wranglerCfg.assets.run_worker_first.includes(guide.path),
      `wrangler.json must include ${guide.path} in run_worker_first`,
    );
    assert.notEqual(slugifyWorkTitle(guide.slug), guide.slug, `${guide.slug} must be reserved`);
    assert.match(sitemapXml, new RegExp(`<loc>${origin}${guide.path}<\/loc>`));
    assert.match(llmsTxt, new RegExp(`${origin}${guide.path}`));

    const res = await f.request(guide.path);
    assert.equal(res.status, 200, `${guide.path} must return 200`);
    const html = await res.text();
    assert.match(html, new RegExp(`<link rel="canonical" href="${origin}${guide.path}" \/>`), `${guide.path} canonical`);
    assert.match(html, /"@type":"FAQPage"/);
    assert.match(html, /"@type":"ItemList"/);
    assert.match(html, /<h1>/);
    assert.doesNotMatch(html, /onclick=/i);
    for (const faq of guide.faqs) {
      assert.ok(html.includes(faq.q.replace(/&/g, "&amp;")), `${guide.path} must render visible FAQ: ${faq.q}`);
    }

    const sbRes = await f.request(guide.path, { sandbox: true });
    assert.equal(sbRes.status, 404, `Sandbox ${guide.path} must return 404`);
    assert.match(sbRes.headers.get("x-robots-tag") || "", /noindex/i);
  }
});


function decodeHtmlEntities(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

test("SEO P2 Regression: all 20 non-work hub/category/topic/guide pages and all 30 work pages enforce <=155 char single-line meta descriptions", async (t) => {
  const f = await fixture(t);

  const nonWorkPaths = [
    "/",
    "/launch",
    "/leaderboard",
    "/preview",
    "/card",
    "/games",
    "/experiments",
    "/tools",
    ...TOPIC_LIST.map((topic) => topic.path),
    ...GUIDE_LIST.map((guide) => guide.path),
  ];
  assert.equal(nonWorkPaths.length, 21, "Must verify all 21 non-work sitemap pages");

  const sitemapXml = await (await f.request("/sitemap.xml")).text();
  const sitemapPaths = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
    new URL(m[1]).pathname,
  );
  const catalogCount = await readCatalogCount();
  assert.equal(sitemapPaths.length, nonWorkPaths.length + catalogCount, `Sitemap must contain ${nonWorkPaths.length + catalogCount} URLs`);

  for (const p of nonWorkPaths) {
    assert.ok(sitemapPaths.includes(p), `Sitemap must include non-work page ${p}`);
  }

  for (const path of sitemapPaths) {
    const res = await f.request(path);
    assert.equal(res.status, 200, `${path} must return 200`);
    const html = await res.text();

    const metaMatch = html.match(/<meta\s+name=["']description["']\s+content=["']([\s\S]*?)["']/i);
    assert.ok(metaMatch, `${path} must include <meta name="description">`);
    const rawAttrDesc = metaMatch[1];
    const decodedDesc = decodeHtmlEntities(rawAttrDesc);

    assert.doesNotMatch(rawAttrDesc, /[\r\n]/, `${path} meta description must have zero newlines`);
    assert.ok(
      decodedDesc.length > 0 && decodedDesc.length <= 155,
      `${path} decoded meta description must be <=155 chars (got ${decodedDesc.length}): ${decodedDesc}`,
    );
    assert.ok(
      rawAttrDesc.length > 0 && rawAttrDesc.length <= 155,
      `${path} escaped meta description attribute must be <=155 chars (got ${rawAttrDesc.length}): ${rawAttrDesc}`,
    );

    const ogMatch = html.match(/<meta\s+property=["']og:description["']\s+content=["']([\s\S]*?)["']/i);
    assert.ok(ogMatch, `${path} must include og:description`);
    assert.equal(ogMatch[1], rawAttrDesc, `${path} og:description must match meta description`);

    const twMatch = html.match(/<meta\s+name=["']twitter:description["']\s+content=["']([\s\S]*?)["']/i);
    assert.ok(twMatch, `${path} must include twitter:description`);
    assert.equal(twMatch[1], rawAttrDesc, `${path} twitter:description must match meta description`);
  }

  // Static fallback public/index.html must also comply
  const indexHtml = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  const indexMetaMatch = indexHtml.match(/<meta\s+name=["']description["'][\s\S]*?content=["']([\s\S]*?)["']/i);
  assert.ok(indexMetaMatch, "public/index.html must have fallback meta description");
  assert.doesNotMatch(indexMetaMatch[1], /[\r\n]/, "public/index.html meta description must have zero newlines");
  assert.ok(
    indexMetaMatch[1].length <= 155 && decodeHtmlEntities(indexMetaMatch[1]).length <= 155,
    `public/index.html fallback description must be <=155 chars (got ${indexMetaMatch[1].length})`,
  );
});


test("Auto-cover system: /cover/:id.svg renders code-aware SVG fallback, blocks sandbox with 404+noindex, and homepage cards avoid default placeholder", async (t) => {
  const f = await fixture(t);

  const userId = "user-" + crypto.randomUUID();
  const workId = "auto-cover-demo-" + crypto.randomUUID().slice(0, 8);
  const versionId = "ver-" + crypto.randomUUID();
  const now = Date.now();
  const sampleHtml = `<!doctype html><html><body style="background:#0a0e1a;color:#ff477e"><canvas id="c"></canvas><script>const ac = new AudioContext();</script></body></html>`;

  await f.store.HTML_BUCKET.put(`versions/${workId}/${versionId}.html`, sampleHtml);
  await f.store.DB.prepare(
    "INSERT INTO users (id, handle, display_name, password_hash, password_salt, role, created_at) VALUES (?, ?, ?, ?, ?, 'member', ?)",
  )
    .bind(userId, "covermaker", "Cover Maker", "h", "s", now)
    .run();
  await f.store.DB.prepare(
    "INSERT INTO works (id, title, description, category, author_id, credit, source_url, license, cover, status, object_key, current_version_id, sha256, content_bytes, created_at) VALUES (?, ?, ?, 'game', ?, ?, '', 'MIT', 'custom', 'published', ?, ?, ?, ?, ?)",
  )
    .bind(
      workId,
      "Neon Synth <Runner>",
      "Fast arcade synth runner built in one HTML file.",
      userId,
      "Cover Maker",
      `versions/${workId}/${versionId}.html`,
      versionId,
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      sampleHtml.length,
      now,
    )
    .run();
  await f.store.DB.prepare(
    "INSERT INTO work_versions (id, work_id, status, object_key, sha256, content_bytes, created_by, created_at) VALUES (?, ?, 'published', ?, ?, ?, ?, ?)",
  )
    .bind(
      versionId,
      workId,
      `versions/${workId}/${versionId}.html`,
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      sampleHtml.length,
      userId,
      now,
    )
    .run();

  const svgRes = await f.request(`/cover/${workId}.svg`);
  assert.equal(svgRes.status, 200);
  assert.match(svgRes.headers.get("content-type") || "", /image\/svg\+xml/i);
  assert.equal(svgRes.headers.get("x-robots-tag"), "noindex");
  const svg = await svgRes.text();
  assert.match(svg, /<svg\b/);
  assert.match(svg, /Neon Synth &lt;Runner&gt;/);
  assert.match(svg, /HTML5 Canvas/);
  assert.match(svg, /Web Audio/);
  assert.match(svg, /#ff477e/i);

  // Missing work returns 404
  const missingRes = await f.request("/cover/does-not-exist-999.svg");
  assert.equal(missingRes.status, 404);

  // Sandbox blocks /cover/*.svg with 404 + noindex
  const sandboxRes = await f.request(`/cover/${workId}.svg`, { sandbox: true });
  assert.equal(sandboxRes.status, 404);
  assert.match(sandboxRes.headers.get("x-robots-tag") || "", /noindex/i);

  // Homepage SSR card uses /cover/:id.svg for works without PNG cover
  const homeHtml = await (await f.request("/")).text();
  assert.match(homeHtml, new RegExp(`/cover/${workId}\\.svg`));
});

test("Holiday HTML5 Fireworks Greeting Card (/card): SSR studio & fullscreen playback, 3 waves, homepage banner, sandbox 404, and wrangler/sitemap/llms coverage", async (t) => {
  const f = await fixture(t);

  // 1. Homepage renders prominent holiday card banner with all 3 holiday waves
  const homeRes = await f.request("/");
  assert.equal(homeRes.status, 200);
  const homeHtml = await homeRes.text();
  assert.match(homeHtml, /id="holiday-card-banner"/);
  assert.match(homeHtml, /href="https:\/\/onehtmlapp\.com\/card\?t=xmas"/);
  assert.match(homeHtml, /href="https:\/\/onehtmlapp\.com\/card\?t=newyear"/);
  assert.match(homeHtml, /href="https:\/\/onehtmlapp\.com\/card\?t=spring"/);
  assert.match(homeHtml, /Feb 6/);

  // 2. /card studio mode SSR (defaults to English + exposes language switcher & Chinese ?lang=zh)
  const studioRes = await f.request("/card");
  assert.equal(studioRes.status, 200);
  const studioHtml = await studioRes.text();
  assert.match(studioHtml, /<html lang="en">/);
  assert.match(studioHtml, /mode-studio/);
  assert.match(studioHtml, /data-wave="xmas"/);
  assert.match(studioHtml, /data-wave="newyear"/);
  assert.match(studioHtml, /data-wave="spring"/);
  assert.match(studioHtml, /2027\.02\.06/);
  assert.match(studioHtml, /Make Your Own/);
  assert.match(studioHtml, /id="btn-lang"/);
  const studioZhHtml = await (await f.request("/card?lang=zh")).text();
  assert.match(studioZhHtml, /<html lang="zh-CN">/);
  assert.match(studioZhHtml, /我也做一个/);
  assert.match(studioHtml, /<link\s+rel="canonical"\s+href="https:\/\/onehtmlapp\.com\/card"/);
  assert.doesNotMatch(studioHtml, /\bonclick=/i, "/card must comply with strict CSP (no inline onclick)");

  // 3. /card recipient fullscreen playback mode via query params (safely escaped)
  const playRes = await f.request("/card?t=spring&to=Alice%3Cb%3E&from=Bob&msg=Happy+2027!&play=1");
  assert.equal(playRes.status, 200);
  const playHtml = await playRes.text();
  assert.match(playHtml, /theme-spring/);
  assert.match(playHtml, /mode-playback/);
  assert.match(playHtml, /Alice&lt;b&gt;/);
  assert.match(playHtml, /Happy 2027!/);
  assert.match(playHtml, /id="btn-make-own"/);

  // 4. /holiday-card 301 redirects to /card preserving query params
  const aliasRes = await f.request("/holiday-card?t=newyear");
  assert.equal(aliasRes.status, 301);
  assert.equal(aliasRes.headers.get("location"), `${origin}/card?t=newyear`);

  // 5. Sandbox returns 404 + noindex on /card
  const sandboxRes = await f.request("/card", { sandbox: true });
  assert.equal(sandboxRes.status, 404);
  assert.match(sandboxRes.headers.get("x-robots-tag") || "", /noindex/i);

  // 6. Listed in llms.txt and wrangler.json
  const llmsTxt = await (await f.request("/llms.txt")).text();
  assert.match(llmsTxt, new RegExp(`${origin}/card`));
  const wrangler = JSON.parse(await readFile(new URL("../wrangler.json", import.meta.url), "utf8"));
  assert.ok(wrangler.assets.run_worker_first.includes("/card"));
  assert.ok(wrangler.assets.run_worker_first.includes("/holiday-card"));
  assert.ok(wrangler.assets.run_worker_first.includes("/cover/*"));
});

test("Card scenes render in canvas and retain themed social previews and localized greetings", async (t) => {
  const f = await fixture(t);
  for (const [theme, greeting] of [
    ["xmas", "Merry Christmas"],
    ["newyear", "Happy New Year"],
    ["spring", "新春快乐"],
  ]) {
    const html = await (await f.request(`/card?t=${theme}&lang=zh`)).text();
    const art = `/card-art/${theme}`;
    assert.ok(html.includes(`<h1 id="display-title">${greeting}</h1>`));
    assert.ok(html.includes(`property="og:image" content="${origin}${art}.webp"`));
    // Social crawlers can fetch the cover. Neither the page nor the theme
    // picker should load raster assets in the user's browser.
    const image = await readFile(new URL(`../public${art}.webp`, import.meta.url));
    assert.equal(image.toString("ascii", 8, 12), "WEBP");
    assert.doesNotMatch(html, /<img\b|(?:src|href)="[^"]+\.(?:webp|png|jpe?g)/i);
    assert.match(html, /<canvas class="landscape"/);
    assert.match(html, /<canvas id="fireworks-canvas"/);
    assert.equal(html.match(/<canvas aria-hidden="true">/g)?.length, 3);
  }
  const shared = await (await f.request("/card?t=spring&to=Lin&msg=Best+%26+brightest%0A2027")).text();
  assert.match(shared, /id="display-title">Happy Lunar New Year</);
  assert.match(shared, /id="display-msg"[^>]*>Best &amp; brightest\n2027<\/p>/);
});

test("Site-wide UX Polish: wrapped footer, mobile bottom dock, recent plays strip, back-to-top, and quick-play affordances", async (t) => {
  const f = await fixture(t);
  const homeHtml = await (await f.request("/")).text();
  assert.match(homeHtml, /id="mobile-nav"/);
  assert.match(homeHtml, /id="back-to-top"/);
  assert.match(homeHtml, /id="recent-plays-strip"/);
  assert.match(homeHtml, /href="\/card"[^>]*>.*Cards/);

  const css = await readFile(new URL("../public/styles.css", import.meta.url), "utf8");
  assert.match(css, /\.footer-links\s*\{[^}]*flex-wrap:\s*wrap/);
  assert.doesNotMatch(css, /var\(--text\)/, "styles.css must not reference undefined --text variable");
  assert.match(css, /\.site-header\s*\{[^}]*position:\s*sticky/);
  assert.match(css, /\.mobile-nav\s*\{/);
  assert.match(css, /\.cover-quick-play\s*\{/);

  const appJs = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  assert.match(appJs, /onehtml\.recent_plays\.v1/);
  assert.match(appJs, /cover-quick-play/);
  assert.match(appJs, /surprise-btn/);
  assert.match(appJs, /syncScrollChrome/);

  const pgJs = await readFile(new URL("../public/playground.js", import.meta.url), "utf8");
  assert.match(pgJs, /pg-autosave-badge/);
  assert.match(pgJs, /e\.key === "s" \|\| e\.key === "S"/);
});

test("Curated Wave (2026-12-18): spectral-horn, meow-or-never, nodal-cymatics, and spacemoji pass SSR, cover, SEO, and zero-external-script checks + site-wide motion hooks", async (t) => {
  const f = await fixture(t);
  const newIds = ["spectral-horn", "meow-or-never", "nodal-cymatics", "spacemoji"];
  const { works } = await (await f.request("/api/works")).json();

  for (const id of newIds) {
    const work = works.find((w) => w.id === id);
    assert.ok(work, `${id} must be published in /api/works`);
    assert.equal(work.cover, `/covers/${id}.png`);
    assert.equal(isWorkIndexable(work), true);

    const meta = getWorkEnrichedDetails(work);
    assert.ok(meta.metaDescription.length > 50 && meta.metaDescription.length <= 155);

    const coverBytes = await readFile(new URL(`../public/covers/${id}.png`, import.meta.url));
    assert.equal(coverBytes.readUInt32BE(16), 1200);
    assert.equal(coverBytes.readUInt32BE(20), 630);

    const htmlSource = await readFile(new URL(`../collections/sources/${id}.html`, import.meta.url), "utf8");
    assert.doesNotMatch(htmlSource, /<script[^>]+src=/i, `${id} must have zero external script tags`);

    const workRes = await f.request(`/work/${id}`);
    assert.equal(workRes.status, 200);
    const workHtml = await workRes.text();
    assert.match(workHtml, new RegExp(`<link rel="canonical" href="${origin}/work/${id}" \\/>`), `${id} must render canonical tag`);
  }

  const sitemapXml = await (await f.request("/sitemap.xml")).text();
  const llmsTxt = await (await f.request("/llms.txt")).text();
  for (const id of newIds) {
    assert.match(sitemapXml, new RegExp(`<loc>${origin}/work/${id}</loc>`));
    assert.match(llmsTxt, new RegExp(`${origin}/work/${id}`));
  }

  // Site-wide motion & accessibility hooks
  const indexHtml = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
  const stylesCss = await readFile(new URL("../public/styles.css", import.meta.url), "utf8");
  const layoutCss = await readFile(new URL("../public/layout.css", import.meta.url), "utf8");
  assert.match(indexHtml, /id="scroll-progress"/);
  assert.match(stylesCss, /@keyframes card-enter/);
  assert.match(stylesCss, /@keyframes icon-pop/);
  assert.match(stylesCss, /prefers-reduced-motion: reduce/);
  assert.match(layoutCss, /@keyframes dialog-pop-in/);
});

test("SEO Audit 2026-12-21 (P0/P1): 11+ hub/topic/card/work titles stay <=68 chars, UGC meta descriptions reach 125-155 chars, and thin/unreviewed UGC is gated noindex", async (t) => {
  const f = await fixture(t);

  // 1. All 11 previously overlong routes + extra tightened topic hubs must be 50-68 chars (raw & HTML-escaped)
  const titleRoutes = [
    "/card",
    "/topics/ai-physics-lens",
    "/topics/geek-miracles",
    "/leaderboard",
    "/tools",
    "/topics/physics-simulation",
    "/topics/dev-productivity",
    "/experiments",
    "/topics/webaudio-synth",
    "/launch",
    "/work/cellular-automata-sandbox",
    "/topics/zero-upload-devkit",
    "/topics/13kb-demoscene",
    "/topics/ai-artifacts",
  ];
  for (const route of titleRoutes) {
    const res = await f.request(route);
    assert.equal(res.status, 200, `${route} must return 200`);
    const html = await res.text();
    const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
    assert.ok(titleMatch, `${route} must have <title>`);
    const escapedTitle = titleMatch[1].trim();
    const decodedTitle = escapedTitle.replace(/&amp;/g, "&").replace(/&#39;/g, "'");
    assert.ok(
      decodedTitle.length >= 48 && decodedTitle.length <= 68,
      `${route} raw title length must be 48-68 (got ${decodedTitle.length}: ${decodedTitle})`,
    );
    assert.ok(
      escapedTitle.length <= 68,
      `${route} escaped title length must be <=68 (got ${escapedTitle.length}: ${escapedTitle})`,
    );
    assert.match(decodedTitle, /OneHTML$/);
  }

  // 2. Dynamic UGC meta descriptions must incorporate summary + size + sandbox USP in 125-155 chars (no thin boilerplate)
  const ugcQualitySamples = [
    {
      id: "mime-picnic-christmas-charades",
      title: "Mime Picnic | Christmas Charades",
      description:
        "Pass one screen between two teams of at least two. Can you act out a penguin wrapping a gift without making a sound? Give each team 30 seconds, then pass the screen to the next actor. Choose 12 Christmas scenes or 36 Picnic mix cards.",
      category: "game",
      credit: "Dawat Cards",
      status: "published",
      content_bytes: 19786,
    },
    {
      id: "dawat-deck-relay-powerpoint-slide-compare",
      title: "Dawat Deck Relay | PowerPoint Slide Compare",
      description:
        "A speaker hands you a new file. Which slides should you rehearse again? Compare two saves of the same .pptx locally, up to 12 slides per file. Try the eight slide example, then check the previous and current slide numbers.",
      category: "tool",
      credit: "Dawat Cards",
      status: "published",
      content_bytes: 119186,
    },
    {
      id: "nebular-hyper-lane-dreadnought",
      title: "NEBULAR: Hyper-Lane Dreadnought",
      description:
        "60 FPS pure HTML5 Canvas sci-fi fleet runner — blast +2 / x2 multiplier gates, dodge crimson boss beams, and preview NEBULAR: Dreadnought Battles (14.2 MB native Android 3D Space 4X, permanent zero forced ads). Full Demo: https://nebular.navulallc.com/demo/",
      category: "game",
      credit: "Navula LLC",
      status: "published",
      content_bytes: 61691,
    },
  ];

  for (const sample of ugcQualitySamples) {
    assert.equal(isWorkIndexable(sample), true, `${sample.id} should pass indexability gate`);
    const details = getWorkEnrichedDetails(sample);
    assert.ok(
      details.metaDescription.length >= 125 && details.metaDescription.length <= 155,
      `${sample.id} metaDescription must be 125-155 chars (got ${details.metaDescription.length}: ${details.metaDescription})`,
    );
    assert.doesNotMatch(details.metaDescription, /is an engaging single-file/i);
    assert.doesNotMatch(details.metaDescription, /https?:\/\//i);
    assert.match(details.metaDescription, /KB single-file/i);
    assert.match(details.metaDescription, /OneHTML sandbox/i);
  }

  // 3. Strengthened UGC indexability gate blocks thin static pages (game-hub), gibberish (fuxxugxuxuu), and unreviewed/pending works
  assert.equal(
    isWorkIndexable({
      id: "game-hub",
      title: "GAME HUB | عالمك التفاعلي للألعاب",
      description: "متعتك الرقمية تبدأ من هنا. تعرّف على أشهر أنواع الألعاب وكيف تطور مستواك في اللعب.",
      category: "game",
      status: "published",
      content_bytes: 8048,
    }),
    false,
    "Thin 8KB / 82-char UGC static page (game-hub) must be gated noindex",
  );
  assert.equal(
    isWorkIndexable({
      id: "fuxxugxuxuu",
      title: "Fuxxugxuxuu",
      description: "Hcdgfuxusvcuc",
      category: "game",
      status: "published",
      content_bytes: 442633,
    }),
    false,
    "Gibberish short-description UGC (fuxxugxuxuu) must be gated noindex",
  );
  assert.equal(
    isWorkIndexable({
      id: "unreviewed-pending-work",
      title: "Pending High Detail Demo",
      description:
        "A rich single-file WebGL2 simulation with interactive shader controls, zero external scripts, and offline sandbox execution.",
      category: "visual",
      status: "pending",
      content_bytes: 42000,
    }),
    false,
    "Pending/unreviewed UGC must never be indexable",
  );
  assert.equal(
    isWorkIndexable({
      id: "admin-noindexed-demo",
      title: "Beginner HTML Demo",
      description:
        "A rich single-file WebGL2 simulation with interactive shader controls, zero external scripts, and offline sandbox execution.",
      category: "visual",
      status: "published",
      review_note: "Approved for creator showcase [noindex]",
      content_bytes: 22000,
    }),
    false,
    "Published UGC marked [noindex] in review_note must be gated noindex",
  );
});

test("Echoes of the Void uses a specific Particle Constellation title while thin works stay noindex", async (t) => {
  const f = await fixture(t);
  const now = Date.now();
  const description =
    "Particle Constellation — an interactive single-file HTML5 creation running in OneHTML's isolated sandbox.";
  await f.store.DB.prepare(
    `INSERT INTO works (id, title, description, category, credit, source_url, license, status, object_key, cover, created_at, content_bytes)
     VALUES (?, ?, ?, 'game', ?, '', '', 'published', ?, 'custom', ?, ?)`,
  )
    .bind(
      "echoes-of-the-void",
      "Echoes of the Void",
      description,
      "OneHTML",
      "versions/echoes-of-the-void/test.html",
      now,
      12000,
    )
    .run();

  const thinWorks = [
    {
      id: "costa-neon",
      title: "Costa neon",
      description: "Simply game",
    },
    {
      id: "fuxxugxuxuu",
      title: "Fuxxugxuxuu",
      description: "Hcdgfuxusvcuc",
    },
    {
      id: "game-hub",
      title: "GAME HUB",
      description: "A short static intro page.",
    },
  ];
  for (const work of thinWorks) {
    await f.store.DB.prepare(
      `INSERT INTO works (id, title, description, category, credit, source_url, license, status, object_key, cover, created_at, content_bytes)
       VALUES (?, ?, ?, 'game', 'OneHTML', '', '', 'published', ?, 'custom', ?, 8000)`,
    )
      .bind(work.id, work.title, work.description, `versions/${work.id}/test.html`, now)
      .run();
    assert.equal(
      isWorkIndexable({ ...work, category: "game", status: "published" }),
      false,
      `${work.id} must stay out of the index`,
    );
  }

  const page = await f.request("/work/echoes-of-the-void");
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(
    html,
    /<title>Echoes of the Void — Particle Constellation — OneHTML<\/title>/,
  );
  const appJs = await readFile(new URL("../public/app.js", import.meta.url), "utf8");
  assert.match(
    appJs,
    /openWorkId === "echoes-of-the-void"[\s\S]{0,180}Echoes of the Void — Particle Constellation — OneHTML/,
  );
  const meta = html.match(/<meta name="description" content="([^"]*)"/);
  assert.ok(meta, "work page must include a meta description");
  const metaDescription = meta[1]
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");
  assert.ok(
    metaDescription.length <= 160,
    `meta description must be <=160 chars (got ${metaDescription.length})`,
  );
  const stored = await f.store.DB.prepare(
    "SELECT description FROM works WHERE id='echoes-of-the-void'",
  ).first();
  assert.equal(stored.description, description);

  const generic = getWorkEnrichedDetails({
    id: "other-short-game",
    title: "Short Title",
    description:
      "A longer published game description that stays on the generic title rule and is not this one work.",
    category: "game",
    status: "published",
  });
  assert.equal(
    generic.seoTitle,
    "Short Title — Single-File HTML5 Game — OneHTML",
  );

  const sitemap = await (await f.request("/sitemap.xml")).text();
  assert.match(sitemap, /\/work\/echoes-of-the-void</);
  for (const work of thinWorks) {
    const thinPage = await f.request(`/work/${work.id}`);
    assert.equal(thinPage.status, 200);
    assert.equal(thinPage.headers.get("x-robots-tag"), "noindex, nofollow");
    assert.doesNotMatch(sitemap, new RegExp(`/work/${work.id}<`));
  }
});
