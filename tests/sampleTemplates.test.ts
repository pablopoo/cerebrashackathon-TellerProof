import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { analyzeOperation } from "@/lib/agents";
import { SAMPLE_TEMPLATES } from "@/lib/sampleTemplates";

describe("sample templates", () => {
  beforeEach(() => {
    vi.stubEnv("CEREBRAS_API_KEY", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("provide fictional complete form inputs and synthetic image files", () => {
    expect(SAMPLE_TEMPLATES.length).toBeGreaterThanOrEqual(3);

    for (const template of SAMPLE_TEMPLATES) {
      expect(template.label).toBeTruthy();
      expect(template.input.operation_type).toBeTruthy();
      expect(template.input.amount).toBeGreaterThan(0);
      expect(template.input.account_id).toBeTruthy();
      expect(template.input.person_name).toBeTruthy();
      expect(template.input.person_id).toBeTruthy();
      expect(template.input.company_name).toBeTruthy();
      expect(template.input.company_tax_id).toBeTruthy();
      expect(template.input.purpose).toBeTruthy();
      expect(template.input.teller_notes).toBeTruthy();
      expect(template.input.document_text).toContain("SAMPLE DOCUMENT - NOT REAL");
      expect(template.input.images?.length).toBeGreaterThan(0);

      for (const image of template.input.images ?? []) {
        const assetPath = (image as { assetPath?: string }).assetPath;

        expect(image.name).toMatch(/\.(png|jpg|jpeg|webp|gif)$/i);
        expect(assetPath).toMatch(/^\/sample-documents\/.+\.(png|jpg|jpeg|webp|gif)$/i);
        expect(image.dataUrl).toBeUndefined();

        const filePath = path.join(process.cwd(), "public", assetPath!.slice(1));
        expect(existsSync(filePath), `${assetPath} exists`).toBe(true);
        expect(statSync(filePath).size, `${assetPath} is a generated scanned document`).toBeGreaterThan(100_000);
      }
    }
  });

  it("cover the main teller decision outcomes with fictional examples", async () => {
    const expectedStatuses = {
      "clean-deposit-proceed": "PROCEED",
      "deposit-note-proceed-with-note": "PROCEED_WITH_NOTE",
      "corporate-supervisor-required": "SUPERVISOR_REQUIRED",
      "third-party-standard-withdrawal": "PROCEED",
      "blurry-third-party-needs-correction": "NEEDS_CORRECTION",
      "missing-source-of-funds-correction": "NEEDS_CORRECTION",
      "branch-threshold-supervisor": "SUPERVISOR_REQUIRED",
      "owner-tax-mismatch-stop": "ESCALATE_OR_STOP",
      "suspicious-frozen-account-stop": "ESCALATE_OR_STOP"
    } as const;

    for (const [templateId, expectedStatus] of Object.entries(expectedStatuses)) {
      const template = SAMPLE_TEMPLATES.find((item) => item.id === templateId);

      expect(template, `${templateId} sample exists`).toBeDefined();

      const response = await analyzeOperation(template!.input);
      expect(response.final_decision.status, templateId).toBe(expectedStatus);
    }
  });

  it("labels only document and authority agents as image input users for generated scans", async () => {
    const template = SAMPLE_TEMPLATES.find((item) => item.id === "corporate-supervisor-required");

    expect(template).toBeDefined();

    const response = await analyzeOperation(template!.input);
    const imageAgents = response.agents.filter((agent) => agent.sources.includes("image_input")).map((agent) => agent.id);

    expect(imageAgents).toEqual(["document_agent", "authority_agent"]);
  });
});
