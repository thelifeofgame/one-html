import { previewRunnerHtml } from "./preview-runner.js";
import { getWorkEnrichedDetails, isWorkIndexable } from "./seo-meta.js";
import {
  getCatalogWorkMeta,
  enrichWorkWithCatalogMeta,
} from "./catalog-meta.js";
import { GUIDE_LIST, getGuideConfig } from "./guides-meta.js";
import { renderDynamicCoverSvg } from "./dynamic-cover.js";
import { renderHolidayCardPage, renderHomepageHolidayBanner } from "./holiday-card.js";
import {
  TOPIC_SEO_CONFIG,
  LEADERBOARD_SEO_CONFIG,
  TOPIC_LIST,
  getTopicConfig,
  workMatchesTopic,
} from "./topics-meta.js";
import {
  hash,
  passwordHash,
  constantEqual,
  validateHtml,
  demoResponse,
  mainCsp,
  MAX_HTML_BYTES,
} from "./security.js";
import {
  ensureArchive,
  readVersionHtml,
  versionMetadata,
  insertVersion,
  putStoredHtml,
  deleteStoredHtml,
} from "./archive.js";
import { issuePlayTicket, readPlayTicket } from "./play-tickets.js";
import {
  googleConfig,
  googleCookie,
  startGoogleLogin,
  finishGoogleLogin,
} from "./google-auth.js";

const DAY = 86400000;
const id = () => crypto.randomUUID();
const GSC_VERIFICATION_PATH = "/google13c2a8532ddca97f.html";
const GSC_VERIFICATION_BODY = "google-site-verification: google13c2a8532ddca97f.html";

export const WORK_ID_REDIRECTS = {
  "7ff64f93-a1a6-4f4c-9618-23763484e1f2": "gravity-particle-constellation",
};

export function resolveWorkId(rawId) {
  return WORK_ID_REDIRECTS[rawId] || rawId;
}

const GUEST_SPONSOR_USER_ID = "guest-launch-lead";

const RESERVED_WORK_SLUGS = new Set([
  "launch",
  "collections",
  "games",
  "experiments",
  "tools",
  "topics",
  "leaderboard",
  "preview",
  "api",
  "work",
  "embed",
  "badge",
  "cover",
  "card",
  "holiday-card",
  "play",
  "admin",
  "category",
  "tag",
  "feed",
  "sitemap",
  "robots",
  "llms",
  "claude-artifacts-viewer",
  "run-html-online",
  "chatgpt-html-runner",
  "offline-developer-tools",
]);

export function slugifyWorkTitle(title) {
  const cleaned = String(title ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 56)
    .replace(/-+$/g, "");
  if (cleaned.length < 2 || RESERVED_WORK_SLUGS.has(cleaned)) {
    return `work-${crypto.randomUUID().slice(0, 8)}`;
  }
  return cleaned;
}

async function allocateWorkId(env, title) {
  const baseSlug = slugifyWorkTitle(title);
  const isTaken = async (candidate) => {
    if (RESERVED_WORK_SLUGS.has(candidate) || WORK_ID_REDIRECTS[candidate]) {
      return true;
    }
    const row = await env.DB.prepare("SELECT id FROM works WHERE id=?")
      .bind(candidate)
      .first();
    return Boolean(row);
  };
  if (!(await isTaken(baseSlug))) {
    return baseSlug;
  }
  for (let suffix = 2; suffix <= 20; suffix += 1) {
    const candidate = `${baseSlug}-${suffix}`;
    if (!(await isTaken(candidate))) {
      return candidate;
    }
  }
  return `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;
}

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status });
};
const clean = (value, max = 200) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

async function body(request, max = MAX_HTML_BYTES * 6 + 8192) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    fail(415, "JSON is required.");
  if (Number(request.headers.get("content-length")) > max)
    fail(413, "Request is too large.");
  const reader = request.body?.getReader();
  if (!reader) fail(400, "Request body is required.");
  const chunks = [];
  let length = 0;
  while (true) {
    const next = await reader.read();
    if (next.done) break;
    length += next.value.length;
    if (length > max) {
      await reader.cancel();
      fail(413, "Request is too large.");
    }
    chunks.push(next.value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || Array.isArray(data) || typeof data !== "object")
      fail(400, "Invalid JSON.");
    return data;
  } catch {
    fail(400, "Invalid JSON.");
  }
}

async function currentUser(request, env) {
  const token = request.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)onehtml_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (!token) return null;
  return env.DB.prepare(
    `SELECT u.id,u.handle,u.display_name,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?`,
  )
    .bind(await hash(token), Date.now())
    .first();
}
async function member(request, env, admin = false) {
  const user = await currentUser(request, env);
  if (!user) fail(401, "Please sign in to continue.");
  if (admin && user.role !== "admin")
    fail(403, "Administrator access is required.");
  return user;
}
async function throttle(request, env, name, limit, windowMs, userId) {
  const client = userId || request.headers.get("CF-Connecting-IP") || "local";
  const now = Date.now();
  const bucket = Math.floor(now / windowMs);
  const key = `${name}:${await hash(client)}:${bucket}`;
  const result = await env.DB.prepare(
    `INSERT INTO rate_limits (key,count,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count`,
  )
    .bind(key, (bucket + 1) * windowMs)
    .first();
  if (result.count > limit)
    fail(429, "Too many attempts. Please try again later.");
}
async function published(env, workId) {
  const resolvedId = resolveWorkId(workId);
  const work = await env.DB.prepare(
    "SELECT * FROM works WHERE id=? AND status='published'",
  )
    .bind(resolvedId)
    .first();
  if (!work) fail(404, "This work is not available.");
  return work;
}

async function recordAndGetVisits(request, env) {
  const now = Date.now();
  const bucket = Math.floor(now / 3600000); // 1-hour resolution
  const isRead = request.method === "GET";
  try {
    if (isRead) {
      await env.DB.batch([
        env.DB.prepare(
          "INSERT INTO visit_counts (id,count,updated_at) VALUES ('total',20001,?) ON CONFLICT(id) DO UPDATE SET count=count+1,updated_at=?",
        ).bind(now, now),
        env.DB.prepare(
          "INSERT INTO daily_visits (bucket,count,expires_at) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1",
        ).bind(String(bucket), now + 25 * 3600000),
        env.DB.prepare("DELETE FROM daily_visits WHERE expires_at<?").bind(now),
      ]);
    }
    const [totalRow, dailyRows] = await Promise.all([
      env.DB.prepare("SELECT count FROM visit_counts WHERE id='total'").first(),
      env.DB.prepare("SELECT SUM(count) as last_24h FROM daily_visits WHERE expires_at>?").bind(now).first(),
    ]);
    const total = Math.max(20000, Number(totalRow?.count) || 20000);
    const last24h = Math.max(1, Number(dailyRows?.last_24h) || 1);
    return { total, last_24h: last24h };
  } catch (err) {
    console.error("[recordAndGetVisits error]:", err.message || err);
    return { total: 20000, last_24h: 1 };
  }
}

function publicWork(work) {
  const { object_key, builtin_path, review_note, ...safe } = work;
  const sponsorAmount = Number(work.sponsor_amount_cents) || 0;
  const plays = Number(work.plays) || 0;
  const likes = Number(work.likes) || 0;
  const contentBytes = Number(work.content_bytes) || 0;
  return enrichWorkWithCatalogMeta({
    ...safe,
    likes,
    plays,
    content_bytes: contentBytes,
    sponsor_amount_cents: sponsorAmount,
    sponsored: sponsorAmount > 0,
    original:
      Boolean(builtin_path) ||
      (!work.author_id && work.credit === "OneHTML Lab"),
  });
}

function injectDownloadProvenanceComment(html, work, siteOrigin = "https://onehtmlapp.com") {
  const origin = siteOrigin || "https://onehtmlapp.com";
  const license = work.license || "MIT / Open Web";
  const comment = `<!-- Hosted on OneHTML: ${origin}/work/${work.id} | License: ${license} -->`;
  const source = String(html ?? "");
  const doctypeMatch = source.match(/^\s*<!doctype[^>]*>/i);
  if (doctypeMatch) {
    const idx = doctypeMatch[0].length;
    return `${source.slice(0, idx)}\n${comment}${source.slice(idx)}`;
  }
  return `<!DOCTYPE html>\n${comment}\n${source}`;
}

async function submissionLimits(request, env, user) {
  const admin = user.role === "admin";
  await throttle(
    request,
    env,
    "submit-user-hour",
    admin ? 500 : 20,
    3600000,
    user.id,
  );
  await throttle(
    request,
    env,
    "submit-user-day",
    admin ? 5000 : 200,
    DAY,
    user.id,
  );
  await throttle(request, env, "submit-ip-hour", admin ? 1000 : 100, 3600000);
  await throttle(request, env, "submit-ip-day", admin ? 10000 : 500, DAY);
}
async function findWork(env, workId) {
  const resolvedId = resolveWorkId(workId);
  const work = await env.DB.prepare("SELECT * FROM works WHERE id=?")
    .bind(resolvedId)
    .first();
  if (!work) fail(404, "Work not found.");
  return work;
}
async function selectedVersion(env, work, versionId) {
  const version = await env.DB.prepare(
    "SELECT * FROM work_versions WHERE id=? AND work_id=?",
  )
    .bind(versionId || work.current_version_id, work.id)
    .first();
  if (!version) fail(404, "Version not found.");
  return version;
}
async function submitHtml(request, env, user, data, existing) {
  await submissionLimits(request, env, user);
  const error = validateHtml(data.html);
  if (error) fail(400, error);
  const metadata = versionMetadata(data, existing || {});
  const digest = await hash(data.html);
  const duplicate = await env.DB.prepare(
    "SELECT id FROM work_versions WHERE created_by=? AND sha256=? AND created_at>=? LIMIT 1",
  )
    .bind(user.id, digest, Date.now() - DAY)
    .first();
  if (duplicate)
    fail(409, "You have already submitted this HTML in the last 24 hours.");
  if (
    existing &&
    (await env.DB.prepare(
      "SELECT id FROM work_versions WHERE work_id=? AND sha256=?",
    )
      .bind(existing.id, digest)
      .first())
  )
    fail(409, "This version is already in the archive.");
  const title = existing?.title || clean(data.title, 80);
  const description = existing?.description || clean(data.description, 600);
  if (
    title.length < 2 ||
    description.length < 10 ||
    (!existing && !["game", "visual", "tool"].includes(data.category))
  )
    fail(400, "Please complete the title, description, and category.");
  const workId = existing?.id || (await allocateWorkId(env, title));
  const publishNow = Boolean(existing && user.role === "admin" && data.publish_now === true);
  if (publishNow && !env.SANDBOX_ORIGIN)
    fail(503, "Configure the isolated preview origin before publishing.");
  const versionId = id();
  const key = `versions/${workId}/${versionId}.html`;
  const size = new TextEncoder().encode(data.html).byteLength;
  const now = Date.now();
  const claim = await env.DB.prepare(
    `INSERT INTO submission_dedup (user_id,sha256,version_id,created_at) VALUES (?,?,?,?)
    ON CONFLICT(user_id,sha256) DO UPDATE SET version_id=excluded.version_id,created_at=excluded.created_at
    WHERE submission_dedup.created_at<=? OR (submission_dedup.created_at<=? AND NOT EXISTS(SELECT 1 FROM work_versions WHERE id=submission_dedup.version_id))
    RETURNING version_id`,
  )
    .bind(user.id, digest, versionId, now, now - DAY, now - 300000)
    .first();
  if (!claim)
    fail(409, "You have already submitted this HTML in the last 24 hours.");
  const statements = [];
  if (!existing)
    statements.push(
      env.DB.prepare(
        `INSERT INTO works (id,title,description,category,author_id,credit,source_url,license,object_key,created_at,current_version_id,sha256,content_bytes)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      ).bind(
        workId,
        title,
        description,
        data.category,
        user.id,
        clean(data.credit, 80) || user.display_name,
        metadata.source_url,
        metadata.license,
        key,
        now,
        versionId,
        digest,
        size,
      ),
    );
  statements.push(
    insertVersion(env.DB, {
      id: versionId,
      workId,
      digest,
      size,
      key,
      metadata,
      userId: user.id,
      baseVersionId: existing?.current_version_id || null,
      now,
    }),
  );
  if (publishNow) {
    statements.push(
      env.DB.prepare(
        "UPDATE work_versions SET status='published',reviewed_at=? WHERE id=?",
      ).bind(now, versionId),
      env.DB.prepare(
        "UPDATE work_versions SET status='archived' WHERE work_id=? AND id<>? AND status='published'",
      ).bind(workId, versionId),
      env.DB.prepare(
        "UPDATE works SET status='published',current_version_id=?,sha256=?,content_bytes=?,object_key=?,builtin_path=NULL,source_url=?,license=?,reviewed_at=? WHERE id=?",
      ).bind(
        versionId,
        digest,
        size,
        key,
        metadata.source_url,
        metadata.license,
        now,
        workId,
      ),
    );
  }
  try {
    await putStoredHtml(key, data.html, env);
    await env.DB.batch(statements);
  } catch (error) {
    await deleteStoredHtml(key, env);
    await env.DB.prepare(
      "DELETE FROM submission_dedup WHERE user_id=? AND sha256=? AND version_id=?",
    )
      .bind(user.id, digest, versionId)
      .run();
    if (/UNIQUE constraint failed: work_versions.work_id/i.test(error.message))
      fail(409, "This version is already in the archive.");
    throw error;
  }
  if (typeof env.CAPTURE_COVER === "function") {
    try {
      env.CAPTURE_COVER({ workId, html: data.html, force: Boolean(existing && publishNow) });
    } catch {}
  }
  return json({ id: workId, version_id: versionId, status: publishNow ? "published" : "pending" }, 201);
}
async function playLink(request, env, work, version, audience, extraData = {}) {
  if (!env.SANDBOX_ORIGIN)
    fail(503, "The isolated player is not configured yet.");
  const raw = request.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)onehtml_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  const issued = await issuePlayTicket(env.PLAY_TOKEN_SECRET, {
    work,
    version,
    audience,
    siteOrigin: new URL(request.url).origin,
    sessionHash: audience === "review" && raw ? await hash(raw) : undefined,
  });
  return json({
    play_url: `${env.SANDBOX_ORIGIN}/play/${issued.ticket}`,
    expires_at: issued.expires_at,
    ...extraData,
  });
}

async function createSessionCookie(request, env, userId) {
  const token = id().replaceAll("-", "") + id().replaceAll("-", "");
  await env.DB.batch([
    env.DB.prepare("DELETE FROM sessions WHERE expires_at<?").bind(Date.now()),
    env.DB.prepare("DELETE FROM rate_limits WHERE expires_at<?").bind(
      Date.now(),
    ),
    env.DB.prepare(
      "INSERT INTO sessions (token_hash,user_id,expires_at) VALUES (?,?,?)",
    ).bind(await hash(token), userId, Date.now() + 30 * DAY),
  ]);
  return `onehtml_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${new URL(request.url).protocol === "https:" ? "; Secure" : ""}`;
}

async function auth(request, env, action) {
  await throttle(request, env, "auth", 25, 15 * 60000);
  const data = await body(request, 5000);
  const handle =
    typeof data.handle === "string" ? data.handle.trim().toLowerCase() : "";
  const password = data.password;
  if (
    !/^[a-z0-9_]{3,24}$/.test(handle) ||
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  )
    fail(
      400,
      "Use a 3–24 character username and a password of 12–128 characters.",
    );
  let user;
  if (action === "register") {
    if (
      await env.DB.prepare("SELECT id FROM users WHERE handle=?")
        .bind(handle)
        .first()
    )
      fail(409, "This username is already taken.");
    const salt = id();
    const userId = id();
    try {
      await env.DB.prepare(
        "INSERT INTO users (id,handle,display_name,password_hash,password_salt,created_at) VALUES (?,?,?,?,?,?)",
      )
        .bind(
          userId,
          handle,
          clean(data.display_name, 40) || handle,
          await passwordHash(password, salt),
          salt,
          Date.now(),
        )
        .run();
    } catch (error) {
      if (/unique/i.test(error.message))
        fail(409, "This username is already taken.");
      throw error;
    }
    user = await env.DB.prepare("SELECT * FROM users WHERE id=?")
      .bind(userId)
      .first();
  } else {
    user = await env.DB.prepare("SELECT * FROM users WHERE handle=?")
      .bind(handle)
      .first();
    const candidate = await passwordHash(
      password,
      user?.password_salt || "onehtml-invalid-account",
    );
    if (
      !user ||
      user.id === GUEST_SPONSOR_USER_ID ||
      !user.password_hash ||
      user.password_hash.startsWith("!") ||
      !constantEqual(candidate, user.password_hash)
    )
      fail(401, "Username or password is incorrect.");
  }
  const cookie = await createSessionCookie(request, env, user.id);
  return json(
    {
      user: {
        id: user.id,
        handle: user.handle,
        display_name: user.display_name,
        role: user.role,
      },
    },
    200,
    {
      "Set-Cookie": cookie,
    },
  );
}

async function ensureGuestSponsorUser(env) {
  await env.DB.prepare(
    "INSERT OR IGNORE INTO users (id, handle, display_name, password_hash, password_salt, role, created_at) VALUES (?, ?, ?, ?, ?, 'member', ?)",
  )
    .bind(
      GUEST_SPONSOR_USER_ID,
      "guest_launch_lead",
      "Launch Guest",
      "!disabled-account!",
      "!disabled-salt!",
      Date.now(),
    )
    .run();
  return GUEST_SPONSOR_USER_ID;
}

