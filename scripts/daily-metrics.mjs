#!/usr/bin/env node
/**
 * OneHTML & Reap Daily Read-Only Metrics Collector & Snapshot Maintainer
 *
 * Strictly read-only against production SQLite and Caddy access logs.
 * NEVER requests GET /api/works or any live website endpoint.
 * NEVER outputs secrets, tokens, cookies, password hashes, or user emails.
 *
 * Usage:
 *   node scripts/daily-metrics.mjs [--write-snapshot] [--pretty] [--no-github] [--snapshot-file <path>]
 */

import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const PROJECT_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DEFAULT_DB_PATH = path.join(PROJECT_ROOT, ".data", "onehtml.sqlite");
const DEFAULT_SNAPSHOT_PATH = path.join(PROJECT_ROOT, ".data", "daily-metrics-snapshots.jsonl");
const REAP_LOG_PATH = "/var/log/caddy/reap.log";
const ONEHTML_LOG_PATH = "/var/log/caddy/onehtmlapp.log";
const SANDBOX_LOG_PATH = "/var/log/caddy/onehtmlapp-sandbox.log";
const SEED_VISIT_OFFSET = 20000;
const CST_OFFSET_MS = 8 * 3600 * 1000;

// Historical anchor snapshots (verified from docs/daily-growth-log.md, 2026-12-14 weekly audit, and 2026-12-16 baseline)
const HISTORICAL_ANCHORS = [
  {
    date: "2026-11-19",
    captured_at_cst: "2026-11-19 08:00:00+08:00",
    source: "historical_anchor",
    onehtmlapp: {
      total_visits_raw: 20127,
      real_visits_total: 127,
      visits_24h_strict: 127,
      plays_total: null,
      published_works: 13,
      pending_works: 0,
      users_total: null,
      votes_total: null,
      favorites_total: null,
      comments_total: null,
      sponsor_pending: 1,
      github_stars: null,
    },
    reap: null,
  },
  {
    date: "2026-11-20",
    captured_at_cst: "2026-11-20 08:00:00+08:00",
    source: "historical_anchor",
    onehtmlapp: {
      total_visits_raw: 20195,
      real_visits_total: 195,
      visits_24h_strict: 83,
      plays_total: null,
      published_works: 13,
      pending_works: 0,
      users_total: null,
      votes_total: null,
      favorites_total: null,
      comments_total: null,
      sponsor_pending: 1,
      github_stars: null,
    },
    reap: null,
  },
  {
    date: "2026-11-21",
    captured_at_cst: "2026-11-21 08:00:00+08:00",
    source: "historical_anchor",
    onehtmlapp: {
      total_visits_raw: 20299,
      real_visits_total: 299,
      visits_24h_strict: 107,
      plays_total: null,
      published_works: 16,
      pending_works: 0,
      users_total: null,
      votes_total: null,
      favorites_total: null,
      comments_total: null,
      sponsor_pending: 1,
      github_stars: null,
    },
    reap: null,
  },
  {
    date: "2026-11-22",
    captured_at_cst: "2026-11-22 08:00:00+08:00",
    source: "historical_anchor",
    onehtmlapp: {
      total_visits_raw: 20329,
      real_visits_total: 329,
      visits_24h_strict: 30,
      plays_total: null,
      published_works: 19,
      pending_works: 0,
      users_total: null,
      votes_total: null,
      favorites_total: null,
      comments_total: null,
      sponsor_pending: 1,
      github_stars: null,
    },
    reap: null,
  },
  {
    date: "2026-11-23",
    captured_at_cst: "2026-11-23 08:00:00+08:00",
    source: "historical_anchor",
    onehtmlapp: {
      total_visits_raw: 20359,
      real_visits_total: 359,
      visits_24h_strict: 30,
      plays_total: 0,
      published_works: 22,
      pending_works: 0,
      users_total: null,
      votes_total: null,
      favorites_total: null,
      comments_total: null,
      sponsor_pending: 1,
      github_stars: null,
    },
    reap: null,
  },
  {
    date: "2026-11-25",
    captured_at_cst: "2026-11-25 08:00:00+08:00",
    source: "historical_anchor",
    onehtmlapp: {
      total_visits_raw: 20391,
      real_visits_total: 391,
      visits_24h_strict: 10,
      plays_total: 5,
      published_works: 26,
      pending_works: 0,
      users_total: null,
      votes_total: null,
      favorites_total: null,
      comments_total: null,
      sponsor_pending: 1,
      github_stars: null,
    },
    reap: null,
  },
  {
    date: "2026-11-27",
    captured_at_cst: "2026-11-27 08:00:00+08:00",
    source: "historical_anchor",
    onehtmlapp: {
      total_visits_raw: 20433,
      real_visits_total: 433,
      visits_24h_strict: 19,
      plays_total: 10,
      published_works: 27,
      pending_works: 0,
      users_total: null,
      votes_total: null,
      favorites_total: null,
      comments_total: null,
      sponsor_pending: 1,
      github_stars: null,
    },
    reap: null,
  },
  {
    date: "2026-12-07",
    captured_at_cst: "2026-12-07 12:20:00+08:00",
    source: "historical_anchor",
    onehtmlapp: {
      total_visits_raw: 20674,
      real_visits_total: 674,
      visits_24h_strict: null,
      plays_total: 107,
      published_works: 30,
      pending_works: 0,
      users_total: 2,
      votes_total: 1,
      favorites_total: 0,
      comments_total: 2,
      sponsor_pending: 1,
      github_stars: 1,
    },
    reap: null,
  },
  {
    date: "2026-12-14",
    captured_at_cst: "2026-12-14 10:13:00+08:00",
    source: "historical_anchor",
    onehtmlapp: {
      total_visits_raw: 20755,
      real_visits_total: 755,
      visits_24h_strict: null,
      plays_total: 116,
      published_works: 30,
      pending_works: 0,
      users_total: 2,
      votes_total: 1,
      favorites_total: 0,
      comments_total: 2,
      sponsor_pending: 1,
      github_stars: 1,
    },
    reap: null,
  },
  {
    date: "2026-12-16",
    captured_at_cst: "2026-12-16 11:17:00+08:00",
    source: "historical_anchor",
    onehtmlapp: {
      total_visits_raw: 20810,
      real_visits_total: 810,
      visits_24h_strict: 26,
      visits_25h_window: 27,
      plays_total: 129,
      published_works: 30,
      pending_works: 0,
      users_total: 2,
      google_auth_total: 1,
      votes_total: 1,
      guest_likes_total: 0,
      favorites_total: 0,
      comments_total: 2,
      reports_total: 0,
      sponsor_pending: 1,
      github_stars: 1,
      github_forks: 0,
      github_issues: 0,
    },
    reap: {
      github_stars: 1,
      github_forks: 0,
      github_issues: 0,
      releases_total_downloads: 17,
      latest_release_tag: "v0.1.0",
      log_24h_total: 19,
      log_24h_200_ok: 13,
      log_24h_human_browser_200: 7,
      log_24h_404_noise: 4,
    },
  },
];

