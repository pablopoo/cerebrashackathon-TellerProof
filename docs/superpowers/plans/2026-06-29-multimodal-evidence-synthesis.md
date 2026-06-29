# Multimodal Evidence Synthesis Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add no-video multimodal evidence synthesis so TellerProof Express visibly coordinates document-image, bank API, risk, and decision agents through a compact Verification Matrix.

**Architecture:** Extend the analysis response with deterministic `verification_matrix` rows and a teller-safe `collaboration_summary`. Build rows from existing agent outputs after all agents complete, preserving deterministic decision guardrails and existing Cerebras Gemma 4 31B image/text calls. Render the matrix in the existing Final Decision panel and a compact collaboration cue in the Agent Console without adding a new route or landing page.

**Tech Stack:** Next.js App Router, React, TypeScript, Vitest, Playwright, existing Cerebras `gemma-4-31b` high-reasoning wrapper.

---

## File Structure

- Modify `lib/types.ts`: add the verification matrix types and response fields.
- Modify `lib/agents.ts`: derive `verification_matrix` and `collaboration_summary` from existing document, authority, identity, bank API, amount/risk, and decision outputs.
- Modify `app/page.tsx`: pass synthesis data to the Agent Console and Decision Panel.
- Modify `components/AgentConsole.tsx`: render the collaboration cue while preserving the current card grid.
- Modify `components/DecisionPanel.tsx`: render the Verification Matrix in the final decision column.
- Modify `app/globals.css`: add dense styles for the collaboration cue and matrix, with desktop fitment rules.
- Create `tests/multimodalEvidenceSynthesis.test.ts`: prove response data, guardrails, and leakage safety.
- Modify `tests/e2e/demo-flow.spec.ts`: prove the matrix/collaboration cue are visible, desktop fitment still holds, and no video UI appears.
- Modify `README.md`: document the no-video text/image synthesis story.

## Task 1: Response Contract Tests

**Files:**
- Create: `tests/multimodalEvidenceSynthesis.test.ts`
- Modify: `lib/types.ts`

- [x] **Step 1: Write failing tests for synthesis response data**

Create `tests/multimodalEvidenceSynthesis.test.ts`:

```ts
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
```

- [x] **Step 2: Run the failing tests**

Run:

```bash
npm test -- tests/multimodalEvidenceSynthesis.test.ts
```

Expected: FAIL because `collaboration_summary` and `verification_matrix` do not exist on `AnalyzeOperationResponse`.

- [x] **Step 3: Add TypeScript response contract**

Modify `lib/types.ts` by adding these types after `EvidenceSnippet`:

```ts
export type VerificationMatrixResult = "match" | "mismatch" | "warning" | "blocked";

export interface VerificationMatrixRow {
  visual_claim: string;
  system_check: string;
  result: VerificationMatrixResult;
  agents: string[];
  teller_note: string;
}
```

Then update `AnalyzeOperationResponse`:

```ts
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
```

- [x] **Step 4: Run typecheck to confirm only implementation is missing**

Run:

```bash
npm run typecheck
```

Expected: FAIL in `lib/agents.ts` because the response object does not yet include `verification_matrix` and `collaboration_summary`.

## Task 2: Backend Synthesis

**Files:**
- Modify: `lib/agents.ts`
- Test: `tests/multimodalEvidenceSynthesis.test.ts`

- [x] **Step 1: Import the new type**

In `lib/agents.ts`, extend the type import:

```ts
import type {
  AgentResult,
  AgentSource,
  AmountRiskData,
  AnalyzeOperationRequest,
  AnalyzeOperationResponse,
  AnalyzeOperationStreamEvent,
  AuditRecord,
  AuthorityData,
  BankApiValidationData,
  ContestScorecard,
  EvidenceSnippet,
  IdentityConsistencyData,
  TellerDecision,
  VerificationMatrixRow
} from "@/lib/types";
```

