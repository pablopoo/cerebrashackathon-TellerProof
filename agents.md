# Codex Goal Prompt - TellerProof Express

You are building a 24-hour hackathon MVP called **TellerProof Express**.

## Goal

Build a web app that helps a bank teller quickly validate whether a person can execute a specific teller operation using legal or operational documents, while also validating the transaction against mock bank APIs.

The app must demonstrate:

- Multi-agent orchestration.
- Multimodal document analysis using Cerebras Gemma 4 31B.
- Generated fictional scanned-document samples stored as project assets and sent to Gemma image inputs.
- Parallel validation against mock bank APIs.
- Real-time teller-facing decision support.
- Per-agent latency to show the value of fast inference.

The primary demo scenario is:

> A representative of a company requests a cash withdrawal. The documents appear valid, but the mock bank API says the account requires two signatures and the amount exceeds the teller daily cash limit. The final recommendation should be **SUPERVISOR_REQUIRED**.

## Product name

**TellerProof Express**
Subtitle: **Real-time validation for high-speed bank teller operations**

## Use the existing repo if present

First inspect the repository.

- If a Next.js/TypeScript project already exists, extend it.
- If no usable project exists, scaffold a minimal Next.js TypeScript app with App Router.
- Keep the implementation simple and demoable.
- Avoid unnecessary dependencies.
- Make sure the app builds.

## Tech requirements

Use:

- Next.js + TypeScript.
- App Router.
- Server-side API routes for Cerebras calls.
- Client UI for operation input, agent cards, final decision, and audit output.
- Mock bank APIs implemented inside the app.
- Sample document images under `public/sample-documents/`; templates reference them with `assetPath`, and server-side agents resolve them into base64 `image_url` content for Cerebras.

Do not expose `CEREBRAS_API_KEY` to client-side code.

Environment variables:

```bash
CEREBRAS_API_KEY= on system env
CEREBRAS_BASE_URL=https://api.cerebras.ai/v1
CEREBRAS_MODEL=gemma-4-31b
```

Default model:

```text
gemma-4-31b
```

## Cerebras-assisted development workflow

Use Cerebras **Gemma 4 31B** as a build/development subagent as much as possible while building this app.

Required workflow for non-trivial implementation, debugging, review, test design, documentation, or architecture changes:

1. Delegate the build step to the most specific Gemma role before patching:

   ```bash
   npm run cerebras:plan -- --name <task>-planner --prompt "<focused task prompt>" --files app/page.tsx,lib/agents.ts --diff --out cerebras-agent-runs/<task>-planner.md
   npm run cerebras:test-plan -- --name <task>-tests --prompt "<test intent>" --files tests/cerebras.test.ts --out cerebras-agent-runs/<task>-tests.md
   npm run cerebras:implement -- --name <task>-implementer --prompt "<patch request>" --files <files> --diff --out cerebras-agent-runs/<task>-implementer.md
   npm run cerebras:debug -- --name <task>-debugger --prompt "<failure summary>" --test-output tmp/test-output.log --out cerebras-agent-runs/<task>-debugger.md
   npm run cerebras:review -- --name <task>-reviewer --prompt "<review scope>" --files <files> --diff --out cerebras-agent-runs/<task>-reviewer.md
   ```

2. The wrapper must call Cerebras Chat Completions with:

   ```json
   {
     "model": "gemma-4-31b",
     "reasoning_effort": "high"
   }
   ```

3. Read the generated transcript from `cerebras-agent-runs/` before applying changes.
4. Prefer this build loop for each meaningful feature:
   - Planner: architecture and file plan.
   - Test-writer: failing tests and expected red state.
   - Implementer: patch-style output, preferably unified diffs.
   - Debugger: root-cause analysis for failed commands.
   - Reviewer: release blockers and missing tests before final.
5. Apply patches locally in the repo; Cerebras provides guidance, review, or code-shape suggestions, but local tools remain responsible for file edits and verification.
6. For failures, send the exact error output back through `npm run cerebras:debug` before deciding on a fix.
7. For completion, request a final Cerebras review and keep the transcript in `cerebras-agent-runs/`.

Context options for build delegation:

```bash
--files path/to/file.ts,path/to/other.tsx
--diff
--test-output tmp/test-output.log
--context "short extra note"
--context-file notes.md
```

The older generic wrapper still works:

```bash
npm run cerebras:agent -- --name <short-task-name> --prompt "<focused task prompt>" --out cerebras-agent-runs/<short-task-name>.md
```

The `CEREBRAS_API_KEY` must remain server-side or in local development environment files only. Never expose it to client-side code.

Use Cerebras OpenAI-compatible Chat Completions:

```text
POST {CEREBRAS_BASE_URL}/chat/completions
```

Use `reasoning_effort: "high"` for app-side Cerebras calls and for the development/build subagent workflow.

For image inputs, support OpenAI-compatible multimodal content using `image_url` with base64 data URIs.

If the API key is missing, the app must still run in demo mode with deterministic mock AI outputs. Clearly label mock mode.

## Critical safety and wording constraints

This app is a decision-support demo only.

Do not use these terms in final decision labels:

- approved customer
- rejected customer
- fraud confirmed
- legally valid
- identity legally verified

Use only these final statuses:

```ts
type DecisionStatus =
  | "PROCEED"
  | "PROCEED_WITH_NOTE"
  | "NEEDS_CORRECTION"
  | "SUPERVISOR_REQUIRED"
  | "ESCALATE_OR_STOP";
```

Always show this disclaimer somewhere visible:

> Demo only. Not a legal, compliance, or banking approval.

Use synthetic data only. Do not include real identity documents, real bank data, or real customer data.

## Main UI

Create one main page with three areas.

### 1. Operation setup panel

Fields:

- Operation type:
  - `third_party_withdrawal`
  - `corporate_withdrawal`
  - `high_value_deposit`
- Amount.
- Account ID.
- Person name.
- Person ID.
- Company name.
- Company tax ID.
- Teller notes.
- File upload for one or more document images.
- Demo scenario selector.
- Analyze button.

Provide a preloaded demo scenario button:

**Corporate withdrawal - supervisor required**

It should fill:

```json
{
  "operation_type": "corporate_withdrawal",
  "amount": 1800000,
  "account_id": "ACC-1001",
  "person_name": "Maria Lopez",
  "person_id": "12.345.678-9",
  "company_name": "Delta SpA",
  "company_tax_id": "76.123.456-7",
  "teller_notes": "Representative requests a cash withdrawal using a legal authorization document."
}
```

Also include synthetic document text if no image is uploaded:

```text
SAMPLE DOCUMENT - NOT REAL
Power of Attorney
Delta SpA authorizes Maria Lopez, ID 12.345.678-9, to perform bank account inquiries, deposits, and cash withdrawals up to 2,000,000 CLP. Valid until 2026-12-31. This document may require joint signature depending on account conditions.
```

### 2. Agent console panel

Show cards for:

- Operation Agent.
- Document Agent.
- Authority Agent.
- Identity Consistency Agent.
- Bank API Validation Agent.
- Amount and Risk Agent.
- Teller Decision Agent.
- Audit Agent.

Each card must show:

- Status: idle, running, complete, error.
- Latency in milliseconds.
- Main result.
- Warnings/blockers count.

Run agents in parallel where possible.

### 3. Final decision panel

Show:

- Final status.
- Short summary.
- Recommended teller action.
- Blocking issues.
- Warnings.
- Evidence used.
- Confidence score.
- Total elapsed time.
- Export or copy audit JSON.

## Backend API routes

Create these app routes or equivalent server endpoints.

### Main orchestration endpoint

```text
POST /api/analyze-operation
```

Input:

```ts
interface AnalyzeOperationRequest {
  operation_type: "third_party_withdrawal" | "corporate_withdrawal" | "high_value_deposit";
  amount: number;
  account_id: string;
  person_name?: string;
  person_id?: string;
  company_name?: string;
  company_tax_id?: string;
  teller_notes?: string;
  document_text?: string;
  images?: Array<{ name: string; dataUrl: string }>;
}
```

Output:

