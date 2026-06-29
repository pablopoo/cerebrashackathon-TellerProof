# TellerProof Express - Solution Specification

## 1. Product summary

**Name:** TellerProof Express
**Tagline:** Real-time validation for high-speed bank teller operations.
**Core question:** Can this person, with these documents, execute this specific banking operation right now?

TellerProof Express is a multi-agent, multimodal decision-support system for bank tellers. It helps validate common teller operations that require fast document review, API checks, and operational risk decisions.

The system does not approve customers, reject customers, confirm fraud, or provide legal certification. It gives the teller a fast, traceable recommendation based on document evidence, bank rules, and simulated bank API validation.

## 2. Hackathon positioning

### Track 1: Multiverse Agents
The project demonstrates:

- Multiple specialized agents running in parallel.
- Multimodal analysis of uploaded document images and text.
- Real-time teller workflow powered by fast inference.
- A practical high-pressure use case where speed changes the user experience.

### Track 3: Enterprise Impact
The project demonstrates:

- Operational risk reduction.
- Faster teller transactions.
- Fewer manual escalations.
- Better evidence traceability.
- Secure, auditable decision support for banking workflows.

## 3. Target user

Primary user:

- Bank teller or branch executive.

Secondary users:

- Supervisor.
- Back-office operations.
- Compliance team.
- Internal audit.

## 4. Primary use cases

### Use case A: Third-party cash withdrawal
A person arrives at the teller desk to withdraw money from an account that is not in their name.

Documents:

- Identity document.
- Legal authorization or power of attorney.
- Withdrawal form.
- Account number or customer reference.

Checks:

- The person is who they claim to be.
- The account owner matches the authorization document.
- The authorization explicitly allows cash withdrawal.
- The authorization is active and not expired.
- The requested amount is within the authorized limit.
- The bank account exists and is active.
- The bank API does not show blocking alerts.

### Use case B: Corporate cash withdrawal
A representative of a company wants to withdraw cash from a corporate account.

Documents:

- Representative ID.
- Company document or tax certificate.
- Power of attorney or authorized signer document.
- Withdrawal form.

Checks:

- The company matches the account owner.
- The person appears as an authorized signer.
- The authorization includes cash withdrawal permission.
- The account allows cash withdrawals.
- The operation does not exceed the daily teller limit.
- The account does not require two signatures.
- The risk API does not require a hard stop.

### Use case C: High-value deposit
A customer deposits cash or a financial instrument into a personal or corporate account.

Documents:

- Deposit form.
- Account details.
- Source-of-funds statement if amount exceeds threshold.
- Customer or company identification.

Checks:

- Destination account exists.
- Account owner matches the deposit form.
- Amount exceeds or does not exceed internal thresholds.
- Source-of-funds evidence is required or not required.
- Operation is normal or unusual for the account profile.

## 5. MVP scope

Build the MVP around two operations:

1. Third-party cash withdrawal.
2. Corporate cash withdrawal.

Optional third operation:

3. High-value deposit.

The MVP must include a demo mode with preloaded synthetic documents and API results. No real banking data or real customer documents should be used.

## 6. Decision states

The final system response must return exactly one of these states:

1. **PROCEED**
   The operation can continue based on available evidence.

2. **PROCEED_WITH_NOTE**
   The operation can continue, but there is a non-blocking observation.

3. **NEEDS_CORRECTION**
   The teller must request a missing or corrected document or field.

4. **SUPERVISOR_REQUIRED**
   The operation requires supervisor approval due to amount, exception, risk level, or policy rule.

5. **ESCALATE_OR_STOP**
   The operation should not continue at teller level due to critical inconsistency, blocked account, missing authority, sanction/risk alert, or insufficient permission.

Do not use words like approved, rejected, fraud confirmed, or legally valid.

## 7. Agent architecture

Agents should run in parallel when possible, then converge into a final decision agent.

### 7.1 Operation Agent
Purpose:

