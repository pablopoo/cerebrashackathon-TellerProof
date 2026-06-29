import type { AgentResult, ContestScorecard } from "@/lib/types";

const AGENT_DEFINITIONS = [
  ["operation_agent", "Operation Agent"],
  ["document_agent", "Document Agent"],
  ["authority_agent", "Authority Agent"],
  ["identity_agent", "Identity Consistency Agent"],
  ["bank_api_agent", "Bank API Validation Agent"],
  ["amount_risk_agent", "Amount and Risk Agent"],
  ["decision_agent", "Teller Decision Agent"],
  ["audit_agent", "Audit Agent"]
] as const;

type SourceBadgeValue = AgentResult["sources"][number] | "pending";

interface AgentConsoleProps {
  agents: AgentResult[] | null;
  loading: boolean;
  mode: "mock" | "cerebras" | null;
  totalLatencyMs?: number;
  scorecard?: ContestScorecard;
  collaborationSummary?: string;
}

const DEFAULT_CONTEST_SCORECARD: ContestScorecard = {
  business_impact: {
    label: "Business Impact",
    proof_points: ["Reduces teller authorization risk"]
  },
  production_readiness: {
    label: "Production Readiness",
    proof_points: ["server-side Cerebras API key isolation"]
  },
  technical_excellence: {
    label: "Technical Excellence",
    proof_points: ["streaming multi-agent architecture"]
  },
  ai_differentiation: {
    label: "AI Differentiation",
    proof_points: ["gemma-4-31b high reasoning"]
  }
};

export function AgentConsole({
  agents,
  loading,
  mode,
  totalLatencyMs,
  scorecard = DEFAULT_CONTEST_SCORECARD,
  collaborationSummary
}: AgentConsoleProps) {
  const agentsById = new Map((agents ?? []).map((agent) => [agent.id, agent]));
  const cards = AGENT_DEFINITIONS.map(([id, name]) => {
    const agent = agentsById.get(id);

    return (
      agent ?? {
        id,
        name,
        status: loading ? "running" : "idle",
        sources: [],
        latency_ms: 0,
        summary: loading ? "Processing..." : "Waiting for analysis",
        warnings: [],
        blockers: [],
        data: null
      } satisfies AgentResult
    );
  });

  return (
    <section className="panel agent-console-panel">
      <div className="panel-header">
        <div className="status-line">
          <div>
            <h2 className="panel-title">Agent Console</h2>
            <p className="panel-subtitle">Parallel teller validation agents with latency telemetry</p>
          </div>
          <span className={`badge ${mode ?? "mock"}`}>{mode ?? "idle"}</span>
        </div>
        {typeof totalLatencyMs === "number" ? <p className="panel-subtitle">Total elapsed: {totalLatencyMs} ms</p> : null}
        <div className="contest-scorecard" aria-label="Contest judging scorecard">
          {Object.values(scorecard).map((section) => (
            <div className="contest-card" key={section.label}>
              <span>{section.label}</span>
              <strong>{section.proof_points[0]}</strong>
            </div>
          ))}
        </div>
        <div className="collaboration-strip" aria-label="Agent Collaboration">
          <span>Agent Collaboration</span>
          <strong>Visual Claims</strong>
          <span>System Checks</span>
          <strong>Rule Synthesis</strong>
        </div>
        {collaborationSummary ? <p className="collaboration-summary">{collaborationSummary}</p> : null}
      </div>
      <div className="panel-body">
        <div className="agent-grid">
          {cards.map((agent) => (
            <article className="agent-card" key={agent.id}>
              <div className="status-line">
                <div className="agent-title-row">
                  <h3>{agent.name}</h3>
                  {agent.sources.includes("image_input") ? (
                    <span className="image-agent-label" title="Uses image input" aria-label={`${agent.name} uses image input`}>
                      IMG
                    </span>
                  ) : null}
                </div>
                <span className={`badge ${agent.status}`}>{agent.status}</span>
              </div>
              <p className="agent-summary">{agent.summary}</p>
              <div className="source-row" aria-label={`${agent.name} processing sources`}>
                {(agent.sources.length ? agent.sources : (["pending"] satisfies SourceBadgeValue[])).map((source) => (
                  <span className={`source-badge ${sourceClass(source)}`} key={source} title={sourceFullLabel(source)} aria-label={sourceFullLabel(source)}>
                    {sourceLabel(source)}
                  </span>
                ))}
              </div>
              <div className="metric-row">
                <span className="metric metric-latency" title={`${agent.latency_ms} ms latency`} aria-label={`${agent.latency_ms} ms latency`}>
                  <span className="metric-icon">MS</span>
                  {agent.latency_ms}
                </span>
                <span className={metricClass("warning", agent.warnings.length)} title={`${agent.warnings.length} warnings`} aria-label={`${agent.warnings.length} warnings`}>
                  <span className="metric-icon">W</span>
                  {agent.warnings.length}
                </span>
                <span className={metricClass("danger", agent.blockers.length)} title={`${agent.blockers.length} blockers`} aria-label={`${agent.blockers.length} blockers`}>
                  <span className="metric-icon">B</span>
                  {agent.blockers.length}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function sourceLabel(source: SourceBadgeValue) {
  switch (source) {
    case "ai_api":
      return "AI";
    case "deterministic_api":
      return "API";
    case "deterministic_rules":
      return "R";
    case "image_input":
      return "IMG";
    default:
      return "...";
  }
}

function sourceFullLabel(source: SourceBadgeValue) {
  switch (source) {
    case "ai_api":
      return "AI API";
    case "deterministic_api":
      return "Deterministic API";
    case "deterministic_rules":
      return "Deterministic Rules";
    case "image_input":
      return "Image Input";
    default:
      return "Pending";
  }
}

function sourceClass(source: SourceBadgeValue) {
  switch (source) {
    case "ai_api":
      return "ai-api";
    case "deterministic_api":
      return "deterministic-api";
    case "deterministic_rules":
      return "deterministic-rules";
    case "image_input":
      return "image-input";
    default:
      return "pending";
  }
}

function metricClass(tone: "warning" | "danger", count: number) {
  return count > 0 ? `metric ${tone}` : "metric";
}
