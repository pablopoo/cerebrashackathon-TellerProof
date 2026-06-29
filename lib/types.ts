export type OperationType =
  | "third_party_withdrawal"
  | "corporate_withdrawal"
  | "high_value_deposit";

export type DecisionStatus =
  | "PROCEED"
  | "PROCEED_WITH_NOTE"
  | "NEEDS_CORRECTION"
  | "SUPERVISOR_REQUIRED"
  | "ESCALATE_OR_STOP";

export type AgentStatus = "idle" | "running" | "complete" | "error";

export type AgentSource = "deterministic_rules" | "deterministic_api" | "ai_api" | "image_input";

export interface UploadedImage {
  name: string;
  dataUrl?: string;
  assetPath?: string;
}

export interface AnalyzeOperationRequest {
  operation_type: OperationType;
  amount: number;
  account_id: string;
  person_name?: string;
  person_id?: string;
  company_name?: string;
  company_tax_id?: string;
  purpose?: string;
  teller_notes?: string;
  document_text?: string;
  images?: UploadedImage[];
}

export interface AgentResult<TData = unknown> {
  id: string;
  name: string;
  status: AgentStatus;
  sources: AgentSource[];
  latency_ms: number;
  summary: string;
  warnings: string[];
  blockers: string[];
  data: TData;
}

export interface TellerDecision {
  status: DecisionStatus;
  summary: string;
  recommended_teller_action: string;
  blocking_issues: string[];
  warnings: string[];
  evidence_used: string[];
  confidence: number;
}

export interface AuditRecord {
  audit_id: string;
  timestamp: string;
  operation_type: OperationType;
  final_status: DecisionStatus;
  agent_timings_ms: Record<string, number>;
  notes: string;
  agent_outputs: AgentResult[];
  input_snapshot: Omit<AnalyzeOperationRequest, "images"> & {
    image_count: number;
  };
}

export interface ScorecardSection {
  label: string;
  proof_points: string[];
}

export interface ContestScorecard {
  business_impact: ScorecardSection;
  production_readiness: ScorecardSection;
  technical_excellence: ScorecardSection;
  ai_differentiation: ScorecardSection;
}

export type EvidenceSnippetSource = "document_text" | "image_input" | "mock_bank_api" | "deterministic_rules";

export interface EvidenceSnippet {
  agent_id: string;
  label: string;
  source: EvidenceSnippetSource;
  text: string;
}

export type VerificationMatrixResult = "match" | "mismatch" | "warning" | "blocked";

export interface VerificationMatrixRow {
  visual_claim: string;
  system_check: string;
  result: VerificationMatrixResult;
  agents: string[];
  teller_note: string;
}

export interface AnalyzeOperationResponse {
  mode: "cerebras" | "mock";
  final_decision: TellerDecision;
  agents: AgentResult[];
  audit: AuditRecord;
  total_latency_ms: number;
  contest_scorecard: ContestScorecard;
  evidence_snippets: EvidenceSnippet[];
  decision_rationale: string[];
  verification_matrix: VerificationMatrixRow[];
  collaboration_summary: string;
}

export type AnalyzeOperationStreamEvent =
  | {
      type: "agent";
      agent: AgentResult;
      mode: "cerebras" | "mock";
      elapsed_ms: number;
    }
  | {
      type: "final";
      response: AnalyzeOperationResponse;
    }
  | {
      type: "error";
      error: string;
    };

export interface MockAccount {
  account_id: string;
  status: "active" | "blocked" | "closed" | "frozen" | "under_review";
  owner_type: "person" | "company";
  owner_name: string;
  owner_tax_id: string;
  cash_withdrawal_enabled: boolean;
  daily_cash_limit: number;
  requires_two_signatures: boolean;
  alerts: string[];
}

export interface AuthorizedPerson {
  name: string;
  id: string;
  permissions: string[];
  max_amount: number;
  valid_until: string;
  requires_joint_signature: boolean;
}

export interface AuthorizedSignersResponse {
  company_tax_id: string;
  authorized_people: AuthorizedPerson[];
}

export interface RiskCheckResponse {
  risk_level: "low" | "medium" | "high";
  requires_supervisor: boolean;
  reason: string;
  hard_stop: boolean;
}

export interface IdentityCheckResponse {
  match: boolean;
  confidence: number;
  reason: string;
}

export interface BankApiValidationData {
  account: MockAccount | null;
  authorized_signer_match: boolean;
  authorizedSigner: AuthorizedPerson | null;
  signers: AuthorizedSignersResponse | null;
  risk: RiskCheckResponse;
  identity: IdentityCheckResponse;
}

export interface AuthorityData {
  authority_found: boolean;
  authorized_person?: string;
  authorized_person_id?: string;
  owner_or_company?: string;
  allowed_operations: string[];
  max_amount?: number;
  valid_until?: string;
  requires_two_signatures?: boolean;
  requires_joint_signature?: boolean;
  authority_warnings: string[];
}

export interface IdentityConsistencyData {
  identity_consistent: boolean;
  company_consistent: boolean;
  matches: string[];
  mismatches: string[];
  confidence: number;
}

export interface AmountRiskData {
  amount_check: "ok" | "warning" | "blocked";
  requested_amount: number;
  authorization_limit?: number;
  account_daily_limit?: number;
  branch_threshold: number;
  requires_supervisor: boolean;
  reasons: string[];
}
