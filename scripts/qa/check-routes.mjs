#!/usr/bin/env node
// QA route check: no route of the app and no internal link may land on the 404 page.
//
// Usage:
//   node scripts/qa/check-routes.mjs --base https://staging.example.pages.dev
//   npm run qa:routes -- --base https://jcv24fitness.com
//
// Options:
//   --base <url>   Site to check (required, or QA_BASE_URL env var)
//   --max <n>      Maximum number of URLs to fetch (default 400)
//   --extra <path> Extra path to check, repeatable (e.g. --extra /login)
//
// Route list: every page.tsx under src/app (route groups removed, dynamic
// segments skipped), then every internal href found in the fetched HTML.
// Exit code 1 when any URL responds 404 or its body contains the 404 marker.

import { readdirSync, statSync } from "node:fs";
import { join, relative, sep, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const NOT_FOUND_MARKER = "Esta ruta no existe";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const APP_DIR = join(ROOT, "src", "app");

function parseArgs(argv) {
  const args = { base: process.env.QA_BASE_URL || "", max: 400, extra: [] };
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    const value = argv[i + 1];
    if (key === "--base") { args.base = value; i++; }
    else if (key === "--max") { args.max = Number(value); i++; }
    else if (key === "--extra") { args.extra.push(value); i++; }
    else if (key === "--help" || key === "-h") { args.help = true; }
  }
  return args;
}

export function routesFromAppDir(appDir = APP_DIR) {
  const routes = new Set();
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) {
        if (name === "api" || name === "__tests__" || name.startsWith("_")) continue;
        walk(full);
      } else if (/^page\.(tsx|ts|jsx|js|mdx)$/.test(name)) {
        const segments = relative(appDir, dir).split(sep).filter(Boolean);
        if (segments.some((s) => s.startsWith("["))) continue; // dynamic, found via crawl
        const clean = segments.filter((s) => !(s.startsWith("(") && s.endsWith(")")));
        routes.add("/" + clean.join("/"));
      }
    }
  };
  walk(appDir);
  return [...routes].sort();
}

// Next.js serializes the not-found boundary into every page's RSC payload
// (inline <script> tags), so only look for the marker in the rendered markup.
export function isNotFoundPage(html) {
  const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  return visible.includes(NOT_FOUND_MARKER);
}

export function internalLinks(html, pageUrl, origin) {
  const links = new Set();
  const re = /href\s*=\s*["']([^"'#]+)(#[^"']*)?["']/gi;
  let m;
  while ((m = re.exec(html))) {
    const raw = m[1].trim();
    if (!raw || raw.startsWith("mailto:") || raw.startsWith("tel:") || raw.startsWith("javascript:")) continue;
    let url;
    try { url = new URL(raw, pageUrl); } catch { continue; }
    if (url.origin !== origin) continue;
    if (url.pathname.startsWith("/_next/") || url.pathname.startsWith("/cdn-cgi/")) continue;
    // Only pages: skip static files (images, icons, manifest, videos, ...).
    if (/\.[a-z0-9]{2,5}$/i.test(url.pathname) && !url.pathname.endsWith(".html")) continue;
    links.add(url.pathname + url.search);
  }
  return [...links];
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.base) {
    console.log("Usage: node scripts/qa/check-routes.mjs --base <url> [--max 400] [--extra /path]");
    process.exit(args.help ? 0 : 2);
  }
  const origin = new URL(args.base).origin;
  const seeds = [...routesFromAppDir(), ...args.extra];
  const queue = [...new Set(seeds)];
  const seen = new Set(queue);
  const referrers = new Map(queue.map((p) => [p, "src/app"]));
  const failures = [];
  let checked = 0;

  while (queue.length && checked < args.max) {
    const path = queue.shift();
    const url = origin + path;
    checked++;
    let status = 0;
    let body = "";
    try {
      const get = () => fetch(url, { redirect: "follow", headers: { "user-agent": "jcv-qa-route-check" } });
      // One retry on network errors (not on HTTP errors) to avoid flaky reports.
      const res = await get().catch(() => new Promise((r) => setTimeout(r, 1000)).then(get));
      status = res.status;
      body = await res.text();
    } catch (err) {
      failures.push({ path, reason: `fetch failed: ${err.message}`, from: referrers.get(path) });
      continue;
    }
    if (status === 404 || isNotFoundPage(body)) {
      failures.push({ path, reason: `404 page (status ${status})`, from: referrers.get(path) });
      continue;
    }
    if (status >= 400) {
      failures.push({ path, reason: `status ${status}`, from: referrers.get(path) });
      continue;
    }
    for (const link of internalLinks(body, url, origin)) {
      if (!seen.has(link)) {
        seen.add(link);
        referrers.set(link, path);
        queue.push(link);
      }
    }
  }

  console.log(`Checked ${checked} URL(s) on ${origin}`);
  if (queue.length) console.log(`Stopped at --max ${args.max}; ${queue.length} URL(s) not checked`);
  if (failures.length) {
    console.log(`FAIL: ${failures.length} URL(s) land on the 404 page or fail:`);
    for (const f of failures) console.log(`  ${f.path}  ->  ${f.reason}  (linked from ${f.from})`);
    process.exit(1);
  }
  console.log("PASS: no URL lands on the 404 page");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main();
}
