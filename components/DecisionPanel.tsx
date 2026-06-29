import type { ContestScorecard, EvidenceSnippet, TellerDecision, VerificationMatrixRow } from "@/lib/types";

const DECISION_STATUS_TONES: Record<TellerDecision["status"], "proceed" | "supervisor" | "danger"> = {
  PROCEED: "proceed",
  PROCEED_WITH_NOTE: "proceed",
  NEEDS_CORRECTION: "danger",
  SUPERVISOR_REQUIRED: "supervisor",
  ESCALATE_OR_STOP: "danger"
};

interface DecisionPanelProps {
  decision: TellerDecision | null;
  loading: boolean;
  evidenceSnippets?: EvidenceSnippet[];
  rationale?: string[];
  scorecard?: ContestScorecard;
  verificationMatrix?: VerificationMatrixRow[];
}

export function DecisionPanel({
  decision,
  loading,
  evidenceSnippets = [],
  rationale = [],
  scorecard,
  verificationMatrix = []
}: DecisionPanelProps) {
  if (loading) {
    return (
      <section className="panel decision-panel">
        <div className="panel-header">
          <h2 className="panel-title">Final Decision</h2>
          <p className="panel-subtitle">Waiting for agent convergence</p>
        </div>
        <div className="panel-body">
          <p className="summary">Analysis is running.</p>
        </div>
      </section>
    );
  }

  if (!decision) {
    return (
      <section className="panel decision-panel">
        <div className="panel-header">
          <h2 className="panel-title">Final Decision</h2>
          <p className="panel-subtitle">No operation analyzed yet</p>
        </div>
        <div className="panel-body">
          <p className="summary">Load the demo scenario or enter operation details, then run analysis.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="panel decision-panel">
      <div className="panel-header">
        <h2 className="panel-title">Final Decision</h2>
        <p className="panel-subtitle">Teller-facing recommendation</p>
      </div>
      <div className="panel-body">
        <h3 className={`decision-status ${DECISION_STATUS_TONES[decision.status]}`}>{decision.status}</h3>
        <p className="summary">{decision.summary}</p>

        <h4 className="section-title">Recommended Teller Action</h4>
        <p className="summary">{decision.recommended_teller_action}</p>

        <h4 className="section-title">Confidence</h4>
        <div className="confidence-track" aria-label={`Confidence ${Math.round(decision.confidence * 100)} percent`}>
          <div className="confidence-fill" style={{ width: `${Math.round(decision.confidence * 100)}%` }} />
        </div>
        <p className="panel-subtitle">{Math.round(decision.confidence * 100)}%</p>

        <ListSection
          title="Decision Rationale"
          items={rationale.slice(0, 1)}
          empty="No additional rationale listed."
          tone="info"
          listClassName="rationale-list"
        />
        {decision.blocking_issues.length ? (
          <ListSection title="Blocking Issues" items={decision.blocking_issues} empty="No blocking issues listed." tone="danger" />
        ) : null}
        <ListSection title="Warnings" items={visibleWarnings(decision.warnings)} empty="No warnings listed." tone="warning" />
        <VerificationMatrix rows={verificationMatrix} />
        <ListSection title="Enterprise Evidence" items={enterpriseEvidence(evidenceSnippets, scorecard, decision)} empty="No evidence listed." tone="info" />
      </div>
    </section>
  );
}

function enterpriseEvidence(evidenceSnippets: EvidenceSnippet[], scorecard: ContestScorecard | undefined, decision: TellerDecision): string[] {
  void evidenceSnippets;
  void decision;

  return [
    scorecard?.business_impact.proof_points[0],
    scorecard?.production_readiness.proof_points[0],
    scorecard?.ai_differentiation.proof_points[1]
  ].filter((item): item is string => Boolean(item));
}

function visibleWarnings(warnings: string[]): string[] {
  const priorityPhrases = [
    "Requested amount exceeds account daily teller cash limit",
    "Account requires two signatures",
    "Risk policy requires supervisor review"
  ];
  const priorityWarnings = priorityPhrases.flatMap((phrase) => warnings.filter((warning) => warning.includes(phrase)));

  return [...new Set([...priorityWarnings, ...warnings])].slice(0, 3);
}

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

function ListSection({
  title,
  items,
  empty,
  tone,
  listClassName
}: {
  title: string;
  items: string[];
  empty: string;
  tone: "danger" | "warning" | "info";
  listClassName?: string;
}) {
  return (
    <section className={`alert-box ${tone}${items.length ? "" : " empty"}`}>
      <h4 className="section-title">{title}</h4>
      {items.length ? (
        <ul className={listClassName ?? "list"}>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="panel-subtitle">{empty}</p>
      )}
    </section>
  );
}