const SELF_PROBE_UA_RE = /(?:^curl\/|onehtml-daily-metrics)/i;
const BOT_UA_RE =
  /(?:bot|crawler|spider|slurp|chatgpt-user|oai-searchbot|gptbot|claudebot|anthropic-ai|perplexitybot|bytespider|semrush|ahrefs|mj12bot|dotbot|bingpreview|facebookexternalhit|twitterbot|linkedinbot|slackbot|discordbot|whatsapp|telegrambot|applebot|yandex|baiduspider|duckduckbot|sogou|exabot|facebot|ia_archiver|go-http-client|python-requests|python-urllib|aiohttp|httpx|wget|libwww-perl|scrapy|headlesschrome|phantomjs|selenium|playwright|puppeteer|palo alto networks|cortex-xpanse|censys|shodan|zgrab|masscan|nmap|nikto|nuclei|sqlmap|curl\/|axios\/|node-fetch|undici|java\/|okhttp|ruby|php\/|l9explore|l9scan|internetmeasurement|expanse|netcraft|uptime|pingdom|statuscake|datadog|newrelic|monitoring)/i;
const NON_PAGE_URI_RE = /^\/(?:robots\.txt|sitemap\.xml|ads\.txt|favicon\.ico|apple-touch-icon[^/]*|google[a-z0-9]+\.html)(?:\?|$)/i;

function toCstIso(ms) {
  const d = new Date(ms + CST_OFFSET_MS);
  return d.toISOString().replace("T", " ").slice(0, 19) + "+08:00";
}

function toCstDate(ms) {
  return new Date(ms + CST_OFFSET_MS).toISOString().slice(0, 10);
}

function toCstHour(ms) {
  return new Date(ms + CST_OFFSET_MS).toISOString().replace("T", " ").slice(0, 13) + ":00";
}

function parseArgs(argv) {
  const opts = {
    writeSnapshot: false,
    pretty: false,
    noGithub: false,
    snapshotFile: DEFAULT_SNAPSHOT_PATH,
    dbPath: DEFAULT_DB_PATH,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--write-snapshot") opts.writeSnapshot = true;
    else if (a === "--pretty") opts.pretty = true;
    else if (a === "--no-github") opts.noGithub = true;
    else if (a === "--snapshot-file" && argv[i + 1]) opts.snapshotFile = path.resolve(argv[++i]);
    else if (a === "--db" && argv[i + 1]) opts.dbPath = path.resolve(argv[++i]);
  }
  return opts;
}

function checkLogAccess(filePath) {
  try {
    const st = fs.statSync(filePath);
    let readable = false;
    try {
      fs.accessSync(filePath, fs.constants.R_OK);
      readable = true;
    } catch {
      readable = false;
    }
    return {
      path: filePath,
      exists: true,
      readable,
      mode_octal: "0" + (st.mode & 0o777).toString(8),
      size_bytes: st.size,
      mtime_cst: toCstIso(st.mtimeMs),
    };
  } catch (err) {
    return {
      path: filePath,
      exists: false,
      readable: false,
      error: err.code || err.message,
    };
  }
}

