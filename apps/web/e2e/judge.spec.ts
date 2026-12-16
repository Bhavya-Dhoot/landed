import { test, expect } from "@playwright/test";

test("/judge: golden tests pass in the browser and the validators fire", async ({ page }) => {
  await page.goto("/judge");
  await page.getByTestId("run-golden").click();
  await expect(page.getByTestId("golden-results")).toContainText("✅ nourish-bar-in");
  await expect(page.getByTestId("golden-results")).not.toContainText("❌");
  await page.getByTestId("break-citation").click();
  await expect(page.getByTestId("break-result").first()).toContainText("REJECTED");
  await page.getByTestId("break-claim").click();
  await expect(page.getByTestId("break-result").nth(1)).toContainText("DROPPED");
  await page.getByTestId("break-failover").click();
  await expect(page.getByTestId("break-result").nth(2)).toContainText("gemini:429 → gemini:429 → openrouter:200");
  await expect(page.getByTestId("disclosure")).toContainText("Claude Code");
});
