import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const catalogPath = resolve(root, "collections/catalog.json");
const outPath = resolve(root, "src/catalog-meta.js");

const catalog = JSON.parse(await readFile(catalogPath, "utf8"));

const mapObj = {};
for (const entry of catalog) {
  mapObj[entry.id] = {
    collections: Array.isArray(entry.collections) ? entry.collections : [],
    featured_rank:
      typeof entry.featured_rank === "number" ? entry.featured_rank : 999,
    related_ids: Array.isArray(entry.related_ids) ? entry.related_ids : [],
    tags_en: Array.isArray(entry.tags_en) ? entry.tags_en : [],
    tags_zh: Array.isArray(entry.tags_zh) ? entry.tags_zh : [],
  };
}

const source = `// Auto-generated from collections/catalog.json via scripts/sync-catalog-meta.mjs
// Zero runtime fs dependency for Cloudflare Worker compatibility.

export const CATALOG_CURATION_META = ${JSON.stringify(mapObj, null, 2)};

export function getCatalogWorkMeta(workId) {
  const entry = CATALOG_CURATION_META[workId];
  if (!entry) {
    return {
      collections: [],
      featured_rank: 999,
      related_ids: [],
      tags_en: [],
      tags_zh: [],
    };
  }
  return entry;
}

export function enrichWorkWithCatalogMeta(work) {
  if (!work) return work;
  const meta = getCatalogWorkMeta(work.id);
  return {
    ...work,
    collections: Array.isArray(work.collections) && work.collections.length
      ? work.collections
      : meta.collections,
    featured_rank:
      typeof work.featured_rank === "number"
        ? work.featured_rank
        : meta.featured_rank,
    related_ids: Array.isArray(work.related_ids) && work.related_ids.length
      ? work.related_ids
      : meta.related_ids,
    tags_en: Array.isArray(work.tags_en) && work.tags_en.length
      ? work.tags_en
      : meta.tags_en,
    tags_zh: Array.isArray(work.tags_zh) && work.tags_zh.length
      ? work.tags_zh
      : meta.tags_zh,
  };
}
`;

await writeFile(outPath, source, "utf8");
console.log(
  `Synced ${Object.keys(mapObj).length} catalog curation entries to src/catalog-meta.js`,
);