- Understand the requested operation.
- Normalize it into an operation type.
- Identify required documents and key checks.

Inputs:

- Selected operation type.
- Amount.
- Account ID.
- Teller notes.

Output:

```json
{
  "operation_type": "third_party_withdrawal | corporate_withdrawal | high_value_deposit",
  "amount": 1800000,
  "required_documents": ["identity_document", "legal_authorization", "withdrawal_form"],
  "critical_checks": ["authority", "identity_match", "account_status", "amount_limit"]
}
```

### 7.2 Document Classifier and Extraction Agent
Purpose:

- Classify uploaded document images or text.
- Extract visible fields.
- Detect missing fields and poor image quality.

Inputs:

- Uploaded images as base64 data URIs.
- Optional OCR text or user-provided text.

Output:

```json
{
  "documents": [
    {
      "doc_id": "doc_1",
      "type": "identity_document",
      "quality": "good | partial | poor",
      "fields": {
        "person_name": "Maria Lopez",
        "person_id": "12.345.678-9",
        "expiration_date": "2028-06-30"
      },
      "missing_fields": [],
      "warnings": []
    }
  ]
}
```

### 7.3 Authority Agent
Purpose:

- Analyze whether a legal document or authorization allows the requested operation.
- Detect limits, expiration, authorized person, account owner, operation type, and signature requirements.

Output:

```json
{
  "authority_found": true,
  "authorized_person": "Maria Lopez",
  "owner_or_company": "Delta SpA",
  "allowed_operations": ["cash_withdrawal", "deposits"],
  "max_amount": 2000000,
  "valid_until": "2026-12-31",
  "requires_two_signatures": false,
  "authority_warnings": []
}
```

### 7.4 Identity Consistency Agent
Purpose:

- Compare names, IDs, company names, tax IDs, account owners, and document fields across all documents.

Output:

```json
{
  "identity_consistent": true,
  "matches": [
    "Representative ID matches authorization document",
    "Company name matches withdrawal form"
  ],
  "mismatches": [],
  "confidence": 0.94
}
```

### 7.5 Bank API Validation Agent
Purpose:

- Query simulated bank APIs in parallel.
- Validate account status, authorized signers, daily limits, alerts, and risk.

Mock endpoints:

- `GET /api/mock-bank/accounts/:accountId`
- `GET /api/mock-bank/companies/:taxId/authorized-signers`
- `POST /api/mock-bank/risk-check`
- `POST /api/mock-bank/identity-check`

Output:

```json
{
  "account": {
    "account_id": "ACC-1001",
    "status": "active",
    "owner_type": "company",
    "owner_name": "Delta SpA",
    "owner_tax_id": "76.123.456-7",
    "cash_withdrawal_enabled": true,
    "daily_cash_limit": 1500000,
    "requires_two_signatures": true,
    "alerts": []
  },
  "authorized_signer_match": true,
  "risk": {
    "risk_level": "medium",
    "requires_supervisor": true,
    "reason": "amount_above_branch_threshold"
  }
}
```

### 7.6 Amount and Risk Agent
Purpose:

- Compare requested amount against authorization limits, account limits, branch limits, and risk thresholds.

Output:

```json
{
  "amount_check": "warning",
  "requested_amount": 1800000,
  "authorization_limit": 2000000,
  "account_daily_limit": 1500000,
  "branch_threshold": 1000000,
  "requires_supervisor": true,
  "reasons": ["Requested amount exceeds account daily teller limit"]
}
```

### 7.7 Teller Decision Agent
Purpose:

- Combine all agent results into a short teller-facing decision.
- Provide one clear status, reasons, and next action.

Output:

```json
{
  "status": "SUPERVISOR_REQUIRED",
  "summary": "The person appears authorized and the account is active, but the requested amount exceeds the account daily teller limit and the account requires two signatures.",
  "blocking_issues": [],
  "warnings": [
    "Requested amount exceeds teller daily limit",
    "Account requires two signatures"
  ],
  "recommended_teller_action": "Do not process directly. Request supervisor review and verify second signature requirement.",
  "evidence_used": [
    "Identity document",
    "Power of attorney",
    "Withdrawal form",
    "Mock account API",
    "Mock risk API"
  ],
  "confidence": 0.91
}
```

