import type { TellerDecision } from "@/lib/types";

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
}

export function DecisionPanel({ decision, loading }: DecisionPanelProps) {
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

        <ListSection title="Blocking Issues" items={decision.blocking_issues} empty="No blocking issues listed." tone="danger" />
        <ListSection title="Warnings" items={decision.warnings} empty="No warnings listed." tone="warning" />
        <ListSection title="Evidence Used" items={decision.evidence_used} empty="No evidence listed." tone="info" />
      </div>
    </section>
  );
}

function ListSection({
  title,
  items,
  empty,
  tone
}: {
  title: string;
  items: string[];
  empty: string;
  tone: "danger" | "warning" | "info";
}) {
  return (
    <section className={`alert-box ${tone}${items.length ? "" : " empty"}`}>
      <h4 className="section-title">{title}</h4>
      {items.length ? (
        <ul className="list">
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
