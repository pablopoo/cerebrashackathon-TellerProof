import type {
  AnalyzeOperationRequest,
  AuthorizedSignersResponse,
  IdentityCheckResponse,
  MockAccount,
  RiskCheckResponse
} from "@/lib/types";

export const BRANCH_CASH_THRESHOLD = 1000000;

export const DEMO_DOCUMENT_TEXT = `SAMPLE DOCUMENT - NOT REAL
Power of Attorney
Delta SpA authorizes Maria Lopez, ID 12.345.678-9, to perform bank account inquiries, deposits, and cash withdrawals up to 2,000,000 CLP. Valid until 2026-12-31. This document may require joint signature depending on account conditions.`;

export const DEMO_OPERATION_INPUT: AnalyzeOperationRequest = {
  operation_type: "corporate_withdrawal",
  amount: 1800000,
  account_id: "ACC-1001",
  person_name: "Maria Lopez",
  person_id: "12.345.678-9",
  company_name: "Delta SpA",
  company_tax_id: "76.123.456-7",
  purpose: "Corporate cash withdrawal for a synthetic payroll reserve",
  teller_notes: "Representative requests a cash withdrawal using a legal authorization document.",
  document_text: DEMO_DOCUMENT_TEXT,
  images: []
};

export const MOCK_ACCOUNTS: Record<string, MockAccount> = {
  "ACC-1001": {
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
  "ACC-2002": {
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
  "ACC-3003": {
    account_id: "ACC-3003",
    status: "active",
    owner_type: "company",
    owner_name: "Northstar Foods LLC",
    owner_tax_id: "81.222.333-4",
    cash_withdrawal_enabled: true,
    daily_cash_limit: 3000000,
    requires_two_signatures: false,
    alerts: []
  },
  "ACC-4004": {
    account_id: "ACC-4004",
    status: "active",
    owner_type: "company",
    owner_name: "Orchid Imports SA",
    owner_tax_id: "82.333.444-5",
    cash_withdrawal_enabled: true,
    daily_cash_limit: 2500000,
    requires_two_signatures: false,
    alerts: ["Address verification note on file"]
  },
  "ACC-9009": {
    account_id: "ACC-9009",
    status: "frozen",
    owner_type: "company",
    owner_name: "Delta SpA",
    owner_tax_id: "76.123.456-7",
    cash_withdrawal_enabled: false,
    daily_cash_limit: 100000,
    requires_two_signatures: true,
    alerts: ["Recent unusual activity pattern", "Identity change review pending"]
  }
};

export const MOCK_AUTHORIZED_SIGNERS: Record<string, AuthorizedSignersResponse> = {
  "76.123.456-7": {
    company_tax_id: "76.123.456-7",
    authorized_people: [
      {
        name: "Maria Lopez",
        id: "12.345.678-9",
        permissions: ["cash_withdrawal", "deposits", "account_inquiry"],
        max_amount: 2000000,
        valid_until: "2026-12-31",
        requires_joint_signature: true
      }
    ]
  }
};

export function getMockAccount(accountId: string): MockAccount | null {
  return MOCK_ACCOUNTS[accountId] ?? null;
}

export function getMockAuthorizedSigners(companyTaxId: string): AuthorizedSignersResponse | null {
  return MOCK_AUTHORIZED_SIGNERS[companyTaxId] ?? {
    company_tax_id: companyTaxId,
    authorized_people: []
  };
}

export function runMockRiskCheck(input: Pick<AnalyzeOperationRequest, "amount" | "operation_type">): RiskCheckResponse {
  if (input.amount >= 5000000) {
    return {
      risk_level: "high",
      requires_supervisor: true,
      reason: "amount_requires_back_office_review",
      hard_stop: true
    };
  }

  if (input.amount > BRANCH_CASH_THRESHOLD) {
    return {
      risk_level: "medium",
      requires_supervisor: true,
      reason: "amount_above_branch_threshold",
      hard_stop: false
    };
  }

  return {
    risk_level: "low",
    requires_supervisor: false,
    reason: "within_branch_threshold",
    hard_stop: false
  };
}

export function runMockIdentityCheck(input: Pick<AnalyzeOperationRequest, "person_name" | "person_id">): IdentityCheckResponse {
  const hasPerson = Boolean(input.person_name?.trim() && input.person_id?.trim());

  return {
    match: hasPerson,
    confidence: hasPerson ? 0.94 : 0.38,
    reason: hasPerson ? "Synthetic identity fields are internally consistent" : "Missing synthetic identity field"
  };
}

export function delay<T>(value: T, ms: number): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}
