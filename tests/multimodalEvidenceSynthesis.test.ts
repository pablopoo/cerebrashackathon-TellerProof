import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeOperation } from "@/lib/agents";
import { SAMPLE_TEMPLATES } from "@/lib/sampleTemplates";

describe("multimodal evidence synthesis", () => {
  beforeEach(() => {
    vi.stubEnv("CEREBRAS_API_KEY", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns a no-video verification matrix that pairs visual claims with system and rule checks", async () => {
    const template = SAMPLE_TEMPLATES.find((item) => item.id === "corporate-supervisor-required");

    expect(template).toBeDefined();

    const response = await analyzeOperation(template!.input, { forceMockAi: true });

    expect(response.collaboration_summary).toContain("Document and Authority agents");
    expect(response.collaboration_summary).toContain("Bank API");
    expect(response.verification_matrix.length).toBeGreaterThanOrEqual(4);
    expect(response.verification_matrix).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          result: "warning",
          agents: expect.arrayContaining(["authority_agent", "bank_api_agent", "amount_risk_agent"]),
          visual_claim: expect.stringContaining("2,000,000"),
          system_check: expect.stringContaining("1,500,000")
        }),
        expect.objectContaining({
          result: "warning",
          agents: expect.arrayContaining(["authority_agent", "bank_api_agent"]),
          teller_note: expect.stringContaining("two signatures")
        }),
        expect.objectContaining({
          result: "match",
          agents: expect.arrayContaining(["document_agent", "identity_agent"]),
          visual_claim: expect.stringContaining("Maria Lopez")
        }),
        expect.objectContaining({
          result: "warning",
          agents: expect.arrayContaining(["bank_api_agent", "decision_agent"]),
          system_check: expect.stringContaining("supervisor")
        })
      ])
    );
  });

  it("does not leak image data, secrets, or video fields in synthesis output", async () => {
    const template = SAMPLE_TEMPLATES.find((item) => item.id === "corporate-supervisor-required");

    expect(template).toBeDefined();

    const response = await analyzeOperation(template!.input, { forceMockAi: true });
    const serialized = JSON.stringify({
      verification_matrix: response.verification_matrix,
      collaboration_summary: response.collaboration_summary
    }).toLowerCase();

    expect(serialized).not.toContain("data:image/");
    expect(serialized).not.toContain("cerebras_api_key");
    expect(serialized).not.toContain("video");
  });

  it("keeps hard-stop guardrails visible in the matrix", async () => {
    const template = SAMPLE_TEMPLATES.find((item) => item.id === "suspicious-frozen-account-stop");

    expect(template).toBeDefined();

    const response = await analyzeOperation(template!.input, { forceMockAi: true });

    expect(response.final_decision.status).toBe("ESCALATE_OR_STOP");
    expect(response.verification_matrix).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          result: "blocked",
          agents: expect.arrayContaining(["bank_api_agent", "decision_agent"]),
          system_check: expect.stringContaining("hard stop")
        })
      ])
    );
  });
});
