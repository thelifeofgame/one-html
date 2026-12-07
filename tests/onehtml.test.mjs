import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import worker from "../src/worker.js";
import { openStore } from "../scripts/local-store.mjs";
import { importCollection } from "../scripts/import-collection.mjs";
import { TOPIC_SEO_CONFIG, LEADERBOARD_SEO_CONFIG, TOPIC_LIST } from "../src/topics-meta.js";
import { encodePlaygroundCode, decodePlaygroundCode } from "../public/playground.js";
import { unwrapAiHtmlArtifact, extractWorkMetaFromHtml, detectExternalNetworkUrls } from "../public/ai-unwrap.js";

const origin = "https://onehtmlapp.com";
const sandboxOrigin = "https://sandbox.onehtmlapp.com";

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), "onehtml-day5-test-"));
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
    PLAY_TOKEN_SECRET: "test-play-secret-key-for-day5-tests-123456",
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

test("TOPIC_SEO_CONFIG and LEADERBOARD_SEO_CONFIG meet Day 5 schema requirements and clean dead IDs", () => {
  const expectedSlugs = [
    "ai-artifacts",
    "13kb-demoscene",
    "physics-simulation",
    "webaudio-synth",
    "dev-productivity",
    "weekend-arcade",
    "ai-physics-lens",
    "geek-miracles",
    "zero-upload-devkit",
  ];
  assert.deepEqual(Object.keys(TOPIC_SEO_CONFIG), expectedSlugs);
  assert.ok(!TOPIC_SEO_CONFIG["webaudio-synth"].workIds.includes("little-piano"), "webaudio-synth must not contain dead ID little-piano");

  const devTools = TOPIC_SEO_CONFIG["dev-productivity"].workIds;
  for (const requiredId of [
    "mermaid-flow-studio",
    "csv-sql-pivot-bench",
    "jwt-diff-cron-swissknife",
    "markflow-mindmap",
    "json-regex-lab",
    "css-gradient-studio",
    "web-audio-synth-studio",
    "svg-path-bezier-editor",
  ]) {
    assert.ok(devTools.includes(requiredId), `dev-productivity must include ${requiredId}`);
  }

  for (const topic of TOPIC_LIST) {
    assert.equal(topic.path, `/topics/${topic.slug}`);
    assert.ok(topic.title && topic.title_zh);
    assert.ok(topic.description && topic.description_zh);
    assert.ok(topic.heading && topic.heading_zh);
  }

  assert.equal(LEADERBOARD_SEO_CONFIG.path, "/leaderboard");
  assert.ok(LEADERBOARD_SEO_CONFIG.title && LEADERBOARD_SEO_CONFIG.description);
});

test("POST /api/works/:id/play atomically increments plays in visit_counts and propagates plays to API and SSR endpoints", async (t) => {
  const f = await fixture(t);

  // Initial plays is 0
  const initialWorkRes = await f.request("/api/works/q1k3");
  assert.equal(initialWorkRes.status, 200);
  const initialWorkJson = await initialWorkRes.json();
  assert.equal(initialWorkJson.work.plays, 0);

  // Trigger 2 plays
  const play1 = await f.request("/api/works/q1k3/play", { method: "POST" });
  assert.equal(play1.status, 200);
  const play1Data = await play1.json();
  assert.equal(play1Data.plays, 1);

  const play2 = await f.request("/api/works/q1k3/play", { method: "POST" });
  assert.equal(play2.status, 200);
  const play2Data = await play2.json();
  assert.equal(play2Data.plays, 2);

  // Reload / retry with ?count=0 issues fresh play ticket without incrementing plays
  const reloadPlay = await f.request("/api/works/q1k3/play?count=0", { method: "POST" });
  assert.equal(reloadPlay.status, 200);
  const reloadPlayData = await reloadPlay.json();
  assert.equal(reloadPlayData.plays, 2);
  assert.ok(reloadPlayData.play_url && reloadPlayData.play_url.startsWith(`${sandboxOrigin}/play/`));

  // Verify GET /api/works/:id returns plays = 2
  const afterSingleRes = await f.request("/api/works/q1k3");
  const afterSingleJson = await afterSingleRes.json();
  assert.equal(afterSingleJson.work.plays, 2);

  // Verify GET /api/works returns plays = 2 for q1k3
  const listRes = await f.request("/api/works");
  const listJson = await listRes.json();
  const q1k3Item = listJson.works.find((w) => w.id === "q1k3");
  assert.equal(q1k3Item.plays, 2);

  // Verify SSR /work/q1k3 displays plays = 2 and PlayAction userInteractionCount = 2
  const detailRes = await f.request("/work/q1k3");
  const detailHtml = await detailRes.text();
  assert.match(detailHtml, /data-showcase-plays="q1k3">2<\/strong>\s*plays/);
  assert.match(detailHtml, /"interactionType":"https:\/\/schema\.org\/PlayAction","userInteractionCount":2/);

  // Verify SSR /leaderboard and /topics/13kb-demoscene include updated plays
  const lbHtml = await (await f.request("/leaderboard")).text();
  assert.match(lbHtml, /▶ 2 plays/);
  const topicHtml = await (await f.request("/topics/13kb-demoscene")).text();
  assert.match(topicHtml, /▶ 2 plays/);
});

