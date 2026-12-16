import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { runModel } from "../src/index.js";

/**
 * Golden fixtures: the engine output for each fictional brand is frozen.
 * Any change to engine maths shows up as a diff. Regenerate deliberately with `pnpm golden`.
 */
const NAMES = ["nourish-bar-in", "kombu-fr", "glow-uae"];
const dir = new URL("./golden/", import.meta.url);

describe("golden fixtures", () => {
  for (const n of NAMES) {
    it(`${n} matches golden output`, () => {
      const fx = JSON.parse(readFileSync(new URL(`../../../data/fixtures/${n}.json`, import.meta.url), "utf8"));
      const out = runModel(fx.model);
      const file = new URL(`${n}.json`, dir);
      if (process.env.UPDATE_GOLDEN || !existsSync(file)) {
        mkdirSync(dir, { recursive: true });
        writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
      }
      expect(out).toEqual(JSON.parse(readFileSync(file, "utf8")));
    });
  }
});
