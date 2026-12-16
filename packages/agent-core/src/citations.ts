import { createHash } from "node:crypto";
import type { AssumptionLine } from "./schemas.js";

/**
 * Benchmark pack entry. A "cited" number is only trusted if:
 *  1. the entry exists and is marked verified by scripts/verify-benchmark-pack.mjs,
 *  2. `quote` appears LITERALLY (after whitespace/case normalisation) in the stored source snapshot,
 *  3. the proposed value lies within [min,max] of the entry.
 * Otherwise the line is DOWNGRADED to agent_estimate (confidence ≤ 0.4) and the UI shows why.
 */
export interface BenchmarkEntry {
  id: string;
  region: "IN" | "FR" | "EU" | "AE" | "GLOBAL";
  metric: string; // e.g. "quick_commerce.effective_take_rate_pct_of_mrp"
  appliesTo: string[]; // engine paths or path patterns, e.g. ["channels.*.retailerMarginPct"]
  min: number;
  max: number;
  unit: "fraction" | "currency" | "days" | "units";
  currency?: string;
  sourceTitle: string;
  sourceUrl: string;
  quote: string; // exact sentence fragment from the source
  snapshotFile: string; // data/benchmarks/sources/<id>.txt — plain text of the page at retrieval
  snapshotSha256?: string;
  retrievedAt?: string;
  verified: boolean;
  caveat?: string;
}

export const normalise = (s: string) =>
  s
    .normalize("NFKC")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export function quoteInSnapshot(quote: string, snapshot: string): boolean {
  if (!quote.trim()) return false;
  return normalise(snapshot).includes(normalise(quote));
}

export interface CitationVerdict {
  path: string;
  accepted: boolean;
  reason: string;
  line: AssumptionLine;
}

function pathMatches(pattern: string, path: string): boolean {
  const re = new RegExp("^" + pattern.split(".").map((p) => (p === "*" ? "[^.]+" : p.replace(/[-/\\^$+?()|[\]{}]/g, "\\$&"))).join("\\.") + "$");
  return re.test(path);
}

/**
 * Verify every benchmark_cited line. `readSnapshot` is injected so this runs in Node, the browser, or tests.
 */
export function verifyCitations(
  lines: AssumptionLine[],
  pack: BenchmarkEntry[],
  readSnapshot: (file: string) => string | null,
): { lines: AssumptionLine[]; verdicts: CitationVerdict[] } {
  const byId = new Map(pack.map((e) => [e.id, e]));
  const verdicts: CitationVerdict[] = [];
  const out = lines.map((line) => {
    if (line.provenance !== "benchmark_cited") return line;
    const reject = (reason: string): AssumptionLine => {
      const downgraded: AssumptionLine = {
        ...line,
        provenance: "agent_estimate",
        confidence: Math.min(line.confidence, 0.4),
        rationale: `${line.rationale} [Citation rejected: ${reason}]`,
      };
      verdicts.push({ path: line.path, accepted: false, reason, line: downgraded });
      return downgraded;
    };
    const e = line.sourceId ? byId.get(line.sourceId) : undefined;
    if (!e) return reject(`source "${line.sourceId ?? "(none)"}" is not in the benchmark pack`);
    if (!e.verified) return reject(`source "${e.id}" has not passed snapshot verification`);
    if (!e.appliesTo.some((p) => pathMatches(p, line.path))) return reject(`source "${e.id}" does not apply to ${line.path}`);
    const snap = readSnapshot(e.snapshotFile);
    if (snap === null) return reject(`snapshot ${e.snapshotFile} missing`);
    if (e.snapshotSha256 && sha256(snap) !== e.snapshotSha256) return reject(`snapshot ${e.snapshotFile} hash mismatch (tampered or re-fetched)`);
    if (!quoteInSnapshot(e.quote, snap)) return reject(`quoted text not found in stored source`);
    if (line.value < e.min - 1e-9 || line.value > e.max + 1e-9) return reject(`value ${line.value} outside cited range [${e.min}, ${e.max}]`);
    verdicts.push({ path: line.path, accepted: true, reason: `verified against ${e.sourceTitle}`, line });
    return line;
  });
  return { lines: out, verdicts };
}
