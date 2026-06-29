import { BRANCH_CASH_THRESHOLD } from "@/lib/mockBankData";
import type {
  AgentResult,
  AmountRiskData,
  AnalyzeOperationRequest,
  AuthorityData,
  BankApiValidationData,
  DecisionStatus,
  IdentityConsistencyData,
  TellerDecision
} from "@/lib/types";

interface EvaluateDecisionInput {
  input: AnalyzeOperationRequest;
  agents: AgentResult[];
}

interface DocumentAnalysisData {
  documents?: Array<{
    doc_id?: string;
    quality?: "good" | "partial" | "poor";
    missing_fields?: string[];
  }>;
}

const STATUS_RANK: Record<DecisionStatus, number> = {
  PROCEED: 1,
  PROCEED_WITH_NOTE: 2,
  NEEDS_CORRECTION: 3,
  SUPERVISOR_REQUIRED: 4,
  ESCALATE_OR_STOP: 5
};

export function getAgentData<T>(agents: AgentResult[], id: string): T | null {
  const result = agents.find((agent) => agent.id === id);
  return (result?.data as T | undefined) ?? null;
}

export function permissionForOperation(operationType: AnalyzeOperationRequest["operation_type"]): string {
  if (operationType === "high_value_deposit") {
    return "deposits";
  }

  return "cash_withdrawal";
}

export function unique(items: string[]): string[] {
  return Array.from(new Set(items.filter(Boolean)));
}

