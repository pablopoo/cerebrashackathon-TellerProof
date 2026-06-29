# Contest Polish Design

## Goal

Make TellerProof Express score more clearly on contest judging criteria without turning the first screen into a landing page.

## Product Direction

The first screen remains a dense teller workstation. Contest value is embedded as operational evidence:

- Business Impact: show the enterprise challenge as teller authorization risk, manual review reduction, and audit-ready evidence capture.
- Production Readiness: surface server-side key isolation, deterministic guardrails, upload limits, audit trace, CI/test coverage, and mock/live mode.
- Technical Excellence: expose the hybrid architecture: streaming agents, deterministic APIs, business rules, typed audit output, and structured evidence.
- AI Differentiation: make Cerebras Gemma 4 31B visible through multimodal document/image agents, high-reasoning mode, source labels, and latency telemetry.

## UX Design

Add a compact contest scorecard to the agent console so judges see the four criteria while watching the real workflow run. Add structured evidence and decision rationale to the final decision panel after analysis. Keep raw audit JSON copyable, but add a short audit summary that reads like production compliance evidence.

## Data Design

Extend `AnalyzeOperationResponse` with:

- `contest_scorecard`: four sections aligned to judging criteria.
- `evidence_snippets`: concise, safe excerpts/facts produced from document text, mock APIs, and deterministic rules.
- `decision_rationale`: short, teller-safe reasons. Do not expose hidden chain-of-thought.

The fields are derived deterministically from existing agent outputs and inputs, so Cerebras cannot rewrite final decisions or leak secrets.

## Verification

Vitest proves the response contains contest scorecard sections, evidence snippets, and no secret/image data leakage. Playwright proves the scorecard, Gemma differentiation, evidence cards, and production readiness claims are visible in the app.
