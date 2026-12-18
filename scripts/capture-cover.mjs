import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { randomUUID } from "node:crypto";
import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { constants as fsConstants } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const SAFE_WORK_ID = /^[a-z0-9-]+$/;

const CAPTURE_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval' blob: data:",
  "style-src 'unsafe-inline' blob: data:",
  "img-src data: blob:",
  "font-src data: blob:",
  "media-src data: blob:",
  "worker-src blob: data:",
  "connect-src 'none'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
].join("; ");

let cachedChromePath;
let captureQueue = Promise.resolve();

async function isExecutable(filePath) {
  if (!filePath) return false;
  try {
    await access(filePath, fsConstants.X_OK);
    return true;
  } catch {
    return false;
  }
}

export async function findChromeBinary() {
  if (cachedChromePath !== undefined) return cachedChromePath;

  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (await isExecutable(candidate)) {
      cachedChromePath = candidate;
      return candidate;
    }
  }

  // Fallback: check Playwright cached chromium builds
  const pwRoot = join(
    process.env.HOME || "/home/ubuntu",
    ".cache",
    "ms-playwright",
  );
  try {
    const dirs = (await readdir(pwRoot))
      .filter((name) => name.startsWith("chromium-"))
      .sort()
      .reverse();
    for (const dir of dirs) {
      const candidate = join(pwRoot, dir, "chrome-linux64", "chrome");
      if (await isExecutable(candidate)) {
        cachedChromePath = candidate;
        return candidate;
      }
    }
  } catch {}

  cachedChromePath = null;
  return null;
}

export async function captureHtmlCoverPng({
  workId,
  html,
  outputDir,
  chromePath,
  timeoutMs = 15000,
  virtualTimeBudgetMs = 2400,
}) {
  if (!SAFE_WORK_ID.test(String(workId || ""))) {
    return { ok: false, reason: "invalid_work_id" };
  }
  if (!html || typeof html !== "string") {
    return { ok: false, reason: "empty_html" };
  }

  const binary = chromePath || (await findChromeBinary());
  if (!binary) {
    return { ok: false, reason: "chrome_not_found" };
  }

  const coversDir = resolve(
    outputDir || resolve(import.meta.dirname, "..", "public", "covers"),
  );
  await mkdir(coversDir, { recursive: true });

  const workTmp = await mkdtemp(join(tmpdir(), `onehtml-cover-${workId}-`));
  const profileDir = join(workTmp, "profile");
  const tempPng = join(workTmp, `${workId}.png`);
  const renderToken = randomUUID();
  const renderPath = `/render/${renderToken}`;

  const server = createServer((req, res) => {
    if (req.url === renderPath && req.method === "GET") {
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": CAPTURE_CSP,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      });
      res.end(html);
      return;
    }
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  });

  try {
    await new Promise((done, reject) => {
      server.once("error", reject).listen(0, "127.0.0.1", done);
    });
    const addr = server.address();
    if (!addr || typeof addr === "string") {
      return { ok: false, reason: "server_bind_failed" };
    }
    const targetUrl = `http://127.0.0.1:${addr.port}${renderPath}`;

    const args = [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--disable-extensions",
      "--disable-background-networking",
      "--disable-sync",
      "--disable-default-apps",
      "--no-first-run",
      "--mute-audio",
      "--hide-scrollbars",
      "--window-size=1200,630",
      "--force-device-scale-factor=1",
      "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
      `--virtual-time-budget=${virtualTimeBudgetMs}`,
      `--user-data-dir=${profileDir}`,
      `--screenshot=${tempPng}`,
      targetUrl,
    ];

    await execFileAsync(binary, args, {
      timeout: timeoutMs,
      killSignal: "SIGKILL",
      maxBuffer: 4 * 1024 * 1024,
    });

    const pngBuf = await readFile(tempPng);
    if (
      pngBuf.length < 2048 ||
      !pngBuf.subarray(0, 8).equals(PNG_MAGIC)
    ) {
      return { ok: false, reason: "invalid_png_output" };
    }

    const finalPath = join(coversDir, `${workId}.png`);
    const stagingPath = join(coversDir, `.${workId}.${randomUUID().slice(0, 8)}.tmp.png`);
    await writeFile(stagingPath, pngBuf);
    await rename(stagingPath, finalPath);

    return {
      ok: true,
      path: finalPath,
      cover: `/covers/${workId}.png`,
      bytes: pngBuf.length,
    };
  } catch (error) {
    return {
      ok: false,
      reason: error?.killed ? "timeout" : error?.message || "capture_failed",
    };
  } finally {
    await new Promise((done) => server.close(() => done()));
    await rm(workTmp, { recursive: true, force: true }).catch(() => {});
  }
}