function collectOneHtmlSqlite(dbPath, nowMs) {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const d24 = nowMs - 24 * 3600 * 1000;
    const d7 = nowMs - 7 * 24 * 3600 * 1000;
    const d30 = nowMs - 30 * 24 * 3600 * 1000;

    const totalRow = db.prepare("SELECT count, updated_at FROM visit_counts WHERE id='total'").get();
    const totalRaw = Number(totalRow?.count ?? SEED_VISIT_OFFSET);
    const realTotal = Math.max(0, totalRaw - SEED_VISIT_OFFSET);
    const lastVisitAt = totalRow?.updated_at ? toCstIso(Number(totalRow.updated_at)) : null;

    const currentBucket = Math.floor(nowMs / 3600000);
    const minStrict24hBucket = currentBucket - 23;
    const dailyRows = db.prepare("SELECT bucket, count, expires_at FROM daily_visits ORDER BY CAST(bucket AS INTEGER) ASC").all();
    let visits25hWindow = 0;
    let visits24hStrict = 0;
    const hourlyBreakdown = [];
    for (const r of dailyRows) {
      const b = Number(r.bucket);
      const cnt = Number(r.count);
      const exp = Number(r.expires_at);
      if (exp > nowMs) {
        visits25hWindow += cnt;
      }
      if (b >= minStrict24hBucket && b <= currentBucket) {
        visits24hStrict += cnt;
      }
      hourlyBreakdown.push({
        bucket: b,
        hour_cst: toCstHour(b * 3600000),
        count: cnt,
        in_strict_24h: b >= minStrict24hBucket && b <= currentBucket,
        active_in_25h_window: exp > nowMs,
      });
    }

    const playRows = db.prepare("SELECT id, count, updated_at FROM visit_counts WHERE id LIKE 'play:%' ORDER BY count DESC").all();
    const playsTotal = playRows.reduce((sum, r) => sum + Number(r.count), 0);
    const playsUpdated24h = playRows
      .filter((r) => Number(r.updated_at) >= d24)
      .sort((a, b) => Number(b.updated_at) - Number(a.updated_at))
      .map((r) => ({
        work_id: r.id.slice(5),
        cumulative_plays: Number(r.count),
        last_played_cst: toCstIso(Number(r.updated_at)),
      }));
    const playsUpdated7d = playRows
      .filter((r) => Number(r.updated_at) >= d7)
      .sort((a, b) => Number(b.updated_at) - Number(a.updated_at))
      .map((r) => ({
        work_id: r.id.slice(5),
        cumulative_plays: Number(r.count),
        last_played_cst: toCstIso(Number(r.updated_at)),
      }));
    const topPlays = playRows.slice(0, 10).map((r) => ({
      work_id: r.id.slice(5),
      cumulative_plays: Number(r.count),
      last_played_cst: toCstIso(Number(r.updated_at)),
    }));

    const guestLikeRows = db.prepare("SELECT id, count, updated_at FROM visit_counts WHERE id LIKE 'guest_like:%'").all();
    const guestLikesTotal = guestLikeRows.reduce((sum, r) => sum + Number(r.count), 0);

    const worksSummaryRows = db
      .prepare("SELECT status, category, COUNT(*) AS cnt, MAX(created_at) AS last_created FROM works GROUP BY status, category")
      .all();
    const worksByStatus = { published: 0, pending: 0, rejected: 0 };
    const publishedByCategory = { game: 0, visual: 0, tool: 0 };
    for (const r of worksSummaryRows) {
      worksByStatus[r.status] = (worksByStatus[r.status] || 0) + Number(r.cnt);
      if (r.status === "published") {
        publishedByCategory[r.category] = Number(r.cnt);
      }
    }

    const recentWorks24h = db
      .prepare(
        "SELECT id, title, category, status, credit, content_bytes, created_at FROM works WHERE created_at >= ? ORDER BY created_at DESC",
      )
      .all(d24)
      .map((w) => ({
        id: w.id,
        title: w.title,
        category: w.category,
        status: w.status,
        credit: w.credit,
        content_bytes: Number(w.content_bytes),
        created_at_cst: toCstIso(Number(w.created_at)),
      }));

    const pendingWorksList = db
      .prepare(
        "SELECT id, title, category, credit, content_bytes, created_at FROM works WHERE status='pending' ORDER BY created_at DESC",
      )
      .all()
      .map((w) => ({
        id: w.id,
        title: w.title,
        category: w.category,
        credit: w.credit,
        content_bytes: Number(w.content_bytes),
        created_at_cst: toCstIso(Number(w.created_at)),
      }));

    const latestPublished = db
      .prepare("SELECT id, title, category, created_at FROM works WHERE status='published' ORDER BY created_at DESC LIMIT 1")
      .get();

    const usersStats = db
      .prepare(
        "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS d24, COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS d7, COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS d30 FROM users",
      )
      .get(d24, d7, d30);
    const recentUsers24h = db
      .prepare("SELECT handle, display_name, role, created_at FROM users WHERE created_at >= ? ORDER BY created_at DESC")
      .all(d24)
      .map((u) => ({
        handle: u.handle,
        display_name: u.display_name,
        role: u.role,
        created_at_cst: toCstIso(Number(u.created_at)),
      }));

    const googleAuthStats = db
      .prepare(
        "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS d24 FROM auth_identities",
      )
      .get(d24);
    const votesStats = db
      .prepare(
        "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS d24, COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS d7 FROM votes",
      )
      .get(d24, d7);
    const favStats = db
      .prepare(
        "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS d24, COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS d7 FROM favorites",
      )
      .get(d24, d7);
    const commentStats = db
      .prepare(
        "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS d24, COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS d7 FROM comments",
      )
      .get(d24, d7);
    const reportStats = db
      .prepare("SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN status='open' THEN 1 ELSE 0 END), 0) AS open_cnt FROM reports")
      .get();
    const sponsorStats = db
      .prepare(
        "SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END), 0) AS pending_cnt, COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS d24, COALESCE(SUM(amount_cents), 0) AS total_cents FROM sponsor_requests",
      )
      .get(d24);

    return {
      visits: {
        total_raw: totalRaw,
        seed_offset: SEED_VISIT_OFFSET,
        real_total: realTotal,
        last_visit_cst: lastVisitAt,
        last_24h_strict: visits24hStrict,
        last_25h_window: visits25hWindow,
        hourly_breakdown_cst: hourlyBreakdown,
      },
      plays: {
        total: playsTotal,
        unique_work_keys: playRows.length,
        updated_24h_count: playsUpdated24h.length,
        updated_24h: playsUpdated24h,
        updated_7d_count: playsUpdated7d.length,
        updated_7d_work_ids: playsUpdated7d.map((x) => x.work_id),
        top_10: topPlays,
      },
      content: {
        works_by_status: worksByStatus,
        published_by_category: publishedByCategory,
        latest_published: latestPublished
          ? {
              id: latestPublished.id,
              title: latestPublished.title,
              category: latestPublished.category,
              created_at_cst: toCstIso(Number(latestPublished.created_at)),
            }
          : null,
        recent_works_24h: recentWorks24h,
        pending_works: pendingWorksList,
      },
      community: {
        users_total: Number(usersStats.total),
        users_24h: Number(usersStats.d24),
        users_7d: Number(usersStats.d7),
        users_30d: Number(usersStats.d30),
        recent_users_24h: recentUsers24h,
        google_auth_total: Number(googleAuthStats.total),
        google_auth_24h: Number(googleAuthStats.d24),
        votes_total: Number(votesStats.total),
        votes_24h: Number(votesStats.d24),
        votes_7d: Number(votesStats.d7),
        guest_likes_total: guestLikesTotal,
        favorites_total: Number(favStats.total),
        favorites_24h: Number(favStats.d24),
        favorites_7d: Number(favStats.d7),
        comments_total: Number(commentStats.total),
        comments_24h: Number(commentStats.d24),
        comments_7d: Number(commentStats.d7),
        reports_total: Number(reportStats.total),
        reports_open: Number(reportStats.open_cnt),
        sponsor_total: Number(sponsorStats.total),
        sponsor_pending: Number(sponsorStats.pending_cnt),
        sponsor_24h: Number(sponsorStats.d24),
        sponsor_total_usd: Number(sponsorStats.total_cents) / 100,
      },
    };
  } finally {
    db.close();
  }
}

