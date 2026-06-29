# Contest Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make TellerProof Express visibly stronger for contest judging criteria: business impact, production readiness, technical excellence, and AI differentiation.

**Architecture:** Add deterministic contest scorecard, evidence snippets, and decision rationale fields to the existing analysis response. Render those fields in compact panels that fit the current teller workstation layout.

**Tech Stack:** Next.js App Router, TypeScript, React, Vitest, Playwright, Cerebras Gemma build subagents.

---

### Task 1: Contest Data Contract

**Files:**
- Modify: `lib/types.ts`
- Modify: `lib/agents.ts`
- Create: `tests/contestReadiness.test.ts`

- [x] Write failing tests for `contest_scorecard`, `evidence_snippets`, and `decision_rationale`.
- [x] Add typed response fields.
- [x] Derive fields deterministically from existing input, agents, and final decision.
- [x] Verify with `npm test -- tests/contestReadiness.test.ts`.

### Task 2: Judge-Facing UI

**Files:**
- Modify: `components/AgentConsole.tsx`
- Modify: `components/DecisionPanel.tsx`
- Modify: `components/AuditPanel.tsx`
- Modify: `app/page.tsx`
- Modify: `app/globals.css`
- Modify: `tests/e2e/demo-flow.spec.ts`

- [x] Write failing browser assertions for the four judging criteria, Gemma model label, evidence cards, and readiness claims.
- [x] Render a compact contest scorecard inside the agent console.
- [x] Render decision rationale and evidence cards inside the final decision panel.
- [x] Render compliance summary above raw audit JSON.
- [x] Verify with focused and full Playwright tests.

### Task 3: Docs and Review

**Files:**
- Modify: `README.md`
- Create: `cerebras-agent-runs/contest-winning-enterprise-final-review-subagent.md`

- [x] Document contest positioning and production-readiness posture.
- [x] Ask Gemma reviewer for release blockers.
- [x] Run typecheck, tests, build, E2E, and audit.
