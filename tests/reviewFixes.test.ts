import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as analyzePost } from "@/app/api/analyze-operation/route";
import { GET as getAccount } from "@/app/api/mock-bank/accounts/[accountId]/route";
import { GET as getSigners } from "@/app/api/mock-bank/companies/[companyTaxId]/authorized-signers/route";
import { POST as identityCheck } from "@/app/api/mock-bank/identity-check/route";
import { POST as riskCheck } from "@/app/api/mock-bank/risk-check/route";
import { evaluateDecision } from "@/lib/businessRules";
import { analyzeOperation, runAmountRiskAgent, runTellerDecisionAgent } from "@/lib/agents";
import { DEMO_OPERATION_INPUT } from "@/lib/mockBankData";
import { ANALYZE_OPERATION_LIMITS } from "@/lib/validation";
import type { AgentResult, AnalyzeOperationRequest, AuthorityData, BankApiValidationData } from "@/lib/types";

const baseInput: AnalyzeOperationRequest = {
  operation_type: "corporate_withdrawal",
  amount: 500000,
  account_id: "ACC-1001",
  person_name: "Maria Lopez",
  person_id: "12.345.678-9",
  company_name: "Delta SpA",
  company_tax_id: "76.123.456-7",
  teller_notes: "No document supplied",
  document_text: "",
  images: []
};

const agent = (id: string, data: unknown, warnings: string[] = [], blockers: string[] = []): AgentResult => ({
  id,
  name: id,
  status: "complete",
  sources: ["deterministic_rules"],
  latency_ms: 5,
  summary: `${id} summary`,
  warnings,
  blockers,
  data
});

describe("review regression fixes", () => {
  beforeEach(() => {
    vi.stubEnv("CEREBRAS_API_KEY", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("does not use demo authority text when a non-demo request omits documents", async () => {
    const result = await analyzeOperation(baseInput);

    expect(result.final_decision.status).toBe("ESCALATE_OR_STOP");
    expect(result.final_decision.blocking_issues).toContain("No authority document was found for this withdrawal");
  });

  it("requires correction when document analysis reports poor quality or missing fields", () => {
    const decision = evaluateDecision({
      input: {
        ...baseInput,
        operation_type: "third_party_withdrawal",
        account_id: "ACC-2002",
        amount: 100000,
        company_name: undefined,
        company_tax_id: undefined,
        document_text: "Synthetic authorization text"
      },
      agents: [
        agent(
          "document_agent",
          {
            documents: [
              {
                doc_id: "doc_1",
                type: "legal_authorization",
                quality: "poor",
                fields: {},
                missing_fields: ["person_id"],
                warnings: ["Image is too blurry to read"]
              }
            ]
          },
          ["Image is too blurry to read"],
          ["doc_1 image quality is poor"]
        ),
        agent("authority_agent", {
          authority_found: true,
          authorized_person: "Maria Lopez",
          authorized_person_id: "12.345.678-9",
          owner_or_company: "Ana Silva",
          allowed_operations: ["cash_withdrawal"],
          max_amount: 300000,
          valid_until: "2026-12-31",
          authority_warnings: []
        }),
        agent("identity_agent", {
          identity_consistent: true,
          company_consistent: true,
          matches: [],
          mismatches: [],
          confidence: 0.9
        }),
        agent("bank_api_agent", {
          account: {
            account_id: "ACC-2002",
            status: "active",
            owner_type: "person",
            owner_name: "Ana Silva",
            owner_tax_id: "11.111.111-1",
            cash_withdrawal_enabled: true,
            daily_cash_limit: 800000,
            requires_two_signatures: false,
            alerts: []
          },
          authorized_signer_match: false,
          authorizedSigner: null,
          signers: null,
          risk: {
            risk_level: "low",
            requires_supervisor: false,
            reason: "within_branch_threshold",
            hard_stop: false
          },
          identity: {
            match: true,
            confidence: 0.94,
            reason: "Synthetic identity fields are internally consistent"
          }
        })
      ]
    });

    expect(decision.status).toBe("NEEDS_CORRECTION");
    expect(decision.blocking_issues).toContain("doc_1 image quality is poor");
    expect(decision.blocking_issues).toContain("doc_1 missing field: person_id");
  });

  it("does not throw when required agents return malformed data objects", async () => {
    const decision = evaluateDecision({
      input: baseInput,
      agents: [
        agent("document_agent", {}),
        agent("authority_agent", {}),
        agent("identity_agent", {}),
        agent("bank_api_agent", {}),
        agent("amount_risk_agent", {})
      ]
    });

    expect(decision.status).toBe("ESCALATE_OR_STOP");
    expect(decision.blocking_issues).toContain("Account was not found in the mock bank API");

    const amountRun = await runAmountRiskAgent(
      baseInput,
      agent("bank_api_agent", {}) as AgentResult<BankApiValidationData>,
      agent("authority_agent", {}) as AgentResult<AuthorityData>
    );

    expect(amountRun.result.status).toBe("complete");
    expect(amountRun.result.data.reasons).toEqual([]);
  });

  it("normalizes malformed Cerebras agent payloads instead of crashing analysis", async () => {
    vi.stubEnv("CEREBRAS_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  documents: "not-an-array",
                  allowed_operations: "cash_withdrawal",
                  authority_warnings: "not-an-array",
                  mismatches: "not-an-array"
                })
              }
            }
          ]
        })
      }))
    );

    const result = await analyzeOperation(DEMO_OPERATION_INPUT);

    expect(result.agents.every((item) => item.status !== "error")).toBe(true);
    expect(result.final_decision.status).toBe("SUPERVISOR_REQUIRED");
  });

  it("does not let Cerebras rewrite deterministic teller decision wording or confidence", async () => {
    vi.stubEnv("CEREBRAS_API_KEY", "test-key");
    const forbiddenSummary = ["approved", "customer"].join(" ");
    const forbiddenAction = ["rejected", "customer"].join(" ");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  status: "ESCALATE_OR_STOP",
                  summary: forbiddenSummary,
                  recommended_teller_action: forbiddenAction,
                  blocking_issues: ["model blocker"],
                  warnings: ["model warning"],
                  evidence_used: ["model evidence"],
                  confidence: 0.01
                })
              }
            }
          ]
        })
      }))
    );

    const decision = await runTellerDecisionAgent(DEMO_OPERATION_INPUT, demoAgents());

    expect(decision.result.data.status).toBe("SUPERVISOR_REQUIRED");
    expect(decision.result.data.summary).not.toContain(forbiddenSummary);
    expect(decision.result.data.recommended_teller_action).not.toContain(forbiddenAction);
    expect(decision.result.data.confidence).toBe(0.9);
  });

  it("rejects oversized or malformed document payloads", async () => {
    await expectAnalyzeStatus(
      {
        ...baseInput,
        document_text: "x".repeat(50001)
      },
      400
    );
    await expectAnalyzeStatus(
      {
        ...baseInput,
        images: Array.from({ length: 6 }, (_, index) => ({
          name: `doc-${index}.png`,
          dataUrl: "data:image/png;base64,aGVsbG8="
        }))
      },
      400
    );
    await expectAnalyzeStatus(
      {
        ...baseInput,
        images: [{ name: "doc.txt", dataUrl: "data:text/plain;base64,aGVsbG8=" }]
      },
      400
    );
  });

  it("handles missing, null, and malformed purpose payloads predictably", async () => {
    const withoutPurpose = { ...baseInput };
    delete withoutPurpose.purpose;

    await expectAnalyzeStatus(withoutPurpose, 200);
    await expectAnalyzeStatus({ ...baseInput, purpose: null }, 200);
    await expectAnalyzeStatus({ ...baseInput, purpose: 123 }, 400);
    await expectAnalyzeStatus({ ...baseInput, purpose: "x".repeat(ANALYZE_OPERATION_LIMITS.maxOptionalTextLength + 1) }, 400);
  });

  it("mock bank routes expose the account, signer, risk, and identity schemas", async () => {
    const accountResponse = await getAccount(new Request("http://localhost/api/mock-bank/accounts/ACC-1001"), {
      params: Promise.resolve({ accountId: "ACC-1001" })
    });
    expect(accountResponse.status).toBe(200);
    await expect(accountResponse.json()).resolves.toMatchObject({
      account_id: "ACC-1001",
      daily_cash_limit: 1500000,
      requires_two_signatures: true
    });

    const signerResponse = await getSigners(
      new Request("http://localhost/api/mock-bank/companies/76.123.456-7/authorized-signers"),
      {
        params: Promise.resolve({ companyTaxId: "76.123.456-7" })
      }
    );
    expect(signerResponse.status).toBe(200);
    await expect(signerResponse.json()).resolves.toMatchObject({
      company_tax_id: "76.123.456-7",
      authorized_people: [{ name: "Maria Lopez" }]
    });

    const riskResponse = await riskCheck(jsonRequest({ amount: 1800000, operation_type: "corporate_withdrawal" }));
    expect(riskResponse.status).toBe(200);
    await expect(riskResponse.json()).resolves.toMatchObject({
      risk_level: "medium",
      requires_supervisor: true,
      hard_stop: false
    });

    const identityResponse = await identityCheck(jsonRequest({ person_name: "Maria Lopez", person_id: "12.345.678-9" }));
    expect(identityResponse.status).toBe(200);
    await expect(identityResponse.json()).resolves.toMatchObject({
      match: true,
      confidence: 0.94
    });
  });
});

