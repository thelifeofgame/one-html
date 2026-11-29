import { previewRunnerHtml } from "./preview-runner.js";
import { getWorkEnrichedDetails } from "./seo-meta.js";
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

const RESERVED_WORK_SLUGS = new Set([
  "games",
  "experiments",
  "tools",
  "topics",
  "leaderboard",
  "preview",
  "api",
  "work",
  "embed",
  "play",
  "admin",
  "category",
  "tag",
  "feed",
  "sitemap",
  "robots",
  "llms",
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
  return {
    ...safe,
    likes,
    plays,
    content_bytes: contentBytes,
    sponsor_amount_cents: sponsorAmount,
    sponsored: sponsorAmount > 0,
    original:
      Boolean(builtin_path) ||
      (!work.author_id && work.credit === "OneHTML Lab"),
  };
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
  return json({ id: workId, version_id: versionId, status: "pending" }, 201);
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
      !user.password_hash ||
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

async function totalLikesForWork(env, workId) {
  const row = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM votes WHERE work_id=?) + COALESCE((SELECT vc.count FROM visit_counts vc WHERE vc.id = 'guest_like:' || ?), 0) AS count`,
  )
    .bind(workId, workId)
    .first();
  return Number(row?.count) || 0;
}

async function api(request, env, url) {
  if (!["GET", "POST", "DELETE"].includes(request.method))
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
      title: work.title,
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
    const user = await member(request, env);
    await throttle(request, env, "sponsor", 5, DAY, user.id);
    const data = await body(request, 5000);
    const work = await published(env, clean(data.work_id, 80));
    const email = clean(data.email, 254);
    const amount = data.amount_cents;
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !Number.isInteger(amount) ||
      amount < 500 ||
      amount > 1000000
    )
      fail(400, "Enter a valid contact email and an offer of at least $5.");
    if (work.author_id !== user.id && user.role !== "admin")
      fail(403, "You can request promotion for your own published work.");
    await env.DB.prepare(
      "INSERT INTO sponsor_requests (id,user_id,work_id,email,amount_cents,note,created_at) VALUES (?,?,?,?,?,?,?)",
    )
      .bind(
        id(),
        user.id,
        work.id,
        email,
        amount,
        clean(data.note, 1000),
        Date.now(),
      )
      .run();
    return json({ ok: true, payment_collected: false }, 201);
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
      "Play instant single-file HTML5 games, retro WebGL 3D FPS, and AI-generated arcade classics directly in your browser. Zero installs, isolated sandbox runtime.",
    heading: "Single-File HTML5 Games & Browser Arcade",
  },
  visual: {
    path: "/experiments",
    label: "Experiments",
    title: "Interactive HTML5 Visual Experiments, WebGL Shaders & 3D Physics — OneHTML",
    description:
      "Explore interactive WebGL fluid simulations, Three.js 3D dioramas, falling-sand physics toys, and generative AI visual experiments in single-file HTML.",
    heading: "Interactive Visual Experiments & Simulations",
  },
  tool: {
    path: "/tools",
    label: "Little tools",
    title: "Zero-Dependency Single-File HTML5 Web Tools & Developer Utilities — OneHTML",
    description:
      "Use lightweight single-file HTML5 web tools, Markdown mindmaps, JSON & Regex workbenches, and CSS studios in an offline-capable zero-trust browser sandbox.",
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
  const coverUrl = resolveCoverUrl(work, siteOrigin);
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

  const titleText = `${work.title} — OneHTML`;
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
    `<meta name="description" content="${htmlEscape(metaDescription)}" />`,
    `<link rel="canonical" href="${htmlEscape(workUrl)}" />`,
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
      COALESCE(NULLIF(w.content_bytes, 0), (SELECT v.content_bytes FROM work_versions v WHERE v.id=w.current_version_id), 0) AS content_bytes
      FROM works w WHERE w.status='published' AND w.id != ?
      ORDER BY CASE WHEN w.category = ? THEN 0 ELSE 1 END, w.created_at DESC LIMIT 6`,
    )
      .bind(work.id, work.category)
      .all(),
    env.DB.prepare(
      `SELECT c.id, c.body, c.created_at, u.display_name, u.handle, c.user_id FROM comments c JOIN users u ON u.id=c.user_id WHERE c.work_id=? AND c.status='visible' ORDER BY c.created_at DESC LIMIT 20`,
    )
      .bind(work.id)
      .all(),
  ]);

  const otherWorks = otherWorksRes.results || [];
  const initialComments = commentsRes.results || [];

  const relatedCards = otherWorks
    .map((w) => {
      const wCover = resolveCoverUrl(w, siteOrigin);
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
        <button class="button button-outline" type="button" data-action="prev-work" title="Previous creation (←)">← <span>Prev</span></button>
        <button class="button button-outline" type="button" data-action="next-work" title="Next creation (→)"><span>Next</span> →</button>
        <button class="button button-outline" data-like="${htmlEscape(work.id)}" aria-label="Like ${htmlEscape(work.title)}">♥ <span>${likesCount}</span></button>
        <button class="button button-outline" data-save="${htmlEscape(work.id)}"><span>Save</span></button>
        <button class="button button-outline" type="button" data-action="showcase-reload-player" data-target-work="${htmlEscape(work.id)}" title="Reload sandbox">↻ <span>Reload</span></button>
        <button class="button button-outline" data-action="showcase-fullscreen" data-target-work="${htmlEscape(work.id)}">Fullscreen</button>
        <a class="button button-outline" href="${siteOrigin}/preview?work=${htmlEscape(work.id)}" data-open-preview="${htmlEscape(work.id)}">Open in Preview</a>
        ${officialUrl ? `<a class="button button-primary" href="${htmlEscape(officialUrl)}" target="_blank" rel="noopener">Visit Official Website ↗</a>` : ""}
        <a class="button button-outline" href="/api/works/${htmlEscape(work.id)}/download" download="${htmlEscape(work.id)}.html" data-download-work="${htmlEscape(work.id)}">⬇ Download .html</a>
        <button class="button button-outline" type="button" data-copy-prompt="${htmlEscape(work.id)}">✨ Copy AI Prompt</button>
        <button class="button button-outline" data-action="share" data-share-work="${htmlEscape(work.id)}">Share &amp; Embed</button>
        <button class="button button-outline" id="showcase-stop-player" data-action="showcase-stop-player" hidden>End play</button>
        <button class="button button-soft" data-sponsor-work="${htmlEscape(work.id)}">✳ Promote this work</button>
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
              ${tags.map((t) => `<span class="tech-tag">${htmlEscape(t)}</span>`).join("\n              ")}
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
            <button class="button button-outline form-full" data-sponsor-work="${htmlEscape(work.id)}">✳ Promote this work · 申请首页 7 天置顶（$5 起）</button>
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

  return new Response(modified, { status: 200, headers });
}


async function renderHome(env, siteOrigin) {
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
      ORDER BY sponsor_amount_cents DESC, likes DESC, w.created_at ASC`,
    ).all()
  ).results || [];

  const titleText = "OneHTML - Run, Host & Share Single-File HTML5 & AI Web Apps Online";
  const descText = "Run, host & share single-file HTML5 & AI web apps online. Discover interactive web tools, lightweight games, and creative experiments in an isolated sandbox.";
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

  modified = modified.replace("<head>", `<head>\n    ${seoTags}`);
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

  const works = allWorks.filter((w) => workMatchesTopic(w, config));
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
      const wCover = resolveCoverUrl(w, siteOrigin);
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
      const wCover = resolveCoverUrl(w, siteOrigin);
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
    await env.DB.prepare(
      "SELECT id, title, description, category, credit FROM works WHERE status='published' ORDER BY CASE category WHEN 'game' THEN 0 WHEN 'visual' THEN 1 ELSE 2 END, created_at ASC",
    ).all()
  ).results || [];

  const games = works.filter((w) => w.category === "game");
  const experiments = works.filter((w) => w.category === "visual");
  const tools = works.filter((w) => w.category === "tool");

  const formatWorkLine = (w) =>
    `- [${w.title}](${siteOrigin}/work/${w.id}): ${w.description || "Single-file HTML5 creation"} (by ${w.credit || "OneHTML Creator"})`;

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
    `- [Community Leaderboard](${siteOrigin}/leaderboard): Browse the top-ranked and most-played single-file HTML5 creations on OneHTML.`,
    `- [Online HTML Preview & AI Artifact Sandbox Runner](${siteOrigin}/preview): Paste, edit, and run single-file HTML5 and AI artifacts in an isolated sandbox.`,
    `- [Single-File HTML5 Games](${siteOrigin}/games): Instant browser arcade games, 3D WebGL FPS, and retro classics.`,
    `- [Interactive Visual Experiments](${siteOrigin}/experiments): WebGL fluid shaders, Three.js 3D scenes, physics simulations, and generative art.`,
    `- [Single-File HTML5 Web Tools](${siteOrigin}/tools): Zero-dependency developer utilities, Markdown mindmaps, JSON/Regex labs, and CSS studios.`,
    `- [OneHTML RSS 2.0 Feed](${siteOrigin}/feed.xml): Subscribe to newly published single-file HTML5 creations and AI web artifacts.`,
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
    await env.DB.prepare(
      "SELECT id, title, description, category, credit, created_at FROM works WHERE status='published' ORDER BY created_at DESC LIMIT 100",
    ).all()
  ).results || [];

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
    const desc = `${w.description || "Single-file HTML5 creation"} — Created by ${w.credit || "OneHTML Creator"}.`;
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

async function renderEmbedWork(work, env, siteOrigin) {
  const coverUrl = resolveCoverUrl(work, siteOrigin);
  const workUrl = `${siteOrigin}/work/${work.id}`;
  const previewUrl = `${siteOrigin}/preview?work=${encodeURIComponent(work.id)}`;
  const sandboxOrigin = env.SANDBOX_ORIGIN || "";

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${htmlEscape(work.title)} — Embed · OneHTML</title>
    <link rel="canonical" href="${htmlEscape(workUrl)}" />
    <link rel="stylesheet" href="/embed.css?v=20261122a" />
    <script type="module" src="/embed.js?v=20261122a"></script>
  </head>
  <body>
    <div class="embed-shell">
      <div
        class="embed-stage"
        id="embed-stage"
        data-work-id="${htmlEscape(work.id)}"
        data-work-title="${htmlEscape(work.title)}"
        data-sandbox-origin="${htmlEscape(sandboxOrigin)}"
      >
        <img class="embed-cover" src="${htmlEscape(coverUrl)}" alt="${htmlEscape(work.title)}" loading="eager" decoding="async" />
        <div class="embed-overlay">
          <h1 class="embed-title">${htmlEscape(work.title)}</h1>
          <button type="button" class="embed-play-btn" id="embed-play-btn">▶ Play in Sandbox</button>
        </div>
      </div>
      <footer class="embed-bar">
        <a href="${htmlEscape(workUrl)}" target="_blank" rel="noopener noreferrer">
          <span class="embed-brand-mark">✳</span>Hosted on OneHTML
        </a>
        <div class="embed-links">
          <a class="embed-work-link" href="${htmlEscape(workUrl)}" target="_blank" rel="noopener noreferrer">${htmlEscape(work.title)}</a>
          <a href="${htmlEscape(previewUrl)}" target="_blank" rel="noopener noreferrer">Open in Preview ↗</a>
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
    },
  });
}

async function renderPreview(env, siteOrigin) {
  const baseAsset = await env.ASSETS.fetch(new Request(`${siteOrigin}/index.html`));
  const baseHtml = await baseAsset.text();

  const titleText = "Online HTML Preview & AI Artifact Sandbox Runner — OneHTML";
  const descText =
    "Paste and run single-file HTML5, Claude Artifacts, and GPT web demos online in OneHTML's isolated dual-domain sandbox runner. Zero setup, strict CSP, instant live preview.";
  const previewUrl = `${siteOrigin}/preview`;
  const defaultOgImage = `${siteOrigin}/covers/default-og.png`;

  const schema = {
    "@context": "https://schema.org",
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
        <h1>OneHTML Online HTML5 &amp; AI Artifact Preview Sandbox</h1>
        <p>Run single-file HTML5 apps, Claude Artifacts, and GPT web demos directly in a zero-trust dual-domain browser sandbox with strict CSP isolation.</p>
        <p><a href="${siteOrigin}/">Browse all single-file HTML creations on OneHTML</a></p>
      </section>
    </noscript>`;

  modified = modified.replace('<main id="main-content">', `<main id="main-content">\n    ${previewNoscript}`);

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

async function renderSitemap(env, siteOrigin) {
  const works = (
    await env.DB.prepare(
      "SELECT id, created_at FROM works WHERE status='published' ORDER BY created_at DESC",
    ).all()
  ).results || [];

  const topicUrls = TOPIC_LIST.map(
    (topic) =>
      `  <url>\n    <loc>${xmlEscape(siteOrigin)}${xmlEscape(topic.path)}</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.85</priority>\n  </url>`,
  );

  const urls = [
    `  <url>\n    <loc>${xmlEscape(siteOrigin)}/</loc>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>`,
    `  <url>\n    <loc>${xmlEscape(siteOrigin)}/leaderboard</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>`,
    `  <url>\n    <loc>${xmlEscape(siteOrigin)}/preview</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`,
    `  <url>\n    <loc>${xmlEscape(siteOrigin)}/games</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>`,
    `  <url>\n    <loc>${xmlEscape(siteOrigin)}/experiments</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>`,
    `  <url>\n    <loc>${xmlEscape(siteOrigin)}/tools</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n  </url>`,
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