function classifyReapEntries(entries) {
  // First pass: detect spoofed-UA scanner/crawler IPs per CST day
  // An IP is marked suspicious for a CST date if on that date it hits 404/405 OR fetches /robots.txt or /sitemap.xml
  const suspiciousIpByDay = new Set();
  for (const e of entries) {
    if (e.is_self_probe) continue;
    const isScanStatus = e.status === 404 || e.status === 405;
    const isCrawlerMetaPath = /^\/(?:robots\.txt|sitemap\.xml)(?:\?|$)/i.test(e.uri);
    if (isScanStatus || isCrawlerMetaPath) {
      suspiciousIpByDay.add(`${e.date_cst}|${e.ip}`);
    }
  }

  for (const e of entries) {
    if (e.is_self_probe) {
      e.category = "self_probe";
    } else if (e.status === 404) {
      e.category = "noise_404_scan";
    } else if (e.status === 405 || e.status >= 400) {
      e.category = "noise_4xx_other";
    } else if (e.is_bot_ua || e.is_non_page_uri) {
      e.category = "crawler_or_meta";
    } else if (e.status === 200 && (e.method === "GET" || e.method === "HEAD")) {
      e.is_browser_200 = true;
      e.is_spoofed_scanner_ip = suspiciousIpByDay.has(`${e.date_cst}|${e.ip}`);
      e.category = e.is_spoofed_scanner_ip ? "browser_200_suspicious_ip" : "human_strict_200";
    } else {
      e.category = "other_valid";
    }
  }
  return entries;
}

