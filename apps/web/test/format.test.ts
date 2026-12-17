import { describe, expect, it } from "vitest";
import { moneyShort, tidyProse } from "../lib/format";

describe("moneyShort", () => {
  it("spaces letter currency codes but keeps symbols tight", () => {
    expect(moneyShort(62400, "AED")).toBe("AED 62.4k");
    expect(moneyShort(12300, "EUR")).toBe("€12.3k");
  });
});

describe("tidyProse", () => {
  it("rounds long decimals and groups big integers for display", () => {
    expect(tidyProse("loses -41.9118 per unit")).toBe("loses -41.91 per unit");
    expect(tidyProse("needs 283493.1 up front")).toBe("needs 283,493.1 up front");
  });
  it("leaves short numbers and years alone", () => {
    expect(tidyProse("CM2 is 12.5% in 2026 over 120 days")).toBe("CM2 is 12.5% in 2026 over 120 days");
  });
});
