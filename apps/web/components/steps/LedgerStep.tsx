"use client";
import { useMemo, useState } from "react";
import { runModel, validateInput, type ModelInput } from "@landed/engine";
import { effectiveInput, useLanded } from "@/lib/store";
import { CHANNEL_FIELDS, COGS_FIELDS, PRODUCT_FIELDS, SUPPLY_FIELDS, expandDriver, fieldOf, getAssumed, setAssumed, type FieldDef } from "@/lib/model";
import { fmtValue } from "@/lib/format";
import { DEFAULT_DRIVERS } from "@landed/engine";
import { isValidEditReason, lockResolved, unresolvedLocks } from "@/lib/flow";
import { Btn, Card, Check, Kicker, Mark, ProvChip, Stamp, inputCls } from "../doodle";

const driverLabel = (d: string) => DEFAULT_DRIVERS.find((x) => x.path === d)?.label ?? fieldOf(d)?.label ?? d;

/** Display value ↔ stored value (percent fields are fractions). */
const toDisplay = (kind: FieldDef["kind"], v: number) => (kind === "pct" ? +(v * 100).toFixed(2) : +v.toFixed(4));
const fromDisplay = (kind: FieldDef["kind"], v: number) => (kind === "pct" ? v / 100 : v);

/** ★ CP2 — the founder must own the five inputs that move the result most. */
export function LedgerStep() {
  const s = useLanded();
  const input = effectiveInput(s)!;
  const currency = input.product.currency;
  const left = unresolvedLocks({ lockedDrivers: s.topDrivers, locks: s.locks });

  // FR-4.4: only a neutral "model ready" indicator — never results — while editing.
  const ready = useMemo(() => {
    const issues = validateInput(input);
    if (issues.length) return { ok: false, issues };
    try {
      runModel(input);
      return { ok: true, issues: [] as string[] };
    } catch (e) {
      return { ok: false, issues: [(e as Error).message] };
    }
  }, [input]);

  return (
    <div>
      <div className="grid gap-8 lg:grid-cols-[1fr_auto]">
        <div>
          <Kicker n={4}>Checkpoint 2 · assumption ledger</Kicker>
          <h1 className="disp text-[40px]">
            Five inputs move your result the most. <Mark>Own them.</Mark>
          </h1>
          <p className="hand mt-2 max-w-[760px] text-[20px] leading-snug text-muted">
            Each locked row needs an explicit Confirm or an Edit with a reason. There is no &quot;accept all&quot;. Every other row is editable too; every edit needs a one-line reason.
          </p>
        </div>
        <div className="self-end text-right">
          <div className={`mono text-[13px] ${ready.ok ? "" : "text-risk"}`} data-testid="model-ready">
            {ready.ok ? "● model ready" : `● ${ready.issues.length} input problem(s)`}
          </div>
          {!ready.ok && <ul className="mt-1 max-w-[360px] text-left text-[12px] text-risk">{ready.issues.slice(0, 4).map((i) => <li key={i}>{i}</li>)}</ul>}
        </div>
      </div>

      <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3" data-testid="locked-drivers">
        {s.topDrivers.map((d, i) => (
          <LockedDriver key={d} driver={d} rank={i + 1} input={input} currency={currency} />
        ))}
      </section>

      <div className="mt-6 flex items-center gap-4">
        <Btn data-testid="ledger-continue" disabled={left.length > 0 || !ready.ok} onClick={() => s.go("reveal")}>
          Run the engine &amp; reveal →
        </Btn>
        <span className="mono text-[12px]" data-testid="locks-left">
          {left.length > 0 ? `${left.length} locked driver(s) still need you` : "all locked drivers owned"}
        </span>
      </div>

      <h2 className="disp mt-12 text-[26px]">Full ledger</h2>
      <p className="hand text-[17px] text-muted">Hover a provenance chip for its source. Estimates are dashed amber with a confidence.</p>
      <LedgerTable title="Product" prefix="product" fields={PRODUCT_FIELDS} input={input} />
      <LedgerTable title="Cost of goods" prefix="cogs" fields={COGS_FIELDS} input={input} />
      <LedgerTable title="Supply & co-packer" prefix="supply" fields={SUPPLY_FIELDS} input={input} />
      {input.channels.map((c) => (
        <LedgerTable key={c.id} title={`Channel · ${c.name}`} prefix={`channels.${c.id}`} fields={CHANNEL_FIELDS} input={input} />
      ))}
    </div>
  );
}