async function totalLikesForWork(env, workId) {
  const row = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM votes WHERE work_id=?) + COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'guest_like:' || ?), 0) AS count`,
  )
    .bind(workId, workId)
    .first();
  return Number(row?.count) || 0;
}

async function api(request, env, url) {
  if (!["GET", "POST", "PATCH", "DELETE"].includes(request.method))
    fail(405, "Method not allowed.");
  if (request.method !== "GET" && request.headers.get("origin") !== url.origin)
    fail(403, "This request must come from the website.");
  const path = url.pathname;
  if (path === "/api/me" && request.method === "GET")
    return json({
      user: await currentUser(request, env),
      auth: { google: Boolean(googleConfig(env)) },
    });
  if (path === "/api/auth/google/start" && request.method === "POST") {
    await throttle(request, env, "google-start", 25, 15 * 60000);
    const started = await startGoogleLogin(request, env);
    return json({ authorization_url: started.authorizationUrl }, 200, {
      "Set-Cookie": started.cookie,
    });
  }
  if (path === "/api/auth/google/callback" && request.method === "GET") {
    const config = googleConfig(env);
    if (!config) fail(503, "Google sign-in is not configured yet.");
    const headers = new Headers({
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    });
    headers.append("Set-Cookie", googleCookie(request));
    let target = `${config.origin}/?auth_error=invalid`;
    try {
      await throttle(request, env, "google-callback", 60, 15 * 60000);
      const user = await finishGoogleLogin(request, env);
      headers.append(
        "Set-Cookie",
        await createSessionCookie(request, env, user.id),
      );
      target = `${config.origin}/?auth=google`;
    } catch (error) {
      console.error("[Google callback caught error]:", error.message || error, "authCode:", error.authCode, error.stack);
      const code = ["invalid", "expired", "cancelled", "unavailable"].includes(
        error.authCode,
      )
        ? error.authCode
        : "unavailable";
      target = `${config.origin}/?auth_error=${code}`;
    }
    headers.set("Location", target);
    return new Response(null, { status: 303, headers });
  }
  if (/^\/api\/auth\/(register|login)$/.test(path) && request.method === "POST")
    return auth(request, env, path.split("/").pop());
  if (path === "/api/auth/logout" && request.method === "POST") {
    const token = request.headers
      .get("cookie")
      ?.match(/onehtml_session=([a-f0-9]{64})/)?.[1];
    if (token)
      await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?")
        .bind(await hash(token))
        .run();
    return json({ ok: true }, 200, {
      "Set-Cookie":
        "onehtml_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0",
    });
  }
  if (path === "/api/works" && request.method === "GET") {
    const user = await currentUser(request, env);
    const rows = await env.DB.prepare(
      `SELECT w.*,
      ((SELECT COUNT(*) FROM votes v WHERE v.work_id=w.id) + COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'guest_like:' || w.id), 0)) AS likes,
      (SELECT COUNT(*) FROM comments c WHERE c.work_id=w.id AND c.status='visible') AS comment_count,
      COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'play:' || w.id), 0) AS plays,
      COALESCE(NULLIF(w.content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=w.current_version_id), 0) AS content_bytes,
      EXISTS(SELECT 1 FROM votes v WHERE v.work_id=w.id AND v.user_id=?) AS liked,
      EXISTS(SELECT 1 FROM favorites f WHERE f.work_id=w.id AND f.user_id=?) AS saved,
      COALESCE((SELECT MAX(s.amount_cents) FROM sponsor_requests s WHERE s.work_id=w.id AND s.status='contacted'), 0) AS sponsor_amount_cents
      FROM works w WHERE w.status='published' ORDER BY sponsor_amount_cents DESC, likes DESC, w.created_at ASC LIMIT 200`,
    )
      .bind(user?.id || "", user?.id || "")
      .all();
    const visits = await recordAndGetVisits(request, env);
    return json({
      works: rows.results.map((work) => publicWork(work)),
      sandbox_ready: Boolean(env.SANDBOX_ORIGIN),
      sandbox_origin: env.SANDBOX_ORIGIN || null,
      visits,
    });
  }
  const singleWorkMatch = path.match(/^\/api\/works\/([a-z0-9-]+)$/);
  if (singleWorkMatch && request.method === "GET") {
    const user = await currentUser(request, env);
    const resolvedWorkId = resolveWorkId(singleWorkMatch[1]);
    const work = await env.DB.prepare(
      `SELECT w.*,
      ((SELECT COUNT(*) FROM votes v WHERE v.work_id=w.id) + COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'guest_like:' || w.id), 0)) AS likes,
      (SELECT COUNT(*) FROM comments c WHERE c.work_id=w.id AND c.status='visible') AS comment_count,
      COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'play:' || w.id), 0) AS plays,
      COALESCE(NULLIF(w.content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=w.current_version_id), 0) AS content_bytes,
      EXISTS(SELECT 1 FROM votes v WHERE v.work_id=w.id AND v.user_id=?) AS liked,
      EXISTS(SELECT 1 FROM favorites f WHERE f.work_id=w.id AND f.user_id=?) AS saved,
      COALESCE((SELECT MAX(s.amount_cents) FROM sponsor_requests s WHERE s.work_id=w.id AND s.status='contacted'), 0) AS sponsor_amount_cents
      FROM works w WHERE w.id=? AND w.status='published'`,
    )
      .bind(user?.id || "", user?.id || "", resolvedWorkId)
      .first();
    if (!work) fail(404, "This work is not available.");
    return json({ work: publicWork(work) });
  }
  if (singleWorkMatch && request.method === "PATCH") {
    const user = await member(request, env);
    const work = await findWork(env, singleWorkMatch[1]);
    const privileged = Boolean(user.id === work.author_id || user.role === "admin");
    if (!privileged)
      fail(403, "Only the creator or an administrator can update this work.");
    const data = await body(request, 10000);
    const nextTitle = data.title !== undefined ? clean(data.title, 80) : work.title;
    const nextDescription = data.description !== undefined ? clean(data.description, 600) : work.description;
    const nextCategory = data.category !== undefined ? clean(data.category, 20) : work.category;
    const nextCredit = data.credit !== undefined ? (clean(data.credit, 80) || work.credit || user.display_name) : work.credit;
    const metadata = versionMetadata(
      {
        source_url: data.source_url !== undefined ? data.source_url : work.source_url,
        license: data.license !== undefined ? data.license : work.license,
      },
      work,
    );
    if (
      nextTitle.length < 2 ||
      nextDescription.length < 10 ||
      !["game", "visual", "tool"].includes(nextCategory)
    ) {
      fail(400, "Please complete the title, description, and category.");
    }
    await env.DB.prepare(
      "UPDATE works SET title=?,description=?,category=?,credit=?,source_url=?,license=? WHERE id=?",
    )
      .bind(
        nextTitle,
        nextDescription,
        nextCategory,
        nextCredit,
        metadata.source_url,
        metadata.license,
        work.id,
      )
      .run();
    return json({
      ok: true,
      work: {
        id: work.id,
        title: nextTitle,
        description: nextDescription,
        category: nextCategory,
        credit: nextCredit,
        source_url: metadata.source_url,
        license: metadata.license,
      },
    });
  }
  const downloadMatch = path.match(/^\/api\/works\/([a-z0-9-]+)\/download$/);
  if (downloadMatch && request.method === "GET") {
    let work = await published(env, downloadMatch[1]);
    work = await ensureArchive(work, env);
    const version = await selectedVersion(env, work);
    const rawHtml = await readVersionHtml(version, env);
    if ((await hash(rawHtml)) !== version.sha256)
      fail(409, "The stored file no longer matches its archived version.");
    const siteOrigin = env.SITE_ORIGIN || url.origin || "https://onehtmlapp.com";
    const enrichedHtml = injectDownloadProvenanceComment(
      rawHtml,
      { ...work, license: version.license || work.license },
      siteOrigin,
    );
    return new Response(enrichedHtml, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `attachment; filename="${work.id}.html"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  if (path === "/api/submissions" && request.method === "GET") {
    const user = await member(request, env);
    const results = await env.DB.batch([
      env.DB.prepare(
        `SELECT id,title,title_zh,description,description_zh,category,credit,cover,status,review_note,created_at,reviewed_at,
          (SELECT COUNT(*) FROM work_versions v WHERE v.work_id=works.id AND v.status='pending') AS pending_versions
          FROM works WHERE author_id=? ORDER BY created_at DESC LIMIT 100`,
      ).bind(user.id),
      env.DB.prepare(
        `SELECT s.id,s.work_id,w.title AS work_title,w.title_zh AS work_title_zh,w.status AS work_status,s.email,s.amount_cents,s.note,s.status,s.created_at
          FROM sponsor_requests s JOIN works w ON w.id=s.work_id
          WHERE s.user_id=? ORDER BY s.created_at DESC LIMIT 100`,
      ).bind(user.id),
    ]);
    return json({ works: results[0].results, sponsors: results[1].results });
  }
  if ((path === "/api/submissions" || path === "/api/works") && request.method === "POST") {
    const user = await member(request, env);
    const data = await body(request);
    return submitHtml(request, env, user, data);
  }
  const versionsPath = path.match(
    /^\/api\/works\/([a-z0-9-]+)\/versions(?:\/([a-z0-9-]+)\/source)?$/,
  );
  if (versionsPath) {
    let work = await findWork(env, versionsPath[1]);
    const user = await currentUser(request, env);
    const privileged = Boolean(
      user && (user.id === work.author_id || user.role === "admin"),
    );
    if (!privileged && work.status !== "published")
      fail(404, "Work not found.");
    if (request.method === "POST" && !versionsPath[2]) {
      if (!user) fail(401, "Please sign in to continue.");
      if (!privileged)
        fail(
          403,
          "Only the creator or an administrator can submit a new version.",
        );
      work = await ensureArchive(work, env);
      return submitHtml(request, env, user, await body(request), work);
    }
    if (request.method !== "GET") fail(405, "Method not allowed.");
    work = await ensureArchive(work, env);
    if (versionsPath[2]) {
      const version = await selectedVersion(env, work, versionsPath[2]);
      if (!privileged && !["published", "archived"].includes(version.status))
        fail(404, "Version not found.");
      const html = await readVersionHtml(version, env);
      if ((await hash(html)) !== version.sha256)
        fail(409, "The stored file no longer matches its archived version.");
      return json({
        html,
        filename: version.original_filename,
        sha256: version.sha256,
      });
    }
    const rows = await env.DB.prepare(
      `SELECT id,sha256,content_bytes,original_filename,source_url,source_revision,source_note,license,variant,adaptation_note,base_version_id,created_at,status,review_note
      FROM work_versions WHERE work_id=? ${privileged ? "" : "AND status IN ('published','archived')"} ORDER BY created_at DESC,id DESC`,
    )
      .bind(work.id)
      .all();
    return json({
      work_id: work.id,
      author_id: work.author_id || null,
      title: work.title,
      description: work.description,
      category: work.category,
      credit: work.credit,
      source_url: work.source_url || "",
      license: work.license || "",
      status: work.status,
      current_version_id: work.current_version_id,
      can_submit: privileged,
      versions: rows.results.map((version) => {
        const { review_note, ...safe } = version;
        return privileged ? version : safe;
      }),
    });
  }
  const publicPlay = path.match(/^\/api\/works\/([a-z0-9-]+)\/play$/);
  if (publicPlay && request.method === "POST") {
    await throttle(request, env, "play-ticket", 120, 60000);
    const work = await ensureArchive(await published(env, publicPlay[1]), env);
    const now = Date.now();
    const skipCount = url.searchParams.get("count") === "0";
    let plays = 0;
    try {
      if (skipCount) {
        const playRow = await env.DB.prepare(
          "SELECT count FROM visit_counts WHERE id=?",
        )
          .bind(`play:${work.id}`)
          .first();
        plays = Number(playRow?.count) || 0;
      } else {
        const playRow = await env.DB.prepare(
          "INSERT INTO visit_counts (id, count, updated_at) VALUES (?, 1, ?) ON CONFLICT(id) DO UPDATE SET count = count + 1, updated_at = ? RETURNING count",
        )
          .bind(`play:${work.id}`, now, now)
          .first();
        plays = Number(playRow?.count) || 1;
      }
    } catch {
      plays = skipCount ? 0 : 1;
    }
    return playLink(
      request,
      env,
      work,
      await selectedVersion(env, work),
      "public",
      { plays },
    );
  }
  const action = path.match(
    /^\/api\/works\/([a-z0-9-]+)\/(like|save|comments|report)$/,
  );
  if (action) {
    const [, rawWorkId, operation] = action;
    const work = await published(env, rawWorkId);
    const workId = work.id;
    if (operation === "comments" && request.method === "GET") {
      const rows = await env.DB.prepare(
        `SELECT c.id,c.body,c.created_at,u.display_name,u.handle,c.user_id FROM comments c JOIN users u ON u.id=c.user_id WHERE c.work_id=? AND c.status='visible' ORDER BY c.created_at DESC LIMIT 100`,
      )
        .bind(workId)
        .all();
      return json({ comments: rows.results });
    }
    if (request.method !== "POST") fail(405, "Method not allowed.");
    if (operation === "like") {
      const data = await body(request, 1000);
      if (typeof data.active !== "boolean")
        fail(400, "An explicit active state is required.");
      const user = await currentUser(request, env);
      if (user) {
        await throttle(request, env, "interaction", 200, 60000, user.id);
        if (data.active)
          await env.DB.prepare(
            "INSERT OR IGNORE INTO votes (user_id,work_id,created_at) VALUES (?,?,?)",
          )
            .bind(user.id, workId, Date.now())
            .run();
        else
          await env.DB.prepare(
            "DELETE FROM votes WHERE user_id=? AND work_id=?",
          )
            .bind(user.id, workId)
            .run();
      } else {
        const clientIp =
          request.headers.get("CF-Connecting-IP") ||
          request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
          "local";
        await throttle(
          request,
          env,
          `guest-like:${workId}`,
          6,
          DAY,
          `${clientIp}:${workId}`,
        );
        const now = Date.now();
        const guestLikeKey = `guest_like:${workId}`;
        if (data.active) {
          await env.DB.prepare(
            "INSERT INTO visit_counts (id, count, updated_at) VALUES (?, 1, ?) ON CONFLICT(id) DO UPDATE SET count = count + 1, updated_at = ?",
          )
            .bind(guestLikeKey, now, now)
            .run();
        } else {
          await env.DB.prepare(
            "INSERT INTO visit_counts (id, count, updated_at) VALUES (?, 0, ?) ON CONFLICT(id) DO UPDATE SET count = MAX(0, count - 1), updated_at = ?",
          )
            .bind(guestLikeKey, now, now)
            .run();
        }
      }
      const likes = await totalLikesForWork(env, workId);
      return json({ active: data.active, likes, guest: !user });
    }
    const user = await member(request, env);
    if (operation === "save") {
      const data = await body(request, 1000);
      if (typeof data.active !== "boolean")
        fail(400, "An explicit active state is required.");
      await throttle(request, env, "interaction", 200, 60000, user.id);
      if (data.active)
        await env.DB.prepare(
          "INSERT OR IGNORE INTO favorites (user_id,work_id,created_at) VALUES (?,?,?)",
        )
          .bind(user.id, workId, Date.now())
          .run();
      else
        await env.DB.prepare(
          "DELETE FROM favorites WHERE user_id=? AND work_id=?",
        )
          .bind(user.id, workId)
          .run();
      const likes = await totalLikesForWork(env, workId);
      return json({ active: data.active, likes });
    }
    if (operation === "comments") {
      await throttle(request, env, "comment", 30, 3600000, user.id);
      const data = await body(request, 10000);
      const text = clean(data.body, 2000);
      if (!text) fail(400, "Write a comment first.");
      const commentId = id();
      await env.DB.prepare(
        "INSERT INTO comments (id,user_id,work_id,body,created_at) VALUES (?,?,?,?,?)",
      )
        .bind(commentId, user.id, workId, text, Date.now())
        .run();
      return json({ id: commentId }, 201);
    }
    if (operation === "report") {
      await throttle(request, env, "report", 10, DAY, user.id);
      const data = await body(request, 5000);
      const reason = clean(data.reason, 1000);
      if (reason.length < 5) fail(400, "Please describe the issue.");
      await env.DB.prepare(
        "INSERT INTO reports (id,user_id,work_id,reason,created_at) VALUES (?,?,?,?,?)",
      )
        .bind(id(), user.id, workId, reason, Date.now())
        .run();
      return json({ ok: true }, 201);
    }
  }
  const commentPath = path.match(/^\/api\/comments\/([a-z0-9-]+)$/);
  if (commentPath && request.method === "DELETE") {
    const user = await member(request, env);
    const comment = await env.DB.prepare(
      "SELECT user_id FROM comments WHERE id=?",
    )
      .bind(commentPath[1])
      .first();
    if (!comment || (comment.user_id !== user.id && user.role !== "admin"))
      fail(404, "Comment not found.");
    await env.DB.prepare("UPDATE comments SET status='hidden' WHERE id=?")
      .bind(commentPath[1])
      .run();
    return json({ ok: true });
  }
  if (path === "/api/sponsors" && request.method === "POST") {
    const user = await currentUser(request, env);
    await throttle(request, env, "sponsor", 5, DAY, user?.id || "");
    const data = await body(request, 5000);
    const mode = data.mode === "pro" ? "pro" : "sponsor";
    const requestedWorkId = clean(data.work_id, 80);
    let work;
    if (requestedWorkId) {
      work = await published(env, requestedWorkId);
    } else if (!user || mode === "pro") {
      work = await env.DB.prepare(
        "SELECT * FROM works WHERE status='published' ORDER BY created_at ASC LIMIT 1",
      ).first();
      if (!work) fail(404, "This work is not available.");
    } else {
      fail(404, "This work is not available.");
    }
    const email = clean(data.email, 254);
    const amount = mode === "pro" && data.amount_cents === undefined ? 500 : data.amount_cents;
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !Number.isInteger(amount) ||
      amount < 500 ||
      amount > 1000000
    )
      fail(400, "Enter a valid contact email and an offer of at least $5.");
    if (user && mode !== "pro" && work.author_id !== user.id && user.role !== "admin")
      fail(403, "You can request promotion for your own published work.");
    let note = clean(data.note, 960);
    if (mode === "pro") {
      note = note.startsWith("[PRO-RESERVE]")
        ? note
        : `[PRO-RESERVE] ${note || "Pro early-bird reservation"}`.slice(0, 1000);
    } else if (!user) {
      note = note.startsWith("[GUEST-CLAIM]")
        ? note
        : `[GUEST-CLAIM] ${note || "Launch spotlight claim"}`.slice(0, 1000);
    }
    const actorUserId = user ? user.id : await ensureGuestSponsorUser(env);
    await env.DB.prepare(
      "INSERT INTO sponsor_requests (id,user_id,work_id,email,amount_cents,note,created_at) VALUES (?,?,?,?,?,?,?)",
    )
      .bind(
        id(),
        actorUserId,
        work.id,
        email,
        amount,
        note,
        Date.now(),
      )
      .run();
    return json({ ok: true, payment_collected: false, mode }, 201);
  }
  if (path.startsWith("/api/admin/")) {
    await member(request, env, true);
    if (path === "/api/admin/queue" && request.method === "GET") {
      const results = await env.DB.batch([
        env.DB.prepare(
          `SELECT w.id,w.title,w.description,w.credit,COALESCE(v.license,w.license) AS license,COALESCE(v.source_url,w.source_url) AS source_url,w.status,w.review_note,w.created_at,
            v.id AS review_version_id,v.status AS review_status,v.sha256,v.source_revision,v.variant,v.adaptation_note,
            v.review_note AS version_review_note
            FROM works w LEFT JOIN work_versions v ON v.work_id=w.id AND (v.status='pending' OR (v.id=w.current_version_id AND NOT EXISTS(SELECT 1 FROM work_versions p WHERE p.work_id=w.id AND p.status='pending')))
            ORDER BY CASE WHEN v.status='pending' OR w.status='pending' THEN 0 WHEN w.status='published' THEN 1 ELSE 2 END,w.created_at DESC LIMIT 200`,
        ),
        env.DB.prepare(
          `SELECT r.*,w.title FROM reports r JOIN works w ON w.id=r.work_id WHERE r.status='open' ORDER BY r.created_at DESC LIMIT 100`,
        ),
        env.DB.prepare(
          `SELECT s.*,w.title FROM sponsor_requests s JOIN works w ON w.id=s.work_id ORDER BY s.created_at DESC LIMIT 100`,
        ),
      ]);
      return json({
        works: results[0].results,
        reports: results[1].results,
        sponsors: results[2].results,
      });
    }
    const review = path.match(/^\/api\/admin\/works\/([a-z0-9-]+)$/);
    if (review && request.method === "POST") {
      const data = await body(request, 3000);
      if (!["published", "rejected"].includes(data.status))
        fail(400, "Choose an approval status.");
      const work = await ensureArchive(await findWork(env, review[1]), env);
      const version = await selectedVersion(
        env,
        work,
        clean(data.version_id, 90),
      );
      if (data.status === "published" && !env.SANDBOX_ORIGIN)
        fail(503, "Configure the isolated preview origin before publishing.");
      const html = await readVersionHtml(version, env);
      if (data.status === "published" && (await hash(html)) !== version.sha256)
        fail(409, "The stored file no longer matches its archived version.");
      const now = Date.now(),
        note = clean(data.note, 500);
      const statements = [
        env.DB.prepare(
          "UPDATE work_versions SET status=?,review_note=?,reviewed_at=? WHERE id=?",
        ).bind(data.status, note, now, version.id),
      ];
      if (data.status === "published") {
        statements.push(
          env.DB.prepare(
            "UPDATE work_versions SET status='archived' WHERE work_id=? AND id<>? AND status='published'",
          ).bind(work.id, version.id),
        );
        statements.push(
          env.DB.prepare(
            "UPDATE works SET status='published',current_version_id=?,sha256=?,content_bytes=?,object_key=?,builtin_path=?,source_url=?,license=?,review_note=?,reviewed_at=? WHERE id=?",
          ).bind(
            version.id,
            version.sha256,
            version.content_bytes,
            version.object_key || null,
            version.builtin_path || null,
            version.source_url,
            version.license,
            note,
            now,
            work.id,
          ),
        );
      } else if (work.current_version_id === version.id) {
        statements.push(
          env.DB.prepare(
            "UPDATE works SET status='rejected',review_note=?,reviewed_at=? WHERE id=?",
          ).bind(note, now, work.id),
        );
      }
      await env.DB.batch(statements);
      if (data.status === "published" && typeof env.CAPTURE_COVER === "function") {
        const needsCover = !work.cover || work.cover === "custom";
        if (needsCover) {
          try {
            env.CAPTURE_COVER({ workId: work.id, html, force: false });
          } catch {}
        }
      }
      return json({ ok: true });
    }
    const preview = path.match(/^\/api\/admin\/preview\/([a-z0-9-]+)$/);
    if (preview && request.method === "GET") {
      if (url.searchParams.has("render"))
        fail(403, "Use the isolated player for previews.");
      const work = await ensureArchive(await findWork(env, preview[1]), env);
      const version = await selectedVersion(
        env,
        work,
        url.searchParams.get("version"),
      );
      const html = await readVersionHtml(version, env);
      if ((await hash(html)) !== version.sha256)
        fail(409, "The stored file no longer matches its archived version.");
      return json({ html, version_id: version.id, sha256: version.sha256 });
    }
    const reviewPlay = path.match(/^\/api\/admin\/works\/([a-z0-9-]+)\/play$/);
    if (reviewPlay && request.method === "POST") {
      const data = await body(request, 1000);
      const work = await ensureArchive(await findWork(env, reviewPlay[1]), env);
      return playLink(
        request,
        env,
        work,
        await selectedVersion(env, work, clean(data.version_id, 90)),
        "review",
      );
    }
    const requestAction = path.match(
      /^\/api\/admin\/(reports|sponsors)\/([a-z0-9-]+)$/,
    );
    if (requestAction && request.method === "POST") {
      const data = await body(request, 1000);
      const table =
        requestAction[1] === "reports" ? "reports" : "sponsor_requests";
      const allowed =
        table === "reports" ? ["resolved"] : ["contacted", "declined"];
      if (!allowed.includes(data.status)) fail(400, "Invalid status.");
      if (table === "sponsor_requests" && data.status === "contacted") {
        const existingSponsor = await env.DB.prepare(
          "SELECT id, note FROM sponsor_requests WHERE id=?",
        )
          .bind(requestAction[2])
          .first();
        if (existingSponsor?.note?.startsWith("[PRO-RESERVE]")) {
          fail(400, "Pro early-bird reservations cannot be activated as work spotlights.");
        }
      }
      await env.DB.prepare(`UPDATE ${table} SET status=? WHERE id=?`)
        .bind(data.status, requestAction[2])
        .run();
      return json({ ok: true });
    }
  }
  fail(404, "Endpoint not found.");
}