```ts
interface AnalyzeOperationResponse {
  mode: "cerebras" | "mock";
  final_decision: TellerDecision;
  agents: AgentResult[];
  audit: AuditRecord;
  total_latency_ms: number;
}
```

### Mock bank API routes

Implement:

```text
GET /api/mock-bank/accounts/[accountId]
GET /api/mock-bank/companies/[companyTaxId]/authorized-signers
POST /api/mock-bank/risk-check
POST /api/mock-bank/identity-check
```

Mock account `ACC-1001` must return:

```json
{
  "account_id": "ACC-1001",
  "status": "active",
  "owner_type": "company",
  "owner_name": "Delta SpA",
  "owner_tax_id": "76.123.456-7",
  "cash_withdrawal_enabled": true,
  "daily_cash_limit": 1500000,
  "requires_two_signatures": true,
  "alerts": []
}
```

Authorized signers for `76.123.456-7`:

```json
{
  "company_tax_id": "76.123.456-7",
  "authorized_people": [
    {
      "name": "Maria Lopez",
      "id": "12.345.678-9",
      "permissions": ["cash_withdrawal", "deposits", "account_inquiry"],
      "max_amount": 2000000,
      "valid_until": "2026-12-31",
      "requires_joint_signature": true
    }
  ]
}
```

Risk check for amount `1800000` must return:

```json
{
  "risk_level": "medium",
  "requires_supervisor": true,
  "reason": "amount_above_branch_threshold",
  "hard_stop": false
}
```

## Agent result types

Create strong TypeScript types.

```ts
interface AgentResult {
  id: string;
  name: string;
  status: "idle" | "running" | "complete" | "error";
  latency_ms: number;
  summary: string;
  warnings: string[];
  blockers: string[];
  data: unknown;
}

interface TellerDecision {
  status: DecisionStatus;
  summary: string;
  recommended_teller_action: string;
  blocking_issues: string[];
  warnings: string[];
  evidence_used: string[];
  confidence: number;
}

interface AuditRecord {
  audit_id: string;
  timestamp: string;
  operation_type: string;
  final_status: DecisionStatus;
  agent_timings_ms: Record<string, number>;
  notes: string;
  agent_outputs: AgentResult[];
}
```

## Agent implementation

Create `lib/cerebras.ts`:

- Server-only Cerebras client using `fetch`.
- Function `callCerebrasJson({ system, user, images, schemaName })`.
- Use JSON-only instructions.
- Parse JSON safely.
- If no API key or request fails, return mock response and set mode to `mock`.

Create `lib/agents.ts`:

- `runOperationAgent(input)`
- `runDocumentAgent(input)`
- `runAuthorityAgent(input)`
- `runIdentityConsistencyAgent(input)`
- `runBankApiValidationAgent(input)`
- `runAmountRiskAgent(input, apiResult, authorityResult)`
- `runTellerDecisionAgent(input, allAgentResults)`
- `runAuditAgent(input, allAgentResults, finalDecision)`

Run these in parallel:

```ts
const [operation, document, authority, identity, bankApi] = await Promise.all([...]);
```

Then run:

```ts
const amountRisk = await runAmountRiskAgent(...);
const decision = await runTellerDecisionAgent(...);
const audit = await runAuditAgent(...);
```

## Deterministic business rules

Before or inside the final decision, enforce these rules deterministically.

Return `ESCALATE_OR_STOP` if:

- Account status is blocked, closed, frozen, or under review.
- No authority document exists for third-party or corporate withdrawal.
- Authorization does not include the requested operation.
- Identity ID does not match authorized person.
- Company tax ID does not match account owner tax ID.
- Risk API returns `hard_stop: true`.

Return `SUPERVISOR_REQUIRED` if:

- Amount exceeds branch threshold.
- Amount exceeds account daily teller cash limit.
- Account requires two signatures.
- Authorized signer requires joint signature.
- Risk API returns `requires_supervisor: true`.

Return `NEEDS_CORRECTION` if:

- Required document is missing.
- Required field is missing.
- Uploaded image quality is poor.
- Form amount conflicts with typed amount.

Return `PROCEED_WITH_NOTE` if:

- All critical checks pass but minor warnings exist.

