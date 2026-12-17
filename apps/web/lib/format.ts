/** Display formatting only — never arithmetic on results beyond unit conversion for display. */
const LOCALE: Record<string, string> = { INR: "en-IN", EUR: "en-IE", AED: "en-AE", USD: "en-US" };

export function money(n: number, currency: string, opts: { dp?: number } = {}): string {
  const dp = opts.dp ?? (Math.abs(n) >= 1000 ? 0 : 2);
  return new Intl.NumberFormat(LOCALE[currency] ?? "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: dp,
    maximumFractionDigits: dp,
  }).format(n);
}

/** Large-type money: ₹2.5 L / ₹1.2 Cr for INR, €12.3k otherwise. */
export function moneyShort(n: number, currency: string): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "−" : "";
  const sym = new Intl.NumberFormat(LOCALE[currency] ?? "en-US", { style: "currency", currency, maximumFractionDigits: 0 })
    .formatToParts(0)
    .find((p) => p.type === "currency")?.value ?? currency;
  // Letter codes ("AED") need a space before the number; symbols ("€", "₹") hug it.
  const sep = /[A-Za-z]$/.test(sym) ? " " : "";
  if (currency === "INR") {
    if (abs >= 1e7) return `${sign}${sym}${sep}${(abs / 1e7).toFixed(2)} Cr`;
    if (abs >= 1e5) return `${sign}${sym}${sep}${(abs / 1e5).toFixed(2)} L`;
  }
  if (abs >= 1e6) return `${sign}${sym}${sep}${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e4) return `${sign}${sym}${sep}${(abs / 1e3).toFixed(1)}k`;
  return `${sign}${money(abs, currency)}`;
}

export function pct(f: number, dp = 0): string {
  return `${(f * 100).toFixed(dp)}%`;
}

export function num(n: number, dp = 0): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: dp, minimumFractionDigits: dp }).format(n);
}

export function fmtValue(kind: "pct" | "money" | "days" | "units", v: number, currency: string): string {
  if (kind === "pct") return pct(v, v !== 0 && Math.abs(v) < 0.1 ? 1 : 0);
  if (kind === "money") return money(v, currency);
  if (kind === "days") return `${num(v)} days`;
  return num(v);
}

export function duration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

/** Display-only tidy of model prose: long decimals to 2 places, 5+ digit integers grouped. The stored text is unchanged. */
export function tidyProse(text: string): string {
  return text.replace(/-?\d+(?:\.\d+)?/g, (m) => {
    const [int = "", dec] = m.split(".");
    if (dec !== undefined && dec.length > 2) return Number(m).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: int.replace("-", "").length >= 5 });
    if (int.replace("-", "").length >= 5) return Number(int).toLocaleString("en-US") + (dec !== undefined ? `.${dec}` : "");
    return m;
  });
}