function LockedDriver({ driver, rank, input, currency }: { driver: string; rank: number; input: ModelInput; currency: string }) {
  const s = useLanded();
  const lock = s.locks[driver];
  const resolved = lockResolved(lock);
  const paths = expandDriver(input, driver);
  const [editing, setEditing] = useState(false);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function saveEdit() {
    if (!isValidEditReason(reason)) return setErr("Give a reason (at least 5 characters).");
    let candidate = input;
    const changes: [string, number][] = [];
    for (const p of paths) {
      const raw = vals[p];
      if (raw === undefined || raw.trim() === "") continue;
      const kind = fieldOf(p)!.kind;
      const v = fromDisplay(kind, Number(raw));
      if (!Number.isFinite(v)) return setErr(`${p}: not a number`);
      candidate = setAssumed(candidate, p, { ...getAssumed(candidate, p)!, value: v });
      changes.push([p, v]);
    }
    if (changes.length === 0) return setErr("Change at least one value, or use Confirm.");
    const issues = validateInput(candidate);
    if (issues.length) return setErr(issues[0]!);
    for (const [p, v] of changes) s.editValue(p, v, reason);
    s.markLockEdited(driver, reason);
    setEditing(false);
    setErr(null);
  }

  return (
    <Card seed={`lock-${driver}`} tone={resolved ? "paper" : "white"} className={resolved ? "opacity-90" : ""}>
      <div data-testid={`lock-${driver}`}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="mono text-[11px] text-muted">#{rank} driver {resolved ? "" : "🔒"}</span>
            <h3 className="text-[16px] font-bold leading-tight">{driverLabel(driver)}</h3>
          </div>
          {resolved && <Stamp tone="ok">{lock!.status}</Stamp>}
        </div>
        <ul className="mt-2 space-y-1">
          {paths.map((p) => {
            const a = getAssumed(input, p)!;
            const f = fieldOf(p)!;
            const v = s.verdicts.find((x) => x.path === p && !x.accepted);
            return (
              <li key={p} className="flex items-center justify-between gap-2 text-[13px]">
                <span className="truncate text-muted">{p.startsWith("channels.") ? p.split(".")[1] : "value"}</span>
                {editing ? (
                  <input className={`${inputCls} mono !w-28 !py-0.5 text-right`} inputMode="decimal" aria-label={`new value for ${p}`} defaultValue={toDisplay(f.kind, a.value)} onChange={(e) => setVals({ ...vals, [p]: e.target.value })} />
                ) : (
                  <span className="flex items-center gap-2">
                    <span className="num font-bold">{fmtValue(f.kind, a.value, currency)}</span>
                    <ProvChip p={a.provenance} confidence={a.confidence} rejected={v?.reason} sourceId={a.sourceId} />
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {s.lineMeta[paths[0]!]?.rationale && <p className="hand mt-2 text-[15px] leading-tight text-muted">{s.lineMeta[paths[0]!]!.rationale}</p>}
        {lock?.reason && <p className="mt-1 text-[12px]">Reason: “{lock.reason}”</p>}
        {editing ? (
          <div className="mt-3 space-y-2">
            {fieldOf(paths[0]!)?.kind === "pct" && <p className="mono text-[11px] text-muted">enter percentages as numbers, e.g. 18 for 18%</p>}
            <input data-testid={`reason-${driver}`} className={`${inputCls} !py-1`} placeholder="Why? e.g. co-packer quoted ₹5 in writing" value={reason} onChange={(e) => setReason(e.target.value)} />
            <div className="flex gap-2">
              <Btn onClick={saveEdit} className="!py-1">Save edit</Btn>
              <Btn variant="ghost" onClick={() => { setEditing(false); setErr(null); }} className="!py-1">Cancel</Btn>
            </div>
            {err && <p className="text-[12px] font-bold text-risk">{err}</p>}
          </div>
        ) : (
          <div className="mt-3 flex gap-2">
            <Btn data-testid={`confirm-${driver}`} onClick={() => s.confirmLock(driver)} className="!py-1" variant={resolved ? "ghost" : "ink"}>
              {lock?.status === "confirmed" ? <><Check className="h-4 w-4" /> Confirmed</> : "Confirm"}
            </Btn>
            <Btn variant="ghost" onClick={() => setEditing(true)} className="!py-1" data-testid={`edit-${driver}`}>
              Edit…
            </Btn>
          </div>
        )}
      </div>
    </Card>
  );
}

function LedgerTable({ title, prefix, fields, input }: { title: string; prefix: string; fields: FieldDef[]; input: ModelInput }) {
  const s = useLanded();
  const currency = input.product.currency;
  const [edit, setEdit] = useState<string | null>(null);
  const [val, setVal] = useState("");
  const [reason, setReason] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const lockedPaths = new Set(s.topDrivers.flatMap((d) => expandDriver(input, d)));

  function save(path: string, kind: FieldDef["kind"]) {
    const v = fromDisplay(kind, Number(val));
    if (!Number.isFinite(v)) return setErr("Not a number.");
    if (!isValidEditReason(reason)) return setErr("Give a reason (at least 5 characters).");
    const issues = validateInput(setAssumed(input, path, { ...getAssumed(input, path)!, value: v }));
    if (issues.length) return setErr(issues[0]!);
    s.editValue(path, v, reason);
    setEdit(null);
    setErr(null);
  }

  return (
    <div className="mt-6">
      <h3 className="kicker mb-2">{title}</h3>
      <div className="overflow-x-auto border-2 border-ink bg-[#fbfaf7]">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b-2 border-ink text-left">
              <th className="px-3 py-2">Input</th>
              <th className="px-3 py-2 text-right">Value</th>
              <th className="px-3 py-2">Provenance</th>
              <th className="px-3 py-2">Why</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {fields.map((f) => {
              const path = `${prefix}.${f.key}`;
              const a = getAssumed(input, path);
              if (!a) return null;
              const meta = s.lineMeta[path];
              const v = s.verdicts.find((x) => x.path === path && !x.accepted);
              const e = s.edits[path];
              return (
                <tr key={path} className={`border-b border-ink/15 align-top ${lockedPaths.has(path) ? "bg-hl/15" : ""}`}>
                  <td className="px-3 py-2">
                    <div className="font-bold">{f.label}{lockedPaths.has(path) ? " 🔒" : ""}</div>
                    <div className="mono text-[10px] text-muted">{path}</div>
                  </td>
                  <td className="px-3 py-2 text-right num font-bold">{fmtValue(f.kind, a.value, currency)}</td>
                  <td className="px-3 py-2">
                    <ProvChip p={a.provenance} confidence={a.confidence} rejected={v?.reason} sourceId={a.sourceId} />
                    {meta?.filledFromDefault && <div className="mono text-[10px] text-warn">default template</div>}
                  </td>
                  <td className="max-w-[360px] px-3 py-2">
                    <span className="hand text-[15px] leading-tight">{e ? `Edited: “${e.reason}”` : meta?.rationale}</span>
                  </td>
                  <td className="px-3 py-2 text-right">
                    {edit === path ? (
                      <div className="flex min-w-[260px] flex-col gap-1">
                        <input className={`${inputCls} mono !py-0.5`} inputMode="decimal" value={val} onChange={(x) => setVal(x.target.value)} aria-label="new value" />
                        <input className={`${inputCls} !py-0.5`} placeholder="reason (required)" value={reason} onChange={(x) => setReason(x.target.value)} />
                        <div className="flex justify-end gap-1">
                          <Btn className="!px-2 !py-0.5 !text-[12px]" onClick={() => save(path, f.kind)}>Save</Btn>
                          <Btn variant="ghost" className="!px-2 !py-0.5 !text-[12px]" onClick={() => setEdit(null)}>Cancel</Btn>
                        </div>
                        {err && <span className="text-[11px] font-bold text-risk">{err}</span>}
                      </div>
                    ) : (
                      <button className="text-[12px] underline decoration-dotted underline-offset-4" onClick={() => { setEdit(path); setVal(String(toDisplay(f.kind, a.value))); setReason(""); setErr(null); }}>
                        edit
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
