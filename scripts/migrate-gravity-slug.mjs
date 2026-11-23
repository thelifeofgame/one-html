import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

export const OLD_GRAVITY_WORK_ID = "7ff64f93-a1a6-4f4c-9618-23763484e1f2";
export const NEW_GRAVITY_WORK_ID = "gravity-particle-constellation";

export function buildGravityMigrationSql(
  oldId = OLD_GRAVITY_WORK_ID,
  newId = NEW_GRAVITY_WORK_ID,
) {
  return `
-- Idempotent migration: ${oldId} -> ${newId}
INSERT INTO works (
  id, author_id, credit, title, title_zh, description, description_zh,
  category, source_url, license, status, builtin_path, object_key, cover,
  created_at, reviewed_at, review_note, current_version_id, sha256, content_bytes
)
SELECT
  '${newId}',
  author_id, credit, title, title_zh, description, description_zh,
  category, source_url, license, status, builtin_path, object_key, cover,
  created_at, reviewed_at, review_note, current_version_id, sha256, content_bytes
FROM works
WHERE id = '${oldId}'
ON CONFLICT(id) DO UPDATE SET
  author_id = COALESCE(works.author_id, excluded.author_id),
  credit = COALESCE(NULLIF(excluded.credit, ''), works.credit),
  object_key = COALESCE(works.object_key, excluded.object_key),
  builtin_path = COALESCE(works.builtin_path, excluded.builtin_path),
  created_at = MIN(works.created_at, excluded.created_at),
  reviewed_at = COALESCE(excluded.reviewed_at, works.reviewed_at),
  review_note = COALESCE(NULLIF(excluded.review_note, ''), works.review_note),
  current_version_id = COALESCE(excluded.current_version_id, works.current_version_id),
  sha256 = COALESCE(NULLIF(excluded.sha256, ''), works.sha256),
  content_bytes = CASE WHEN excluded.content_bytes > 0 THEN excluded.content_bytes ELSE works.content_bytes END;

DELETE FROM work_versions
WHERE work_id = '${newId}'
  AND sha256 IN (
    SELECT sha256 FROM work_versions WHERE work_id = '${oldId}'
  )
  AND id NOT IN (
    SELECT id FROM work_versions WHERE work_id = '${oldId}'
  );

UPDATE work_versions
SET work_id = '${newId}'
WHERE work_id = '${oldId}';

INSERT OR IGNORE INTO votes (user_id, work_id, created_at)
SELECT user_id, '${newId}', created_at
FROM votes
WHERE work_id = '${oldId}';

DELETE FROM votes
WHERE work_id = '${oldId}';

INSERT OR IGNORE INTO favorites (user_id, work_id, created_at)
SELECT user_id, '${newId}', created_at
FROM favorites
WHERE work_id = '${oldId}';

DELETE FROM favorites
WHERE work_id = '${oldId}';

UPDATE comments
SET work_id = '${newId}'
WHERE work_id = '${oldId}';

UPDATE reports
SET work_id = '${newId}'
WHERE work_id = '${oldId}';

UPDATE sponsor_requests
SET work_id = '${newId}'
WHERE work_id = '${oldId}';

INSERT INTO visit_counts (id, count, updated_at)
SELECT 'play:${newId}', count, updated_at
FROM visit_counts
WHERE id = 'play:${oldId}'
ON CONFLICT(id) DO UPDATE SET
  count = visit_counts.count + excluded.count,
  updated_at = MAX(visit_counts.updated_at, excluded.updated_at);

DELETE FROM visit_counts
WHERE id = 'play:${oldId}';

DELETE FROM works
WHERE id = '${oldId}';
`.trim();
}

export function migrateGravitySlug(sqliteOrPath) {
  const ownsConnection = typeof sqliteOrPath === "string";
  const sqlite = ownsConnection
    ? new DatabaseSync(sqliteOrPath)
    : sqliteOrPath;

  try {
    sqlite.exec("PRAGMA foreign_keys = ON;");
    const sql = buildGravityMigrationSql();
    sqlite.exec("BEGIN IMMEDIATE;");
    try {
      sqlite.exec(sql);
      sqlite.exec("COMMIT;");
    } catch (err) {
      sqlite.exec("ROLLBACK;");
      throw err;
    }

    const migratedWork = sqlite
      .prepare("SELECT id, author_id, credit, status, object_key, builtin_path, current_version_id FROM works WHERE id = ?")
      .get(NEW_GRAVITY_WORK_ID);
    const oldWork = sqlite
      .prepare("SELECT id FROM works WHERE id = ?")
      .get(OLD_GRAVITY_WORK_ID);

    return {
      ok: true,
      oldRemoved: !oldWork,
      work: migratedWork || null,
    };
  } finally {
    if (ownsConnection) {
      sqlite.close();
    }
  }
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const args = process.argv.slice(2);
  if (args.includes("--sql")) {
    const outIdx = args.indexOf("--out");
    const sql = buildGravityMigrationSql() + "\n";
    if (outIdx !== -1 && args[outIdx + 1]) {
      const outPath = path.resolve(args[outIdx + 1]);
      fs.writeFileSync(outPath, sql, "utf8");
      console.log(`Wrote D1 migration SQL to ${outPath}`);
    } else {
      process.stdout.write(sql);
    }
    process.exit(0);
  }

  const dbIdx = args.indexOf("--db");
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const dataDir = process.env.DATA_DIR || path.join(root, ".data");
  const dbPath =
    dbIdx !== -1 && args[dbIdx + 1]
      ? path.resolve(args[dbIdx + 1])
      : path.join(dataDir, "onehtml.sqlite");

  if (!fs.existsSync(dbPath)) {
    console.error(`SQLite database not found at ${dbPath}`);
    process.exit(1);
  }

  const result = migrateGravitySlug(dbPath);
  console.log(JSON.stringify(result, null, 2));
}