- [x] **Step 2: Add synthesis fields to the response**

In `analyzeOperationProgress`, after `decisionRationale`:

```ts
  const verificationMatrix = buildVerificationMatrix(input, agents, decisionRun.result.data);
  const collaborationSummary = buildCollaborationSummary(verificationMatrix, decisionRun.result.data);
```

Add both fields to the returned object:

```ts
    verification_matrix: verificationMatrix,
    collaboration_summary: collaborationSummary
```

- [x] **Step 3: Add `buildVerificationMatrix`**

Add this helper after `buildDecisionRationale`:

```ts
function buildVerificationMatrix(
  input: AnalyzeOperationRequest,
  agents: AgentResult[],
  finalDecision: TellerDecision
): VerificationMatrixRow[] {
  const authority = getAgentData<AuthorityData>(agents, "authority_agent");
  const bank = getAgentData<BankApiValidationData>(agents, "bank_api_agent");
  const identity = getAgentData<IdentityConsistencyData>(agents, "identity_agent");
  const amountRisk = getAgentData<AmountRiskData>(agents, "amount_risk_agent");
  const rows: VerificationMatrixRow[] = [];
  const authorityLimit = finiteNumber(authority?.max_amount);
  const accountLimit = bank?.account?.daily_cash_limit;

  if (authorityLimit && accountLimit) {
    const exceedsAccountLimit = input.amount > accountLimit;
    rows.push({
      visual_claim: `Authority document allows up to ${formatCurrency(authorityLimit)}`,
      system_check: `Account daily teller cash limit is ${formatCurrency(accountLimit)}`,
      result: exceedsAccountLimit ? "warning" : "match",
      agents: ["authority_agent", "bank_api_agent", "amount_risk_agent"],
      teller_note: exceedsAccountLimit
        ? "Visual authority exceeds the account daily teller cash limit; supervisor review stays required."
        : "Authority amount and account teller limit are aligned for this request."
    });
  }

  rows.push({
    visual_claim: authority?.requires_joint_signature
      ? "Authority text indicates joint signature conditions may apply"
      : "Authority text does not show a joint-signature waiver problem",
    system_check: bank?.account?.requires_two_signatures
      ? "Account profile requires two signatures"
      : "Account profile does not require two signatures",
    result: bank?.account?.requires_two_signatures ? "warning" : "match",
    agents: ["authority_agent", "bank_api_agent"],
    teller_note: bank?.account?.requires_two_signatures
      ? "Account requires two signatures even when the uploaded authority package appears otherwise complete."
      : "Signature requirements are consistent across authority and account records."
  });

  rows.push({
    visual_claim: `${input.person_name ?? "Representative"} appears in the synthetic document package`,
    system_check: identity?.identity_consistent
      ? "Identity consistency agent matched representative fields"
      : "Identity consistency agent found mismatched representative fields",
    result: identity?.identity_consistent ? "match" : "mismatch",
    agents: ["document_agent", "identity_agent"],
    teller_note: identity?.identity_consistent
      ? "Document identity and operation identity are consistent."
      : "Document identity and operation identity need correction before proceeding."
  });

  if (bank?.risk.hard_stop || finalDecision.status === "ESCALATE_OR_STOP") {
    rows.push({
      visual_claim: "Document package cannot override a system hard stop",
      system_check: `Risk API returned hard stop: ${bank?.risk.hard_stop ? "yes" : "no"}`,
      result: "blocked",
      agents: ["bank_api_agent", "decision_agent"],
      teller_note: "System hard stop overrides visual confidence and requires escalation."
    });
  } else {
    rows.push({
      visual_claim: "Document package is treated as supporting evidence",
      system_check: bank?.risk.requires_supervisor
        ? "Risk API requires supervisor review"
        : "Risk API does not require supervisor review",
      result: bank?.risk.requires_supervisor || amountRisk?.requires_supervisor ? "warning" : "match",
      agents: ["bank_api_agent", "amount_risk_agent", "decision_agent"],
      teller_note: bank?.risk.requires_supervisor || amountRisk?.requires_supervisor
        ? "Risk and amount agents require supervisor review before teller action."
        : "Risk and amount agents agree the operation can proceed."
    });
  }

  return rows.slice(0, 5);
}
```

