#!/usr/bin/env node

/**
 * IndexNow Ping Script for OneHTML (https://onehtmlapp.com)
 * Pure Node.js >=22.5 native fetch, zero external dependencies.
 *
 * Usage:
 *   node scripts/ping-indexnow.mjs --dry-run
 *   node scripts/ping-indexnow.mjs
 *   node scripts/ping-indexnow.mjs --sitemap https://onehtmlapp.com/sitemap.xml --dry-run
 *   node scripts/ping-indexnow.mjs --sitemap ./sitemap.xml --dry-run
 */

import { readFile } from "node:fs/promises";

const DEFAULT_HOST = "onehtmlapp.com";
const DEFAULT_KEY = "9f4c8a2e1b7d4c6f8a0e3d5b7c9a1f2e";
const DEFAULT_SITEMAP = `https://${DEFAULT_HOST}/sitemap.xml`;
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

function parseArgs(argv) {
  let dryRun = false;
  let sitemap = process.env.INDEXNOW_SITEMAP || DEFAULT_SITEMAP;
  let key = process.env.INDEXNOW_KEY || DEFAULT_KEY;
  let host = process.env.INDEXNOW_HOST || DEFAULT_HOST;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--dry-run" || arg === "-n") {
      dryRun = true;
    } else if (arg === "--sitemap" && argv[i + 1]) {
      sitemap = argv[++i];
    } else if (arg.startsWith("--sitemap=")) {
      sitemap = arg.slice("--sitemap=".length);
    } else if (arg === "--key" && argv[i + 1]) {
      key = argv[++i];
    } else if (arg.startsWith("--key=")) {
      key = arg.slice("--key=".length);
    } else if (arg === "--host" && argv[i + 1]) {
      host = argv[++i];
    } else if (arg.startsWith("--host=")) {
      host = arg.slice("--host=".length);
    }
  }

  return { dryRun, sitemap, key, host };
}

async function loadSitemapXml(sitemapSource) {
  if (/^https?:\/\//i.test(sitemapSource)) {
    const response = await fetch(sitemapSource, {
      headers: {
        "User-Agent": "OneHTML-IndexNow-Pinger/1.0 (+https://onehtmlapp.com)"
      }
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch sitemap from ${sitemapSource}: HTTP ${response.status} ${response.statusText}`);
    }
    return await response.text();
  }
  return await readFile(sitemapSource, "utf8");
}

function extractLocUrls(xmlText) {
  const urls = [];
  const seen = new Set();
  const regex = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let match;
  while ((match = regex.exec(xmlText)) !== null) {
    const url = match[1]
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .trim();
    if (url && !seen.has(url)) {
      seen.add(url);
      urls.push(url);
    }
  }
  return urls;
}

async function main() {
  const { dryRun, sitemap, key, host } = parseArgs(process.argv.slice(2));
  const keyLocation = `https://${host}/${key}.txt`;

  console.log(`[IndexNow] Fetching sitemap from: ${sitemap}`);
  const xmlText = await loadSitemapXml(sitemap);
  const urlList = extractLocUrls(xmlText);

  if (urlList.length === 0) {
    throw new Error(`No <loc> URLs found in sitemap: ${sitemap}`);
  }

  const payload = {
    host,
    key,
    keyLocation,
    urlList
  };

  console.log(`[IndexNow] Parsed ${urlList.length} URLs for host "${host}".`);

  if (dryRun) {
    console.log("[IndexNow] --dry-run enabled. Payload to be submitted to https://api.indexnow.org/indexnow:");
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  console.log(`[IndexNow] Submitting ${urlList.length} URLs to ${INDEXNOW_ENDPOINT}...`);
  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "User-Agent": "OneHTML-IndexNow-Pinger/1.0 (+https://onehtmlapp.com)"
    },
    body: JSON.stringify(payload)
  });

  const responseBody = await response.text();
  console.log(`[IndexNow] HTTP Status: ${response.status} ${response.statusText}`);
  console.log(`[IndexNow] Response Body: ${responseBody || "(empty response body - accepted)"}`);

  if (!response.ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(`[IndexNow] Error: ${err.message}`);
  process.exitCode = 1;
});
