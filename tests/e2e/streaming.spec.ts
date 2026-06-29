import { expect, test } from "@playwright/test";

test("agent cards complete after the streamed final decision appears", async ({ page }) => {
  await page.goto("/?ai=mock");
  await page.getByLabel("Sample template").selectOption("corporate-supervisor-required");
  await page.getByRole("button", { name: /analyze operation/i }).click();

  const agentConsole = page.locator("section.panel").filter({ hasText: "Agent Console" });

  await expect(page.getByRole("heading", { name: "SUPERVISOR_REQUIRED" })).toBeVisible();
  await expect(agentConsole.locator(".badge.complete")).toHaveCount(8);
  await expect(agentConsole.getByText("Agent Collaboration")).toBeVisible();
  await expect(page.getByText("Verification Matrix")).toBeVisible();
});