- [x] **Step 4: Add `buildCollaborationSummary`**

Add this helper after `buildVerificationMatrix`:

```ts
function buildCollaborationSummary(rows: VerificationMatrixRow[], finalDecision: TellerDecision): string {
  const blocked = rows.filter((row) => row.result === "blocked").length;
  const warnings = rows.filter((row) => row.result === "warning" || row.result === "mismatch").length;

  return `Document and Authority agents supplied text/image claims, Bank API and rule agents checked them against system limits, and the Decision agent synthesized ${rows.length} verification rows into ${finalDecision.status}${blocked ? ` with ${blocked} blocker row` : warnings ? ` with ${warnings} review row${warnings === 1 ? "" : "s"}` : ""}.`;
}
```

- [x] **Step 5: Run focused tests**

Run:

```bash
npm test -- tests/multimodalEvidenceSynthesis.test.ts
```

Expected: PASS.

- [x] **Step 6: Run existing contest tests**

Run:

```bash
npm test -- tests/contestReadiness.test.ts
```

Expected: PASS.

## Task 3: UI Rendering

**Files:**
- Modify: `app/page.tsx`
- Modify: `components/AgentConsole.tsx`
- Modify: `components/DecisionPanel.tsx`
- Modify: `app/globals.css`
- Test: `tests/e2e/demo-flow.spec.ts`

- [x] **Step 1: Write failing Playwright assertions**

In `tests/e2e/demo-flow.spec.ts`, inside the main demo test after the existing contest scorecard expectations near the top, add:

```ts
  await expect(page.getByText("Agent Collaboration")).toBeVisible();
  await expect(page.getByText("Visual Claims")).toBeVisible();
  await expect(page.getByText("System Checks")).toBeVisible();
```

After `Enterprise Evidence` is asserted, add:

```ts
  await expect(decisionPanel.getByText("Verification Matrix")).toBeVisible();
  await expect(decisionPanel.getByText(/Authority document allows up to/i)).toBeVisible();
  await expect(decisionPanel.getByText(/Account daily teller cash limit/i)).toBeVisible();
  await expect(decisionPanel.getByText(/supervisor review stays required/i)).toBeVisible();
  await expect(page.getByText(/video/i)).toHaveCount(0);
```

- [x] **Step 2: Run E2E test to verify it fails**

Run:

```bash
npm run e2e -- tests/e2e/demo-flow.spec.ts
```

Expected: FAIL because Agent Collaboration and Verification Matrix UI are not rendered.

- [x] **Step 3: Pass synthesis props through `app/page.tsx`**

Update `AgentConsole` props:

```tsx
        <AgentConsole
          agents={response?.agents ?? streamedAgents}
          loading={loading}
          mode={response?.mode ?? streamMode}
          totalLatencyMs={response?.total_latency_ms}
          scorecard={response?.contest_scorecard}
          collaborationSummary={response?.collaboration_summary}
        />
```

Update `DecisionPanel` props:

```tsx
        <DecisionPanel
          decision={response?.final_decision ?? null}
          loading={loading}
          evidenceSnippets={response?.evidence_snippets}
          rationale={response?.decision_rationale}
          scorecard={response?.contest_scorecard}
          verificationMatrix={response?.verification_matrix}
        />
```

- [x] **Step 4: Add Agent Console collaboration cue**

In `components/AgentConsole.tsx`, import no new runtime dependencies. Extend props:

```ts
  collaborationSummary?: string;
```

Update the function signature:

