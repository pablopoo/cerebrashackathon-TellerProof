import { expect, test } from "@playwright/test";

test("demo scenario produces supervisor-required decision and audit trail", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/?ai=mock");

  await expect(page.getByText("Demo only. Not a legal, compliance, or banking approval.")).toBeVisible();
  await expect(page.getByText("Business Impact")).toBeVisible();
  await expect(page.getByText("Production Readiness")).toBeVisible();
  await expect(page.getByText("Technical Excellence")).toBeVisible();
  await expect(page.getByText("AI Differentiation")).toBeVisible();
  await expect(page.getByText(/gemma-4-31b/i)).toBeVisible();
  await expect(page.getByText("Agent Collaboration")).toBeVisible();
  await expect(page.getByText("Visual Claims")).toBeVisible();
  await expect(page.getByText("System Checks")).toBeVisible();
  await page.getByLabel("Sample template").selectOption("corporate-supervisor-required");
  await expect(page.getByLabel("Purpose")).toHaveValue("Corporate cash withdrawal for a synthetic payroll reserve");
  await expect(page.locator("figcaption").getByText("corporate-supervisor-required-scan.png")).toBeVisible();
  await expect(page.getByRole("img", { name: "corporate-supervisor-required-scan.png" })).toBeVisible();
  await page.getByRole("button", { name: /^clear$/i }).click();
  await expect(page.getByLabel("Purpose")).toHaveValue("");
  await expect(page.getByText("No image selected. Synthetic text will be used.")).toBeVisible();
  await expect(page.getByLabel("Synthetic document text")).toHaveValue("");
  await page.getByRole("button", { name: /load demo scenario/i }).click();
  await expect(page.getByLabel("Synthetic document text")).toContainText("SAMPLE DOCUMENT - NOT REAL");
  await expect(page.getByRole("img", { name: "corporate-supervisor-required-scan.png" })).toBeVisible();
  await page.getByRole("button", { name: /^clear$/i }).click();
  await expect(page.getByLabel("Synthetic document text")).toHaveValue("");
  await page.getByRole("button", { name: /load demo scenario/i }).click();
  await page.getByRole("button", { name: /analyze operation/i }).click();

  const decisionPanel = page.locator("section.panel").filter({ hasText: "Final Decision" });
  const agentConsole = page.locator("section.panel").filter({ hasText: "Agent Console" });

  const supervisorHeading = page.getByRole("heading", { name: "SUPERVISOR_REQUIRED" });

  await expect(supervisorHeading).toBeVisible({ timeout: 20000 });
  await expect(supervisorHeading).toHaveClass(/supervisor/);
  await expect(agentConsole.locator(".badge.complete")).toHaveCount(8);
  await expect(agentConsole.locator(".metric.warning").first()).toBeVisible();
  await expect(agentConsole.locator(".badge.mock")).toBeVisible();
  await expect(agentConsole.locator(".source-badge.ai-api")).toHaveCount(0);
  await expect(agentConsole.locator(".source-badge.image-input")).toHaveCount(2);
  await expect(agentConsole.locator(".source-badge.image-input").first()).toHaveText("IMG");
  await expect(agentConsole.locator("article.agent-card").filter({ hasText: "Document Agent" }).locator(".source-badge.image-input")).toBeVisible();
  await expect(agentConsole.locator("article.agent-card").filter({ hasText: "Authority Agent" }).locator(".source-badge.image-input")).toBeVisible();
  await expect(agentConsole.locator("article.agent-card").filter({ hasText: "Document Agent" }).locator(".image-agent-label")).toHaveText("IMG");
  await expect(agentConsole.locator("article.agent-card").filter({ hasText: "Authority Agent" }).locator(".image-agent-label")).toHaveText("IMG");
  await expect(agentConsole.locator("article.agent-card").filter({ hasText: "Bank API Validation Agent" }).locator(".image-agent-label")).toHaveCount(0);
  await expect(
    agentConsole.locator("article.agent-card").filter({ hasText: "Bank API Validation Agent" }).locator(".source-badge.deterministic-api")
  ).toBeVisible();
  await expect(decisionPanel.locator("ul.list").getByText("Requested amount exceeds account daily teller cash limit")).toBeVisible();
  await expect(decisionPanel.locator("ul.list").getByText("Account requires two signatures")).toBeVisible();
  await expect(decisionPanel.locator("ul.list").getByText("Risk policy requires supervisor review")).toBeVisible();
  await expect(decisionPanel.getByText("Decision Rationale")).toBeVisible();
  await expect(decisionPanel.getByText("Enterprise Evidence")).toBeVisible();
  await expect(decisionPanel.getByText(/teller authorization risk/i)).toBeVisible();
  await expect(decisionPanel.getByText(/server-side Cerebras API key isolation/i)).toBeVisible();
  await expect(decisionPanel.getByText(/multimodal Gemma 4 31B/i)).toBeVisible();
  const verificationMatrix = decisionPanel.locator(".verification-matrix");
  await expect(verificationMatrix.getByText("Verification Matrix")).toBeVisible();
  await expect(verificationMatrix.getByText(/Authority document allows up to/i)).toBeVisible();
  await expect(verificationMatrix.getByText("Account daily teller cash limit is 1,500,000 CLP")).toBeVisible();
  await expect(verificationMatrix.getByText(/supervisor review stays required/i)).toBeVisible();
  await expect(page.getByText(/video/i)).toHaveCount(0);
  await expect(page.locator(".audit-pre")).toContainText('"final_status": "SUPERVISOR_REQUIRED"');
  await expect(page.getByText("Compliance Summary")).toBeVisible();
  await expect(page.getByText(/audit-ready JSON/i)).toBeVisible();
  await expect(page.locator(".audit-pre")).toContainText('"audit_id"');
  await expect(page.getByRole("button", { name: /copy json/i })).toBeEnabled();
  await expect(page.locator(".app-shell")).toBeVisible();

  const layout = await page.evaluate(() => ({
    innerHeight: window.innerHeight,
    scrollHeight: document.documentElement.scrollHeight,
    bodyScrollHeight: document.body.scrollHeight,
    decisionScrollHeight: document.querySelector(".decision-panel .panel-body")?.scrollHeight ?? 0,
    decisionClientHeight: document.querySelector(".decision-panel .panel-body")?.clientHeight ?? 0,
    decisionBodyBottom: document.querySelector(".decision-panel .panel-body")?.getBoundingClientRect().bottom ?? 0,
    decisionLastContentBottom: Array.from(document.querySelectorAll(".decision-panel .alert-box")).at(-1)?.getBoundingClientRect().bottom ?? 0,
    auditPanelBottom: document.querySelector(".audit-panel")?.getBoundingClientRect().bottom ?? 0,
    auditBodyHeight: document.querySelector(".audit-panel .panel-body")?.getBoundingClientRect().height ?? 0,
    auditPreHeight: document.querySelector(".audit-pre")?.getBoundingClientRect().height ?? 0,
    auditCopyButtonHeight: document.querySelector(".audit-panel .button")?.getBoundingClientRect().height ?? 0,
    maxSourceRowHeight: Math.max(
      ...Array.from(document.querySelectorAll(".agent-card .source-row")).map((row) => row.getBoundingClientRect().height)
    )
  }));

  expect(layout.scrollHeight).toBeLessThanOrEqual(layout.innerHeight + 1);
  expect(layout.bodyScrollHeight).toBeLessThanOrEqual(layout.innerHeight + 1);
  expect(layout.decisionScrollHeight).toBeLessThanOrEqual(layout.decisionClientHeight + 1);
  expect(layout.decisionLastContentBottom).toBeLessThanOrEqual(layout.decisionBodyBottom + 1);
  expect(layout.auditPanelBottom).toBeLessThanOrEqual(layout.innerHeight + 1);
  expect(layout.auditBodyHeight).toBeGreaterThanOrEqual(105);
  expect(layout.auditPreHeight).toBeGreaterThanOrEqual(85);
  expect(layout.auditCopyButtonHeight).toBeLessThanOrEqual(32);
  expect(layout.maxSourceRowHeight).toBeLessThanOrEqual(22);
});

