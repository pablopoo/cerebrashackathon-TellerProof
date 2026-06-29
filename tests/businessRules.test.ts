import { describe, expect, it } from "vitest";
import { evaluateDecision } from "@/lib/businessRules";
import { DEMO_OPERATION_INPUT } from "@/lib/mockBankData";
import type { AgentResult } from "@/lib/types";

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

describe("evaluateDecision", () => {
  it("requires supervisor for the corporate withdrawal demo scenario", () => {
    const decision = evaluateDecision({
      input: DEMO_OPERATION_INPUT,
      agents: [
        agent("authority_agent", {
          authority_found: true,
          authorized_person: "Maria Lopez",
          authorized_person_id: "12.345.678-9",
          owner_or_company: "Delta SpA",
          allowed_operations: ["cash_withdrawal", "deposits", "account_inquiry"],
          max_amount: 2000000,
          valid_until: "2026-12-31",
          requires_two_signatures: false,
          requires_joint_signature: true
        }),
        agent("identity_agent", {
          identity_consistent: true,
          company_consistent: true,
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
          risk: {
            risk_level: "medium",
            requires_supervisor: true,
            reason: "amount_above_branch_threshold",
            hard_stop: false
          }
        })
      ]
    });

    expect(decision.status).toBe("SUPERVISOR_REQUIRED");
    expect(decision.blocking_issues).toEqual([]);
    expect(decision.warnings).toContain("Requested amount exceeds account daily teller cash limit");
    expect(decision.warnings).toContain("Account requires two signatures");
    expect(decision.warnings).toContain("Risk policy requires supervisor review");
  });
});