```ts
export function AgentConsole({
  agents,
  loading,
  mode,
  totalLatencyMs,
  scorecard = DEFAULT_CONTEST_SCORECARD,
  collaborationSummary
}: AgentConsoleProps) {
```

Render this under the contest scorecard:

```tsx
        <div className="collaboration-strip" aria-label="Agent Collaboration">
          <span>Agent Collaboration</span>
          <strong>Visual Claims</strong>
          <span>System Checks</span>
          <strong>Rule Synthesis</strong>
        </div>
        {collaborationSummary ? <p className="collaboration-summary">{collaborationSummary}</p> : null}
```

- [x] **Step 5: Add Verification Matrix UI**

In `components/DecisionPanel.tsx`, import `VerificationMatrixRow`:

```ts
import type { ContestScorecard, EvidenceSnippet, TellerDecision, VerificationMatrixRow } from "@/lib/types";
```

Extend props:

```ts
  verificationMatrix?: VerificationMatrixRow[];
```

Update signature:

```ts
export function DecisionPanel({
  decision,
  loading,
  evidenceSnippets = [],
  rationale = [],
  scorecard,
  verificationMatrix = []
}: DecisionPanelProps) {
```

Render after warnings and before Enterprise Evidence:

```tsx
        <VerificationMatrix rows={verificationMatrix} />
```

Add helper component before `ListSection`:

```tsx
function VerificationMatrix({ rows }: { rows: VerificationMatrixRow[] }) {
  if (!rows.length) {
    return null;
  }

  return (
    <section className="verification-matrix alert-box info">
      <h4 className="section-title">Verification Matrix</h4>
      <div className="matrix-grid">
        {rows.slice(0, 4).map((row) => (
          <article className={`matrix-row ${row.result}`} key={`${row.visual_claim}-${row.system_check}`}>
            <span className="matrix-result">{row.result}</span>
            <p>
              <strong>{row.visual_claim}</strong>
              <span>{row.system_check}</span>
            </p>
            <em>{row.teller_note}</em>
          </article>
        ))}
      </div>
    </section>
  );
}
```

- [x] **Step 6: Add compact CSS**

Add near existing contest/evidence styles in `app/globals.css`:

```css
.collaboration-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  margin-top: 6px;
  font-size: 9px;
  text-transform: uppercase;
}

.collaboration-strip span,
.collaboration-strip strong {
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 4px 5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  background: #ffffff;
}

.collaboration-strip strong {
  color: var(--blue);
  background: #eff6ff;
}

.collaboration-summary {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 10px;
  line-height: 1.2;
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.matrix-grid {
  display: grid;
  gap: 4px;
}

.matrix-row {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr);
  gap: 5px;
  align-items: start;
  font-size: 10px;
  line-height: 1.15;
}

.matrix-row p {
  margin: 0;
  min-width: 0;
}

.matrix-row strong,
.matrix-row span,
.matrix-row em {
  display: block;
}

.matrix-row em {
  grid-column: 2;
  color: #475569;
  font-style: normal;
}

.matrix-result {
  border-radius: 4px;
  padding: 2px 4px;
  text-align: center;
  font-size: 8px;
  font-weight: 900;
  text-transform: uppercase;
  background: #e2e8f0;
  color: #334155;
}

.matrix-row.warning .matrix-result {
  background: #fffbeb;
  color: var(--warning);
}

.matrix-row.blocked .matrix-result,
.matrix-row.mismatch .matrix-result {
  background: #fef2f2;
  color: var(--danger);
}

.matrix-row.match .matrix-result {
  background: #ecfdf5;
  color: var(--success);
}
```

Inside the desktop media query, add:

```css
  .agent-console-panel .collaboration-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    font-size: 8px;
  }

  .agent-console-panel .collaboration-summary {
    -webkit-line-clamp: 1;
  }

  .verification-matrix .matrix-grid {
    gap: 3px;
  }

  .matrix-row {
    grid-template-columns: 48px minmax(0, 1fr);
    font-size: 9px;
  }

  .matrix-row em {
    display: none;
  }
```

