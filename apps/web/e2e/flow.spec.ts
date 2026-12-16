/**
 * Demo-mode end-to-end, one test per sample brand:
 *   brief → blind call → assumptions (citation rejected) → locked ledger → reveal → red team (claim dropped)
 *   → decision (no default) → memo + 4 downloads.
 * Core assertion: NO engine number is visible before the blind call is saved.
 */
import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const IDS = ["nourish-bar-in", "kombu-fr", "glow-uae"] as const;
const golden = (id: string) => JSON.parse(readFileSync(new URL(`../../../packages/engine/test/golden/${id}.json`, import.meta.url), "utf8"));
const fixture = (id: string) => JSON.parse(readFileSync(new URL(`../../../data/fixtures/${id}.json`, import.meta.url), "utf8"));

/** Engine outputs as the UI would print them (percent with 1 dp, e.g. "-11.4%"). */
function engineStrings(id: string): string[] {
  const g = golden(id);
  const pct = (f: number) => `${(f * 100).toFixed(1)}%`;
  const out = g.channels.flatMap((c: { cm2Pct: number; netRealisationPctOfConsumerPrice: number }) => [pct(c.cm2Pct), `${Math.round(c.netRealisationPctOfConsumerPrice * 100)}% of your price`]);
  out.push(pct(g.blended.cm2Pct), `${Math.round(g.moq.daysOfCover)} days`);
  return out;
}

async function assertNoEngineOutput(page: Page, id: string) {
  await expect(page.getByTestId("reveal")).toHaveCount(0);
  await expect(page.getByTestId("calibration-dumbbell")).toHaveCount(0);
  await expect(page.getByTestId("waterfall")).toHaveCount(0);
  const text = await page.locator("main").innerText();
  for (const s of engineStrings(id)) expect(text, `engine output "${s}" leaked before the blind call`).not.toContain(s);
}

async function start(page: Page, id: string) {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/");
  await page.getByTestId(`load-${id}`).click();
  await page.getByTestId("parse-brief").click();
  await expect(page.getByTestId("blind-form")).toBeVisible();
}