test("GET /api/works/:id/download returns attachment HTML with provenance comment strictly AFTER <!DOCTYPE html>", async (t) => {
  const f = await fixture(t);

  const res = await f.request("/api/works/q1k3/download");
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") || "", /text\/html;\s*charset=utf-8/i);
  assert.equal(res.headers.get("content-disposition"), 'attachment; filename="q1k3.html"');

  const html = await res.text();
  // Ensure <!doctype html> is at the very beginning (no Quirks Mode)
  assert.match(html, /^\s*<!doctype html>/i, "Document must start with <!DOCTYPE html> to prevent Quirks Mode");
  assert.match(
    html,
    /^\s*<!doctype html>\n<!-- Hosted on OneHTML: https:\/\/onehtmlapp\.com\/work\/q1k3 \| License: MIT -->/i,
    "Provenance comment must appear immediately after <!DOCTYPE html>",
  );

  // Unknown work returns 404
  const missing = await f.request("/api/works/non-existent-work/download");
  assert.equal(missing.status, 404);
});

test("GSC verification file /google13c2a8532ddca97f.html is served directly by Worker and listed in wrangler.json run_worker_first", async (t) => {
  const f = await fixture(t);

  const getRes = await f.request("/google13c2a8532ddca97f.html");
  assert.equal(getRes.status, 200);
  assert.equal(getRes.headers.get("content-type"), "text/html; charset=utf-8");
  assert.equal(await getRes.text(), "google-site-verification: google13c2a8532ddca97f.html");

  const headRes = await f.request("/google13c2a8532ddca97f.html", { method: "HEAD" });
  assert.equal(headRes.status, 200);
  assert.equal(headRes.headers.get("content-type"), "text/html; charset=utf-8");
  assert.equal(await headRes.text(), "");

  const wranglerRaw = await readFile(new URL("../wrangler.json", import.meta.url), "utf8");
  const wranglerConfig = JSON.parse(wranglerRaw);
  assert.ok(
    wranglerConfig.assets?.run_worker_first?.includes("/google13c2a8532ddca97f.html"),
    "wrangler.json assets.run_worker_first must include /google13c2a8532ddca97f.html",
  );
});

test("encodePlaygroundCode and decodePlaygroundCode roundtrip deflate-raw + Base64URL and reject malformed hashes", async () => {
  const sampleHtml = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>OneHTML Share Test 🚀</title></head>
<body><h1>Hello 世界 — Zero Dependency Single HTML!</h1></body>
</html>`;

  const encoded = await encodePlaygroundCode(sampleHtml);
  assert.ok(encoded.length > 0, "Encoded string should be non-empty");
  assert.doesNotMatch(encoded, /[+/=]/, "Encoded string must use URL-safe Base64URL characters without padding");

  const decodedDirect = await decodePlaygroundCode(encoded);
  assert.equal(decodedDirect, sampleHtml);

  const decodedFromHash = await decodePlaygroundCode(`#code=${encoded}`);
  assert.equal(decodedFromHash, sampleHtml);

  await assert.rejects(
    () => decodePlaygroundCode("#code=!!!invalid_deflate_payload!!!"),
    "Malformed compressed payload must throw an error cleanly",
  );
});

test("unwrapAiHtmlArtifact and extractWorkMetaFromHtml cleanly strip markdown fences, wrap fragments, detect external URLs, and infer metadata", () => {
  const claudeOutput = `Sure! Here is a complete retro arcade game for you:
\`\`\`html
<!DOCTYPE html>
<html>
<head>
  <title>Neon Star Blaster</title>
  <meta name="description" content="A fast arcade space shooter game with score tracking and boss waves.">
</head>
<body>
  <canvas id="c"></canvas>
  <script>let score = 0; let playerX = 10;</script>
</body>
</html>
\`\`\`
Let me know if you want changes!`;

  const res = unwrapAiHtmlArtifact(claudeOutput);
  assert.equal(res.strippedFence, true);
  assert.equal(res.wrappedShell, false);
  assert.equal(res.hasExternalNetwork, false);
  assert.match(res.html, /^<!DOCTYPE html>/i);
  assert.doesNotMatch(res.html, /Sure! Here is/);

  const meta = extractWorkMetaFromHtml(res.html);
  assert.equal(meta.title, "Neon Star Blaster");
  assert.match(meta.description, /space shooter game/);
  assert.equal(meta.category, "game");

  const fragment = `<canvas id="art"></canvas><script>const ctx = art.getContext("2d");</script>`;
  const fragRes = unwrapAiHtmlArtifact(fragment);
  assert.equal(fragRes.wrappedShell, true);
  assert.match(fragRes.html, /^<!DOCTYPE html>/i);
  assert.match(fragRes.html, /<\/html>$/i);

  const extHtml = `<!doctype html><html><head><title>CSV SQL Formatter Tool</title></head><body><textarea></textarea><script src="https://cdn.example.com/lib.js"></script><svg xmlns="http://www.w3.org/2000/svg"></svg></body></html>`;
  const extUrls = detectExternalNetworkUrls(extHtml);
  assert.deepEqual(extUrls, ["https://cdn.example.com/lib.js"]);
  const toolMeta = extractWorkMetaFromHtml(extHtml);
  assert.equal(toolMeta.category, "tool");
});