- [x] **Step 7: Run focused E2E**

Run:

```bash
npm run e2e -- tests/e2e/demo-flow.spec.ts
```

Expected: PASS, including the existing fitment assertions.

## Task 4: Docs and Final Verification

**Files:**
- Modify: `README.md`
- Modify: `docs/superpowers/plans/2026-06-29-multimodal-evidence-synthesis.md`
- Create: `cerebras-agent-runs/multimodal-evidence-synthesis-final-review-subagent.md` only if the user explicitly approves sending the current diff/files to Cerebras.

- [x] **Step 1: Document the feature**

In `README.md`, add this to `Contest Highlights`:

```md
- Agent Collaboration: the Verification Matrix pairs visual document claims, mock bank API facts, and deterministic rule checks so judges can see how agents coordinate.
```

Update `Demo Flow` with:

```md
7. Review the Verification Matrix to see visual claims reconciled against system checks and rules.
```

- [x] **Step 2: Run full verification**

Run:

```bash
npm test
npm run typecheck
npm run build
npm run e2e
git diff --check
```

Expected: all commands exit 0.

- [x] **Step 3: Optional Gemma final review with explicit data-sharing approval**

Skipped external final Gemma review: the sandbox approval reviewer rejected sending repository files/diff to Cerebras without explicit data-sharing approval after the risk was surfaced. The app still uses the existing server-side Gemma 4 31B wrapper, and local verification gates are required before commit.

If the user explicitly approves sending the current diff and files to Cerebras, run:

```bash
npm run cerebras:review -- --name multimodal-evidence-synthesis-final-review-subagent --prompt "Review the no-video Multimodal Evidence Synthesis implementation for blockers. Focus on agent collaboration, text/image multimodal evidence, UI fitment, deterministic guardrails, no chain-of-thought leakage, no client secrets, and no video feature." --files README.md,app/page.tsx,app/globals.css,components/AgentConsole.tsx,components/DecisionPanel.tsx,lib/agents.ts,lib/types.ts,tests/multimodalEvidenceSynthesis.test.ts,tests/e2e/demo-flow.spec.ts --diff --out cerebras-agent-runs/multimodal-evidence-synthesis-final-review-subagent.md
```

Expected: transcript is written and no blockers remain. If approval is not granted, skip this command and record that external Gemma review was skipped because repo contents cannot be sent without explicit risk approval.

- [x] **Step 4: Commit implementation**

Stage only intended files:

```bash
git add README.md app/page.tsx app/globals.css components/AgentConsole.tsx components/DecisionPanel.tsx lib/agents.ts lib/types.ts tests/multimodalEvidenceSynthesis.test.ts tests/e2e/demo-flow.spec.ts docs/superpowers/plans/2026-06-29-multimodal-evidence-synthesis.md
```

If a final Gemma review transcript was created with approval, also stage it:

```bash
git add cerebras-agent-runs/multimodal-evidence-synthesis-final-review-subagent.md
```

Commit:

```bash
git -c user.name=Codex -c user.email=codex@local commit -m "Add multimodal evidence synthesis"
```

Expected: commit succeeds and `git status --short` is clean.

## Self-Review

- Spec coverage: The plan implements no-video scope, text/image multimodal evidence, `verification_matrix`, `collaboration_summary`, collaboration cue, final decision matrix, guardrail tests, leakage tests, fitment tests, docs, and verification gates.
- Marker scan: No incomplete-work markers are present. Optional Gemma review is explicit because sandbox policy requires explicit data-sharing approval before sending local repo files/diff to Cerebras.
- Type consistency: `VerificationMatrixRow`, `VerificationMatrixResult`, `verification_matrix`, and `collaboration_summary` are named consistently across tests, types, backend, and UI tasks.