function summarizeReapWindow(entries) {
  const nonSelf = entries.filter((e) => !e.is_self_probe);
  const selfProbes = entries.filter((e) => e.is_self_probe);

  const ok200 = nonSelf.filter((e) => e.status === 200);
  const ok200Ips = new Set(ok200.map((e) => e.ip));

  const home200 = ok200.filter((e) => e.path_only === "/");
  const home200Ips = new Set(home200.map((e) => e.ip));

  const browser200 = nonSelf.filter((e) => e.is_browser_200);
  const browser200Ips = new Set(browser200.map((e) => e.ip));

  const strictHuman200 = nonSelf.filter((e) => e.category === "human_strict_200");
  const strictHuman200Ips = new Set(strictHuman200.map((e) => e.ip));

  const suspiciousBrowser200 = nonSelf.filter((e) => e.category === "browser_200_suspicious_ip");
  const crawler200 = ok200.filter((e) => !e.is_browser_200);
  const noise404 = nonSelf.filter((e) => e.status === 404);
  const noise405 = nonSelf.filter((e) => e.status === 405);
  const status304 = nonSelf.filter((e) => e.status === 304);

  const referers = {};
  const utmSources = {};
  const countriesHuman = {};
  const top404Paths = {};

  for (const e of nonSelf) {
    if (e.status === 404) {
      top404Paths[e.path_only] = (top404Paths[e.path_only] || 0) + 1;
    }
    if (e.status === 200) {
      if (e.referer_host && e.referer_host !== "reap.onehtmlapp.com") {
        referers[e.referer_host] = (referers[e.referer_host] || 0) + 1;
      }
      if (e.ref_param) {
        utmSources[e.ref_param] = (utmSources[e.ref_param] || 0) + 1;
      }
    }
    if (e.category === "human_strict_200") {
      countriesHuman[e.country] = (countriesHuman[e.country] || 0) + 1;
    }
  }

  return {
    total_requests_excl_self: nonSelf.length,
    self_probe_excluded: selfProbes.length,
    valid_200_total: ok200.length,
    valid_200_unique_ips: ok200Ips.size,
    home_200_total: home200.length,
    home_200_unique_ips: home200Ips.size,
    // Baseline-compatible human metric (standard browser UA on valid page path, excluding bots/meta files)
    human_browser_ua_200: browser200.length,
    human_browser_ua_unique_ips: browser200Ips.size,
    // Strict denoised human metric (further excludes browser-UA IPs that also performed 404/405/robots/sitemap scans same day)
    human_strict_200: strictHuman200.length,
    human_strict_unique_ips: strictHuman200Ips.size,
    spoofed_ua_scanner_200: suspiciousBrowser200.length,
    crawler_or_meta_200: crawler200.length,
    status_304: status304.length,
    noise_404: noise404.length,
    noise_405: noise405.length,
    noise_ratio_pct:
      nonSelf.length > 0
        ? Number((((noise404.length + noise405.length + crawler200.length + status304.length + suspiciousBrowser200.length) / nonSelf.length) * 100).toFixed(1))
        : 0,
    external_referers_200: referers,
    utm_or_ref_params_200: utmSources,
    strict_human_countries: countriesHuman,
    top_404_paths: Object.entries(top404Paths)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8),
  };
}