Return `PROCEED` only if:

- All required documents exist.
- Identity and authority are consistent.
- Account is active.
- Amount is within all limits.
- No supervisor rule applies.
- No risk alert exists.

For the default demo scenario, the result must be `SUPERVISOR_REQUIRED`.

## Agent prompts

### Document Agent system prompt

You are a banking document extraction agent. Extract only visible or explicitly provided information from synthetic demo documents. Return JSON only. Do not infer legal validity. Do not claim the document is genuine. Identify document type, fields, missing fields, and warnings.

### Authority Agent system prompt

You are a banking authority review agent. Determine whether the provided authorization text appears to allow the requested banking operation. Return JSON only. Do not provide legal advice. Do not say the document is legally valid. Identify allowed operations, authorized person, max amount, expiration date, joint signature conditions, warnings, and blockers.

### Identity Consistency Agent system prompt

You compare names, IDs, company names, tax IDs, and account owners across transaction input, documents, and mock API data. Return JSON only. Identify matches, mismatches, warnings, blockers, and confidence.

### Teller Decision Agent system prompt

You are a teller decision-support agent. Combine all agent outputs and deterministic banking rules. Return one of the allowed statuses only: PROCEED, PROCEED_WITH_NOTE, NEEDS_CORRECTION, SUPERVISOR_REQUIRED, ESCALATE_OR_STOP. Do not approve or reject customers. Provide a short teller-facing summary, recommended action, warnings, blockers, evidence used, and confidence.

## Demo behavior

When the user clicks the demo scenario and runs analysis:

Expected facts:

- Operation: corporate withdrawal.
- Amount: 1,800,000 CLP.
- Account: ACC-1001.
- Person: Maria Lopez.
- Company: Delta SpA.
- Authorization allows cash withdrawals up to 2,000,000 CLP.
- Account daily teller limit is 1,500,000 CLP.
- Account requires two signatures.
- Risk requires supervisor.

Expected final output:

```json
{
  "status": "SUPERVISOR_REQUIRED",
  "summary": "The representative appears authorized and the account is active, but the requested amount exceeds the account daily teller cash limit and the account requires two signatures.",
  "recommended_teller_action": "Do not process directly. Request supervisor review and verify the second signature requirement.",
  "blocking_issues": [],
  "warnings": [
    "Requested amount exceeds account daily teller cash limit",
    "Account requires two signatures",
    "Risk policy requires supervisor review"
  ],
  "evidence_used": [
    "Synthetic power of attorney text",
    "Withdrawal operation input",
    "Mock account API",
    "Mock authorized signer API",
    "Mock risk API"
  ],
  "confidence": 0.9
}
```

## Speed comparison

Show:

- Total elapsed time.
- Per-agent latency.
- Cerebras API timing fields if available in `time_info`.

Optional:

- Add a baseline mode only if another provider is configured.
- If using a simulated baseline delay, label it clearly as simulated. Do not present it as a real provider benchmark.

## Files to create or update

Suggested structure:

```text
app/page.tsx
app/api/analyze-operation/route.ts
app/api/mock-bank/accounts/[accountId]/route.ts
app/api/mock-bank/companies/[companyTaxId]/authorized-signers/route.ts
app/api/mock-bank/risk-check/route.ts
app/api/mock-bank/identity-check/route.ts
components/OperationForm.tsx
components/AgentConsole.tsx
components/DecisionPanel.tsx
components/AuditPanel.tsx
lib/cerebras.ts
lib/agents.ts
lib/businessRules.ts
lib/mockBankData.ts
lib/types.ts
README.md
.env.example
```

## README requirements

Add a README with:

- Product summary.
- Setup instructions.
- Environment variables.
- How to run locally.
- How to use demo mode.
- What the agents do.
- Limitations and safety disclaimer.
- Suggested 60-second demo flow.

## Quality bar

Before finishing:

- Run formatting if available.
- Run lint if available.
- Run typecheck/build.
- Fix any TypeScript or build errors.
- Ensure the default demo works without a Cerebras key using mock mode.
- Ensure the app works with a Cerebras key using real API mode.

Prioritize a polished working demo over architectural perfection.
