# Progressive Streaming Scenarios Security Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Add progressive agent streaming UX, expand fictional sample scenarios with expected results, and harden upload/audit/API-key security boundaries.

**Architecture:** Preserve the existing JSON analysis endpoint and add a streaming analysis path that emits one newline-delimited JSON event per completed agent, followed by a final response event. Reuse the deterministic agent pipeline for both endpoints so decision behavior stays consistent.

**Tech Stack:** Next.js App Router, React client components, TypeScript, Vitest, Playwright, Cerebras Gemma build subagent transcripts.

---

### Task 1: Streaming Contract and Tests

**Files:**
- Modify: `lib/types.ts`
- Modify: `lib/agents.ts`
- Create: `tests/streaming.test.ts`

- [x] Write failing tests for a progress callback that receives eight agent events before the final response.
- [x] Add stream event types shared by backend and client.
- [x] Implement the callback-based streaming pipeline by reusing existing agent runners.
- [x] Verify with `npm test -- tests/streaming.test.ts`.

### Task 2: Streaming API and Client UX

**Files:**
- Create: `app/api/analyze-operation-stream/route.ts`
- Create: `lib/analyzeOperationRequest.ts`
- Modify: `app/api/analyze-operation/route.ts`
- Modify: `app/page.tsx`
- Modify: `components/AgentConsole.tsx`
- Modify: `tests/e2e/demo-flow.spec.ts`
- Create: `tests/e2e/streaming.spec.ts`

- [x] Write failing tests for the stream route and progressive card updates.
- [x] Extract request validation so JSON and streaming endpoints share one parser.
- [x] Emit newline-delimited JSON events from the stream route.
- [x] Read stream events in the page and update agent cards as each arrives.
- [x] Keep decision and audit panels empty until the final event.
- [x] Verify with focused Playwright tests.

### Task 3: More Fictional Scenarios

**Files:**
- Modify: `lib/sampleTemplates.ts`
- Modify: `tests/sampleTemplates.test.ts`

- [x] Add failing expected-status assertions for new template IDs.
- [x] Add templates that fill all fields and attach sample document image assets.
- [x] Cover additional `PROCEED`, `PROCEED_WITH_NOTE`, `NEEDS_CORRECTION`, `SUPERVISOR_REQUIRED`, and `ESCALATE_OR_STOP` paths.
- [x] Verify with `npm test -- tests/sampleTemplates.test.ts`.

### Task 4: Focused Security Hardening

**Files:**
- Modify: `lib/validation.ts`
- Create: `tests/security.test.ts`
- Modify: `tests/validation.test.ts`

- [x] Write failing tests for fake image data URLs, traversal-like asset paths, audit image redaction, and API key non-leakage.
- [x] Add server-side image magic-byte validation for uploaded data URLs.
- [x] Keep audit output escaped and free of uploaded image data or environment secrets.
- [x] Verify with focused security tests.

### Task 5: Final Review and Verification

**Files:**
- Create: `cerebras-agent-runs/progressive-streaming-scenarios-security-final-review-subagent.md`

- [x] Run `npm run typecheck`.
- [x] Run `npm test`.
- [x] Run `npm run build`.
- [x] Run `npm run e2e`.
- [x] Ask Gemma reviewer for release blockers and read the transcript.
