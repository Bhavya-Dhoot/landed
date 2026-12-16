#!/usr/bin/env node
// CI gate: every entry marked verified must still hash-match and contain its quote.
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
const norm = (s) => s.normalize("NFKC").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/\s+/g, " ").trim().toLowerCase();
const pack = JSON.parse(readFileSync(new URL("../data/benchmarks/benchmark-pack.json", import.meta.url), "utf8"));
let fail = 0, unverified = 0;
for (const e of pack.entries) {
  const f = new URL(`../data/benchmarks/sources/${e.snapshotFile}`, import.meta.url);
  if (!e.verified) { unverified++; console.log(`⚠️  ${e.id}: unverified (cannot back a cited assumption)`); continue; }
  if (!existsSync(f)) { fail++; console.log(`❌ ${e.id}: snapshot missing`); continue; }
  const s = readFileSync(f, "utf8");
  const hash = createHash("sha256").update(s).digest("hex");
  if (e.snapshotSha256 && hash !== e.snapshotSha256) { fail++; console.log(`❌ ${e.id}: hash mismatch`); continue; }
  if (!norm(s).includes(norm(e.quote))) { fail++; console.log(`❌ ${e.id}: quote missing`); continue; }
  console.log(`✅ ${e.id}`);
}
console.log(`\n${pack.entries.length - unverified - fail} verified, ${unverified} unverified, ${fail} failing`);
process.exit(fail ? 1 : 0);