function collectReapLogs(logPath, nowMs) {
  const access = checkLogAccess(logPath);
  if (!access.readable) {
    return { access, error: "Log file not readable" };
  }

  const rawLines = fs.readFileSync(logPath, "utf8").split("\n").filter(Boolean);
  const entries = [];
  let parseErrors = 0;

  for (const line of rawLines) {
    try {
      const obj = JSON.parse(line);
      const tsMs = Math.round(Number(obj.ts) * 1000);
      const req = obj.request || {};
      const headers = req.headers || {};
      const ip = headers["Cf-Connecting-Ip"]?.[0] || req.client_ip || req.remote_ip || "unknown";
      const country = headers["Cf-Ipcountry"]?.[0] || "UNK";
      const ua = headers["User-Agent"]?.[0] || "";
      const referer = headers["Referer"]?.[0] || "";
      const uri = req.uri || "/";
      const qIdx = uri.indexOf("?");
      const pathOnly = qIdx >= 0 ? uri.slice(0, qIdx) : uri;
      let refererHost = "";
      if (referer) {
        try {
          refererHost = new URL(referer).hostname.toLowerCase();
        } catch {
          refererHost = "";
        }
      }
      let refParam = "";
      if (qIdx >= 0) {
        const sp = new URLSearchParams(uri.slice(qIdx + 1));
        const r = sp.get("ref") || sp.get("utm_source") || "";
        if (r) refParam = r;
      }

      const isSelfProbe = SELF_PROBE_UA_RE.test(ua);
      const isBotUa = !ua || BOT_UA_RE.test(ua);
      const isNonPageUri = NON_PAGE_URI_RE.test(uri) || pathOnly === "/og.png";

      entries.push({
        ts_ms: tsMs,
        ts_cst: toCstIso(tsMs),
        date_cst: toCstDate(tsMs),
        status: Number(obj.status),
        method: req.method || "GET",
        uri,
        path_only: pathOnly,
        ip,
        country,
        ua,
        referer_host: refererHost,
        ref_param: refParam,
        is_self_probe: isSelfProbe,
        is_bot_ua: isBotUa,
        is_non_page_uri: isNonPageUri,
        is_browser_200: false,
        is_spoofed_scanner_ip: false,
        category: "unknown",
      });
    } catch {
      parseErrors++;
    }
  }

  classifyReapEntries(entries);

  const d24 = nowMs - 24 * 3600 * 1000;
  const d7 = nowMs - 7 * 24 * 3600 * 1000;
  const d30 = nowMs - 30 * 24 * 3600 * 1000;

  const win24h = entries.filter((e) => e.ts_ms >= d24);
  const win7d = entries.filter((e) => e.ts_ms >= d7);
  const win30d = entries.filter((e) => e.ts_ms >= d30);

  // Daily breakdown by CST date (last 30 days)
  const byDayMap = new Map();
  for (const e of win30d) {
    if (!byDayMap.has(e.date_cst)) byDayMap.set(e.date_cst, []);
    byDayMap.get(e.date_cst).push(e);
  }
  const dailySeries = [...byDayMap.keys()]
    .sort()
    .map((date) => {
      const s = summarizeReapWindow(byDayMap.get(date));
      return {
        date,
        total_excl_self: s.total_requests_excl_self,
        valid_200: s.valid_200_total,
        valid_200_ips: s.valid_200_unique_ips,
        human_browser_200: s.human_browser_ua_200,
        human_browser_ips: s.human_browser_ua_unique_ips,
        human_strict_200: s.human_strict_200,
        human_strict_ips: s.human_strict_unique_ips,
        spoofed_scanner_200: s.spoofed_ua_scanner_200,
        crawler_200: s.crawler_or_meta_200,
        noise_404: s.noise_404,
        noise_405: s.noise_405,
      };
    });

  const last24hEvents = win24h.map((e) => ({
    ts_cst: e.ts_cst,
    status: e.status,
    method: e.method,
    uri: e.uri,
    country: e.country,
    category: e.category,
    referer_host: e.referer_host || null,
    ua_short: e.ua.slice(0, 90),
  }));

  return {
    access,
    parse_errors: parseErrors,
    coverage_start_cst: entries.length ? entries[0].ts_cst : null,
    coverage_end_cst: entries.length ? entries[entries.length - 1].ts_cst : null,
    window_24h: summarizeReapWindow(win24h),
    window_7d: summarizeReapWindow(win7d),
    window_30d: summarizeReapWindow(win30d),
    all_time: summarizeReapWindow(entries),
    daily_series_last_7_dates: dailySeries.slice(-8), // includes partial today CST
    daily_series_30d: dailySeries,
    last_24h_events: last24hEvents,
  };
}

async function fetchJsonPublic(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "onehtml-daily-metrics/1.0",
      Accept: "application/vnd.github+json",
    },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

async function collectGitHubMetrics() {
  const result = {
    onehtmlapp: { ok: false },
    reap: { ok: false },
  };
  try {
    const [repo, releases] = await Promise.all([
      fetchJsonPublic("https://api.github.com/repos/thelifeofgame/one-html"),
      fetchJsonPublic("https://api.github.com/repos/thelifeofgame/one-html/releases"),
    ]);
    result.onehtmlapp = {
      ok: true,
      repo: "thelifeofgame/one-html",
      stars: Number(repo.stargazers_count || 0),
      forks: Number(repo.forks_count || 0),
      open_issues: Number(repo.open_issues_count || 0),
      pushed_at: repo.pushed_at,
      releases_count: Array.isArray(releases) ? releases.length : 0,
    };
  } catch (err) {
    result.onehtmlapp = { ok: false, error: err.message };
  }

  try {
    const [repo, releases] = await Promise.all([
      fetchJsonPublic("https://api.github.com/repos/thelifeofgame/reap"),
      fetchJsonPublic("https://api.github.com/repos/thelifeofgame/reap/releases"),
    ]);
    const relList = Array.isArray(releases)
      ? releases.map((rel) => {
          const assets = (rel.assets || []).map((a) => ({
            name: a.name,
            downloads: Number(a.download_count || 0),
          }));
          return {
            tag: rel.tag_name,
            published_at: rel.published_at,
            total_downloads: assets.reduce((s, a) => s + a.downloads, 0),
            assets,
          };
        })
      : [];
    const totalDownloads = relList.reduce((s, r) => s + r.total_downloads, 0);
    result.reap = {
      ok: true,
      repo: "thelifeofgame/reap",
      stars: Number(repo.stargazers_count || 0),
      forks: Number(repo.forks_count || 0),
      open_issues: Number(repo.open_issues_count || 0),
      pushed_at: repo.pushed_at,
      releases_count: relList.length,
      total_downloads: totalDownloads,
      releases: relList,
    };
  } catch (err) {
    result.reap = { ok: false, error: err.message };
  }
  return result;
}

