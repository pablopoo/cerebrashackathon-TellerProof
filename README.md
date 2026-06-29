# TellerProof Express

TellerProof Express is a 24-hour hackathon MVP for teller-facing decision support. It reviews a synthetic teller operation with generated scanned-document samples, specialized agents, mock bank APIs, deterministic business rules, and optional Cerebras Gemma inference.

Demo only. Not a legal, compliance, or banking approval.

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000`.

## Environment

```bash
CEREBRAS_API_KEY=
CEREBRAS_BASE_URL=https://api.cerebras.ai/v1
CEREBRAS_MODEL=gemma-4-31b
```

The app wrapper always targets `gemma-4-31b` with `reasoning_effort: "high"`. If `CEREBRAS_API_KEY` is missing or the API call fails, the app stays usable in mock mode with deterministic synthetic outputs.

Sample templates use generated fictional scanned-document images from `public/sample-documents/`. Template image references stay lightweight in the client as `assetPath` values; the server resolves those paths into base64 image data URLs only when calling Cerebras image inputs.

## Contest Highlights

- Business Impact: the demo frames teller authorization risk, account limits, signer authority, and supervisor review as one operational workflow.
- Production Readiness: Cerebras secrets stay server-side, mock/live modes are explicit, uploaded image handling is bounded, and the audit JSON remains copyable.
- Technical Excellence: the app streams eight specialized typed agents with latency telemetry, deterministic guardrails, and browser-tested responsive fitment.
- AI Differentiation: Gemma 4 31B powers high-reasoning Cerebras calls for development subagents and app agents, including image-aware document and authority checks when configured.
- Agent Collaboration: the Verification Matrix pairs visual document claims, mock bank API facts, and deterministic rule checks so judges can see how agents coordinate.

## Gemma Build Subagents

This repo includes local Cerebras build-subagent runners for delegating more development work to Gemma:

```bash
npm run cerebras:plan -- --name feature-plan --prompt "Plan the next feature" --files app/page.tsx,lib/agents.ts --diff --out cerebras-agent-runs/feature-plan.md
npm run cerebras:test-plan -- --name feature-tests --prompt "Design failing tests" --files tests/cerebras.test.ts --out cerebras-agent-runs/feature-tests.md
npm run cerebras:implement -- --name feature-impl --prompt "Draft patch-style implementation" --files lib/agents.ts --diff --out cerebras-agent-runs/feature-impl.md
npm run cerebras:debug -- --name feature-debug --prompt "Analyze this failure" --test-output tmp/test-output.log --out cerebras-agent-runs/feature-debug.md
npm run cerebras:review -- --name feature-review --prompt "Review release blockers" --files lib/agents.ts --diff --out cerebras-agent-runs/feature-review.md
```

Each runner calls Cerebras Chat Completions with `gemma-4-31b` and `reasoning_effort: "high"`, then writes an auditable transcript under `cerebras-agent-runs/`. The generic wrapper still works:

```bash
npm run cerebras:agent -- --name backend-review --prompt "Review the API routes" --out cerebras-agent-runs/backend-review.md
```

Useful context flags: `--files`, `--diff`, `--test-output`, `--context`, and `--context-file`.

## Agents

- Operation Agent normalizes the operation and required checks.
- Document Agent extracts fields from synthetic text and generated or uploaded document images.
- Authority Agent reviews whether synthetic authorization text and generated or uploaded document images include the requested operation.
- Identity Consistency Agent compares names, IDs, company names, and tax IDs.
- Bank API Validation Agent queries mock account, signer, risk, and identity checks in parallel.
- Amount and Risk Agent compares amount against branch, account, signer, and authority limits.
- Teller Decision Agent combines agent outputs with deterministic rules.
- Audit Agent emits a traceable JSON audit record.

## Mock Bank APIs

- `GET /api/mock-bank/accounts/[accountId]`
- `GET /api/mock-bank/companies/[companyTaxId]/authorized-signers`
- `POST /api/mock-bank/risk-check`
- `POST /api/mock-bank/identity-check`

The primary demo uses account `ACC-1001`, company `Delta SpA`, and representative `Maria Lopez`.

## Demo Flow

1. Start the app with `npm run dev`.
2. Click `Load Demo Scenario`.
3. Run `Analyze Operation`.
4. Watch the agent console fill in timings and findings.
5. Confirm the final status is `SUPERVISOR_REQUIRED`.
6. Copy the audit JSON from the audit panel.
7. Review the Verification Matrix to see visual claims reconciled against system checks and rules.

Expected result: the generated scan thumbnail appears in the form, the Document and Authority agents send that scan to Gemma when `CEREBRAS_API_KEY` is configured, and the synthetic authorization allows cash withdrawals up to 2,000,000 CLP. The mock bank API says the account daily teller cash limit is 1,500,000 CLP, the account requires two signatures, and risk policy requires supervisor review.

## Verification

```bash
npm test
npm run typecheck
npm run build
npm run e2e
```

CI uses `npm run e2e:ci` after installing Playwright Chromium with system dependencies. The local `npm run e2e` script keeps the workspace-specific library path needed by this machine.

For E2E browser testing, install Playwright Chromium once:

```bash
npx playwright install chromium
```

On Linux, Chromium also needs OS shared libraries. If you have sudo, run `npx playwright install-deps chromium`. In this workspace, missing browser libraries were extracted under `.playwright-deps/`, and the `npm run e2e` script includes that local library path.

## Limitations

- Synthetic data only.
- No real bank, KYC, document, or legal integration.
- Uploaded files are not stored permanently.
- The system provides decision support, not final approval or legal certification.
- API keys stay server-side and are not exposed to client code.