test("rejects unsupported document files before previewing them", async ({ page }) => {
  await page.goto("/?ai=mock");

  await page.setInputFiles("#images", {
    name: "not-a-document.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not an image")
  });

  await expect(page.locator(".error-box")).toContainText("Document images must be image files");
  await expect(page.getByText("No image selected. Synthetic text will be used.")).toBeVisible();
});

test("short desktop heights fall back to page scrolling instead of clipping panels", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 650 });
  await page.goto("/?ai=mock");
  await page.getByLabel("Sample template").selectOption("corporate-supervisor-required");
  await page.getByRole("button", { name: /analyze operation/i }).click();
  await expect(page.getByRole("heading", { name: "SUPERVISOR_REQUIRED" })).toBeVisible({ timeout: 20000 });

  const layout = await page.evaluate(() => ({
    innerHeight: window.innerHeight,
    scrollHeight: document.documentElement.scrollHeight,
    bodyScrollHeight: document.body.scrollHeight
  }));

  expect(layout.scrollHeight).toBeGreaterThan(layout.innerHeight);
  expect(layout.bodyScrollHeight).toBeGreaterThan(layout.innerHeight);

  await page.locator(".audit-panel").scrollIntoViewIfNeeded();
  await expect(page.locator(".audit-pre")).toBeVisible();
});

test("suspicious sample produces danger-colored blocker boxes", async ({ page }) => {
  await page.goto("/?ai=mock");

  await page.getByLabel("Sample template").selectOption("suspicious-frozen-account-stop");
  await expect(page.getByLabel("Purpose")).toHaveValue("Emergency cash pickup after synthetic fraud hotline alert");
  await page.getByRole("button", { name: /analyze operation/i }).click();

  const decisionPanel = page.locator("section.panel").filter({ hasText: "Final Decision" });
  const agentConsole = page.locator("section.panel").filter({ hasText: "Agent Console" });
  const blockerBox = decisionPanel.locator(".alert-box.danger").filter({ hasText: "Blocking Issues" });
  const warningBox = decisionPanel.locator(".alert-box.warning").filter({ hasText: "Warnings" });

  const stopHeading = page.getByRole("heading", { name: "ESCALATE_OR_STOP" });

  await expect(stopHeading).toBeVisible({ timeout: 20000 });
  await expect(stopHeading).toHaveClass(/danger/);
  await expect(blockerBox).toBeVisible();
  await expect(blockerBox).toContainText("Account status is frozen");
  await expect(blockerBox).toContainText("Mock risk API returned a hard stop");
  await expect(warningBox).toBeVisible();
  await expect(agentConsole.locator(".metric.danger").first()).toBeVisible();
});