### 7.8 Audit Agent
Purpose:

- Generate an audit record that can be exported as JSON or Markdown.
- Include timing, inputs, agent outputs, final decision, and warnings.

Output:

```json
{
  "audit_id": "AUD-2026-0001",
  "timestamp": "2026-06-28T12:34:56Z",
  "operation_type": "corporate_withdrawal",
  "final_status": "SUPERVISOR_REQUIRED",
  "agent_timings_ms": {
    "document_agent": 900,
    "authority_agent": 700,
    "api_agent": 250,
    "risk_agent": 300,
    "decision_agent": 500
  },
  "notes": "Synthetic demo data only. Not a legal or banking approval."
}
```

## 8. Parallel execution model

The backend should execute these operations in parallel:

```text
Document Classifier + Extraction Agent
Authority Agent
Identity Consistency Agent
Bank API Validation Agent
Amount and Risk Agent
```

Then call:

```text
Teller Decision Agent
Audit Agent
```

The UI should display each agent as a card with:

- Status: pending, running, complete, error.
- Latency.
- Key output.
- Warning count.

## 9. Mock bank API data

### Account example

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

### Authorized signers example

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

### Risk check example

```json
{
  "risk_level": "medium",
  "requires_supervisor": true,
  "reason": "amount_above_branch_threshold",
  "hard_stop": false
}
```

## 10. Business rules

Use deterministic rules before the final decision agent.

### Hard stop conditions

Return `ESCALATE_OR_STOP` if:

- Account status is blocked, closed, frozen, or under review.
- No authority document is found for a third-party or corporate withdrawal.
- Legal authorization does not include the requested operation.
- Identity ID does not match the authorized person.
- Company tax ID does not match the account owner.
- Risk API returns `hard_stop: true`.

### Supervisor required conditions

Return `SUPERVISOR_REQUIRED` if:

- Amount exceeds branch threshold.
- Amount exceeds account teller daily limit but is not a hard stop.
- Account requires two signatures.
- Risk API returns `requires_supervisor: true`.
- Authorization is valid but has a non-standard condition.

### Needs correction conditions

Return `NEEDS_CORRECTION` if:

- A required document is missing.
- A required field is missing.
- Image quality is poor.
- Expiration date is unreadable.
- Form amount is inconsistent with typed amount.

### Proceed with note conditions

Return `PROCEED_WITH_NOTE` if:

- All critical checks pass, but there are minor non-blocking warnings.

### Proceed conditions

Return `PROCEED` if:

- All required documents exist.
- Identity and authority are consistent.
- Account is active.
- Amount is within limits.
- No supervisor rule applies.
- No risk alert exists.

## 11. UI requirements

### Main screen

Layout:

1. Left panel: operation setup.
2. Center panel: agent timeline/cards.
3. Right panel: final decision and audit summary.

### Operation setup

Fields:

- Operation type.
- Amount.
- Account ID.
- Customer/person name.
- Person ID.
- Company name/tax ID if corporate.
- Teller notes.
- Document upload.
- Demo scenario selector.

### Agent cards

Each card shows:

- Agent name.
- Status.
- Latency.
- Main finding.
- Warning or blocker count.

### Final decision panel

Shows:

- Status.
- Summary.
- Recommended teller action.
- Blocking issues.
- Warnings.
- Evidence used.
- Confidence.
- Export audit JSON / Markdown.

### Speed panel

Show:

- Total elapsed time.
- Per-agent timing.
- Cerebras timing fields when available.
- Optional baseline comparison.

If no real second provider is configured, label the comparison as simulated baseline. Do not present simulated numbers as real benchmark data.

## 12. Cerebras integration