for (const id of IDS) {
  test(`${id}: full flow in demo mode, blind call before any engine output`, async ({ page }) => {
    await start(page, id);
    const fx = fixture(id);
    const channels: string[] = fx.model.channels.map((c: { id: string }) => c.id);

    // ★ CP1 — nothing from the engine yet, and the later steps are locked
    await assertNoEngineOutput(page, id);
    await expect(page.getByRole("button", { name: /Reveal/ })).toBeDisabled();
    await expect(page.getByRole("button", { name: /Draft assumptions/ })).toBeDisabled();
    await expect(page.getByTestId("save-blind-call")).toBeDisabled();
    for (const ch of channels) await page.getByTestId(`blind-cm2-${ch}`).fill(String(Math.round(fx.meta.blindCall.cm2PctByChannel[ch] * 100)));
    await page.getByTestId("blind-cash").fill(String(fx.meta.blindCall.peakCash));
    await page.getByTestId(`blind-first-${fx.meta.blindCall.firstChannel}`).check();
    await assertNoEngineOutput(page, id);
    await page.getByTestId("save-blind-call").click();

    // Step 3 — the injected fake citation is visibly rejected
    await page.getByTestId("draft-assumptions").click();
    await expect(page.getByTestId("citation-rejected")).toHaveCount(1);
    await expect(page.getByTestId("citation-rejected")).toContainText("injected test case");
    await assertNoEngineOutput(page, id);
    await page.getByTestId("to-ledger").click();

    // ★ CP2 — locked rows block Continue until every one is confirmed
    const confirms = page.locator('[data-testid^="confirm-"]');
    await expect(confirms).toHaveCount(5);
    await expect(page.getByTestId("ledger-continue")).toBeDisabled();
    for (let i = 0; i < 4; i++) await confirms.nth(i).click();
    await expect(page.getByTestId("ledger-continue")).toBeDisabled();
    await expect(page.getByTestId("locks-left")).toHaveText(/1 locked driver/);
    await assertNoEngineOutput(page, id);
    await confirms.nth(4).click();
    await expect(page.getByTestId("ledger-continue")).toBeEnabled();
    await page.getByTestId("ledger-continue").click();

    // Reveal — engine numbers appear only now
    await expect(page.getByTestId("reveal")).toBeVisible();
    await expect(page.getByTestId("calibration-score")).toBeVisible();
    await expect(page.getByTestId("waterfall")).toBeVisible();
    await expect(page.getByTestId("cash-curve")).toBeVisible();
    await expect(page.getByTestId("tornado")).toBeVisible();
    const g = golden(id);
    await expect(page.locator("main")).toContainText(`${(g.channels[0].cm2Pct * 100).toFixed(1)}%`);

    // Red team — the injected ungrounded claim is dropped
    await page.getByTestId("to-redteam").click();
    await expect(page.getByTestId("redteam-dropped")).toContainText("1 claim removed");
    await expect(page.getByTestId("redteam-dropped")).toContainText("injected test case");
    await expect(page.getByTestId("redteam-kept").locator("h3").first()).toBeVisible();
    await page.getByTestId("to-decision").click();

    // ★ CP3 — no default verdict; record blocked until the founder writes everything
    for (const ch of channels) for (const v of ["go", "modify", "no_go"]) await expect(page.getByTestId(`verdict-${ch}-${v}`)).not.toBeChecked();
    await expect(page.getByTestId("record-decision")).toBeDisabled();
    for (const [i, ch] of channels.entries()) {
      const radio = page.getByTestId(`verdict-${ch}-${i === 0 ? "no_go" : "go"}`);
      await page.locator("label", { has: radio }).click();
      await expect(radio).toBeChecked();
      await page.getByTestId(`rationale-${ch}`).fill(`Founder rationale for ${ch}: decided after seeing the waterfall.`);
    }
    await expect(page.getByTestId("record-decision")).toBeDisabled();
    await page.getByTestId("change-my-mind").fill("A co-packer quote with half the MOQ");
    await page.getByTestId("record-decision").click();

    // Memo + exports
    await expect(page.getByTestId("memo")).toContainText(`Founder rationale for ${channels[0]}: decided after seeing the waterfall.`);
    await expect(page.getByTestId("memo")).toContainText("NO-GO");
    const files: string[] = [];
    for (const t of ["export-md", "export-csv", "export-audit", "export-trace"]) {
      const [dl] = await Promise.all([page.waitForEvent("download"), page.getByTestId(t).click()]);
      files.push(dl.suggestedFilename());
      const body = readFileSync((await dl.path())!, "utf8");
      expect(body.length).toBeGreaterThan(100);
      if (t === "export-audit") {
        const audit = JSON.parse(body);
        const types: string[] = audit.events.map((e: { type: string }) => e.type);
        expect(types.indexOf("blind_call_saved")).toBeLessThan(types.indexOf("assumptions_drafted"));
        expect(Date.parse(audit.blindCall.recordedAt)).toBeLessThan(Date.parse(audit.events.find((e: { type: string }) => e.type === "assumptions_drafted").at));
        expect(audit.decision.author).toMatch(/founder/);
      }
      if (t === "export-md") expect(body).toContain("The founder's decision (verbatim)");
    }
    expect(files.map((f) => f.split(".").pop())).toEqual(["md", "csv", "json", "json"]);
    await expect(page.getByTestId("run-timer")).toContainText("done");
  });
}

test("skipping the blind call is allowed but logged and shown in the memo", async ({ page }) => {
  await start(page, "kombu-fr");
  await page.getByTestId("skip-blind-call").click();
  await page.getByTestId("draft-assumptions").click();
  await page.getByTestId("to-ledger").click();
  for (const b of await page.locator('[data-testid^="confirm-"]').all()) await b.click();
  await page.getByTestId("ledger-continue").click();
  await expect(page.getByTestId("reveal")).toContainText("No blind call recorded");
  await expect(page.getByTestId("calibration-dumbbell")).toHaveCount(0);
});

test("a custom brief in demo mode falls back to the guided form (never a dead end)", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/");
  await page.getByTestId("brief-input").fill("A spicy mango chutney in 200 g jars, sold at farmers markets and on my website.");
  await page.getByTestId("parse-brief").click();
  await expect(page.getByTestId("guided-form")).toBeVisible();
});
