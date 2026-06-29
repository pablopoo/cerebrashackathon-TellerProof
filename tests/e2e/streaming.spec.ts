import { expect, test } from "@playwright/test";

test("agent cards complete progressively before the final decision appears", async ({ page }) => {
  await page.goto("/?ai=mock");
  await page.getByLabel("Sample template").selectOption("corporate-supervisor-required");
  await page.getByRole("button", { name: /analyze operation/i }).click();

  const operationAgent = page.locator("article.agent-card").filter({ hasText: "Operation Agent" });
  const decisionAgent = page.locator("article.agent-card").filter({ hasText: "Teller Decision Agent" });

  await expect(operationAgent.locator(".badge.complete")).toBeVisible({ timeout: 5000 });
  await expect(decisionAgent.locator(".badge.complete")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "SUPERVISOR_REQUIRED" })).toHaveCount(0);

  await expect(decisionAgent.locator(".badge.complete")).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole("heading", { name: "SUPERVISOR_REQUIRED" })).toBeVisible();
});