function xmlEscape(str) {
  return String(str ?? "").replace(/[<>&"']/g, (char) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "\"": "&quot;",
    "'": "&apos;",
  })[char]);
}

function htmlEscape(str) {
  return String(str ?? "").replace(/[<>&"']/g, (char) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "\"": "&quot;",
    "'": "&#39;",
  })[char]);
}

function resolveCoverUrl(work, siteOrigin) {
  if (!work.cover || work.cover === "custom") {
    return `${siteOrigin}/covers/default-og.png`;
  }
  let cover = String(work.cover).trim();
  if (cover.startsWith("http://") || cover.startsWith("https://")) {
    return cover;
  }
  cover = cover.replace(/^\/+/, "");
  if (cover.startsWith("covers/")) {
    cover = cover.slice("covers/".length);
  }
  if (!/\.[a-zA-Z0-9]+$/.test(cover)) {
    cover = `${cover}.png`;
  }
  return `${siteOrigin}/covers/${cover}`;
}

function resolveCardThumbUrl(work, siteOrigin) {
  if (!work.cover || work.cover === "custom") {
    return `${siteOrigin}/cover/${work.id}.svg`;
  }
  return resolveCoverUrl(work, siteOrigin);
}

const CATEGORY_ROUTE_MAP = {
  "/games": "game",
  "/experiments": "visual",
  "/tools": "tool",
};

const CATEGORY_ALIAS_REDIRECTS = {
  "/category/game": "/games",
  "/category/games": "/games",
  "/category/visual": "/experiments",
  "/category/visuals": "/experiments",
  "/category/experiment": "/experiments",
  "/category/experiments": "/experiments",
  "/category/tool": "/tools",
  "/category/tools": "/tools",
  "/category/utility": "/tools",
  "/category/utilities": "/tools",
};

const TAG_ALIAS_REDIRECTS = {
  "/tag/webgl": "/experiments",
  "/tag/shader": "/experiments",
  "/tag/shaders": "/experiments",
  "/tag/threejs": "/experiments",
  "/tag/3d": "/experiments",
  "/tag/ai": "/topics/ai-artifacts",
  "/tag/claude": "/topics/ai-artifacts",
  "/tag/claude-artifacts": "/topics/ai-artifacts",
  "/tag/artifacts": "/topics/ai-artifacts",
  "/tag/ai-artifacts": "/topics/ai-artifacts",
  "/tag/openai": "/topics/ai-artifacts",
  "/tag/openai-showcase": "/topics/ai-artifacts",
  "/tag/gpt": "/topics/ai-artifacts",
  "/tag/llm": "/topics/ai-artifacts",
  "/tag/retro": "/games",
  "/tag/arcade": "/games",
  "/tag/fps": "/games",
  "/tag/games": "/games",
  "/tag/html5-games": "/games",
  "/tag/webgames": "/games",
  "/tag/js13k": "/topics/13kb-demoscene",
  "/tag/13kb": "/topics/13kb-demoscene",
  "/tag/demoscene": "/topics/13kb-demoscene",
  "/tag/tools": "/topics/dev-productivity",
  "/tag/devtools": "/topics/dev-productivity",
  "/tag/developer-tools": "/topics/dev-productivity",
  "/tag/dev-productivity": "/topics/dev-productivity",
  "/tag/productivity": "/topics/dev-productivity",
  "/tag/utilities": "/topics/dev-productivity",
  "/tag/physics": "/topics/physics-simulation",
  "/tag/particle": "/topics/physics-simulation",
  "/tag/particles": "/topics/physics-simulation",
  "/tag/simulation": "/topics/physics-simulation",
  "/tag/audio": "/topics/webaudio-synth",
  "/tag/webaudio": "/topics/webaudio-synth",
  "/tag/webaudio-synth": "/topics/webaudio-synth",
  "/tag/synth": "/topics/webaudio-synth",
  "/tag/chiptune": "/topics/webaudio-synth",
  "/tag/sound": "/topics/webaudio-synth",
  "/tag/music": "/topics/webaudio-synth",
};

const CATEGORY_SEO_CONFIG = {
  game: {
    path: "/games",
    label: "Games",
    title: "Single-File HTML5 Games & AI Browser Arcade — OneHTML",
    description:
      "Play instant single-file HTML5 games, retro WebGL 3D FPS, and AI arcade classics in your browser. Zero installs inside an isolated sandbox.",
    heading: "Single-File HTML5 Games & Browser Arcade",
  },
  visual: {
    path: "/experiments",
    label: "Experiments",
    title: "Interactive HTML5 Experiments, WebGL & 3D Physics — OneHTML",
    description:
      "Explore interactive WebGL fluid simulations, Three.js 3D dioramas, falling-sand physics toys, and generative AI visual experiments in single-file HTML.",
    heading: "Interactive Visual Experiments & Simulations",
  },
  tool: {
    path: "/tools",
    label: "Little tools",
    title: "Offline Single-File HTML5 Web Tools & Dev Utilities — OneHTML",
    description:
      "Use lightweight single-file HTML5 web tools, Markdown mindmaps, JSON/Regex labs, and CSS studios in an offline zero-trust browser sandbox.",
    heading: "Single-File HTML5 Web Tools & Developer Utilities",
  },
};

function categoryPath(category) {
  return CATEGORY_SEO_CONFIG[category]?.path || "/";
}

function categoryDisplayLabel(category) {
  return CATEGORY_SEO_CONFIG[category]?.label || category || "app";
}

function inferWorkControls(work) {
  if (work.controls) return work.controls;
  const text = `${work.title || ""} ${work.description || ""} ${work.description_zh || ""}`.toLowerCase();
  if (/wasd|fps|shooter|quake/.test(text)) {
    return "WASD / Arrows + Mouse";
  }
  if (/touch|tap|drag|swipe|paint|draw/.test(text)) {
    return "Mouse / Touch / Drag";
  }
  if (work.category === "game") {
    return "Keyboard & Mouse / Touch";
  }
  if (work.category === "tool") {
    return "Keyboard & Mouse / Clipboard";
  }
  return "Interactive Mouse & Touch";
}

function inferWorkControlsZh(work) {
  if (work.controls_zh) return work.controls_zh;
  const text = `${work.title || ""} ${work.description || ""} ${work.description_zh || ""}`.toLowerCase();
  if (/wasd|fps|shooter|quake/.test(text)) {
    return "WASD / 方向键 + 鼠标操作";
  }
  if (/touch|tap|drag|swipe|paint|draw/.test(text)) {
    return "鼠标拖拽 / 触屏点击滑动";
  }
  if (work.category === "game") {
    return "键盘、鼠标 / 移动端触屏";
  }
  if (work.category === "tool") {
    return "键盘输入、鼠标交互 / 剪贴板复制";
  }
  return "鼠标与触屏实时交互";
}

function inferWorkHighlights(work, details) {
  if (Array.isArray(details?.highlights) && details.highlights.length) {
    return details.highlights;
  }
  if (Array.isArray(work?.highlights) && work.highlights.length) {
    return work.highlights;
  }
  const catText =
    work.category === "game"
      ? "Self-contained 60fps HTML5 game loop with responsive controls"
      : work.category === "visual"
        ? "Real-time procedural visual rendering & interactive canvas simulation"
        : "Zero-dependency local web utility with instant client-side processing";
  return [
    catText,
    "100% single-file HTML5 architecture with zero external dependencies",
    "Runs offline inside OneHTML's isolated zero-trust dual-domain sandbox",
  ];
}

function inferWorkHighlightsZh(work, details) {
  if (Array.isArray(details?.highlights_zh) && details.highlights_zh.length) {
    return details.highlights_zh;
  }
  if (Array.isArray(work?.highlights_zh) && work.highlights_zh.length) {
    return work.highlights_zh;
  }
  const catText =
    work.category === "game"
      ? "自包含 60FPS HTML5 游戏主循环与低延迟操作反馈"
      : work.category === "visual"
        ? "实时程序化视觉渲染与高帧率画布物理交互模拟"
        : "零外部依赖的纯前端生产力工具，数据 100% 本地处理";
  return [
    catText,
    "100% 单文件 HTML5 架构，无需构建工具与第三方脚本库",
    "运行于 OneHTML 双域零信任隔离沙箱，兼顾安全与离线可用",
  ];
}

function inferWorkSentencesZh(work, details) {
  if (Array.isArray(details?.sentences_zh) && details.sentences_zh.length) {
    return details.sentences_zh;
  }
  const titleZh = work.title_zh || work.title;
  const descZh = (work.description_zh || work.description || "").trim().replace(/[。.]$/, "");
  const catZh =
    work.category === "game"
      ? "单文件 HTML5 网页游戏"
      : work.category === "visual"
        ? "交互式 HTML5 视觉与物理实验"
        : "零依赖单文件 HTML5 实用工具";
  return [
    `《${titleZh}》是由 ${work.credit || "独立创作者"} 打造的${catZh}。`,
    descZh ? `${descZh}。` : "所有渲染逻辑、样式与交互脚本均封装在单一便携的 HTML 文件中。",
    "作品完全在浏览器本地客户端运行，无需安装客户端、无需后端服务器且无任何外部依赖。",
    "依托 OneHTML 的双域零信任隔离沙箱与严格 CSP 策略，您可以安全、流畅地在线试玩、调试或下载单文件源码。",
  ];
}

function formatContentBytesKb(bytes) {
  const num = Number(bytes) || 0;
  if (num <= 0) return "Single-file HTML";
  return `${(num / 1024).toFixed(1)} KB`;
}

function renderSsrWorkCard(work, siteOrigin) {
  const coverUrl = resolveCardThumbUrl(work, siteOrigin);
  const catLabel = categoryDisplayLabel(work.category);
  const sizeLabel = formatContentBytesKb(work.content_bytes);
  const playsCount = Number(work.plays) || 0;
  const likesCount = Number(work.likes) || 0;
  const commentCount = Number(work.comment_count) || 0;
  const isSponsored = (Number(work.sponsor_amount_cents) || 0) > 0;
  const credit = work.credit || "OneHTML Creator";
  const initial = credit.trim()[0]?.toUpperCase() || "✳";

  return `<article class="work-card${isSponsored ? " is-sponsored" : ""}" data-ssr-work="${htmlEscape(work.id)}">
            <a class="cover-button" href="/work/${htmlEscape(work.id)}" data-work="${htmlEscape(work.id)}" aria-label="Open ${htmlEscape(work.title)}">
              <div class="work-art"><img src="${htmlEscape(coverUrl)}" alt="${htmlEscape(work.title)}" loading="lazy" decoding="async"></div>
              <span class="cover-tag">${htmlEscape(catLabel)}</span>
              ${isSponsored ? `<span class="cover-sponsored">✳ Sponsored</span>` : ""}
            </a>
            <div class="card-content">
              <div class="card-title-row">
                <a class="card-title" href="/work/${htmlEscape(work.id)}" data-work="${htmlEscape(work.id)}">${htmlEscape(work.title)}</a>
                <button class="bookmark" data-save="${htmlEscape(work.id)}" aria-label="Save ${htmlEscape(work.title)}" aria-pressed="false"></button>
              </div>
              <p class="card-description">${htmlEscape(work.description || "")}</p>
              <div class="card-footer">
                <button type="button" class="author author-filter-btn" data-author="${htmlEscape(credit)}" title="Filter by creator">
                  <span class="avatar">${htmlEscape(initial)}</span>
                  <span>${htmlEscape(credit)}</span>
                </button>
                <div class="card-interactions">
                  <span class="mini-button kb-pill" title="File size">${htmlEscape(sizeLabel)}</span>
                  <span class="mini-button plays-pill" title="Plays">▶ <span data-work-plays="${htmlEscape(work.id)}">${playsCount}</span></span>
                  <button class="mini-button" data-like="${htmlEscape(work.id)}" aria-label="Like ${htmlEscape(work.title)}" aria-pressed="false">♥ <span>${likesCount}</span></button>
                  <a class="mini-button" href="/work/${htmlEscape(work.id)}" data-work="${htmlEscape(work.id)}" aria-label="Comments ${htmlEscape(work.title)}">💬 <span>${commentCount}</span></a>
                </div>
              </div>
            </div>
          </article>`;
}

function renderFreshStripHtml(works, siteOrigin) {
  const list = Array.isArray(works) ? works : [];
  const weekAgo = Date.now() - 7 * 86400000;
  const newest = [...list].sort((a, b) => (Number(b.created_at) || 0) - (Number(a.created_at) || 0));
  const thisWeek = newest.filter((work) => (Number(work.created_at) || 0) >= weekAgo);
  const fresh = (thisWeek.length ? thisWeek : newest).slice(0, 8);
  if (!fresh.length) return `<div class="fresh-works-strip" id="fresh-works-strip" hidden></div>`;
  const heading = thisWeek.length ? "New this week" : "Latest arrivals";
  const note = thisWeek.length
    ? "These stay off the main order. The list below is unchanged."
    : "Nothing new in the last 7 days. These are the latest files on record.";
  const cards = fresh
    .map((work) => {
      const thumb = resolveCardThumbUrl(work, siteOrigin);
      return `<a class="fresh-card" href="${siteOrigin}/work/${htmlEscape(work.id)}"><span class="fresh-card-art"><img src="${htmlEscape(thumb)}" alt="" loading="lazy" decoding="async"></span><span class="fresh-card-copy"><strong>${htmlEscape(work.title || work.id)}</strong><small>${htmlEscape(work.credit || "")}</small></span></a>`;
    })
    .join("");
  return `<div class="fresh-works-strip" id="fresh-works-strip"><div class="fresh-works-head"><div><h2>${heading}</h2><p>${note}</p></div><a href="${siteOrigin}/feed.xml">RSS</a></div><div class="fresh-works-list">${cards}</div></div>`;
}

function injectSsrWorksIntoGrid(html, works, siteOrigin) {
  if (!Array.isArray(works) || !works.length) return html;
  const cardsHtml = works.map((w) => renderSsrWorkCard(w, siteOrigin)).join("\n          ");
  return html.replace(
    /<div class="loading-state">[^<]*<\/div>/i,
    cardsHtml,
  );
}