export function evaluateDecision({ input, agents }: EvaluateDecisionInput): TellerDecision {
  const authority = getAgentData<AuthorityData>(agents, "authority_agent");
  const documentAgent = agents.find((agent) => agent.id === "document_agent");
  const documents = getAgentData<DocumentAnalysisData>(agents, "document_agent");
  const identity = getAgentData<IdentityConsistencyData>(agents, "identity_agent");
  const bank = getAgentData<BankApiValidationData>(agents, "bank_api_agent");
  const amountRisk = getAgentData<AmountRiskData>(agents, "amount_risk_agent");

  const blockers: string[] = [];
  const corrections: string[] = [];
  const warnings: string[] = [];
  const evidence = [
    input.document_text ? "Synthetic power of attorney text" : "",
    input.images?.length ? "Uploaded synthetic document image" : "",
    "Withdrawal operation input",
    "Mock account API",
    "Mock authorized signer API",
    "Mock risk API"
  ].filter(Boolean);

  const account = bank?.account;
  const requiredPermission = permissionForOperation(input.operation_type);

  if (!input.account_id?.trim()) {
    corrections.push("Account ID is missing");
  }
  if (!input.amount || input.amount <= 0) {
    corrections.push("Amount must be greater than zero");
  }
  if ((input.operation_type === "corporate_withdrawal" || input.operation_type === "third_party_withdrawal") && !input.person_id?.trim()) {
    corrections.push("Representative ID is missing");
  }
  if (documentAgent?.blockers.length) {
    corrections.push(...documentAgent.blockers);
  }
  for (const document of documents?.documents ?? []) {
    const docId = document.doc_id ?? "document";
    if (document.quality === "poor") {
      corrections.push(`${docId} image quality is poor`);
    }
    for (const field of document.missing_fields ?? []) {
      corrections.push(`${docId} missing field: ${field}`);
    }
  }

  if (!account) {
    blockers.push("Account was not found in the mock bank API");
  } else {
    if (["blocked", "closed", "frozen", "under_review"].includes(account.status)) {
      blockers.push(`Account status is ${account.status}`);
    }
    if (!account.cash_withdrawal_enabled && input.operation_type.includes("withdrawal")) {
      blockers.push("Cash withdrawals are disabled for this account");
    }
    if (input.company_tax_id && account.owner_tax_id !== input.company_tax_id) {
      blockers.push("Company tax ID does not match the account owner tax ID");
    }
    if (input.amount > account.daily_cash_limit) {
      warnings.push("Requested amount exceeds account daily teller cash limit");
    }
    if (account.requires_two_signatures) {
      warnings.push("Account requires two signatures");
    }
    if ((account.alerts ?? []).length > 0) {
      warnings.push(...(account.alerts ?? []).map((alert) => `Account alert: ${alert}`));
    }
  }

  if ((input.operation_type === "corporate_withdrawal" || input.operation_type === "third_party_withdrawal") && !authority?.authority_found) {
    blockers.push("No authority document was found for this withdrawal");
  }

  if (authority?.authority_found) {
    if (!(authority.allowed_operations ?? []).includes(requiredPermission)) {
      blockers.push("Authorization text does not include the requested operation");
    }
    if (authority.authorized_person_id && input.person_id && authority.authorized_person_id !== input.person_id) {
      blockers.push("Representative ID does not match the authority document");
    }
    if (authority.owner_or_company && input.company_name && authority.owner_or_company !== input.company_name) {
      blockers.push("Company name does not match the authority document");
    }
    if (authority.max_amount && input.amount > authority.max_amount) {
      blockers.push("Requested amount exceeds the authorization amount");
    }
    if (authority.requires_joint_signature) {
      warnings.push("Authorized signer requires joint signature");
    }
    warnings.push(...(authority.authority_warnings ?? []));
  }

  if (identity && !identity.identity_consistent) {
    blockers.push(...(identity.mismatches ?? []));
  }
  if (identity && !identity.company_consistent) {
    blockers.push("Company identity fields are inconsistent");
  }

  if (bank?.authorizedSigner) {
    const signer = bank.authorizedSigner;
    if (!(signer.permissions ?? []).includes(requiredPermission)) {
      blockers.push("Mock signer API does not include the requested operation");
    }
    if (input.amount > signer.max_amount) {
      blockers.push("Requested amount exceeds mock signer limit");
    }
    if (signer.requires_joint_signature) {
      warnings.push("Authorized signer requires joint signature");
    }
  } else if (input.operation_type === "corporate_withdrawal") {
    blockers.push("Representative was not found in the mock authorized signer API");
  }

  if (bank?.risk?.hard_stop) {
    blockers.push("Mock risk API returned a hard stop");
  } else if (bank?.risk?.requires_supervisor) {
    warnings.push("Risk policy requires supervisor review");
  }

  if (input.amount > BRANCH_CASH_THRESHOLD) {
    warnings.push("Requested amount exceeds branch cash threshold");
  }
  if ((amountRisk?.reasons ?? []).length) {
    warnings.push(...(amountRisk?.reasons ?? []));
  }

  const allWarnings = unique(warnings);
  const allBlockers = unique(blockers);
  const allCorrections = unique(corrections);

  if (allBlockers.length > 0) {
    return makeDecision("ESCALATE_OR_STOP", allBlockers, allWarnings, evidence, "Do not continue at teller level. Escalate the case for supervisor or back-office review.");
  }

  if (allCorrections.length > 0) {
    return {
      status: "NEEDS_CORRECTION",
      summary: "The document package or operation input needs correction before a teller recommendation can be made.",
      recommended_teller_action: "Request the missing or corrected information before continuing.",
      blocking_issues: allCorrections,
      warnings: allWarnings,
      evidence_used: evidence,
      confidence: 0.72
    };
  }

  const supervisorWarnings = allWarnings.filter((warning) =>
    warning.includes("exceeds") ||
    warning.includes("two signatures") ||
    warning.includes("joint signature") ||
    warning.includes("supervisor")
  );

  if (supervisorWarnings.length > 0) {
    return {
      status: "SUPERVISOR_REQUIRED",
      summary: "The representative appears authorized and the account is active, but the requested amount exceeds the account daily teller cash limit and the account requires two signatures.",
      recommended_teller_action: "Do not process directly. Request supervisor review and verify the second signature requirement.",
      blocking_issues: [],
      warnings: unique(supervisorWarnings),
      evidence_used: evidence,
      confidence: 0.9
    };
  }

  if (allWarnings.length > 0) {
    return {
      status: "PROCEED_WITH_NOTE",
      summary: "The core checks are consistent, with non-blocking notes for the teller to record.",
      recommended_teller_action: "Continue only after recording the listed notes in the transaction file.",
      blocking_issues: [],
      warnings: allWarnings,
      evidence_used: evidence,
      confidence: 0.84
    };
  }

  return {
    status: "PROCEED",
    summary: "The available synthetic evidence and mock bank checks are consistent for teller processing.",
    recommended_teller_action: "Continue with standard teller controls.",
    blocking_issues: [],
    warnings: [],
    evidence_used: evidence,
    confidence: 0.88
  };
}

function makeDecision(
  status: DecisionStatus,
  blockingIssues: string[],
  warnings: string[],
  evidence: string[],
  recommendedAction: string
): TellerDecision {
  return {
    status,
    summary: "One or more critical checks prevent this operation from continuing at teller level.",
    recommended_teller_action: recommendedAction,
    blocking_issues: unique(blockingIssues),
    warnings: unique(warnings),
    evidence_used: evidence,
    confidence: STATUS_RANK[status] >= STATUS_RANK.ESCALATE_OR_STOP ? 0.93 : 0.8
  };
}
