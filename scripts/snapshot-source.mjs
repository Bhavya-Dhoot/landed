#!/usr/bin/env node
// Usage: node scripts/snapshot-source.mjs <entryId> <url>
// Fetches the page, strips HTML to text, stores data/benchmarks/sources/<snapshotFile>,
// records sha256 + retrievedAt, and sets verified=true ONLY if the entry's quote is literally present.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const [id, url] = process.argv.slice(2);
if (!id || !url) { console.error("usage: snapshot-source.mjs <entryId> <url>"); process.exit(2); }
const packPath = new URL("../data/benchmarks/benchmark-pack.json", import.meta.url);
const pack = JSON.parse(readFileSync(packPath, "utf8"));
const e = pack.entries.find((x) => x.id === id);
if (!e) { console.error(`no entry ${id}`); process.exit(2); }

const norm = (s) => s.normalize("NFKC").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/\s+/g, " ").trim().toLowerCase();
const res = await fetch(url, { headers: { "user-agent": "LANDED-benchmark-snapshot/1.0 (+hackathon research)" } });
if (!res.ok) { console.error(`HTTP ${res.status}`); process.exit(1); }
const html = await res.text();
const text = html
  .replace(/<script[\s\S]*?<\/script>/gi, " ")
  .replace(/<style[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#8377;|&#x20b9;/gi, "₹").replace(/&#8211;|&ndash;/g, "–").replace(/&#8217;|&rsquo;/g, "'")
  .replace(/\s+/g, " ")
  .trim();
const file = new URL(`../data/benchmarks/sources/${e.snapshotFile}`, import.meta.url);
writeFileSync(file, text + "\n");
const snap = readFileSync(file, "utf8");
e.sourceUrl = url;
e.snapshotSha256 = createHash("sha256").update(snap).digest("hex");
e.retrievedAt = new Date().toISOString();
e.verified = norm(snap).includes(norm(e.quote));
writeFileSync(packPath, JSON.stringify(pack, null, 2) + "\n");
console.log(e.verified ? `✅ ${id}: quote found — verified` : `❌ ${id}: quote NOT found — entry stays unverified. Fix the quote to match the page exactly or pick another source.`);
process.exit(e.verified ? 0 : 1);
