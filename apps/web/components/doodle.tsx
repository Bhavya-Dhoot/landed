"use client";
/**
 * Doodle kit: hand-drawn ink primitives (seeded, so they don't jitter between renders).
 * Strokes use vector-effect: non-scaling-stroke so a 100×100 viewBox can stretch to any box.
 * Boil applies to ink frames only, never to text.
 */
import { useMemo, useState, type ReactNode, type ButtonHTMLAttributes } from "react";
import type { Provenance } from "@landed/engine";

function rng(seedStr: string) {
  let s = 0;
  for (let i = 0; i < seedStr.length; i++) s = (s * 31 + seedStr.charCodeAt(i)) >>> 0;
  s = s % 2147483646 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const f = (n: number) => n.toFixed(2);

export function roughRect(seed: string, j = 0.7): string {
  const r = rng(seed);
  const J = (a: number) => (r() - 0.5) * 2 * a;
  const ln = (x1: number, y1: number, x2: number, y2: number) =>
    `M${f(x1 + J(j))} ${f(y1 + J(j))} Q${f((x1 + x2) / 2 + J(j))} ${f((y1 + y2) / 2 + J(j))} ${f(x2 + J(j))} ${f(y2 + J(j))}`;
  const o = () => r() * 1.2;
  return [ln(1 - o(), 1.5, 99 + o(), 1.2), ln(98.8, 1 - o(), 99, 99 + o()), ln(99 + o(), 98.6, 1 - o(), 98.9), ln(1.2, 99 + o(), 1, 1 - o())].join(" ");
}

export function roughCircle(seed: string, turn = 1.12): string {
  const r = rng(seed);
  let d = "";
  const n = 40;
  for (let i = 0; i <= n; i++) {
    const a = -2.2 + (i / n) * Math.PI * 2 * turn;
    const rr = 44 * (1 + (r() - 0.5) * 0.05 + (i / n) * 0.06);
    d += (i ? " L" : "M") + `${f(50 + Math.cos(a) * rr)} ${f(50 + Math.sin(a) * rr)}`;
  }
  return d;
}

export function BoilDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden>
      <filter id="boil" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="3">
          <animate attributeName="seed" values="1;2;3" dur="0.3s" repeatCount="indefinite" calcMode="discrete" />
        </feTurbulence>
        <feDisplacementMap in="SourceGraphic" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

export function InkFrame({ seed, width = 2.2, draw = false, dashed = false, className = "" }: { seed: string; width?: number; draw?: boolean; dashed?: boolean; className?: string }) {
  const d = useMemo(() => roughRect(seed), [seed]);
  return (
    <svg className={`ink pointer-events-none absolute inset-0 h-full w-full overflow-visible ${draw ? "draw" : ""} ${className}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
      <path d={d} pathLength={draw ? 1 : undefined} strokeWidth={width} vectorEffect="non-scaling-stroke" strokeDasharray={dashed ? "6 5" : undefined} />
    </svg>
  );
}

export function Card({ seed, children, className = "", tone = "paper", draw = false }: { seed: string; children: ReactNode; className?: string; tone?: "paper" | "white" | "ink"; draw?: boolean }) {
  const bg = tone === "ink" ? "bg-ink text-paper" : tone === "white" ? "bg-[#fbfaf7]" : "bg-paper/80";
  return (
    <div className={`relative p-5 ${bg} ${className}`}>
      {tone !== "ink" && <InkFrame seed={seed} draw={draw} />}
      <div className="relative">{children}</div>
    </div>
  );
}

export function Circled({ n, active = false, done = false, size = 34 }: { n: number | string; active?: boolean; done?: boolean; size?: number }) {
  const d = useMemo(() => roughCircle(`c${n}`), [n]);
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      {active && <span className="absolute inset-[3px] rounded-full bg-hl" />}
      <svg className="ink absolute inset-0 overflow-visible" viewBox="0 0 100 100" aria-hidden>
        <path d={d} strokeWidth={active ? 3 : 2} vectorEffect="non-scaling-stroke" opacity={active || done ? 1 : 0.45} />
      </svg>
      <span className={`relative mono text-[13px] ${active || done ? "text-ink" : "text-muted"}`}>{done ? "✓" : n}</span>
    </span>
  );
}

export function Mark({ children, tone = "hl" }: { children: ReactNode; tone?: "hl" | "red" }) {
  return <span className={`mk ${tone === "red" ? "mk-red" : ""}`}>{children}</span>;
}

export function Stamp({ children, tone = "ink" }: { children: ReactNode; tone?: "ink" | "risk" | "ok" }) {
  const c = tone === "risk" ? "border-risk text-risk" : tone === "ok" ? "border-ok text-ok" : "border-ink text-ink";
  return <span className={`stamp inline-block border-[3px] border-double ${c} px-2 py-0.5 mono text-[11px] font-bold tracking-[.18em] uppercase`}>{children}</span>;
}

export function Chip({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[3px] bg-ink px-3 py-2 mono text-[12px] tracking-[.06em] text-paper ${className}`}>{children}</div>;
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "ink" | "ghost" | "hl" };
export function Btn({ variant = "ink", className = "", children, ...rest }: BtnProps) {
  const base = "relative inline-flex items-center justify-center gap-2 px-4 py-2 text-[14px] font-bold tracking-tight transition-transform active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-40";
  const v =
    variant === "ink"
      ? "bg-ink text-paper hover:bg-[#262626] rounded-[3px]"
      : variant === "hl"
        ? "bg-hl text-ink rounded-[3px] outline-2 outline-ink hover:brightness-95"
        : "bg-transparent text-ink hover:bg-ink/5";
  return (
    <button className={`${base} ${v} ${className}`} {...rest}>
      {variant === "ghost" && <InkFrame seed={`btn-${String(children).slice(0, 12)}`} width={1.8} />}
      <span className="relative">{children}</span>
    </button>
  );
}

export function Check({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={`ink draw ${className}`} viewBox="0 0 24 24" aria-hidden>
      <path d="M3 13 L9 19 L21 5" pathLength={1} strokeWidth={3} />
    </svg>
  );
}

export function ArrowDoodle({ className = "h-6 w-16" }: { className?: string }) {
  return (
    <svg className={`ink draw boil ${className}`} viewBox="0 0 64 24" aria-hidden>
      <path d="M2 14 Q30 2 58 12 M50 5 L58 12 L49 18" pathLength={1} strokeWidth={2.5} />
    </svg>
  );
}

/** Hover/focus tooltip in an ink chip. Used for every engine number (cell ID + formula + provenance). */
export function Tip({ tip, children, className = "" }: { tip: ReactNode; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className={`relative inline-block ${className}`} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} tabIndex={0}>
      <span className="cursor-help border-b border-dotted border-ink/50">{children}</span>
      {open && (
        <span role="tooltip" className="absolute left-0 top-full z-50 mt-1 w-72 rounded-[3px] bg-ink p-3 text-left text-[12px] leading-snug text-paper shadow-none">
          {tip}
        </span>
      )}
    </span>
  );
}

export function ProvChip({ p, confidence, rejected, sourceId }: { p: Provenance; confidence?: number; rejected?: string; sourceId?: string }) {
  if (rejected)
    return (
      <span title={`Citation rejected: ${rejected}`} className="inline-flex items-center gap-1 border-2 border-risk px-1.5 py-[1px] mono text-[10px] font-bold uppercase tracking-wider text-risk">
        ✕ citation rejected
      </span>
    );
  if (p === "founder_input") return <span className="inline-flex bg-ink px-1.5 py-[1px] mono text-[10px] font-bold uppercase tracking-wider text-paper">founder</span>;
  if (p === "benchmark_cited")
    return (
      <span title={sourceId} className="inline-flex border-2 border-ink px-1.5 py-[1px] mono text-[10px] font-bold uppercase tracking-wider">
        cited ✓
      </span>
    );
  return (
    <span className="inline-flex border-2 border-dashed border-warn px-1.5 py-[1px] mono text-[10px] font-bold uppercase tracking-wider text-warn">
      estimate {confidence !== undefined ? `${Math.round(confidence * 100)}%` : ""}
    </span>
  );
}

export function Kicker({ n, children }: { n?: number; children: ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-3">
      {n !== undefined && <Circled n={n} active />}
      <span className="kicker">{children}</span>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[13px] font-bold">{label}</span>
      {children}
      {hint && <span className="hand mt-1 block text-[15px] leading-tight text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls = "w-full rounded-[3px] border-2 border-ink px-3 py-2 text-[14px] outline-none focus:bg-white";