async function renderWorkDetail(work, env, siteOrigin) {
  const baseAsset = await env.ASSETS.fetch(new Request(`${siteOrigin}/index.html`));
  const baseHtml = await baseAsset.text();

  const likesCount = Number(work.likes) || 0;
  const commentCount = Number(work.comment_count) || 0;
  const playsCount = Number(work.plays) || 0;
  const contentBytes = Number(work.content_bytes) || 0;
  const sponsorAmountCents = Number(work.sponsor_amount_cents) || 0;
  const isSponsored = sponsorAmountCents > 0;
  const fileSizeLabel = formatContentBytesKb(contentBytes);
  const licenseLabel = work.license || "MIT / Open Web";

  const rawDetails = getWorkEnrichedDetails(work) || {};
  const sentences = Array.isArray(rawDetails.sentences) && rawDetails.sentences.length
    ? rawDetails.sentences
    : [work.description || `${work.title} is a single-file HTML5 creation hosted on OneHTML.`];
  const sentencesZh = inferWorkSentencesZh(work, rawDetails);
  const highlights = inferWorkHighlights(work, rawDetails);
  const highlightsZh = inferWorkHighlightsZh(work, rawDetails);
  const controlsLabel = rawDetails.controls || inferWorkControls(work);
  const controlsZhLabel = rawDetails.controls_zh || inferWorkControlsZh(work);
  const tags = Array.isArray(rawDetails.tags) && rawDetails.tags.length
    ? rawDetails.tags
    : ["#HTML5", "#SingleFileHTML"];
  const metaDescription = rawDetails.metaDescription || sentences.slice(0, 2).join(" ");
  const officialUrl = rawDetails.officialUrl || "";

  const indexable = isWorkIndexable(work);
  const titleText = rawDetails.seoTitle || `${work.title} — OneHTML`;
  const workUrl = `${siteOrigin}/work/${work.id}`;
  const coverUrl = resolveCoverUrl(work, siteOrigin);

  const schema = {
    "@context": "https://schema.org",
    "@type": work.category === "game" ? "VideoGame" : "WebApplication",
    "name": work.title,
    "description": metaDescription,
    "url": workUrl,
    ...(officialUrl ? { "sameAs": officialUrl } : {}),
    "image": coverUrl,
    "keywords": tags.join(", "),
    "applicationCategory": work.category === "game" ? "GameApplication" : "BrowserApplication",
    "operatingSystem": "Any",
    "fileSize": contentBytes > 0 ? `${(contentBytes / 1024).toFixed(1)} KB` : "Single-File HTML",
    "license": licenseLabel,
    "featureList": highlights,
    "interactionStatistic": [
      {
        "@type": "InteractionCounter",
        "interactionType": "https://schema.org/PlayAction",
        "userInteractionCount": playsCount,
      },
      {
        "@type": "InteractionCounter",
        "interactionType": "https://schema.org/LikeAction",
        "userInteractionCount": likesCount,
      },
      {
        "@type": "InteractionCounter",
        "interactionType": "https://schema.org/CommentAction",
        "userInteractionCount": commentCount,
      },
    ],
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD",
    },
    "author": {
      "@type": "Person",
      "name": work.credit || "OneHTML Creator",
    },
  };

  const seoTags = [
    ...(indexable
      ? [`<link rel="canonical" href="${htmlEscape(workUrl)}" />`]
      : [`<meta name="robots" content="noindex, nofollow" />`]),
    `<meta name="description" content="${htmlEscape(metaDescription)}" />`,
    `<link rel="alternate" type="application/rss+xml" title="OneHTML RSS Feed" href="${htmlEscape(siteOrigin)}/feed.xml" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${htmlEscape(titleText)}" />`,
    `<meta property="og:description" content="${htmlEscape(metaDescription)}" />`,
    `<meta property="og:url" content="${htmlEscape(workUrl)}" />`,
    `<meta property="og:image" content="${htmlEscape(coverUrl)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${htmlEscape(titleText)}" />`,
    `<meta name="twitter:description" content="${htmlEscape(metaDescription)}" />`,
    `<meta name="twitter:image" content="${htmlEscape(coverUrl)}" />`,
    `<script type="application/ld+json">${JSON.stringify(schema)}</script>`,
  ].join("\n    ");

  let modified = baseHtml
    .replace(/<title>[^<]*<\/title>/i, `<title>${htmlEscape(titleText)}</title>`)
    .replace(/<meta\s+name=['"]description['"][^>]*\/?>/i, "")
    .replace(/<link\s+rel=['"]alternate['"][^>]*type=['"]application\/rss\+xml['"][^>]*\/?>/i, "");

  modified = modified.replace("<head>", `<head>\n    ${seoTags}`);

  const [otherWorksRes, commentsRes] = await Promise.all([
    env.DB.prepare(
      `SELECT w.id, w.title, w.title_zh, w.description, w.description_zh, w.category, w.credit, w.cover,
      ((SELECT COUNT(*) FROM votes v WHERE v.work_id=w.id) + COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'guest_like:' || w.id), 0)) AS likes,
      COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'play:' || w.id), 0) AS plays,
      COALESCE(NULLIF(w.content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=w.current_version_id), 0) AS content_bytes,
      w.created_at
      FROM works w WHERE w.status='published' AND w.id != ?
      ORDER BY CASE WHEN w.category = ? THEN 0 ELSE 1 END, w.created_at DESC LIMIT 60`,
    )
      .bind(work.id, work.category)
      .all(),
    env.DB.prepare(
      `SELECT c.id, c.body, c.created_at, u.display_name, u.handle, c.user_id FROM comments c JOIN users u ON u.id=c.user_id WHERE c.work_id=? AND c.status='visible' ORDER BY c.created_at DESC LIMIT 20`,
    )
      .bind(work.id)
      .all(),
  ]);

  const candidateWorks = otherWorksRes.results || [];
  const catalogMeta = getCatalogWorkMeta(work.id);
  const curatedRelatedIds = Array.isArray(catalogMeta.related_ids) ? catalogMeta.related_ids : [];
  const candidateMap = new Map(candidateWorks.map((w) => [w.id, w]));
  const pickedRelated = [];
  const pickedSet = new Set();
  for (const relId of curatedRelatedIds) {
    if (pickedRelated.length >= 3) break;
    const match = candidateMap.get(relId);
    if (match && !pickedSet.has(match.id)) {
      pickedRelated.push(match);
      pickedSet.add(match.id);
    }
  }
  for (const item of candidateWorks) {
    if (pickedRelated.length >= 6) break;
    if (!pickedSet.has(item.id)) {
      pickedRelated.push(item);
      pickedSet.add(item.id);
    }
  }
  const otherWorks = pickedRelated;
  const initialComments = commentsRes.results || [];

  const relatedCards = otherWorks
    .map((w) => {
      const wCover = resolveCardThumbUrl(w, siteOrigin);
      const wPlays = Number(w.plays) || 0;
      const wLikes = Number(w.likes) || 0;
      const wSize = formatContentBytesKb(w.content_bytes);
      return `<a class="related-work-card" href="${siteOrigin}/work/${htmlEscape(w.id)}" data-work="${htmlEscape(w.id)}">
          <div class="related-work-art"><img src="${htmlEscape(wCover)}" alt="${htmlEscape(w.title)}" loading="lazy" decoding="async"></div>
          <div class="related-work-body">
            <span class="related-work-category">${htmlEscape(categoryDisplayLabel(w.category))} · ${htmlEscape(wSize)}</span>
            <h4 class="related-work-title">${htmlEscape(w.title)}</h4>
            <p class="related-work-desc">${htmlEscape(w.description || "")}</p>
            <span class="related-work-credit">${htmlEscape(w.credit || "OneHTML Creator")} · ▶ ${wPlays} plays · ♥ ${wLikes} likes</span>
          </div>
        </a>`;
    })
    .join("\n        ");

  const commentsHtml = initialComments.length
    ? initialComments
        .map((c) => {
          const initial = (c.display_name || "U")[0].toUpperCase();
          return `<article class="comment-item"><div class="comment-author"><span class="avatar">${htmlEscape(initial)}</span>${htmlEscape(c.display_name)}</div><p>${htmlEscape(c.body)}</p></article>`;
        })
        .join("\n              ")
    : `<p class="no-comments">Be the first to leave a little thought.</p>`;

  const catPath = categoryPath(work.category);
  const catLabel = categoryDisplayLabel(work.category);

  const showcaseHtml = `
    <section class="work-showcase container" id="work-showcase" data-work-id="${htmlEscape(work.id)}">
      <div class="work-showcase-header">
        <nav class="work-breadcrumb" aria-label="Breadcrumb">
          <a href="${siteOrigin}/">← All Creations</a> / <a href="${siteOrigin}${catPath}">${htmlEscape(catLabel)}</a>
        </nav>
        <div class="work-title-row">
          <h1 class="work-title">${htmlEscape(work.title)}</h1>
          ${isSponsored ? `<span class="cover-sponsored showcase-sponsored">✳ Sponsored Spotlight</span>` : ""}
        </div>
        <div class="work-byline">
          <span>Created by <strong>${htmlEscape(work.credit || "OneHTML Creator")}</strong></span>
          <span>· License: <strong>${htmlEscape(licenseLabel)}</strong></span>
          ${contentBytes > 0 ? `<span>· Size: <strong>${htmlEscape(fileSizeLabel)}</strong></span>` : ""}
          <span>· ▶ <strong data-showcase-plays="${htmlEscape(work.id)}">${playsCount}</strong> plays</span>
          <span>· ♥ <strong data-showcase-likes="${htmlEscape(work.id)}">${likesCount}</strong> likes</span>
          <span>· 💬 <strong data-showcase-comments="${htmlEscape(work.id)}">${commentCount}</strong> comments</span>
          ${officialUrl ? `<span>· <a href="${htmlEscape(officialUrl)}" target="_blank" rel="noopener">Official Website ↗</a></span>` : ""}
          ${work.source_url ? `<span>· <a href="${htmlEscape(work.source_url)}" target="_blank" rel="noopener noreferrer">Source Code ↗</a></span>` : ""}
        </div>
      </div>

      <div class="player-stage" id="showcase-player-stage" data-work-id="${htmlEscape(work.id)}">
        <div class="work-art"><img src="${htmlEscape(coverUrl)}" alt="${htmlEscape(work.title)}" loading="lazy" decoding="async"></div>
        <div class="launch-overlay">
          <button class="button button-primary" data-launch="${htmlEscape(work.id)}">
            <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
            <span>Play ${htmlEscape(work.title)}</span>
          </button>
          <a class="button button-outline" href="${siteOrigin}/preview?work=${htmlEscape(work.id)}" data-open-preview="${htmlEscape(work.id)}">Open in Preview</a>
          <small>Auto-launching isolated sandbox…</small>
        </div>
      </div>

      <div class="player-actions showcase-player-actions" id="showcase-player-actions">
        <button class="button button-outline" data-action="showcase-fullscreen" data-target-work="${htmlEscape(work.id)}">Fullscreen</button>
        <button class="button button-outline" type="button" data-action="prev-work" title="Previous creation (←)">← <span>Prev</span></button>
        <button class="button button-outline" type="button" data-action="next-work" title="Next creation (→)"><span>Next</span> →</button>
        <button class="button button-outline" data-like="${htmlEscape(work.id)}" aria-label="Like ${htmlEscape(work.title)}">♥ <span>${likesCount}</span></button>
        <button class="button button-outline" data-save="${htmlEscape(work.id)}"><span>Save</span></button>
        <button class="button button-outline" type="button" data-action="showcase-reload-player" data-target-work="${htmlEscape(work.id)}" title="Reload sandbox">↻ <span>Reload</span></button>
        <a class="button button-outline" href="${siteOrigin}/preview?work=${htmlEscape(work.id)}" data-open-preview="${htmlEscape(work.id)}">Open in Preview</a>
        ${officialUrl ? `<a class="button button-primary" href="${htmlEscape(officialUrl)}" target="_blank" rel="noopener">Visit Official Website ↗</a>` : ""}
        <a class="button button-outline" href="/api/works/${htmlEscape(work.id)}/download" download="${htmlEscape(work.id)}.html" data-download-work="${htmlEscape(work.id)}">⬇ Download .html</a>
        <button class="button button-outline" type="button" data-copy-prompt="${htmlEscape(work.id)}">✨ Copy AI Prompt</button>
        <button class="button button-outline" data-action="share" data-share-work="${htmlEscape(work.id)}">Share &amp; Embed</button>
        <button class="button button-outline" id="showcase-stop-player" data-action="showcase-stop-player" hidden>End play</button>
        <button class="button button-soft" data-sponsor-work="${htmlEscape(work.id)}">✳ Request a spotlight (no charge)</button>
        <span id="showcase-player-status" class="player-status" role="status"></span>
      </div>

      <article class="work-static-details"
        data-sentences-en="${htmlEscape(JSON.stringify(sentences))}"
        data-sentences-zh="${htmlEscape(JSON.stringify(sentencesZh))}"
        data-highlights-en="${htmlEscape(JSON.stringify(highlights))}"
        data-highlights-zh="${htmlEscape(JSON.stringify(highlightsZh))}"
        data-controls-en="${htmlEscape(controlsLabel)}"
        data-controls-zh="${htmlEscape(controlsZhLabel)}">
        <div class="work-details-main">
          <h2 id="showcase-about-heading">About ${htmlEscape(work.title)}</h2>
          <div class="work-description-full" id="showcase-description-full">
            ${sentences.map((s) => `<p>${htmlEscape(s)}</p>`).join("\n            ")}
          </div>
          ${sentencesZh.length ? `<div class="work-description-full work-description-zh" id="showcase-description-zh">
            ${sentencesZh.map((s) => `<p>${htmlEscape(s)}</p>`).join("\n            ")}
          </div>` : ""}
          <div class="work-highlights-section" id="showcase-highlights-section">
            <h3 id="showcase-highlights-heading">Key Highlights</h3>
            <ul class="work-highlights-list" id="showcase-highlights-list">
              ${highlights.map((h) => `<li>${htmlEscape(h)}</li>`).join("\n              ")}
            </ul>
            ${highlightsZh.length ? `<ul class="work-highlights-list work-highlights-zh" id="showcase-highlights-zh">
              ${highlightsZh.map((h) => `<li>${htmlEscape(h)}</li>`).join("\n              ")}
            </ul>` : ""}
          </div>
          <div class="work-tech-section">
            <h3>Technical Tags</h3>
            <div class="work-tech-tags">
              ${Array.from(new Set([...tags, ...(catalogMeta.tags_en || [])])).map((t) => `<a class="tech-tag" href="${siteOrigin}/?q=${encodeURIComponent(t.replace(/^#/, ""))}">${htmlEscape(t)}</a>`).join("\n              ")}
            </div>
          </div>
          <div class="work-comments-section" id="showcase-comments-section">
            <div class="detail-label" id="showcase-comments-heading">A little conversation</div>
            <div id="showcase-comment-form-host">
              <p class="modal-copy"><button class="text-button" data-action="login">Sign in to join the conversation →</button></p>
            </div>
            <div id="showcase-comments">${commentsHtml}</div>
          </div>
        </div>
        <aside class="detail-meta">
          <dl>
            <div>
              <dt>Created by</dt>
              <dd>${htmlEscape(work.credit || "OneHTML Creator")}</dd>
            </div>
            <div>
              <dt>Category</dt>
              <dd>${htmlEscape(work.category || "game")}</dd>
            </div>
            <div>
              <dt>File Size</dt>
              <dd>${htmlEscape(fileSizeLabel)}</dd>
            </div>
            <div>
              <dt>Controls</dt>
              <dd id="showcase-controls-value">${htmlEscape(controlsLabel)}${controlsZhLabel && controlsZhLabel !== controlsLabel ? ` / ${htmlEscape(controlsZhLabel)}` : ""}</dd>
            </div>
            <div>
              <dt>Community Proof</dt>
              <dd>▶ <strong data-showcase-plays="${htmlEscape(work.id)}">${playsCount}</strong> plays · <strong data-showcase-likes="${htmlEscape(work.id)}">${likesCount}</strong> likes · <strong data-showcase-comments="${htmlEscape(work.id)}">${commentCount}</strong> comments</dd>
            </div>
            <div>
              <dt>License</dt>
              <dd>${htmlEscape(licenseLabel)}</dd>
            </div>
            ${officialUrl ? `<div>
              <dt>Official Website</dt>
              <dd><a href="${htmlEscape(officialUrl)}" target="_blank" rel="noopener">${htmlEscape(officialUrl)} ↗</a></dd>
            </div>` : ""}
            <div>
              <dt>Source</dt>
              <dd>${work.source_url ? `<a href="${htmlEscape(work.source_url)}" target="_blank" rel="noopener noreferrer">Visit original source ↗</a>` : "Submitted to OneHTML"}</dd>
            </div>
            <div>
              <dt>Format</dt>
              <dd>Single-File HTML · Browser Native</dd>
            </div>
            <div>
              <dt>Runtime Sandbox</dt>
              <dd>Isolated domain · noindex, nofollow</dd>
            </div>
          </dl>
          <div class="detail-promote-box">
            <button class="button button-outline form-full" data-sponsor-work="${htmlEscape(work.id)}">✳ Request a 7-day spotlight · 申请置顶（不收款）</button>
          </div>
        </aside>
      </article>
      ${otherWorks.length ? `
      <section class="related-works-section" aria-label="Related Creations">
        <div class="related-works-header">
          <h3>Related Creations</h3>
          <a class="related-works-more" href="${siteOrigin}${catPath}">Explore all ${htmlEscape(catLabel)} →</a>
        </div>
        <div class="related-works-grid">
        ${relatedCards}
        </div>
      </section>` : ""}
    </section>`;

  modified = modified.replace('<section class="hero container" id="hero"></section>', showcaseHtml);

  const headers = new Headers(baseAsset.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set(
    "Content-Security-Policy",
    mainCsp +
      (env.SANDBOX_ORIGIN
        ? `; frame-src 'self' ${env.SANDBOX_ORIGIN}`
        : "; frame-src 'self'"),
  );
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Cache-Control", "public, max-age=60, s-maxage=300");
  if (!indexable) {
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return new Response(modified, { status: 200, headers });
}


async function renderHome(env, siteOrigin) {
  const baseAsset = await env.ASSETS.fetch(new Request(`${siteOrigin}/index.html`));
  const baseHtml = await baseAsset.text();

  const works = (
    await env.DB.prepare(
      `SELECT w.id, w.title, w.title_zh, w.description, w.description_zh, w.category, w.credit, w.cover, w.created_at,
      ((SELECT COUNT(*) FROM votes v WHERE v.work_id=w.id) + COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'guest_like:' || w.id), 0)) AS likes,
      (SELECT COUNT(*) FROM comments c WHERE c.work_id=w.id AND c.status='visible') AS comment_count,
      COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'play:' || w.id), 0) AS plays,
      COALESCE(NULLIF(w.content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=w.current_version_id), 0) AS content_bytes,
      COALESCE((SELECT MAX(s.amount_cents) FROM sponsor_requests s WHERE s.work_id=w.id AND s.status='contacted'), 0) AS sponsor_amount_cents
      FROM works w WHERE w.status='published'
      ORDER BY sponsor_amount_cents DESC, likes DESC, w.created_at ASC`,
    ).all()
  ).results || [];

  const titleText = "OneHTML - Run, Host & Share Single-File HTML5 & AI Web Apps Online";
  const descText = "Run, host & share single-file HTML5 & AI web apps online. Play lightweight games, web tools, and creative experiments in a zero-trust sandbox.";
  const homeUrl = `${siteOrigin}/`;
  const defaultOgImage = `${siteOrigin}/covers/default-og.png`;

  const schema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "OneHTML",
    "url": homeUrl,
    "description": descText,
    "hasPart": works.map((w) => ({
      "@type": w.category === "game" ? "VideoGame" : "WebApplication",
      "name": w.title,
      "url": `${siteOrigin}/work/${w.id}`,
    })),
  };

  const seoTags = [
    `<meta name="description" content="${htmlEscape(descText)}" />`,
    `<link rel="canonical" href="${htmlEscape(homeUrl)}" />`,
    `<link rel="alternate" type="application/rss+xml" title="OneHTML RSS Feed" href="${htmlEscape(siteOrigin)}/feed.xml" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${htmlEscape(titleText)}" />`,
    `<meta property="og:description" content="${htmlEscape(descText)}" />`,
    `<meta property="og:url" content="${htmlEscape(homeUrl)}" />`,
    `<meta property="og:image" content="${htmlEscape(defaultOgImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${htmlEscape(titleText)}" />`,
    `<meta name="twitter:description" content="${htmlEscape(descText)}" />`,
    `<meta name="twitter:image" content="${htmlEscape(defaultOgImage)}" />`,
    `<script type="application/ld+json">${JSON.stringify(schema)}</script>`,
  ].join("\n    ");

  let modified = baseHtml
    .replace(/<title>[^<]*<\/title>/i, `<title>${htmlEscape(titleText)}</title>`)
    .replace(/<meta\s+name=['"]description['"][^>]*\/?>/i, "")
    .replace(/<link\s+rel=['"]alternate['"][^>]*type=['"]application\/rss\+xml['"][^>]*\/?>/i, "");

  const sortedHomeWorks = [...works].sort((a, b) => {
    const sDiff = (Number(b.sponsor_amount_cents) || 0) - (Number(a.sponsor_amount_cents) || 0);
    if (sDiff !== 0) return sDiff;
    const lDiff = (Number(b.likes) || 0) - (Number(a.likes) || 0);
    if (lDiff !== 0) return lDiff;
    const rDiff = (getCatalogWorkMeta(a.id).featured_rank ?? 999) - (getCatalogWorkMeta(b.id).featured_rank ?? 999);
    if (rDiff !== 0) return rDiff;
    return 0;
  });
  const heroFeatured = sortedHomeWorks.find((w) => w.id === "saltline") || sortedHomeWorks[0];
  const heroCoverUrl = heroFeatured ? resolveCardThumbUrl(heroFeatured, siteOrigin) : `${siteOrigin}/covers/default-og.png`;
  const homeHeroHtml = `<section class="hero container" id="hero"><div class="hero-copy"><span class="eyebrow"><span class="eyebrow-dot"></span>Small files. Big possibilities. · Zero-Trust Sandbox</span><h1>Run, host &amp; share <em>single-file HTML5</em> &amp; AI web apps.</h1><p class="hero-description">Drop a finished .html file here. It opens in the sandbox. The shelf below keeps the works already collected.</p><div class="hero-cta"><a class="button button-primary" href="${siteOrigin}/preview">Run HTML / AI Code Online →</a><a class="button button-outline" href="${siteOrigin}/claude-artifacts-viewer">Claude Artifacts Hosting</a></div><div class="hero-drop" id="hero-drop"><strong>Drop a .html file here</strong><span>One file, up to 2 MB. Nothing is published until you submit it.</span></div><div class="hero-small"><span>No installs. Just play.</span><span>Dual-domain CSP isolation.</span></div></div><div class="hero-feature">${heroFeatured ? `<a class="featured" href="${siteOrigin}/work/${htmlEscape(heroFeatured.id)}" data-work="${htmlEscape(heroFeatured.id)}"><div class="featured-art"><div class="work-art"><img src="${htmlEscape(heroCoverUrl)}" alt="${htmlEscape(heroFeatured.title)}" loading="eager" decoding="async" /></div></div><div class="featured-caption"><div><strong>${heroFeatured.id === "saltline" ? "A whole harbor. In 1.4 MB." : htmlEscape(heroFeatured.title)}</strong><small>${htmlEscape(heroFeatured.credit || "OneHTML Lab")}</small></div><span class="round-play">▶</span></div></a>` : ""}</div></section>`;

  const homeGuideCards = GUIDE_LIST.map(
    (g) => `<a class="seo-guide-card" href="${siteOrigin}${g.path}"><span class="seo-guide-eyebrow">${htmlEscape(g.eyebrow)}</span><h3>${htmlEscape(g.heading)}</h3><p>${htmlEscape(g.description)}</p><span class="seo-guide-cta">Read guide &amp; try live →</span></a>`,
  ).join("\n        ");

  const homeSeoOverview = `<section class="home-seo-overview container" id="home-seo-overview" aria-label="Single-file HTML5 hosting and offline developer workflows">
      <div class="seo-overview-head">
        <h2>Host Claude Artifacts, Run HTML Online &amp; Explore Offline Tools</h2>
        <p>OneHTML is a dual-domain zero-trust sandbox and permanent showcase for single-file HTML5 games, AI-generated web apps, and zero-upload developer utilities.</p>
      </div>
      <div class="seo-guide-grid">
        ${homeGuideCards}
      </div>
    </section>`;

  modified = modified.replace("<head>", `<head>\n    ${seoTags}`);
  modified = modified.replace('<section class="hero container" id="hero"></section>', homeHeroHtml);
  modified = modified.replace('<section class="holiday-banner container" id="holiday-card-banner" hidden></section>', renderHomepageHolidayBanner(siteOrigin));
  modified = modified.replace("</main>", `  ${homeSeoOverview}\n    </main>`);
  modified = modified.replace(
    '<div class="fresh-works-strip" id="fresh-works-strip" hidden></div>',
    renderFreshStripHtml(works, siteOrigin),
  );
  modified = injectSsrWorksIntoGrid(modified, sortedHomeWorks, siteOrigin);

  const headers = new Headers(baseAsset.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set(
    "Content-Security-Policy",
    mainCsp +
      (env.SANDBOX_ORIGIN
        ? `; frame-src 'self' ${env.SANDBOX_ORIGIN}`
        : "; frame-src 'self'"),
  );
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Cache-Control", "public, max-age=60, s-maxage=300");

  return new Response(modified, { status: 200, headers });
}

async function renderCategoryLanding(category, env, siteOrigin) {
  const config = CATEGORY_SEO_CONFIG[category];
  const baseAsset = await env.ASSETS.fetch(new Request(`${siteOrigin}/index.html`));
  const baseHtml = await baseAsset.text();

  const works = (
    await env.DB.prepare(
      `SELECT w.id, w.title, w.title_zh, w.description, w.description_zh, w.category, w.credit, w.cover,
      ((SELECT COUNT(*) FROM votes v WHERE v.work_id=w.id) + COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'guest_like:' || w.id), 0)) AS likes,
      (SELECT COUNT(*) FROM comments c WHERE c.work_id=w.id AND c.status='visible') AS comment_count,
      COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'play:' || w.id), 0) AS plays,
      COALESCE(NULLIF(w.content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=w.current_version_id), 0) AS content_bytes,
      COALESCE((SELECT MAX(s.amount_cents) FROM sponsor_requests s WHERE s.work_id=w.id AND s.status='contacted'), 0) AS sponsor_amount_cents
      FROM works w WHERE w.status='published' AND w.category=?
      ORDER BY sponsor_amount_cents DESC, likes DESC, w.created_at ASC`,
    )
      .bind(category)
      .all()
  ).results || [];

  const pageUrl = `${siteOrigin}${config.path}`;
  const defaultOgImage = `${siteOrigin}/covers/default-og.png`;

  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": config.title,
    "url": pageUrl,
    "description": config.description,
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": works.length,
      "itemListElement": works.map((w, idx) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "name": w.title,
        "url": `${siteOrigin}/work/${w.id}`,
      })),
    },
  };

  const seoTags = [
    `<meta name="description" content="${htmlEscape(config.description)}" />`,
    `<link rel="canonical" href="${htmlEscape(pageUrl)}" />`,
    `<link rel="alternate" type="application/rss+xml" title="OneHTML RSS Feed" href="${htmlEscape(siteOrigin)}/feed.xml" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${htmlEscape(config.title)}" />`,
    `<meta property="og:description" content="${htmlEscape(config.description)}" />`,
    `<meta property="og:url" content="${htmlEscape(pageUrl)}" />`,
    `<meta property="og:image" content="${htmlEscape(defaultOgImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${htmlEscape(config.title)}" />`,
    `<meta name="twitter:description" content="${htmlEscape(config.description)}" />`,
    `<meta name="twitter:image" content="${htmlEscape(defaultOgImage)}" />`,
    `<script type="application/ld+json">${JSON.stringify(schema)}</script>`,
  ].join("\n    ");

  let modified = baseHtml
    .replace(/<title>[^<]*<\/title>/i, `<title>${htmlEscape(config.title)}</title>`)
    .replace(/<meta\s+name=['"]description['"][^>]*\/?>/i, "")
    .replace(/<link\s+rel=['"]alternate['"][^>]*type=['"]application\/rss\+xml['"][^>]*\/?>/i, "");

  modified = modified.replace("<head>", `<head>\n    ${seoTags}`);

  const categoryPrerender = `
    <section class="category-seo-intro container" id="category-seo-intro">
      <h1>${htmlEscape(config.heading)}</h1>
      <p>${htmlEscape(config.description)}</p>
    </section>`;

  modified = modified.replace('<main id="main-content">', `<main id="main-content">\n    ${categoryPrerender}`);
  modified = injectSsrWorksIntoGrid(modified, works, siteOrigin);

  const headers = new Headers(baseAsset.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set(
    "Content-Security-Policy",
    mainCsp +
      (env.SANDBOX_ORIGIN
        ? `; frame-src 'self' ${env.SANDBOX_ORIGIN}`
        : "; frame-src 'self'"),
  );
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Cache-Control", "public, max-age=60, s-maxage=300");

  return new Response(modified, { status: 200, headers });
}

async function renderTopicsLanding(topicSlug, env, siteOrigin) {
  const config = getTopicConfig(topicSlug);
  if (!config) {
    return new Response("Not found", { status: 404 });
  }
  const baseAsset = await env.ASSETS.fetch(new Request(`${siteOrigin}/index.html`));
  const baseHtml = await baseAsset.text();

  const allWorks = (
    await env.DB.prepare(
      `SELECT w.id, w.title, w.title_zh, w.description, w.description_zh, w.category, w.credit, w.cover,
      ((SELECT COUNT(*) FROM votes v WHERE v.work_id=w.id) + COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'guest_like:' || w.id), 0)) AS likes,
      (SELECT COUNT(*) FROM comments c WHERE c.work_id=w.id AND c.status='visible') AS comment_count,
      COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'play:' || w.id), 0) AS plays,
      COALESCE(NULLIF(w.content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=w.current_version_id), 0) AS content_bytes,
      COALESCE((SELECT MAX(s.amount_cents) FROM sponsor_requests s WHERE s.work_id=w.id AND s.status='contacted'), 0) AS sponsor_amount_cents
      FROM works w WHERE w.status='published'
      ORDER BY sponsor_amount_cents DESC, likes DESC, w.created_at ASC`,
    ).all()
  ).results || [];

  const works = allWorks
    .filter((w) => workMatchesTopic(w, config))
    .sort((a, b) => {
      const sDiff = (Number(b.sponsor_amount_cents) || 0) - (Number(a.sponsor_amount_cents) || 0);
      if (sDiff !== 0) return sDiff;
      const lDiff = (Number(b.likes) || 0) - (Number(a.likes) || 0);
      if (lDiff !== 0) return lDiff;
      return (getCatalogWorkMeta(a.id).featured_rank ?? 999) - (getCatalogWorkMeta(b.id).featured_rank ?? 999);
    });
  const pageUrl = `${siteOrigin}${config.path}`;
  const defaultOgImage = works[0]
    ? resolveCoverUrl(works[0], siteOrigin)
    : `${siteOrigin}/covers/default-og.png`;

  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": config.title,
    "url": pageUrl,
    "description": config.description,
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": works.length,
      "itemListElement": works.map((w, idx) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "name": w.title,
        "url": `${siteOrigin}/work/${w.id}`,
      })),
    },
  };

  const seoTags = [
    `<meta name="description" content="${htmlEscape(config.description)}" />`,
    `<link rel="canonical" href="${htmlEscape(pageUrl)}" />`,
    `<link rel="alternate" type="application/rss+xml" title="OneHTML RSS Feed" href="${htmlEscape(siteOrigin)}/feed.xml" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${htmlEscape(config.title)}" />`,
    `<meta property="og:description" content="${htmlEscape(config.description)}" />`,
    `<meta property="og:url" content="${htmlEscape(pageUrl)}" />`,
    `<meta property="og:image" content="${htmlEscape(defaultOgImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${htmlEscape(config.title)}" />`,
    `<meta name="twitter:description" content="${htmlEscape(config.description)}" />`,
    `<meta name="twitter:image" content="${htmlEscape(defaultOgImage)}" />`,
    `<script type="application/ld+json">${JSON.stringify(schema)}</script>`,
  ].join("\n    ");

  let modified = baseHtml
    .replace(/<title>[^<]*<\/title>/i, `<title>${htmlEscape(config.title)}</title>`)
    .replace(/<meta\s+name=['"]description['"][^>]*\/?>/i, "")
    .replace(/<link\s+rel=['"]alternate['"][^>]*type=['"]application\/rss\+xml['"][^>]*\/?>/i, "");

  modified = modified.replace("<head>", `<head>\n    ${seoTags}`);

  const topicCards = works
    .map((w) => {
      const wCover = resolveCardThumbUrl(w, siteOrigin);
      const wPlays = Number(w.plays) || 0;
      const wLikes = Number(w.likes) || 0;
      const wSize = formatContentBytesKb(w.content_bytes);
      return `<a class="related-work-card topic-work-card" href="${siteOrigin}/work/${htmlEscape(w.id)}" data-work="${htmlEscape(w.id)}">
          <div class="related-work-art"><img src="${htmlEscape(wCover)}" alt="${htmlEscape(w.title)}" loading="lazy" decoding="async"></div>
          <div class="related-work-body">
            <span class="related-work-category">${htmlEscape(categoryDisplayLabel(w.category))} · ${htmlEscape(wSize)}</span>
            <h3 class="related-work-title">${htmlEscape(w.title)}</h3>
            <p class="related-work-desc">${htmlEscape(w.description || "")}</p>
            <span class="related-work-credit">${htmlEscape(w.credit || "OneHTML Creator")} · ▶ ${wPlays} plays · ♥ ${wLikes} likes</span>
          </div>
        </a>`;
    })
    .join("\n        ");

  const topicPrerender = `
    <section class="category-seo-intro topic-seo-intro container" id="category-seo-intro" data-topic-slug="${htmlEscape(config.slug)}">
      <nav class="work-breadcrumb" aria-label="Breadcrumb">
        <a href="${siteOrigin}/">← All Creations</a> / <span>${htmlEscape(config.label)}</span>
      </nav>
      <h1>${htmlEscape(config.heading)}</h1>
      <p>${htmlEscape(config.description)}</p>
      <div class="related-works-grid topic-seo-grid">
        ${topicCards}
      </div>
    </section>`;

  modified = modified.replace('<main id="main-content">', `<main id="main-content">\n    ${topicPrerender}`);
  modified = injectSsrWorksIntoGrid(modified, works, siteOrigin);

  const headers = new Headers(baseAsset.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set(
    "Content-Security-Policy",
    mainCsp +
      (env.SANDBOX_ORIGIN
        ? `; frame-src 'self' ${env.SANDBOX_ORIGIN}`
        : "; frame-src 'self'"),
  );
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Cache-Control", "public, max-age=60, s-maxage=300");

  return new Response(modified, { status: 200, headers });
}

async function renderLeaderboard(env, siteOrigin) {
  const config = LEADERBOARD_SEO_CONFIG;
  const baseAsset = await env.ASSETS.fetch(new Request(`${siteOrigin}/index.html`));
  const baseHtml = await baseAsset.text();

  const works = (
    await env.DB.prepare(
      `SELECT w.id, w.title, w.title_zh, w.description, w.description_zh, w.category, w.credit, w.cover,
      ((SELECT COUNT(*) FROM votes v WHERE v.work_id=w.id) + COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'guest_like:' || w.id), 0)) AS likes,
      (SELECT COUNT(*) FROM comments c WHERE c.work_id=w.id AND c.status='visible') AS comment_count,
      COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'play:' || w.id), 0) AS plays,
      COALESCE(NULLIF(w.content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=w.current_version_id), 0) AS content_bytes,
      COALESCE((SELECT MAX(s.amount_cents) FROM sponsor_requests s WHERE s.work_id=w.id AND s.status='contacted'), 0) AS sponsor_amount_cents
      FROM works w WHERE w.status='published'
      ORDER BY sponsor_amount_cents DESC, likes DESC, plays DESC, w.created_at ASC`,
    ).all()
  ).results || [];

  const pageUrl = `${siteOrigin}${config.path}`;
  const defaultOgImage = `${siteOrigin}/covers/default-og.png`;

  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": config.title,
    "url": pageUrl,
    "description": config.description,
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": works.length,
      "itemListElement": works.map((w, idx) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "name": w.title,
        "url": `${siteOrigin}/work/${w.id}`,
      })),
    },
  };

  const seoTags = [
    `<meta name="description" content="${htmlEscape(config.description)}" />`,
    `<link rel="canonical" href="${htmlEscape(pageUrl)}" />`,
    `<link rel="alternate" type="application/rss+xml" title="OneHTML RSS Feed" href="${htmlEscape(siteOrigin)}/feed.xml" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${htmlEscape(config.title)}" />`,
    `<meta property="og:description" content="${htmlEscape(config.description)}" />`,
    `<meta property="og:url" content="${htmlEscape(pageUrl)}" />`,
    `<meta property="og:image" content="${htmlEscape(defaultOgImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${htmlEscape(config.title)}" />`,
    `<meta name="twitter:description" content="${htmlEscape(config.description)}" />`,
    `<meta name="twitter:image" content="${htmlEscape(defaultOgImage)}" />`,
    `<script type="application/ld+json">${JSON.stringify(schema)}</script>`,
  ].join("\n    ");

  let modified = baseHtml
    .replace(/<title>[^<]*<\/title>/i, `<title>${htmlEscape(config.title)}</title>`)
    .replace(/<meta\s+name=['"]description['"][^>]*\/?>/i, "")
    .replace(/<link\s+rel=['"]alternate['"][^>]*type=['"]application\/rss\+xml['"][^>]*\/?>/i, "");

  modified = modified.replace("<head>", `<head>\n    ${seoTags}`);

  const leaderboardCards = works
    .map((w, index) => {
      const wCover = resolveCardThumbUrl(w, siteOrigin);
      const wPlays = Number(w.plays) || 0;
      const wLikes = Number(w.likes) || 0;
      const wSize = formatContentBytesKb(w.content_bytes);
      const rank = String(index + 1).padStart(2, "0");
      return `<a class="related-work-card leaderboard-work-card" href="${siteOrigin}/work/${htmlEscape(w.id)}" data-work="${htmlEscape(w.id)}">
          <div class="related-work-art"><img src="${htmlEscape(wCover)}" alt="${htmlEscape(w.title)}" loading="lazy" decoding="async"></div>
          <div class="related-work-body">
            <span class="related-work-category">#${rank} · ${htmlEscape(categoryDisplayLabel(w.category))} · ${htmlEscape(wSize)}</span>
            <h3 class="related-work-title">${htmlEscape(w.title)}</h3>
            <p class="related-work-desc">${htmlEscape(w.description || "")}</p>
            <span class="related-work-credit">${htmlEscape(w.credit || "OneHTML Creator")} · ▶ ${wPlays} plays · ♥ ${wLikes} likes</span>
          </div>
        </a>`;
    })
    .join("\n        ");

  const leaderboardPrerender = `
    <section class="category-seo-intro leaderboard-seo-intro container" id="category-seo-intro" data-leaderboard="true">
      <nav class="work-breadcrumb" aria-label="Breadcrumb">
        <a href="${siteOrigin}/">← All Creations</a> / <span>Leaderboard</span>
      </nav>
      <h1>${htmlEscape(config.heading)}</h1>
      <p>${htmlEscape(config.description)}</p>
      <div class="related-works-grid leaderboard-seo-grid">
        ${leaderboardCards}
      </div>
    </section>`;

  modified = modified.replace('<main id="main-content">', `<main id="main-content">\n    ${leaderboardPrerender}`);
  modified = injectSsrWorksIntoGrid(modified, works, siteOrigin);

  const headers = new Headers(baseAsset.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set(
    "Content-Security-Policy",
    mainCsp +
      (env.SANDBOX_ORIGIN
        ? `; frame-src 'self' ${env.SANDBOX_ORIGIN}`
        : "; frame-src 'self'"),
  );
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Cache-Control", "public, max-age=60, s-maxage=300");

  return new Response(modified, { status: 200, headers });
}

async function renderLlmsTxt(env, siteOrigin) {
  const works = (
    (
      await env.DB.prepare(
        "SELECT id, title, description, category, credit, status, review_note, COALESCE(NULLIF(content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=works.current_version_id), 0) AS content_bytes FROM works WHERE status='published' ORDER BY CASE category WHEN 'game' THEN 0 WHEN 'visual' THEN 1 ELSE 2 END, created_at ASC",
      ).all()
    ).results || []
  ).filter(isWorkIndexable);

  const games = works.filter((w) => w.category === "game");
  const experiments = works.filter((w) => w.category === "visual");
  const tools = works.filter((w) => w.category === "tool");

  const formatWorkLine = (w) =>
    `- [${w.title}](${siteOrigin}/work/${w.id}): ${String(w.description || "Single-file HTML5 creation").replace(/\s+/g, " ").trim()} (by ${w.credit || "OneHTML Creator"})`;

  const topicLines = TOPIC_LIST.map(
    (topic) => `- [${topic.heading}](${siteOrigin}${topic.path}): ${topic.description}`,
  );

  const lines = [
    "# OneHTML",
    "",
    "> OneHTML is an online platform and zero-trust dual-domain sandbox for running, hosting, and sharing single-file HTML5 games, interactive visual experiments, web tools, and AI-generated web artifacts (Claude Artifacts, GPT web apps).",
    "",
    "## Core Entrances",
    "",
    `- [OneHTML Home](${siteOrigin}/): Discover all curated single-file HTML5 creations and community submissions.`,
    `- [Launch Hub & Creator Spotlight](${siteOrigin}/launch): Explore featured drops, curated collections, claim a free 7-day Launch Week spotlight, or reserve Pro early access.`,
    `- [Community Leaderboard](${siteOrigin}/leaderboard): Browse the top-ranked and most-played single-file HTML5 creations on OneHTML.`,
    `- [Online HTML Preview & AI Artifact Sandbox Runner](${siteOrigin}/preview): Paste, edit, and run single-file HTML5 and AI artifacts in an isolated sandbox.`,
    `- [Holiday HTML5 Fireworks Greeting Card Maker](${siteOrigin}/card): Create shareable fullscreen HTML5 fireworks greeting cards for Christmas, New Year 2027, and Spring Festival (2027-02-06).`,
    `- [Single-File HTML5 Games](${siteOrigin}/games): Instant browser arcade games, 3D WebGL FPS, and retro classics.`,
    `- [Interactive Visual Experiments](${siteOrigin}/experiments): WebGL fluid shaders, Three.js 3D scenes, physics simulations, and generative art.`,
    `- [Single-File HTML5 Web Tools](${siteOrigin}/tools): Zero-dependency developer utilities, Markdown mindmaps, JSON/Regex labs, and CSS studios.`,
    `- [OneHTML RSS 2.0 Feed](${siteOrigin}/feed.xml): Subscribe to newly published single-file HTML5 creations and AI web artifacts.`,
    "",
    "## Use-Case Guides & Workflows",
    "",
    ...GUIDE_LIST.map((g) => `- [${g.heading}](${siteOrigin}${g.path}): ${g.description}`),
    "",
    "## Curated Topic Collections (`/topics/*`)",
    "",
    ...topicLines,
    "",
    "## Curated Games (`/games`)",
    "",
    ...games.map(formatWorkLine),
    "",
    "## Interactive Experiments (`/experiments`)",
    "",
    ...experiments.map(formatWorkLine),
    "",
    "## Web Tools & Utilities (`/tools`)",
    "",
    ...tools.map(formatWorkLine),
    "",
  ];

  return new Response(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function renderFeedXml(env, siteOrigin) {
  const works = (
    (
      await env.DB.prepare(
        "SELECT id, title, description, category, credit, status, review_note, created_at, COALESCE(NULLIF(content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=works.current_version_id), 0) AS content_bytes FROM works WHERE status='published' ORDER BY created_at DESC LIMIT 100",
      ).all()
    ).results || []
  ).filter(isWorkIndexable);

  const lastBuildDate = works.length && works[0].created_at
    ? new Date(works[0].created_at).toUTCString()
    : new Date().toUTCString();

  const items = works.map((w) => {
    const workUrl = `${siteOrigin}/work/${w.id}`;
    let pubDate;
    try {
      pubDate = new Date(w.created_at || Date.now()).toUTCString();
    } catch {
      pubDate = new Date().toUTCString();
    }
    const categoryLabel = categoryDisplayLabel(w.category);
    const cleanDesc = String(w.description || "Single-file HTML5 creation").replace(/\s+/g, " ").trim();
    const desc = `${cleanDesc} — Created by ${w.credit || "OneHTML Creator"}.`;
    return [
      "    <item>",
      `      <title>${xmlEscape(w.title)}</title>`,
      `      <link>${xmlEscape(workUrl)}</link>`,
      `      <guid isPermaLink="true">${xmlEscape(workUrl)}</guid>`,
      `      <pubDate>${xmlEscape(pubDate)}</pubDate>`,
      `      <category>${xmlEscape(categoryLabel)}</category>`,
      `      <author>${xmlEscape(w.credit || "OneHTML Creator")}</author>`,
      `      <description>${xmlEscape(desc)}</description>`,
      "    </item>",
    ].join("\n");
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    "    <title>OneHTML — Single-File HTML5 Games, Visual Experiments &amp; Web Tools</title>",
    `    <link>${xmlEscape(siteOrigin)}/</link>`,
    "    <description>Run, host &amp; share single-file HTML5 &amp; AI web apps online in an isolated zero-trust sandbox.</description>",
    "    <language>en-us</language>",
    `    <lastBuildDate>${xmlEscape(lastBuildDate)}</lastBuildDate>`,
    `    <atom:link href="${xmlEscape(siteOrigin)}/feed.xml" rel="self" type="application/rss+xml" />`,
    ...items,
    "  </channel>",
    "</rss>",
  ].join("\n");

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800, s-maxage=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function formatBadgeKb(bytes) {
  const n = Number(bytes) || 0;
  if (n <= 0) return "HTML5";
  if (n < 1024) return `${n} B`;
  const kb = n / 1024;
  return kb >= 100 ? `${Math.round(kb)} KB` : `${kb.toFixed(1)} KB`;
}

function estimateBadgeTextWidth(text) {
  let w = 0;
  for (const ch of String(text || "")) {
    if (/[A-ZWM@]/.test(ch)) w += 7.2;
    else if (/[il1.,:;!|']/.test(ch)) w += 3.8;
    else if (/[\u0080-\uffff]/.test(ch)) w += 8.6;
    else w += 6.2;
  }
  return Math.ceil(w);
}

function renderWorkBadgeSvg(work, request) {
  const plays = Math.max(0, Number(work.plays) || 0);
  const sizeLabel = formatBadgeKb(work.content_bytes);
  const leftLabel = "✳ OneHTML";
  const rightLabel =
    plays > 0
      ? `▶ ${plays.toLocaleString("en-US")} ${plays === 1 ? "play" : "plays"} · ${sizeLabel}`
      : `▶ Play · ${sizeLabel}`;
  const leftWidth = Math.max(76, estimateBadgeTextWidth(leftLabel) + 18);
  const rightWidth = Math.max(78, estimateBadgeTextWidth(rightLabel) + 18);
  const totalWidth = leftWidth + rightWidth;
  const leftCenter = (leftWidth / 2).toFixed(1);
  const rightCenter = (leftWidth + rightWidth / 2).toFixed(1);
  const safeTitle = xmlEscape(work.title || work.id || "OneHTML Creation");
  const safeLeft = xmlEscape(leftLabel);
  const safeRight = xmlEscape(rightLabel);
  const ariaLabel = xmlEscape(`${work.title || work.id} on OneHTML: ${rightLabel}`);

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="22" role="img" aria-label="${ariaLabel}">`,
    `  <title>${safeTitle} — OneHTML (${safeRight})</title>`,
    `  <linearGradient id="s" x2="0" y2="100%">`,
    `    <stop offset="0" stop-color="#fff" stop-opacity=".14"/>`,
    `    <stop offset="1" stop-opacity=".14"/>`,
    `  </linearGradient>`,
    `  <clipPath id="r"><rect width="${totalWidth}" height="22" rx="5" fill="#fff"/></clipPath>`,
    `  <g clip-path="url(#r)">`,
    `    <rect width="${leftWidth}" height="22" fill="#18181b"/>`,
    `    <rect x="${leftWidth}" width="${rightWidth}" height="22" fill="#e8613d"/>`,
    `    <rect width="${totalWidth}" height="22" fill="url(#s)"/>`,
    `  </g>`,
    `  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="11">`,
    `    <text x="${leftCenter}" y="15.5" fill="#010101" fill-opacity=".35">${safeLeft}</text>`,
    `    <text x="${leftCenter}" y="14.5" fill="#fff" font-weight="600">${safeLeft}</text>`,
    `    <text x="${rightCenter}" y="15.5" fill="#010101" fill-opacity=".35">${safeRight}</text>`,
    `    <text x="${rightCenter}" y="14.5" fill="#fff" font-weight="600">${safeRight}</text>`,
    `  </g>`,
    `</svg>`,
  ].join("\n");

  return new Response(request.method === "HEAD" ? null : svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}

async function renderEmbedWork(work, env, siteOrigin) {
  const coverUrl = resolveCoverUrl(work, siteOrigin);
  const workUrl = `${siteOrigin}/work/${work.id}`;
  const utmQuery = `utm_source=embed&utm_medium=iframe_bar&utm_campaign=${encodeURIComponent(work.id)}`;
  const utmWorkUrl = `${workUrl}?${utmQuery}`;
  const utmHomeUrl = `${siteOrigin}/?${utmQuery}`;
  const previewUrl = `${siteOrigin}/preview?work=${encodeURIComponent(work.id)}&${utmQuery}`;
  const sandboxOrigin = env.SANDBOX_ORIGIN || "";

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${htmlEscape(work.title)} — Embed · OneHTML</title>
    ${isWorkIndexable(work) ? `<link rel="canonical" href="${htmlEscape(workUrl)}" />` : `<meta name="robots" content="noindex, nofollow" />`}
    <link rel="stylesheet" href="/embed.css?v=20261218a" />
    <script type="module" src="/embed.js?v=20261218a"></script>
  </head>
  <body>
    <div class="embed-shell">
      <div
        class="embed-stage"
        id="embed-stage"
        data-work-id="${htmlEscape(work.id)}"
        data-work-title="${htmlEscape(work.title)}"
        data-sandbox-origin="${htmlEscape(sandboxOrigin)}"
        data-site-origin="${htmlEscape(siteOrigin)}"
      >
        <img class="embed-cover" src="${htmlEscape(coverUrl)}" alt="${htmlEscape(work.title)}" loading="eager" decoding="async" />
        <div class="embed-overlay">
          <h1 class="embed-title">${htmlEscape(work.title)}</h1>
          <button type="button" class="embed-play-btn" id="embed-play-btn">▶ Play in Sandbox</button>
        </div>
      </div>
      <footer class="embed-bar">
        <a href="${htmlEscape(utmHomeUrl)}" target="_blank" rel="noopener noreferrer">
          <span class="embed-brand-mark">✳</span>Hosted on OneHTML
        </a>
        <div class="embed-links">
          <a class="embed-work-link" href="${htmlEscape(utmWorkUrl)}" target="_blank" rel="noopener noreferrer">${htmlEscape(work.title)}</a>
          <button type="button" class="embed-copy-btn" id="embed-copy-iframe-btn">📋 Copy Embed</button>
          <a class="embed-remix-link" href="${htmlEscape(previewUrl)}" target="_blank" rel="noopener noreferrer">⚡ Remix in Preview ↗</a>
        </div>
      </footer>
    </div>
  </body>
</html>`;

  const embedCsp =
    mainCsp.replace("frame-ancestors 'none'", "frame-ancestors *") +
    (env.SANDBOX_ORIGIN
      ? `; frame-src 'self' ${env.SANDBOX_ORIGIN}`
      : "; frame-src 'self'");

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": embedCsp,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Cache-Control": "public, max-age=60, s-maxage=300",
      ...(!isWorkIndexable(work) ? { "X-Robots-Tag": "noindex, nofollow" } : {}),
    },
  });
}

async function renderPreview(env, siteOrigin) {
  const baseAsset = await env.ASSETS.fetch(new Request(`${siteOrigin}/index.html`));
  const baseHtml = await baseAsset.text();

  const titleText = "Online HTML Preview & AI Artifact Sandbox Runner — OneHTML";
  const descText =
    "Paste and run single-file HTML5, Claude Artifacts, and GPT demos online in an isolated zero-trust sandbox. Zero setup, strict CSP, instant preview.";
  const previewUrl = `${siteOrigin}/preview`;
  const defaultOgImage = `${siteOrigin}/covers/default-og.png`;

  const previewFaqs = [
    {
      q: "How do I host or share a Claude Artifact or ChatGPT single-file HTML online?",
      a: "Paste your AI-generated response directly into OneHTML Preview. OneHTML automatically strips Markdown code fences and conversational text, runs your app in an isolated zero-trust sandbox, and lets you share an instant /preview#code= snapshot link or publish a permanent /work/:slug page.",
    },
    {
      q: "Is it safe to run untrusted single-file HTML5 code in OneHTML Preview?",
      a: "Yes. Preview code executes on a separate sandbox domain (sandbox.onehtmlapp.com) with strict Content Security Policy (connect-src 'none'), disabled camera and microphone permissions, and zero access to your main-site session cookies.",
    },
    {
      q: "Can I drag and drop a local .html file to run it without uploading to a server?",
      a: "Yes. Drop any standalone .html file up to 2 MB into the editor pane to preview it locally in the isolated sandbox iframe. Nothing is saved on OneHTML servers unless you choose to publish.",
    },
    {
      q: "Can I embed my hosted single-file HTML creation on a blog, Notion page, or GitHub README?",
      a: "Every published OneHTML work gets a dedicated /embed/:id iframe player URL with a one-click Copy Embed snippet, a Remix in Preview button, and a live /badge/:id.svg Markdown badge.",
    },
  ];

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        "name": "OneHTML Live HTML Preview Workbench",
        "url": previewUrl,
        "description": descText,
        "applicationCategory": "DeveloperApplication",
        "operatingSystem": "Any",
        "offers": {
          "@type": "Offer",
          "price": "0",
          "priceCurrency": "USD",
        },
      },
      {
        "@type": "FAQPage",
        "mainEntity": previewFaqs.map((item) => ({
          "@type": "Question",
          "name": item.q,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": item.a,
          },
        })),
      },
    ],
  };

  const seoTags = [
    `<meta name="description" content="${htmlEscape(descText)}" />`,
    `<link rel="canonical" href="${htmlEscape(previewUrl)}" />`,
    `<link rel="alternate" type="application/rss+xml" title="OneHTML RSS Feed" href="${htmlEscape(siteOrigin)}/feed.xml" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${htmlEscape(titleText)}" />`,
    `<meta property="og:description" content="${htmlEscape(descText)}" />`,
    `<meta property="og:url" content="${htmlEscape(previewUrl)}" />`,
    `<meta property="og:image" content="${htmlEscape(defaultOgImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${htmlEscape(titleText)}" />`,
    `<meta name="twitter:description" content="${htmlEscape(descText)}" />`,
    `<meta name="twitter:image" content="${htmlEscape(defaultOgImage)}" />`,
    `<script type="application/ld+json">${JSON.stringify(schema)}</script>`,
  ].join("\n    ");

  let modified = baseHtml
    .replace(/<title>[^<]*<\/title>/i, `<title>${htmlEscape(titleText)}</title>`)
    .replace(/<meta\s+name=['"]description['"][^>]*\/?>/i, "")
    .replace(/<link\s+rel=['"]alternate['"][^>]*type=['"]application\/rss\+xml['"][^>]*\/?>/i, "");

  modified = modified.replace("<head>", `<head>\n    ${seoTags}`);

  const previewNoscript = `
    <noscript>
      <section class="collection-prerender">
        <h2>OneHTML Online HTML5 &amp; AI Artifact Preview Sandbox</h2>
        <p>Enable JavaScript to run single-file HTML5 apps, Claude Artifacts, and GPT web demos directly in a zero-trust dual-domain browser sandbox with strict CSP isolation.</p>
        <p><a href="${siteOrigin}/">Browse all single-file HTML creations on OneHTML</a></p>
      </section>
    </noscript>`;

  const previewGuideCards = GUIDE_LIST.map(
    (g) => `<a class="seo-guide-card" href="${siteOrigin}${g.path}"><span class="seo-guide-eyebrow">${htmlEscape(g.eyebrow)}</span><h3>${htmlEscape(g.heading)}</h3><p>${htmlEscape(g.description)}</p></a>`,
  ).join("\n          ");

  const previewFaqHtml = previewFaqs
    .map(
      (item) => `<article class="preview-faq-item"><h3>${htmlEscape(item.q)}</h3><p>${htmlEscape(item.a)}</p></article>`,
    )
    .join("\n          ");

  const previewVisibleGuide = `
    <section class="preview-seo-guide container" id="preview-seo-guide" aria-label="Online HTML5 Preview Guide and FAQ">
      <div class="preview-seo-head">
        <span class="eyebrow"><span class="eyebrow-dot"></span>Zero-Trust HTML5 &amp; AI Artifact Runner</span>
        <h1>Online HTML5 Preview &amp; AI Artifact Sandbox Runner</h1>
        <p>Paste single-file HTML, CSS, and JavaScript—or raw Claude Artifacts and ChatGPT code blocks—to execute them immediately on an isolated sandbox domain with strict CSP (<code>connect-src 'none'</code>), desktop/mobile viewport toggles, instant <code>#code=</code> URL sharing, and permanent hosting.</p>
      </div>
      <div class="seo-guide-grid">
        ${previewGuideCards}
      </div>
      <div class="preview-faq-section">
        <h2>Frequently Asked Questions</h2>
        <div class="preview-faq-grid">
          ${previewFaqHtml}
        </div>
      </div>
    </section>`;

  modified = modified.replace('<main id="main-content">', `<main id="main-content">\n    ${previewNoscript}`);
  modified = modified.replace(
    '<section\n        class="collection container"\n        id="collection"',
    `${previewVisibleGuide}\n      <section\n        class="collection container"\n        id="collection"\n        hidden`,
  );
  modified = modified.replace(/<div class="loading-state">[^<]*<\/div>/i, "");

  const headers = new Headers(baseAsset.headers);
  headers.set("Content-Type", "text/html; charset=utf-8");
  headers.set(
    "Content-Security-Policy",
    mainCsp +
      (env.SANDBOX_ORIGIN
        ? `; frame-src 'self' ${env.SANDBOX_ORIGIN}`
        : "; frame-src 'self'"),
  );
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Cache-Control", "public, max-age=60, s-maxage=300");

  return new Response(modified, { status: 200, headers });
}


async function renderLaunch(env, siteOrigin) {
  const works = (
    await env.DB.prepare(
      `SELECT w.id, w.title, w.title_zh, w.description, w.description_zh, w.category, w.credit, w.cover, w.created_at,
      ((SELECT COUNT(*) FROM votes v WHERE v.work_id=w.id) + COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'guest_like:' || w.id), 0)) AS likes,
      COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'play:' || w.id), 0) AS plays,
      COALESCE(NULLIF(w.content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=w.current_version_id), 0) AS content_bytes
      FROM works w WHERE w.status='published'
      ORDER BY w.created_at DESC LIMIT 200`,
    ).all()
  ).results || [];

  const enriched = works.map((w) => enrichWorkWithCatalogMeta(w));
  const featuredDrops = [...enriched]
    .sort((a, b) => (a.featured_rank ?? 999) - (b.featured_rank ?? 999))
    .slice(0, 6);

  const gameCount = enriched.filter((w) => w.category === "game").length;
  const visualCount = enriched.filter((w) => w.category === "visual").length;
  const toolCount = enriched.filter((w) => w.category === "tool").length;

  const launchUrl = `${siteOrigin}/launch`;
  const titleText = "Launch Hub — Featured Drops, 7d Spotlight & Pro — OneHTML";
  const descText =
    "Explore flagship single-file HTML5 drops and 4 curated collections. Claim a free 7-day spotlight without login or reserve Pro watermark-free embeds.";
  const ogImage = featuredDrops[0]
    ? resolveCoverUrl(featuredDrops[0], siteOrigin)
    : `${siteOrigin}/covers/default-og.png`;

  const collectionSlugs = [
    "weekend-arcade",
    "ai-physics-lens",
    "geek-miracles",
    "zero-upload-devkit",
  ];
  const collectionCardsHtml = collectionSlugs
    .map((slug) => {
      const cfg = getTopicConfig(slug);
      if (!cfg) return "";
      const count = enriched.filter((w) => workMatchesTopic(w, cfg)).length;
      return `<a class="launch-collection-card" href="${siteOrigin}${cfg.path}">
        <span class="launch-collection-badge" data-i18n-en="${htmlEscape(cfg.label)}" data-i18n-zh="${htmlEscape(cfg.label_zh || cfg.label)}">${htmlEscape(cfg.label)}</span>
        <h3 data-i18n-en="${htmlEscape(cfg.heading)}" data-i18n-zh="${htmlEscape(cfg.heading_zh || cfg.heading)}">${htmlEscape(cfg.heading)}</h3>
        <p data-i18n-en="${htmlEscape(cfg.description)}" data-i18n-zh="${htmlEscape(cfg.description_zh || cfg.description)}">${htmlEscape(cfg.description)}</p>
        <span class="launch-collection-meta">${count} works →</span>
      </a>`;
    })
    .join("\n");

  const featuredCardsHtml = featuredDrops
    .map((w) => {
      const coverUrl = resolveCoverUrl(w, siteOrigin);
      const sizeKb = formatContentBytesKb(w.content_bytes);
      const tags = (w.tags_en || []).slice(0, 3);
      return `<article class="work-card launch-drop-card">
        <a class="cover-button" href="${siteOrigin}/work/${htmlEscape(w.id)}">
          <div class="work-art"><img src="${htmlEscape(coverUrl)}" alt="${htmlEscape(w.title)}" loading="lazy" decoding="async" /></div>
          <span class="cover-tag">${htmlEscape(categoryDisplayLabel(w.category))} · ${htmlEscape(sizeKb)}</span>
        </a>
        <div class="card-content">
          <div class="card-title-row">
            <a class="card-title" href="${siteOrigin}/work/${htmlEscape(w.id)}">${htmlEscape(w.title)}</a>
          </div>
          <p class="card-description">${htmlEscape(w.description || "")}</p>
          <div class="launch-drop-tags">${tags.map((tg) => `<span class="tech-tag">${htmlEscape(tg)}</span>`).join("")}</div>
          <div class="launch-drop-actions">
            <a class="button button-primary" href="${siteOrigin}/work/${htmlEscape(w.id)}">▶ Play</a>
            <button type="button" class="button button-outline" data-claim-work="${htmlEscape(w.id)}">✳ Claim Spotlight</button>
          </div>
        </div>
      </article>`;
    })
    .join("\n");

  const workOptionsHtml = enriched
    .map((w) => `<option value="${htmlEscape(w.id)}">${htmlEscape(w.title)} (${htmlEscape(categoryDisplayLabel(w.category))})</option>`)
    .join("\n");

  const schema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": titleText,
    "url": launchUrl,
    "description": descText,
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": featuredDrops.length,
      "itemListElement": featuredDrops.map((w, idx) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "name": w.title,
        "url": `${siteOrigin}/work/${w.id}`,
      })),
    },
  };

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${htmlEscape(titleText)}</title>
    <meta name="description" content="${htmlEscape(descText)}" />
    <link rel="canonical" href="${htmlEscape(launchUrl)}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${htmlEscape(titleText)}" />
    <meta property="og:description" content="${htmlEscape(descText)}" />
    <meta property="og:url" content="${htmlEscape(launchUrl)}" />
    <meta property="og:image" content="${htmlEscape(ogImage)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${htmlEscape(titleText)}" />
    <meta name="twitter:description" content="${htmlEscape(descText)}" />
    <meta name="twitter:image" content="${htmlEscape(ogImage)}" />
    <script type="application/ld+json">${JSON.stringify(schema)}</script>
    <link rel="stylesheet" href="/styles.css?v=20261218f" />
    <script type="module" src="/launch.js?v=20261221b"></script>
  </head>
  <body>
    <header class="site-header">
      <div class="container header-inner">
        <a href="${siteOrigin}/" class="brand"><span class="brand-mark">✳</span><span>onehtml<span class="brand-dot">.</span></span></a>
        <nav class="header-actions" aria-label="Launch Navigation">
          <a class="button button-outline" href="${siteOrigin}/" data-i18n-en="Gallery" data-i18n-zh="作品画廊">Gallery</a>
          <a class="button button-outline" href="${siteOrigin}/preview" data-i18n-en="AI Preview" data-i18n-zh="AI 预览台">AI Preview</a>
          <a class="button button-outline" href="${siteOrigin}/leaderboard" data-i18n-en="Leaderboard" data-i18n-zh="排行榜">Leaderboard</a>
          <button type="button" class="button button-outline" id="launch-lang-toggle">中文</button>
        </nav>
      </div>
    </header>

    <main class="container launch-main">
      <section class="launch-hero">
        <span class="eyebrow"><span class="eyebrow-dot"></span><span data-i18n-en="OneHTML Launch Hub · Zero-Trust Dual-Domain Sandbox" data-i18n-zh="OneHTML 首发中心 · 双域零信任隔离沙箱">OneHTML Launch Hub · Zero-Trust Dual-Domain Sandbox</span></span>
        <h1 data-i18n-en="Single-file HTML5 creations, ready to play, embed &amp; promote." data-i18n-zh="单文件 HTML5 作品首发大厅：即点即玩、嵌入分发与置顶认领。">Single-file HTML5 creations, ready to play, embed &amp; promote.</h1>
        <p data-i18n-en="Browse ${enriched.length} curated zero-dependency creations (${gameCount} games · ${visualCount} visuals · ${toolCount} tools), paste Claude/GPT artifacts in Preview, or claim a Launch Week spotlight with zero login friction." data-i18n-zh="汇聚 ${enriched.length} 款零外部依赖单文件作品（${gameCount} 款游戏 · ${visualCount} 款视觉实验 · ${toolCount} 款效率工具），支持 AI 代码一键沙箱托管，并开放免登录首发月免费置顶与 Pro 早鸟预订。">Browse ${enriched.length} curated zero-dependency creations (${gameCount} games · ${visualCount} visuals · ${toolCount} tools), paste Claude/GPT artifacts in Preview, or claim a Launch Week spotlight with zero login friction.</p>
        <div class="launch-hero-ctas">
          <a class="button button-primary" href="${siteOrigin}/preview" data-i18n-en="🚀 Host AI HTML in Preview" data-i18n-zh="🚀 在预览台托管 AI 代码">🚀 Host AI HTML in Preview</a>
          <button type="button" class="button button-outline" data-launch-mode="sponsor" data-launch-preset="free" data-i18n-en="✳ Claim Free 7d Spotlight" data-i18n-zh="✳ 免登录认领 7 天免费置顶">✳ Claim Free 7d Spotlight</button>
          <button type="button" class="button button-outline" data-launch-mode="pro" data-i18n-en="💎 Reserve Pro Waitlist" data-i18n-zh="💎 预订 Pro 无水印嵌入">💎 Reserve Pro Waitlist</button>
        </div>
      </section>

      <section class="launch-section" aria-label="Curated Collections">
        <div class="launch-section-head">
          <h2 data-i18n-en="4 Curated Scenario Collections" data-i18n-zh="四大精选场景专题">4 Curated Scenario Collections</h2>
          <a href="${siteOrigin}/" data-i18n-en="View all ${enriched.length} works →" data-i18n-zh="浏览全部 ${enriched.length} 款作品 →">View all ${enriched.length} works →</a>
        </div>
        <div class="launch-collections-grid">
          ${collectionCardsHtml}
        </div>
      </section>

      <section class="launch-section" aria-label="Featured Drops">
        <div class="launch-section-head">
          <h2 data-i18n-en="Featured Flagship Drops" data-i18n-zh="今日旗舰首发推荐">Featured Flagship Drops</h2>
          <a href="${siteOrigin}/leaderboard" data-i18n-en="Full Leaderboard →" data-i18n-zh="查看完整榜单 →">Full Leaderboard →</a>
        </div>
        <div class="works-grid">
          ${featuredCardsHtml}
        </div>
      </section>

      <section class="launch-section launch-lead-section" id="launch-apply" aria-label="Spotlight and Pro Reservation">
        <div class="launch-lead-card">
          <div class="launch-lead-copy">
            <h2 data-i18n-en="Claim 7-Day Spotlight or Reserve Pro Early Access" data-i18n-zh="免登录申请 7 天置顶展示或预订 Pro 席位">Claim 7-Day Spotlight or Reserve Pro Early Access</h2>
            <p data-i18n-en="No account or upfront payment required. Reservations are saved for manual review (payment_collected: false) and never auto-charge." data-i18n-zh="无需注册登录，也不会产生任何自动扣款。所有申请均由管理员人工核验确认，明确标记为预约登记。">No account or upfront payment required. Reservations are saved for manual review (payment_collected: false) and never auto-charge.</p>
            <div class="launch-mode-pills" role="group" aria-label="Offer tier">
              <button type="button" class="topic-pill active" data-launch-mode="sponsor" data-launch-preset="free" data-i18n-en="🎁 Launch Week Free 7d Claim" data-i18n-zh="🎁 首发月免费 7 天置顶">🎁 Launch Week Free 7d Claim</button>
              <button type="button" class="topic-pill" data-launch-mode="sponsor" data-launch-preset="paid" data-i18n-en="✳ Spotlight request (no charge)" data-i18n-zh="✳ 置顶申请（不收款）">✳ Spotlight request (no charge)</button>
              <button type="button" class="topic-pill" data-launch-mode="pro" data-i18n-en="💎 Pro Early-Bird (Clean Embed + Domain)" data-i18n-zh="💎 Pro 早鸟（无水印嵌入 &amp; 自定义域名）">💎 Pro Early-Bird (Clean Embed + Domain)</button>
            </div>
          </div>

          <form id="launch-lead-form" class="launch-lead-form">
            <input type="hidden" name="mode" id="launch-mode-input" value="sponsor" />
            <label class="field" id="launch-work-field-wrap">
              <span data-i18n-en="Target Creation (or flagship reference for external/Pro requests)" data-i18n-zh="关联作品（外部作品或 Pro 预订可选代表作并附链接）">Target Creation (or flagship reference for external/Pro requests)</span>
              <select name="work_id" id="launch-work-select">
                ${workOptionsHtml}
              </select>
            </label>
            <div class="form-grid">
              <label class="field">
                <span data-i18n-en="Contact Email" data-i18n-zh="联系邮箱">Contact Email</span>
                <input type="email" name="email" maxlength="254" required placeholder="founder@example.com" data-placeholder-en="founder@example.com" data-placeholder-zh="your@email.com" />
              </label>
              <label class="field" id="launch-amount-field-wrap">
                <span data-i18n-en="Reference amount in USD (not charged)" data-i18n-zh="参考金额（美元，不扣款）">Reference amount in USD (not charged)</span>
                <input type="number" name="amount" id="launch-amount-input" min="5" max="10000" step="1" value="5" required />
              </label>
            </div>
            <label class="field">
              <span data-i18n-en="Project URL / Notes" data-i18n-zh="项目链接或补充说明">Project URL / Notes</span>
              <textarea name="note" id="launch-note-input" maxlength="900" rows="3" placeholder="Launch Week Free Claim — paste your OneHTML or external HTML demo link…" data-placeholder-en="Launch Week Free Claim — paste your OneHTML or external HTML demo link…" data-placeholder-zh="申请首发月免费 7 天置顶，可附作品链接或 Pro 需求说明…"></textarea>
            </label>
            <button type="submit" class="button button-primary form-full" id="launch-submit-btn" data-i18n-en="Submit Spotlight Claim · No Payment Collected" data-i18n-zh="提交置顶展示申请 · 暂不扣款">Submit Spotlight Claim · No Payment Collected</button>
            <div id="launch-form-feedback" class="launch-feedback" hidden role="status"></div>
          </form>
        </div>
      </section>
    </main>
  </body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": mainCsp,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Cache-Control": "public, max-age=60, s-maxage=300",
    },
  });
}

async function renderGuideLanding(guideSlug, env, siteOrigin) {
  const guide = getGuideConfig(guideSlug);
  if (!guide) return new Response("Not found", { status: 404 });

  const allWorks = (
    await env.DB.prepare(
      `SELECT w.id, w.title, w.title_zh, w.description, w.description_zh, w.category, w.credit, w.cover, w.created_at,
      ((SELECT COUNT(*) FROM votes v WHERE v.work_id=w.id) + COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'guest_like:' || w.id), 0)) AS likes,
      COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'play:' || w.id), 0) AS plays,
      COALESCE(NULLIF(w.content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=w.current_version_id), 0) AS content_bytes
      FROM works w WHERE w.status='published'`,
    ).all()
  ).results || [];

  const byId = new Map(allWorks.map((w) => [w.id, enrichWorkWithCatalogMeta(w)]));
  const featuredWorks = (guide.featuredIds || [])
    .map((workId) => byId.get(workId))
    .filter(Boolean);

  const pageUrl = `${siteOrigin}${guide.path}`;
  const ogImage = featuredWorks[0]
    ? resolveCoverUrl(featuredWorks[0], siteOrigin)
    : `${siteOrigin}/covers/default-og.png`;

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "name": guide.title,
        "url": pageUrl,
        "description": guide.description,
      },
      {
        "@type": "ItemList",
        "name": guide.heading,
        "numberOfItems": featuredWorks.length,
        "itemListElement": featuredWorks.map((w, idx) => ({
          "@type": "ListItem",
          "position": idx + 1,
          "name": w.title,
          "url": `${siteOrigin}/work/${w.id}`,
        })),
      },
      {
        "@type": "FAQPage",
        "mainEntity": guide.faqs.map((f) => ({
          "@type": "Question",
          "name": f.q,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": f.a,
          },
        })),
      },
    ],
  };

  const stepsHtml = guide.steps
    .map(
      (step) => `<article class="guide-step-card"><h3>${htmlEscape(step.title)}</h3><p>${htmlEscape(step.body)}</p></article>`,
    )
    .join("\n        ");

  const highlightsHtml = guide.highlights
    .map(
      (h) => `<article class="guide-highlight-card"><h3>${htmlEscape(h.title)}</h3><p>${htmlEscape(h.body)}</p></article>`,
    )
    .join("\n        ");

  const featuredCardsHtml = featuredWorks
    .map((w) => {
      const coverUrl = resolveCoverUrl(w, siteOrigin);
      const sizeKb = formatContentBytesKb(w.content_bytes);
      const wPlays = Number(w.plays) || 0;
      const wLikes = Number(w.likes) || 0;
      return `<article class="work-card launch-drop-card">
        <a class="cover-button" href="${siteOrigin}/work/${htmlEscape(w.id)}">
          <div class="work-art"><img src="${htmlEscape(coverUrl)}" alt="${htmlEscape(w.title)}" loading="lazy" decoding="async" /></div>
          <span class="cover-tag">${htmlEscape(categoryDisplayLabel(w.category))} · ${htmlEscape(sizeKb)}</span>
        </a>
        <div class="card-content">
          <div class="card-title-row">
            <a class="card-title" href="${siteOrigin}/work/${htmlEscape(w.id)}">${htmlEscape(w.title)}</a>
          </div>
          <p class="card-description">${htmlEscape(w.description || "")}</p>
          <div class="guide-work-meta">${htmlEscape(w.credit || "OneHTML Creator")} · ▶ ${wPlays} plays · ♥ ${wLikes} likes</div>
          <div class="launch-drop-actions">
            <a class="button button-primary" href="${siteOrigin}/work/${htmlEscape(w.id)}">▶ Open Live</a>
            <a class="button button-outline" href="${siteOrigin}/preview?work=${htmlEscape(w.id)}">Inspect Source</a>
          </div>
        </div>
      </article>`;
    })
    .join("\n        ");

  const faqsHtml = guide.faqs
    .map(
      (f) => `<article class="preview-faq-item"><h3>${htmlEscape(f.q)}</h3><p>${htmlEscape(f.a)}</p></article>`,
    )
    .join("\n        ");

  const otherGuidesHtml = GUIDE_LIST.filter((g) => g.slug !== guide.slug)
    .map(
      (g) => `<a class="seo-guide-card" href="${siteOrigin}${g.path}"><span class="seo-guide-eyebrow">${htmlEscape(g.eyebrow)}</span><h3>${htmlEscape(g.heading)}</h3><p>${htmlEscape(g.description)}</p><span class="seo-guide-cta">Explore guide →</span></a>`,
    )
    .join("\n        ");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${htmlEscape(guide.title)}</title>
    <meta name="description" content="${htmlEscape(guide.description)}" />
    <link rel="canonical" href="${htmlEscape(pageUrl)}" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="alternate" type="application/rss+xml" title="OneHTML RSS Feed" href="${htmlEscape(siteOrigin)}/feed.xml" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${htmlEscape(guide.title)}" />
    <meta property="og:description" content="${htmlEscape(guide.description)}" />
    <meta property="og:url" content="${htmlEscape(pageUrl)}" />
    <meta property="og:image" content="${htmlEscape(ogImage)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${htmlEscape(guide.title)}" />
    <meta name="twitter:description" content="${htmlEscape(guide.description)}" />
    <meta name="twitter:image" content="${htmlEscape(ogImage)}" />
    <script type="application/ld+json">${JSON.stringify(schema)}</script>
    <link rel="stylesheet" href="/styles.css?v=20261218f" />
  </head>
  <body>
    <header class="site-header">
      <div class="container header-inner">
        <a href="${siteOrigin}/" class="brand"><span class="brand-mark">✳</span><span>onehtml<span class="brand-dot">.</span></span></a>
        <nav class="header-actions" aria-label="Guide Navigation">
          <a class="button button-outline" href="${siteOrigin}/">Gallery</a>
          <a class="button button-outline" href="${siteOrigin}/games">Games</a>
          <a class="button button-outline" href="${siteOrigin}/tools">Tools</a>
          <a class="button button-primary" href="${siteOrigin}/preview">HTML Preview</a>
        </nav>
      </div>
    </header>

    <main class="container launch-main guide-main">
      <section class="launch-hero">
        <nav class="work-breadcrumb" aria-label="Breadcrumb">
          <a href="${siteOrigin}/">← All Creations</a> / <span>${htmlEscape(guide.eyebrow)}</span>
        </nav>
        <span class="eyebrow"><span class="eyebrow-dot"></span>${htmlEscape(guide.eyebrow)}</span>
        <h1>${htmlEscape(guide.heading)}</h1>
        <p>${htmlEscape(guide.intro)}</p>
        <div class="launch-hero-ctas">
          <a class="button button-primary" href="${siteOrigin}${guide.ctaHref}">${htmlEscape(guide.ctaLabel)}</a>
          <a class="button button-outline" href="${siteOrigin}${guide.secondaryHref}">${htmlEscape(guide.secondaryLabel)}</a>
        </div>
      </section>

      <section class="launch-section" aria-label="How It Works">
        <div class="launch-section-head">
          <h2>How It Works in 3 Steps</h2>
          <a href="${siteOrigin}/preview">Open Live Sandbox →</a>
        </div>
        <div class="guide-steps-grid">
          ${stepsHtml}
        </div>
      </section>

      <section class="launch-section" aria-label="Featured Live Single-File Examples">
        <div class="launch-section-head">
          <h2>Live Single-File Examples Ready to Run</h2>
          <a href="${siteOrigin}/">Browse all works →</a>
        </div>
        <div class="works-grid">
          ${featuredCardsHtml}
        </div>
      </section>

      <section class="launch-section" aria-label="Why OneHTML">
        <div class="launch-section-head">
          <h2>Why Run Single-File HTML on OneHTML</h2>
        </div>
        <div class="guide-steps-grid">
          ${highlightsHtml}
        </div>
      </section>

      <section class="launch-section preview-faq-section" aria-label="Frequently Asked Questions">
        <div class="launch-section-head">
          <h2>Frequently Asked Questions</h2>
        </div>
        <div class="preview-faq-grid">
          ${faqsHtml}
        </div>
      </section>

      <section class="launch-section" aria-label="Related Guides">
        <div class="launch-section-head">
          <h2>More OneHTML Workflows</h2>
        </div>
        <div class="seo-guide-grid">
          ${otherGuidesHtml}
        </div>
      </section>
    </main>

    <footer class="site-footer container">
      <a href="${siteOrigin}/" class="footer-brand">onehtml<span class="brand-dot">.</span></a>
      <span class="footer-copy">Dual-domain zero-trust sandbox for single-file HTML5 &amp; AI web apps.</span>
      <div class="footer-links">
        <a href="${siteOrigin}/games">Games</a>
        <a href="${siteOrigin}/experiments">Experiments</a>
        <a href="${siteOrigin}/tools">Tools</a>
        <a href="${siteOrigin}/claude-artifacts-viewer">Claude Artifacts</a>
        <a href="${siteOrigin}/run-html-online">Run HTML Online</a>
        <a href="${siteOrigin}/chatgpt-html-runner">ChatGPT HTML</a>
        <a href="${siteOrigin}/offline-developer-tools">Offline Dev Tools</a>
        <a href="${siteOrigin}/preview">HTML Preview</a>
        <a href="${siteOrigin}/feed.xml">RSS Feed</a>
      </div>
    </footer>
  </body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": mainCsp,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Cache-Control": "public, max-age=60, s-maxage=300",
    },
  });
}

async function renderSitemap(env, siteOrigin) {
  const works = (
    (
      await env.DB.prepare(
        "SELECT id, title, description, status, review_note, created_at, COALESCE(NULLIF(content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=works.current_version_id), 0) AS content_bytes FROM works WHERE status='published' ORDER BY created_at DESC",
      ).all()
    ).results || []
  ).filter(isWorkIndexable);

  const topicUrls = TOPIC_LIST.map(
    (topic) =>
      `  <url>\n    <loc>${xmlEscape(siteOrigin)}${xmlEscape(topic.path)}</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.85</priority>\n  </url>`,
  );

  const urls = [
    `  <url>\n    <loc>${xmlEscape(siteOrigin)}/</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    `  <url>\n    <loc>${xmlEscape(siteOrigin)}/launch</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`,
    `  <url>\n    <loc>${xmlEscape(siteOrigin)}/leaderboard</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>`,
    `  <url>\n    <loc>${xmlEscape(siteOrigin)}/preview</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`,
    `  <url>\n    <loc>${xmlEscape(siteOrigin)}/card</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`,
    `  <url>\n    <loc>${xmlEscape(siteOrigin)}/games</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>`,
    `  <url>\n    <loc>${xmlEscape(siteOrigin)}/experiments</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>`,
    `  <url>\n    <loc>${xmlEscape(siteOrigin)}/tools</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>`,
    ...GUIDE_LIST.map(
      (g) =>
        `  <url>\n    <loc>${xmlEscape(siteOrigin)}${xmlEscape(g.path)}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`,
    ),
    ...topicUrls,
    ...works.map((w) => {
      let date;
      try {
        date = new Date(w.created_at || Date.now()).toISOString().split("T")[0];
      } catch {
        date = new Date().toISOString().split("T")[0];
      }
      return `  <url>\n    <loc>${xmlEscape(siteOrigin)}/work/${xmlEscape(w.id)}</loc>\n    <lastmod>${date}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`;
    }),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      const siteOrigin = env.SITE_ORIGIN || url.origin;
      const isSandboxRequest =
        env.DEMO_ONLY === "true" ||
        Boolean(env.SANDBOX_ORIGIN && url.origin === env.SANDBOX_ORIGIN);

      if (isSandboxRequest) {
        if (url.pathname === "/preview" && ["GET", "HEAD"].includes(request.method)) {
          const allowedAncestors = [
            env.SITE_ORIGIN,
            "https://onehtmlapp.com",
            "https://www.onehtmlapp.com",
            "https://onehtml.onehtml.workers.dev",
            "http://127.0.0.1:4391",
            "http://localhost:4391",
            "http://43.161.242.122:4391",
          ].filter(Boolean);
          const frameAncestorsOrigin = Array.from(new Set(allowedAncestors)).join(" ");
          return demoResponse(previewRunnerHtml(env.SITE_ORIGIN || siteOrigin), frameAncestorsOrigin);
        }
        if (url.pathname === "/robots.txt" && ["GET", "HEAD"].includes(request.method)) {
          return new Response("User-agent: *\nDisallow: /\n", {
            status: 200,
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
              "Cache-Control": "public, max-age=86400",
            },
          });
        }
        const match = url.pathname.match(/^\/play\/([A-Za-z0-9_.-]+)$/);
        if (!match || request.method !== "GET")
          return new Response("Not found", {
            status: 404,
            headers: {
              "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
            },
          });
        if (url.search) fail(403, "Play links do not accept query parameters.");
        await throttle(request, env, "play-fetch", 120, 60000);
        const payload = await readPlayTicket(env.PLAY_TOKEN_SECRET, match[1]);
        const work = await findWork(env, payload.wid);
        const version = await selectedVersion(env, work, payload.vid);
        if (version.sha256 !== payload.sha)
          fail(403, "This play link is no longer valid.");
        if (payload.aud === "public") {
          if (
            work.status !== "published" ||
            version.status !== "published" ||
            work.current_version_id !== version.id
          )
            fail(403, "This play link is no longer valid.");
        } else {
          const session = await env.DB.prepare(
            "SELECT s.token_hash FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.role='admin'",
          )
            .bind(payload.sid, Date.now())
            .first();
          if (!session) fail(403, "The review session has ended.");
        }
        const html = await readVersionHtml(version, env);
        if ((await hash(html)) !== payload.sha)
          fail(409, "The stored file no longer matches its archived version.");
        return demoResponse(html, payload.site);
      }

      if (url.pathname.startsWith("/api/")) return await api(request, env, url);
      if (url.pathname.startsWith("/play/"))
        return new Response("Open this work from its isolated player.", {
          status: 403,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
          },
        });

      if (url.pathname === GSC_VERIFICATION_PATH && ["GET", "HEAD"].includes(request.method)) {
        return new Response(
          request.method === "HEAD" ? null : GSC_VERIFICATION_BODY,
          {
            status: 200,
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              "Cache-Control": "public, max-age=3600",
              "X-Content-Type-Options": "nosniff",
            },
          },
        );
      }

      if (url.pathname === "/robots.txt" && ["GET", "HEAD"].includes(request.method)) {
        const robots = [
          "User-agent: *",
          "Allow: /",
          "Disallow: /api/",
          "Disallow: /play/",
          "",
          `Sitemap: ${siteOrigin}/sitemap.xml`,
          `# LLMs: ${siteOrigin}/llms.txt`,
          `# Feed: ${siteOrigin}/feed.xml`,
        ].join("\n");
        return new Response(robots + "\n", {
          status: 200,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=86400",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }

      if (url.pathname === "/llms.txt" && ["GET", "HEAD"].includes(request.method)) {
        return await renderLlmsTxt(env, siteOrigin);
      }

      if (url.pathname === "/feed.xml" && ["GET", "HEAD"].includes(request.method)) {
        return await renderFeedXml(env, siteOrigin);
      }

      if (url.pathname === "/sitemap.xml" && ["GET", "HEAD"].includes(request.method)) {
        return await renderSitemap(env, siteOrigin);
      }

      if ((url.pathname === "/" || url.pathname === "/index.html") && ["GET", "HEAD"].includes(request.method)) {
        return await renderHome(env, siteOrigin);
      }

      const mappedCategory = CATEGORY_ROUTE_MAP[url.pathname];
      if (mappedCategory && ["GET", "HEAD"].includes(request.method)) {
        return await renderCategoryLanding(mappedCategory, env, siteOrigin);
      }

      if (
        (url.pathname === "/category" ||
          url.pathname.startsWith("/category/") ||
          url.pathname === "/tag" ||
          url.pathname.startsWith("/tag/")) &&
        ["GET", "HEAD"].includes(request.method)
      ) {
        const normalizedPath = url.pathname.replace(/\/+$/, "").toLowerCase();
        const redirectTarget =
          CATEGORY_ALIAS_REDIRECTS[normalizedPath] ||
          TAG_ALIAS_REDIRECTS[normalizedPath];
        if (redirectTarget) {
          return new Response(null, {
            status: 301,
            headers: {
              Location: `${siteOrigin}${redirectTarget}`,
              "Cache-Control": "public, max-age=86400",
              "X-Content-Type-Options": "nosniff",
            },
          });
        }
        return new Response("Not found", { status: 404 });
      }

      if (url.pathname === "/card" && ["GET", "HEAD"].includes(request.method)) {
        return renderHolidayCardPage(url, siteOrigin, mainCsp);
      }

      if (url.pathname === "/holiday-card" && ["GET", "HEAD"].includes(request.method)) {
        return new Response(null, {
          status: 301,
          headers: {
            Location: `${siteOrigin}/card${url.search}`,
            "Cache-Control": "public, max-age=86400",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }

      const coverMatch = url.pathname.match(/^\/cover\/([a-z0-9-]+)\.svg$/);
      if (coverMatch && ["GET", "HEAD"].includes(request.method)) {
        const requestedId = coverMatch[1];
        if (WORK_ID_REDIRECTS[requestedId]) {
          return new Response(null, {
            status: 301,
            headers: {
              Location: `${siteOrigin}/cover/${WORK_ID_REDIRECTS[requestedId]}.svg`,
              "Cache-Control": "public, max-age=86400",
              "X-Content-Type-Options": "nosniff",
              "X-Robots-Tag": "noindex",
            },
          });
        }
        const work = await env.DB.prepare(
          `SELECT w.id, w.title, w.description, w.category, w.credit, w.status, w.current_version_id, w.object_key, w.builtin_path,
            COALESCE(NULLIF(w.content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=w.current_version_id), 0) AS content_bytes
          FROM works w WHERE w.id=? AND w.status='published'`,
        )
          .bind(requestedId)
          .first();
        if (!work) {
          return new Response("Not found", {
            status: 404,
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "X-Content-Type-Options": "nosniff",
              "X-Robots-Tag": "noindex",
            },
          });
        }
        let htmlSource = "";
        try {
          const version = await env.DB.prepare(
            "SELECT object_key, builtin_path FROM work_versions WHERE id=?",
          )
            .bind(work.current_version_id)
            .first();
          htmlSource = await readVersionHtml(version || work, env);
        } catch {}
        return renderDynamicCoverSvg(work, htmlSource);
      }

      if (url.pathname === "/launch" && ["GET", "HEAD"].includes(request.method)) {
        return await renderLaunch(env, siteOrigin);
      }

      const guideCandidate = url.pathname.replace(/^\//, "");
      if (!guideCandidate.includes("/") && getGuideConfig(guideCandidate) && ["GET", "HEAD"].includes(request.method)) {
        return await renderGuideLanding(guideCandidate, env, siteOrigin);
      }

      if (url.pathname.startsWith("/collections/") && ["GET", "HEAD"].includes(request.method)) {
        const colMatch = url.pathname.match(/^\/collections\/([a-z0-9-]+)\/?$/);
        if (colMatch && getTopicConfig(colMatch[1])) {
          return new Response(null, {
            status: 301,
            headers: {
              Location: `${siteOrigin}/topics/${colMatch[1]}`,
              "Cache-Control": "public, max-age=86400",
              "X-Content-Type-Options": "nosniff",
            },
          });
        }
        return new Response("Not found", { status: 404 });
      }

      if (url.pathname === "/leaderboard" && ["GET", "HEAD"].includes(request.method)) {
        return await renderLeaderboard(env, siteOrigin);
      }

      if (url.pathname.startsWith("/topics/") && ["GET", "HEAD"].includes(request.method)) {
        const topicMatch = url.pathname.match(/^\/topics\/([a-z0-9-]+)$/);
        if (!topicMatch) {
          return new Response("Not found", { status: 404 });
        }
        return await renderTopicsLanding(topicMatch[1], env, siteOrigin);
      }

      if (url.pathname === "/preview" && ["GET", "HEAD"].includes(request.method)) {
        const workParam = url.searchParams.get("work");
        if (workParam && WORK_ID_REDIRECTS[workParam]) {
          const redirectedUrl = new URL(`${siteOrigin}/preview`);
          url.searchParams.forEach((value, key) => {
            redirectedUrl.searchParams.set(
              key,
              key === "work" ? WORK_ID_REDIRECTS[workParam] : value,
            );
          });
          return new Response(null, {
            status: 301,
            headers: {
              Location: redirectedUrl.toString(),
              "Cache-Control": "public, max-age=86400",
              "X-Content-Type-Options": "nosniff",
            },
          });
        }
        return await renderPreview(env, siteOrigin);
      }

      const badgeMatch = url.pathname.match(/^\/badge\/([a-z0-9-]+)\.svg$/);
      if (badgeMatch && ["GET", "HEAD"].includes(request.method)) {
        const requestedId = badgeMatch[1];
        if (WORK_ID_REDIRECTS[requestedId]) {
          return new Response(null, {
            status: 301,
            headers: {
              Location: `${siteOrigin}/badge/${WORK_ID_REDIRECTS[requestedId]}.svg`,
              "Cache-Control": "public, max-age=86400",
              "X-Content-Type-Options": "nosniff",
              "X-Robots-Tag": "noindex",
            },
          });
        }
        const work = await env.DB.prepare(
          `SELECT w.id, w.title, w.title_zh, w.status,
            COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'play:' || w.id), 0) AS plays,
            COALESCE(NULLIF(w.content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=w.current_version_id), 0) AS content_bytes
          FROM works w WHERE w.id=? AND w.status='published'`,
        )
          .bind(requestedId)
          .first();
        if (!work) {
          return new Response("Not found", {
            status: 404,
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "X-Content-Type-Options": "nosniff",
              "X-Robots-Tag": "noindex",
            },
          });
        }
        return renderWorkBadgeSvg(work, request);
      }

      const embedMatch = url.pathname.match(/^\/embed\/([a-z0-9-]+)\/?$/);
      if (embedMatch && ["GET", "HEAD"].includes(request.method)) {
        const requestedId = embedMatch[1];
        if (WORK_ID_REDIRECTS[requestedId]) {
          return new Response(null, {
            status: 301,
            headers: {
              Location: `${siteOrigin}/embed/${WORK_ID_REDIRECTS[requestedId]}${url.search}`,
              "Cache-Control": "public, max-age=86400",
              "X-Content-Type-Options": "nosniff",
            },
          });
        }
        const work = await env.DB.prepare(
          "SELECT * FROM works WHERE id=? AND status='published'",
        )
          .bind(requestedId)
          .first();
        if (!work) {
          return new Response("Not found", { status: 404 });
        }
        return await renderEmbedWork(work, env, siteOrigin);
      }

      const workMatch = url.pathname.match(/^\/work\/([a-z0-9-]+)\/?$/);
      if (workMatch && ["GET", "HEAD"].includes(request.method)) {
        const requestedId = workMatch[1];
        if (WORK_ID_REDIRECTS[requestedId]) {
          return new Response(null, {
            status: 301,
            headers: {
              Location: `${siteOrigin}/work/${WORK_ID_REDIRECTS[requestedId]}${url.search}`,
              "Cache-Control": "public, max-age=86400",
              "X-Content-Type-Options": "nosniff",
            },
          });
        }
        const work = await env.DB.prepare(
          `SELECT w.*,
            ((SELECT COUNT(*) FROM votes v WHERE v.work_id=w.id) + COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'guest_like:' || w.id), 0)) AS likes,
            (SELECT COUNT(*) FROM comments c WHERE c.work_id=w.id AND c.status='visible') AS comment_count,
            COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'play:' || w.id), 0) AS plays,
            COALESCE((SELECT MAX(s.amount_cents) FROM sponsor_requests s WHERE s.work_id=w.id AND s.status='contacted'), 0) AS sponsor_amount_cents,
            COALESCE(NULLIF(w.content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=w.current_version_id), 0) AS content_bytes,
            COALESCE(NULLIF(w.license, ''), (SELECT v.license FROM work_versions v WHERE v.id=w.current_version_id), '') AS license
          FROM works w WHERE w.id=? AND w.status='published'`,
        )
          .bind(requestedId)
          .first();
        if (work) {
          return await renderWorkDetail(work, env, siteOrigin);
        }
        return new Response("Not found", {
          status: 404,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "X-Robots-Tag": "noindex, nofollow",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }

      const response = await env.ASSETS.fetch(request);
      const headers = new Headers(response.headers);
      headers.set(
        "Content-Security-Policy",
        mainCsp +
          (env.SANDBOX_ORIGIN
            ? `; frame-src 'self' ${env.SANDBOX_ORIGIN}`
            : "; frame-src 'self'"),
      );
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
      return new Response(response.body, { status: response.status, headers });
    } catch (error) {
      if (!error.status) console.error("Request failed:", error.message);
      const extraHeaders = env.DEMO_ONLY === "true"
        ? { "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet" }
        : {};
      return json(
        {
          error: error.status
            ? error.message
            : "Something went wrong. Please try again.",
        },
        error.status || 500,
        extraHeaders,
      );
    }
  },
};