Use the Cerebras OpenAI-compatible Chat Completions API.

Environment variables:

```bash
CEREBRAS_API_KEY=
CEREBRAS_BASE_URL=https://api.cerebras.ai/v1
CEREBRAS_MODEL=gemma-4-31b
```

Default model:

```text
gemma-4-31b
```

For speed, use reasoning off by default:

```json
{
  "reasoning_effort": "none"
}
```

Use low reasoning only for the final decision if needed.

For image inputs, use OpenAI-compatible multimodal format with `image_url` and base64 data URIs.

## 13. Privacy and safety boundaries

The MVP must:

- Use synthetic documents only.
- Avoid real identity documents.
- Avoid real bank account data.
- Avoid storing uploaded files permanently.
- Avoid exposing API keys in the frontend.
- Include a visible note: "Demo only. Not a legal, compliance, or banking approval."
- Use decision-support language, not final approval language.

Forbidden language:

- Approved customer.
- Rejected customer.
- Fraud confirmed.
- Legally valid.
- Identity legally verified.

Preferred language:

- Document package status.
- Recommended teller action.
- Evidence review result.
- Escalate to supervisor.
- Needs correction.

## 14. Demo scenario

### Scenario: corporate withdrawal requiring supervisor approval

Input:

- Operation: corporate withdrawal.
- Amount: 1,800,000 CLP.
- Account: ACC-1001.
- Person: Maria Lopez.
- Company: Delta SpA.

Documents say:

- Maria Lopez is authorized.
- Power of attorney allows cash withdrawals up to 2,000,000 CLP.
- Power is valid until 2026-12-31.

Bank API says:

- Account is active.
- Account owner is Delta SpA.
- Daily teller cash limit is 1,500,000 CLP.
- Account requires two signatures.
- Risk requires supervisor review.

Expected result:

```json
{
  "status": "SUPERVISOR_REQUIRED",
  "summary": "The representative appears authorized and the account is active, but the requested amount exceeds the teller daily cash limit and the account requires two signatures.",
  "recommended_teller_action": "Do not process directly. Request supervisor review and verify the second signature requirement."
}
```

## 15. 60-second demo script

```text
0-5s
Bank tellers must validate legal documents under time pressure.

5-15s
The teller selects Corporate Cash Withdrawal and uploads a representative ID, power of attorney, and withdrawal form.

15-30s
TellerProof Express runs specialized agents in parallel: Document, Authority, Identity, Account API, Risk, and Decision.

30-42s
The document looks valid, but the bank API shows that the account has a lower daily teller limit and requires two signatures.

42-52s
The final recommendation appears: Supervisor approval required. Do not process directly.

52-60s
Cerebras speed makes the review interactive while the customer is still at the teller desk.
```

## 16. Acceptance criteria

The MVP is complete when:

- The app runs locally.
- The user can select a demo scenario.
- The user can upload at least one document image or use synthetic sample text.
- The backend calls Cerebras Gemma 4 31B for at least two agents.
- Mock bank APIs are called in parallel with AI agents.
- The UI shows per-agent status and latency.
- The final output returns one of the five allowed decision states.
- The app displays a teller-facing recommendation.
- The app exports or displays an audit record.
- No API key is exposed in client-side code.
- A README explains setup, environment variables, demo flow, and limitations.

## 17. Out of scope

Do not build:

- Real KYC integration.
- Real bank integration.
- Real identity verification.
- Real legal document certification.
- Real fraud detection.
- Long-term storage of documents.
- User authentication unless trivial.
- PDF parsing beyond basic upload/text extraction unless time allows.

## 18. Preferred implementation stack

Recommended:

- Next.js with TypeScript.
- App Router.
- Tailwind CSS or simple CSS modules.
- Node API routes for orchestration.
- Mock APIs inside the same Next.js app.
- No database required for MVP. Use in-memory or static JSON.
- Optional: write audit record to local JSON only during development.

Keep the project simple, fast, and demoable.
