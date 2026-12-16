#!/usr/bin/env node
// Bundles repo data (fixtures, golden outputs, benchmark pack, snapshots, replays) into
// apps/web/lib/generated/*.json so the Next.js app imports them statically (works on Vercel too).
// Client-safe: fixtures.json, golden.json. Server-only: server-data.json (replays, snapshots).
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../../..");
const out = join(here, "../lib/generated");
mkdirSync(out, { recursive: true });
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));

const IDS = ["nourish-bar-in", "kombu-fr", "glow-uae"];
const briefs = read("data/fixtures/briefs.json");
const fixtures = IDS.map((id) => ({ id, ...read(`data/fixtures/${id}.json`), ...briefs[id] }));
writeFileSync(join(out, "fixtures.json"), JSON.stringify(fixtures));

const golden = Object.fromEntries(IDS.map((id) => [id, read(`packages/engine/test/golden/${id}.json`)]));
writeFileSync(join(out, "golden.json"), JSON.stringify(golden));

const pack = read("data/benchmarks/benchmark-pack.json");
const snapshots = {};
for (const e of pack.entries) {
  const f = join(root, "data/benchmarks/sources", e.snapshotFile);
  if (existsSync(f)) snapshots[e.snapshotFile] = readFileSync(f, "utf8");
}
const replays = [];
const rdir = join(root, "data/replays");
for (const f of existsSync(rdir) ? readdirSync(rdir) : []) {
  if (f.endsWith(".json")) replays.push({ file: f, ...JSON.parse(readFileSync(join(rdir, f), "utf8")) });
}
writeFileSync(join(out, "server-data.json"), JSON.stringify({ pack, snapshots, replays }));

const prompts = {};
for (const f of readdirSync(join(root, "prompts"))) if (f.endsWith(".md")) prompts[f.replace(/\.md$/, "")] = readFileSync(join(root, "prompts", f), "utf8");
writeFileSync(join(out, "prompts.json"), JSON.stringify(prompts));
// architecture diagram for /judge
const png = join(root, "docs/architecture.png");
if (existsSync(png)) {
  mkdirSync(join(here, "../public"), { recursive: true });
  copyFileSync(png, join(here, "../public/architecture.png"));
}
console.log(`gen-data: ${fixtures.length} fixtures, ${pack.entries.length} benchmark entries, ${Object.keys(snapshots).length} snapshots, ${replays.length} replays, ${Object.keys(prompts).length} prompts`);
