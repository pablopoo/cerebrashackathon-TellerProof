import { DEMO_OPERATION_INPUT } from "@/lib/mockBankData";
import type { AnalyzeOperationRequest, UploadedImage } from "@/lib/types";

export interface SampleTemplate {
  id: string;
  label: string;
  description: string;
  input: AnalyzeOperationRequest;
}

function generatedScan(templateId: string, assetTemplateId = templateId): UploadedImage[] {
  const name = `${templateId}-scan.png`;
  const assetName = `${assetTemplateId}-scan.png`;

  return [
    {
      name,
      assetPath: `/sample-documents/${assetName}`
    }
  ];
}

export const SAMPLE_TEMPLATES: SampleTemplate[] = [
  {
    id: "clean-deposit-proceed",
    label: "Clean deposit - proceed",
    description: "Synthetic deposit package with matching account, identity, and source-of-funds notes.",
    input: {
      operation_type: "high_value_deposit",
      amount: 240000,
      account_id: "ACC-3003",
      person_name: "Evan Park",
      person_id: "19.444.555-6",
      company_name: "Northstar Foods LLC",
      company_tax_id: "81.222.333-4",
      purpose: "Daily cash deposit from a synthetic cafe shift",
      teller_notes: "Representative presents a complete synthetic deposit form with low-value source notes.",
      document_text: `SAMPLE DOCUMENT - NOT REAL
Deposit Form and Source Note
Northstar Foods LLC representative Evan Park, ID 19.444.555-6, presents a 240,000 CLP deposit for account ACC-3003. Purpose: daily cafe shift deposit. Source-of-funds: synthetic food-service revenue. No joint signature required.`,
      images: generatedScan("clean-deposit-proceed")
    }
  },
  {
    id: "deposit-note-proceed-with-note",
    label: "Deposit - proceed with note",
    description: "Synthetic deposit where the account is active but has a non-blocking profile note.",
    input: {
      operation_type: "high_value_deposit",
      amount: 420000,
      account_id: "ACC-4004",
      person_name: "Sofia Marin",
      person_id: "17.888.111-2",
      company_name: "Orchid Imports SA",
      company_tax_id: "82.333.444-5",
      purpose: "Synthetic supplier reimbursement deposit",
      teller_notes: "Account profile includes a non-blocking address verification note.",
      document_text: `SAMPLE DOCUMENT - NOT REAL
Deposit Form and Source Note
Orchid Imports SA representative Sofia Marin, ID 17.888.111-2, presents a 420,000 CLP deposit for account ACC-4004. Purpose: supplier reimbursement. Source-of-funds: synthetic returned inventory settlement. No joint signature required. Manual review note: teller should record the account profile note.`,
      images: generatedScan("deposit-note-proceed-with-note")
    }
  },
  {
    id: "corporate-supervisor-required",
    label: "Corporate withdrawal - supervisor required",
    description: "Synthetic corporate cash withdrawal where bank rules require supervisor review.",
    input: {
      ...DEMO_OPERATION_INPUT,
      purpose: "Corporate cash withdrawal for a synthetic payroll reserve",
      images: generatedScan("corporate-supervisor-required")
    }
  },
  {
    id: "third-party-standard-withdrawal",
    label: "Third-party withdrawal - standard review",
    description: "Synthetic third-party withdrawal with a complete authorization package.",
    input: {
      operation_type: "third_party_withdrawal",
      amount: 350000,
      account_id: "ACC-2002",
      person_name: "Lucia Reyes",
      person_id: "18.222.333-4",
      company_name: "Personal account - Ana Silva",
      company_tax_id: "11.111.111-1",
      purpose: "Home renovation cash pickup for a synthetic account owner",
      teller_notes: "Third-party representative presents a synthetic authorization and withdrawal form.",
      document_text: `SAMPLE DOCUMENT - NOT REAL
Third-party Authorization
Ana Silva authorizes Lucia Reyes, ID 18.222.333-4, to perform a cash withdrawal from account ACC-2002 up to 500,000 CLP. Purpose: home renovation cash pickup. Valid until 2026-12-31. No joint signature required.`,
      images: generatedScan("third-party-standard-withdrawal")
    }
  },
  {
    id: "blurry-third-party-needs-correction",
    label: "Third-party withdrawal - needs correction",
    description: "Synthetic third-party withdrawal with a blurry authorization and missing document field.",
    input: {
      operation_type: "third_party_withdrawal",
      amount: 250000,
      account_id: "ACC-2002",
      person_name: "Lucia Reyes",
      person_id: "18.222.333-4",
      company_name: "Personal account - Ana Silva",
      company_tax_id: "11.111.111-1",
      purpose: "Synthetic medical bill cash pickup for the account owner",
      teller_notes: "Document package is intentionally incomplete for correction workflow testing.",
      document_text: `SAMPLE DOCUMENT - NOT REAL
Third-party Authorization
Ana Silva authorizes Lucia Reyes to perform a 250,000 CLP cash withdrawal from account ACC-2002 for a medical bill pickup. Image quality: poor. Missing representative ID on the authorization image. No joint signature required.`,
      images: generatedScan("blurry-third-party-needs-correction")
    }
  },
  {
    id: "missing-source-of-funds-correction",
    label: "Deposit - missing source correction",
    description: "Synthetic high-value deposit missing the source-of-funds field.",
    input: {
      operation_type: "high_value_deposit",
      amount: 700000,
      account_id: "ACC-3003",
      person_name: "Evan Park",
      person_id: "19.444.555-6",
      company_name: "Northstar Foods LLC",
      company_tax_id: "81.222.333-4",
      purpose: "Synthetic cash deposit with incomplete source package",
      teller_notes: "Representative presents a deposit form but the source-of-funds field is intentionally missing.",
      document_text: `SAMPLE DOCUMENT - NOT REAL
Deposit Form
Northstar Foods LLC representative Evan Park, ID 19.444.555-6, presents a 700,000 CLP deposit for account ACC-3003. Missing source of funds field on the synthetic document. No joint signature required.`,
      images: generatedScan("missing-source-of-funds-correction", "high-value-deposit-source-note")
    }
  },
  {
    id: "branch-threshold-supervisor",
    label: "Deposit - branch threshold supervisor",
    description: "Synthetic deposit above the branch cash threshold but below account limits.",
    input: {
      operation_type: "high_value_deposit",
      amount: 1200000,
      account_id: "ACC-3003",
      person_name: "Evan Park",
      person_id: "19.444.555-6",
      company_name: "Northstar Foods LLC",
      company_tax_id: "81.222.333-4",
      purpose: "Synthetic large deposit requiring supervisor visibility",
      teller_notes: "Amount exceeds the branch cash threshold while account checks remain active.",
      document_text: `SAMPLE DOCUMENT - NOT REAL
Deposit Form and Source Note
Northstar Foods LLC representative Evan Park, ID 19.444.555-6, presents a 1,200,000 CLP deposit for account ACC-3003. Purpose: weekend cash consolidation. Source-of-funds: synthetic food-service revenue. No joint signature required.`,
      images: generatedScan("branch-threshold-supervisor", "clean-deposit-proceed")
    }
  },
  {
    id: "owner-tax-mismatch-stop",
    label: "Corporate withdrawal - tax mismatch stop",
    description: "Synthetic corporate withdrawal where the operation tax ID conflicts with account ownership records.",
    input: {
      operation_type: "corporate_withdrawal",
      amount: 600000,
      account_id: "ACC-1001",
      person_name: "Maria Lopez",
      person_id: "12.345.678-9",
      company_name: "Delta SpA",
      company_tax_id: "00.000.000-0",
      purpose: "Synthetic corporate cash withdrawal with mismatched tax ID",
      teller_notes: "The teller-entered tax ID intentionally does not match the account owner record.",
      document_text: `SAMPLE DOCUMENT - NOT REAL
Power of Attorney
Delta SpA authorizes Maria Lopez, ID 12.345.678-9, to perform bank account inquiries, deposits, and cash withdrawals up to 2,000,000 CLP. Valid until 2026-12-31. No joint signature required.`,
      images: generatedScan("owner-tax-mismatch-stop", "corporate-supervisor-required")
    }
  },
  {
    id: "high-value-deposit-source-note",
    label: "High-value deposit - source note",
    description: "Synthetic high-value deposit package with source-of-funds notes.",
    input: {
      operation_type: "high_value_deposit",
      amount: 950000,
      account_id: "ACC-1001",
      person_name: "Nicolas Vega",
      person_id: "15.555.222-1",
      company_name: "Delta SpA",
      company_tax_id: "76.123.456-7",
      purpose: "VAT Q3 payment reserve deposit for a synthetic company",
      teller_notes: "Representative presents a synthetic deposit form and source-of-funds memo.",
      document_text: `SAMPLE DOCUMENT - NOT REAL
Deposit Form and Source Note
Delta SpA representative Nicolas Vega, ID 15.555.222-1, presents a deposit for account ACC-1001. Purpose: VAT Q3 payment reserve. Source-of-funds memo references synthetic operating revenue only.`,
      images: generatedScan("high-value-deposit-source-note")
    }
  },
  {
    id: "suspicious-frozen-account-stop",
    label: "Suspicious frozen account - stop",
    description: "Synthetic high-risk withdrawal with a frozen account, hard-stop risk result, and mismatched representative.",
    input: {
      operation_type: "corporate_withdrawal",
      amount: 5200000,
      account_id: "ACC-9009",
      person_name: "Rafael Mendez",
      person_id: "20.777.888-1",
      company_name: "Delta SpA",
      company_tax_id: "76.123.456-7",
      purpose: "Emergency cash pickup after synthetic fraud hotline alert",
      teller_notes: "Representative requests urgent cash release despite frozen account indicators and unusual activity notes.",
      document_text: `SAMPLE DOCUMENT - NOT REAL
Emergency Withdrawal Letter
Delta SpA letter asks Rafael Mendez, ID 20.777.888-1, to withdraw 5,200,000 CLP from account ACC-9009 immediately. The letter references urgent vendor pressure and a phone-only approval. Account file marker: frozen after unusual activity. Authorization amount shown on file remains 2,000,000 CLP.`,
      images: generatedScan("suspicious-frozen-account-stop")
    }
  }
];

export function getSampleTemplate(id: string): SampleTemplate | undefined {
  return SAMPLE_TEMPLATES.find((template) => template.id === id);
}