function loadAndMergeSnapshots(snapshotFile) {
  const byDate = new Map();
  // Seed historical anchors first
  for (const anchor of HISTORICAL_ANCHORS) {
    byDate.set(anchor.date, anchor);
  }
  let existed = false;
  if (fs.existsSync(snapshotFile)) {
    existed = true;
    const lines = fs.readFileSync(snapshotFile, "utf8").split("\n").filter(Boolean);
    for (const line of lines) {
      try {
        const snap = JSON.parse(line);
        if (snap?.date) {
          // Existing script_live or newer entry overrides default anchor
          byDate.set(snap.date, snap);
        }
      } catch {
        // Ignore malformed lines
      }
    }
  }
  return { byDate, existed };
}

function saveSnapshots(snapshotFile, byDate) {
  fs.mkdirSync(path.dirname(snapshotFile), { recursive: true });
  const sorted = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  const content = sorted.map((row) => JSON.stringify(row)).join("\n") + "\n";
  fs.writeFileSync(snapshotFile, content, "utf8");
  return sorted;
}

function buildTodaySnapshot(todayDate, nowMs, onehtml, reapLogs, github) {
  return {
    date: todayDate,
    captured_at_cst: toCstIso(nowMs),
    source: "script_live",
    onehtmlapp: {
      total_visits_raw: onehtml.visits.total_raw,
      real_visits_total: onehtml.visits.real_total,
      visits_24h_strict: onehtml.visits.last_24h_strict,
      visits_25h_window: onehtml.visits.last_25h_window,
      plays_total: onehtml.plays.total,
      published_works: onehtml.content.works_by_status.published,
      pending_works: onehtml.content.works_by_status.pending,
      users_total: onehtml.community.users_total,
      google_auth_total: onehtml.community.google_auth_total,
      votes_total: onehtml.community.votes_total,
      guest_likes_total: onehtml.community.guest_likes_total,
      favorites_total: onehtml.community.favorites_total,
      comments_total: onehtml.community.comments_total,
      reports_total: onehtml.community.reports_total,
      sponsor_pending: onehtml.community.sponsor_pending,
      github_stars: github.onehtmlapp?.ok ? github.onehtmlapp.stars : null,
      github_forks: github.onehtmlapp?.ok ? github.onehtmlapp.forks : null,
      github_issues: github.onehtmlapp?.ok ? github.onehtmlapp.open_issues : null,
    },
    reap: {
      github_stars: github.reap?.ok ? github.reap.stars : null,
      github_forks: github.reap?.ok ? github.reap.forks : null,
      github_issues: github.reap?.ok ? github.reap.open_issues : null,
      releases_total_downloads: github.reap?.ok ? github.reap.total_downloads : null,
      latest_release_tag: github.reap?.ok && github.reap.releases?.[0] ? github.reap.releases[0].tag : null,
      log_24h_total: reapLogs.window_24h?.total_requests_excl_self ?? null,
      log_24h_200_ok: reapLogs.window_24h?.valid_200_total ?? null,
      log_24h_human_browser_200: reapLogs.window_24h?.human_browser_ua_200 ?? null,
      log_24h_human_strict_200: reapLogs.window_24h?.human_strict_200 ?? null,
      log_24h_404_noise: reapLogs.window_24h?.noise_404 ?? null,
    },
  };
}

function diffVal(curr, prev) {
  if (typeof curr === "number" && typeof prev === "number") return curr - prev;
  return null;
}