export function scheduleWorkCoverCapture({
  workId,
  html,
  db,
  outputDir,
  force = false,
}) {
  if (!SAFE_WORK_ID.test(String(workId || "")) || !html) {
    return Promise.resolve({ ok: false, reason: "invalid_input" });
  }
  const task = async () => {
    const result = await captureHtmlCoverPng({ workId, html, outputDir });
    if (result.ok && db) {
      if (force) {
        await db
          .prepare("UPDATE works SET cover=? WHERE id=?")
          .bind(result.cover, workId)
          .run();
      } else {
        await db
          .prepare(
            "UPDATE works SET cover=? WHERE id=? AND (cover IS NULL OR cover='' OR cover='custom' OR cover=?)",
          )
          .bind(result.cover, workId, result.cover)
          .run();
      }
    }
    return result;
  };
  const queued = captureQueue.then(task, task);
  captureQueue = queued.catch(() => {});
  return queued;
}

async function runCli() {
  const args = process.argv.slice(2);
  const backfill = args.includes("--backfill");
  const force = args.includes("--force");
  const ids = args.filter((a) => !a.startsWith("--"));

  if (!backfill && !ids.length) {
    console.log(
      "Usage: node scripts/capture-cover.mjs --backfill [--force] | <workId> [...]",
    );
    process.exit(0);
  }

  const root = resolve(import.meta.dirname, "..");
  const dataDir = process.env.DATA_DIR || resolve(root, ".data");
  const { openStore } = await import("./local-store.mjs");
  const store = await openStore(dataDir);

  try {
    let works = [];
    if (ids.length) {
      for (const workId of ids) {
        const row = await store.DB.prepare("SELECT * FROM works WHERE id=?")
          .bind(workId)
          .first();
        if (row) works.push(row);
        else console.warn(`[skip] work not found: ${workId}`);
      }
    } else {
      const sql = force
        ? "SELECT * FROM works WHERE status='published' ORDER BY created_at DESC"
        : "SELECT * FROM works WHERE status='published' AND (cover IS NULL OR cover='' OR cover='custom') ORDER BY created_at DESC";
      works = (await store.DB.prepare(sql).all()).results || [];
    }

    if (!works.length) {
      console.log("No works need cover capture.");
      return;
    }

    const coversDir = resolve(root, "public", "covers");
    for (const work of works) {
      let html = null;
      if (work.object_key) {
        const obj = await store.HTML_BUCKET.get(work.object_key);
        if (obj) html = await obj.text();
      }
      if (!html && work.builtin_path) {
        const builtinFile = resolve(root, "public", work.builtin_path.replace(/^\/+/, ""));
        html = await readFile(builtinFile, "utf8").catch(() => null);
      }
      if (!html) {
        console.warn(`[skip] no HTML source for ${work.id}`);
        continue;
      }
      const res = await scheduleWorkCoverCapture({
        workId: work.id,
        html,
        db: store.DB,
        outputDir: coversDir,
        force,
      });
      if (res.ok) {
        console.log(
          `[ok] ${work.id} -> ${res.cover} (${(res.bytes / 1024).toFixed(1)} KB)`,
        );
      } else {
        console.error(`[fail] ${work.id}: ${res.reason}`);
      }
    }
  } finally {
    store.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  await runCli();
}