async function expectAnalyzeStatus(input: unknown, expectedStatus: number) {
  const response = await analyzePost(jsonRequest(input));
  expect(response.status).toBe(expectedStatus);
}

function jsonRequest(body: unknown) {
  return new Request("http://localhost/api/analyze-operation", {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify(body)
  });
}

function demoAgents(): AgentResult[] {
  return [
    agent("authority_agent", {
      authority_found: true,
      authorized_person: "Maria Lopez",
      authorized_person_id: "12.345.678-9",
      owner_or_company: "Delta SpA",
      allowed_operations: ["cash_withdrawal", "deposits", "account_inquiry"],
      max_amount: 2000000,
      valid_until: "2026-12-31",
      requires_two_signatures: false,
      requires_joint_signature: true,
      authority_warnings: []
    }),
    agent("identity_agent", {
      identity_consistent: true,
      company_consistent: true,
      matches: [],
      mismatches: [],
      confidence: 0.94
    }),
    agent("bank_api_agent", {
      account: {
        account_id: "ACC-1001",
        status: "active",
        owner_type: "company",
        owner_name: "Delta SpA",
        owner_tax_id: "76.123.456-7",
        cash_withdrawal_enabled: true,
        daily_cash_limit: 1500000,
        requires_two_signatures: true,
        alerts: []
      },
      authorized_signer_match: true,
      authorizedSigner: {
        name: "Maria Lopez",
        id: "12.345.678-9",
        permissions: ["cash_withdrawal", "deposits", "account_inquiry"],
        max_amount: 2000000,
        valid_until: "2026-12-31",
        requires_joint_signature: true
      },
      signers: null,
      risk: {
        risk_level: "medium",
        requires_supervisor: true,
        reason: "amount_above_branch_threshold",
        hard_stop: false
      },
      identity: {
        match: true,
        confidence: 0.94,
        reason: "Synthetic identity fields are internally consistent"
      }
    })
  ];
}
