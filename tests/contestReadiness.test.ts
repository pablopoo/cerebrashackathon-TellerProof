import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeOperation } from "@/lib/agents";
import { SAMPLE_TEMPLATES } from "@/lib/sampleTemplates";

describe("contest readiness response", () => {
  beforeEach(() => {
    vi.stubEnv("CEREBRAS_API_KEY", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns structured scorecard sections for the contest judging criteria", async () => {
    const template = SAMPLE_TEMPLATES.find((item) => item.id === "corporate-supervisor-required");

    expect(template).toBeDefined();

    const response = await analyzeOperation(template!.input, { forceMockAi: true });

    expect(response.contest_scorecard).toMatchObject({
      business_impact: expect.objectContaining({
        label: "Business Impact",
        proof_points: expect.arrayContaining([expect.stringContaining("teller authorization risk")])
      }),
      production_readiness: expect.objectContaining({
        label: "Production Readiness",
        proof_points: expect.arrayContaining([expect.stringContaining("server-side")])
      }),
      technical_excellence: expect.objectContaining({
        label: "Technical Excellence",
        proof_points: expect.arrayContaining([expect.stringContaining("streaming")])
      }),
      ai_differentiation: expect.objectContaining({
        label: "AI Differentiation",
        proof_points: expect.arrayContaining([expect.stringContaining("gemma-4-31b")])
      })
    });
  });

  it("returns safe evidence snippets and rationale without leaking image data or secrets", async () => {
    const template = SAMPLE_TEMPLATES.find((item) => item.id === "corporate-supervisor-required");

    expect(template).toBeDefined();

    const response = await analyzeOperation(template!.input, { forceMockAi: true });
    const serialized = JSON.stringify({
      evidence_snippets: response.evidence_snippets,
      decision_rationale: response.decision_rationale,
      contest_scorecard: response.contest_scorecard
    });

    expect(response.evidence_snippets.length).toBeGreaterThanOrEqual(4);
    expect(response.evidence_snippets).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ source: "document_text", agent_id: "document_agent" }),
        expect.objectContaining({ source: "mock_bank_api", agent_id: "bank_api_agent" }),
        expect.objectContaining({ source: "deterministic_rules", agent_id: "decision_agent" })
      ])
    );
    expect(response.decision_rationale).toEqual(
      expect.arrayContaining([
        expect.stringContaining("Requested amount exceeds account daily teller cash limit"),
        expect.stringContaining("Account requires two signatures")
      ])
    );
    expect(serialized).not.toContain("data:image/");
    expect(serialized).not.toContain("CEREBRAS_API_KEY");
  });
});
