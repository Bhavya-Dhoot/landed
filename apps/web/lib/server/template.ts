/** {{var}} prompt templating. A prompt file may contain "# USER TEMPLATE"; text before it is the system prompt. */
export function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, k: string) => {
    if (!(k in vars)) throw new Error(`prompt variable {{${k}}} not provided`);
    return vars[k]!;
  });
}

export function renderPrompt(file: string, vars: Record<string, string>): { system: string; user: string } {
  const [sys, user] = file.split(/^# USER TEMPLATE\s*$/m);
  if (user !== undefined) return { system: fill(sys!.trim(), vars), user: fill(user.trim(), vars) };
  return { system: fill(file.trim(), vars), user: "Return the JSON now." };
}

/** Strip emails and phone numbers from founder text before it leaves the server (PRD §9.4). */
export function stripPii(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email removed]")
    .replace(/(?<![\w₹€.])\+?\d[\d\s().-]{8,}\d(?![\w%])/g, "[phone removed]");
}

/** Deterministic JSON with sorted keys (replay keys must not depend on key order). */
export function canonicalJson(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(canonicalJson).join(",")}]`;
  if (x && typeof x === "object") {
    return `{${Object.keys(x as Record<string, unknown>)
      .sort()
      .filter((k) => (x as Record<string, unknown>)[k] !== undefined)
      .map((k) => `${JSON.stringify(k)}:${canonicalJson((x as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(x);
}
