# Multimodal Evidence Synthesis Design

## Goal

Improve TellerProof Express for the contest criteria around agent collaboration, multimodal intelligence, and innovation while keeping the app focused on bank teller operations.

The user explicitly corrected the scope: do not add video. This feature uses text and scanned document images only.

## Product Direction

The first screen remains the dense teller workstation. The new experience should make collaboration visible inside the existing Agent Console and Final Decision panel, not as a landing page or separate explanation screen.

The feature is **Multimodal Evidence Synthesis**: document-image agents extract visual claims, bank/API agents provide system facts, deterministic agents provide rules, and the final decision panel shows how those agents agree, conflict, or require supervisor action.

## Requirements

- No video upload, video transcript, video keyframe, or video evidence feature.
- Use existing synthetic document text and scanned-document images as the multimodal inputs.
- Continue using Cerebras `gemma-4-31b` with high reasoning through the existing server-side wrapper.
- Keep all API keys and image data server-side where they are already handled.
- Do not expose chain-of-thought. Show concise teller-safe synthesis summaries only.
- Preserve deterministic guardrails: mock bank hard stops, account status, amount limits, risk policy, and validation rules remain authoritative.
- Preserve the compact one-screen workstation layout at standard desktop sizes.

## Data Design

Extend the analysis response with structured synthesis data:

- `verification_matrix`: compact rows that pair one claim from one agent with one validating or conflicting claim from another agent.
- `collaboration_summary`: short summary of how agents coordinated.

Each verification row should include:

- `visual_claim`: document text/image-derived claim such as an authority amount, person name, company name, or document quality note.
- `system_check`: bank API, risk API, identity API, or deterministic rule check.
- `result`: `match`, `mismatch`, `warning`, or `blocked`.
- `agents`: the agent IDs involved in the comparison.
- `teller_note`: one sentence suitable for the teller UI.

Keep the existing `evidence_snippets` shape unchanged for this pass. The new `verification_matrix` is the primary UI contract for evidence pairing.

## Agent Collaboration

The implementation should show a clear flow:

1. Operation Agent identifies required checks.
2. Document Agent and Authority Agent extract claims from text and document images.
3. Bank API Validation Agent fetches account, signer, identity, and risk facts.
4. Amount and Risk Agent applies deterministic thresholds.
5. Teller Decision Agent synthesizes visual, system, and rule evidence into the final label.
6. Audit Agent records the traceable result.

The Agent Console should add a compact collaboration strip or equivalent signal that makes this coordination visible without adding another large panel.

## UI Design

Add a **Verification Matrix** section to the Final Decision panel. It should use the existing alert-box/list/table visual language, fit in the current right column, and prioritize the most important rows:

- authority amount versus account daily cash limit
- authorization/signature requirement versus bank signer/account requirement
- document identity versus operation identity
- risk policy versus teller action

Add an Agent Console collaboration cue, such as a compact line of phases or dependencies. It should be readable in the fixed desktop layout and should not resize the agent cards unpredictably.

## Innovation

This is not just parallel agents. The app should demonstrate collaborative validation:

- visual claims from Gemma-backed document/image agents are treated as claims
- bank APIs and deterministic rules are treated as authoritative system checks
- the final UI shows why the agents agree, disagree, or require escalation

This gives judges a concrete "outside-the-box" enterprise use case: a teller-facing evidence reconciliation console that turns multimodal AI output into auditable operational decisions.

## Testing

Add Vitest coverage that proves:

- the response contains `verification_matrix` rows and `collaboration_summary`
- rows include visual/system/rule agent pairs
- the matrix does not leak `data:image/` or `CEREBRAS_API_KEY`
- hard-stop and supervisor guardrails still win over AI-derived visual claims

Add Playwright coverage that proves:

- the Verification Matrix is visible after the demo analysis
- the Agent Console collaboration cue is visible
- the final decision panel still fits at the existing desktop viewport
- the app does not show any video-related UI

Run the existing verification gates after implementation:

- `npm test`
- `npm run typecheck`
- `npm run build`
- `npm run e2e`

## Gemma Development Workflow

Use the existing Cerebras build-subagent scripts for planning, test design, implementation guidance, debugging, and final review where useful. All such runs should continue to use `gemma-4-31b` with high reasoning and write transcripts under `cerebras-agent-runs/`.

The no-video planning transcript for this design is:

- `cerebras-agent-runs/collaboration-image-only-innovation-plan-subagent.md`
