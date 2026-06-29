import type { ContestScorecard, EvidenceSnippet, TellerDecision } from "@/lib/types";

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
}

export function DecisionPanel({ decision, loading, evidenceSnippets = [], rationale = [], scorecard }: DecisionPanelProps) {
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
          items={rationale.slice(0, 2)}
          empty="No additional rationale listed."
          tone="info"
          listClassName="rationale-list"
        />
        {decision.blocking_issues.length ? (
          <ListSection title="Blocking Issues" items={decision.blocking_issues} empty="No blocking issues listed." tone="danger" />
        ) : null}
        <ListSection title="Warnings" items={visibleWarnings(decision.warnings)} empty="No warnings listed." tone="warning" />
        <ListSection title="Enterprise Evidence" items={enterpriseEvidence(evidenceSnippets, scorecard, decision)} empty="No evidence listed." tone="info" />
      </div>
    </section>
  );
}

function enterpriseEvidence(evidenceSnippets: EvidenceSnippet[], scorecard: ContestScorecard | undefined, decision: TellerDecision): string[] {
  const bankEvidence = evidenceSnippets.find((snippet) => snippet.agent_id === "bank_api_agent");
  const scorecardProofs = [
    scorecard?.business_impact.proof_points[0],
    scorecard?.production_readiness.proof_points[0],
    scorecard?.technical_excellence.proof_points[0],
    scorecard?.ai_differentiation.proof_points[1]
  ].filter((item): item is string => Boolean(item));

  return [
    ...scorecardProofs,
    ...(bankEvidence ? [`${bankEvidence.label}: ${bankEvidence.text}`] : []),
    ...decision.evidence_used.slice(0, 1).map((item) => `Evidence used: ${item}`)
  ].slice(0, 5);
}

function visibleWarnings(warnings: string[]): string[] {
  const priorityPhrases = [
    "Requested amount exceeds account daily teller cash limit",
    "Account requires two signatures",
    "Risk policy requires supervisor review"
  ];
  const priorityWarnings = priorityPhrases.flatMap((phrase) => warnings.filter((warning) => warning.includes(phrase)));

  return [...new Set([...priorityWarnings, ...warnings])].slice(0, 4);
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