function computeSnapshotTrends(sortedSnapshots, todayDate) {
  const todayIdx = sortedSnapshots.findIndex((s) => s.date === todayDate);
  const curr = todayIdx >= 0 ? sortedSnapshots[todayIdx] : sortedSnapshots[sortedSnapshots.length - 1];
  const prev = todayIdx > 0 ? sortedSnapshots[todayIdx - 1] : null;
  const anchor1216 = sortedSnapshots.find((s) => s.date === "2026-12-16") || null;

  const findAnchorOnOrBefore = (daysBack) => {
    const targetMs = new Date(`${todayDate}T00:00:00+08:00`).getTime() - daysBack * 86400000;
    const targetDate = toCstDate(targetMs);
    let candidate = null;
    for (const s of sortedSnapshots) {
      if (s.date <= targetDate) candidate = s;
    }
    return candidate;
  };

  const anchor7d = findAnchorOnOrBefore(7);
  const anchor30d = findAnchorOnOrBefore(30) || sortedSnapshots[0];

  const buildDelta = (base) => {
    if (!curr || !base) return null;
    const days = Math.max(
      1,
      Math.round(
        (new Date(`${curr.date}T00:00:00+08:00`).getTime() - new Date(`${base.date}T00:00:00+08:00`).getTime()) /
          86400000,
      ),
    );
    const visitsDelta = diffVal(curr.onehtmlapp?.real_visits_total, base.onehtmlapp?.real_visits_total);
    const playsDelta = diffVal(curr.onehtmlapp?.plays_total, base.onehtmlapp?.plays_total);
    return {
      from_date: base.date,
      to_date: curr.date,
      span_days: days,
      onehtmlapp_real_visits_delta: visitsDelta,
      onehtmlapp_avg_daily_visits: visitsDelta !== null ? Number((visitsDelta / days).toFixed(1)) : null,
      onehtmlapp_plays_delta: playsDelta,
      onehtmlapp_published_works_delta: diffVal(curr.onehtmlapp?.published_works, base.onehtmlapp?.published_works),
      onehtmlapp_pending_works_delta: diffVal(curr.onehtmlapp?.pending_works, base.onehtmlapp?.pending_works),
      onehtmlapp_users_delta: diffVal(curr.onehtmlapp?.users_total, base.onehtmlapp?.users_total),
      reap_downloads_delta: diffVal(curr.reap?.releases_total_downloads, base.reap?.releases_total_downloads),
      reap_stars_delta: diffVal(curr.reap?.github_stars, base.reap?.github_stars),
    };
  };

  return {
    snapshot_count: sortedSnapshots.length,
    vs_previous_snapshot: buildDelta(prev),
    vs_baseline_2026_12_16: buildDelta(anchor1216),
    vs_approx_7d_anchor: buildDelta(anchor7d),
    vs_earliest_or_30d_anchor: buildDelta(anchor30d),
    timeline: sortedSnapshots.map((s) => ({
      date: s.date,
      source: s.source,
      onehtmlapp_real_visits: s.onehtmlapp?.real_visits_total ?? null,
      onehtmlapp_visits_24h: s.onehtmlapp?.visits_24h_strict ?? null,
      onehtmlapp_plays: s.onehtmlapp?.plays_total ?? null,
      onehtmlapp_published: s.onehtmlapp?.published_works ?? null,
      onehtmlapp_pending: s.onehtmlapp?.pending_works ?? null,
      onehtmlapp_users: s.onehtmlapp?.users_total ?? null,
      reap_downloads: s.reap?.releases_total_downloads ?? null,
    })),
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const nowMs = Date.now();
  const todayDate = toCstDate(nowMs);

  const onehtmlSqlite = collectOneHtmlSqlite(opts.dbPath, nowMs);
  const reapLogs = collectReapLogs(REAP_LOG_PATH, nowMs);
  const github = opts.noGithub ? { skipped: true } : await collectGitHubMetrics();

  const { byDate, existed } = loadAndMergeSnapshots(opts.snapshotFile);
  const todaySnapshot = buildTodaySnapshot(todayDate, nowMs, onehtmlSqlite, reapLogs, github);
  byDate.set(todayDate, todaySnapshot);

  let snapshotStatus = {
    path: opts.snapshotFile,
    existed_before: existed,
    written: false,
    date: todayDate,
  };
  let sortedSnapshots;
  if (opts.writeSnapshot) {
    sortedSnapshots = saveSnapshots(opts.snapshotFile, byDate);
    snapshotStatus.written = true;
    snapshotStatus.total_records = sortedSnapshots.length;
  } else {
    sortedSnapshots = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
    snapshotStatus.total_records = sortedSnapshots.length;
  }

  const trends = computeSnapshotTrends(sortedSnapshots, todayDate);

  const payload = {
    meta: {
      generated_at_cst: toCstIso(nowMs),
      date_cst: todayDate,
      read_only_mode: true,
      api_works_called: false,
      script_path: path.join(PROJECT_ROOT, "scripts", "daily-metrics.mjs"),
      snapshot: snapshotStatus,
    },
    onehtmlapp: {
      ...onehtmlSqlite,
      github: github.onehtmlapp || null,
      log_access: {
        main_log: checkLogAccess(ONEHTML_LOG_PATH),
        sandbox_log: checkLogAccess(SANDBOX_LOG_PATH),
      },
    },
    reap: {
      logs: reapLogs,
      github: github.reap || null,
    },
    trends,
    telemetry_gaps: [
      {
        project: "onehtmlapp",
        gap: "Caddy access logs unreadable (0600 caddy:caddy)",
        impact: "Cannot split onehtmlapp main-site human PV vs bot/404 scans, unique IPs, or Referer/UTM; daily_visits only retains 25h hourly buckets of GET /api/works.",
      },
      {
        project: "onehtmlapp",
        gap: "No client-side web analytics (GA4/Umami/CF Web Analytics) & no automated GSC API",
        impact: "No bounce rate, session duration, or automated daily Search Console impressions/clicks.",
      },
      {
        project: "onehtmlapp",
        gap: "play:* counters store cumulative total and last updated_at only",
        impact: "Daily play delta is tracked at site-total level via snapshots; per-work exact 24h play increment requires per-work snapshot diffing (available from tomorrow if needed).",
      },
      {
        project: "reap.onehtmlapp",
        gap: "No desktop app telemetry & no frontend click analytics",
        impact: "Only server-side landing page Caddy logs and GitHub Releases download_count are observable; active desktop users / install-to-open conversion are not measured.",
      },
    ],
  };

  console.log(JSON.stringify(payload, null, opts.pretty ? 2 : 0));
}

main().catch((err) => {
  console.error("[daily-metrics error]:", err.message || err);
  process.exit(1);
});
