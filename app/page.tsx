"use client";

import { useState } from "react";
import { AgentConsole } from "@/components/AgentConsole";
import { AuditPanel } from "@/components/AuditPanel";
import { DecisionPanel } from "@/components/DecisionPanel";
import { OperationForm } from "@/components/OperationForm";
import type { AgentResult, AnalyzeOperationRequest, AnalyzeOperationResponse, AnalyzeOperationStreamEvent } from "@/lib/types";

export default function Home() {
  const [response, setResponse] = useState<AnalyzeOperationResponse | null>(null);
  const [streamedAgents, setStreamedAgents] = useState<AgentResult[] | null>(null);
  const [streamMode, setStreamMode] = useState<"mock" | "cerebras" | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function analyze(input: AnalyzeOperationRequest) {
    setLoading(true);
    setError(null);
    setResponse(null);
    setStreamedAgents([]);
    setStreamMode(shouldForceMockAi() ? "mock" : null);

    try {
      const result = await fetch("/api/analyze-operation-stream", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(shouldForceMockAi() ? { "x-tellerproof-ai-mode": "mock" } : {})
        },
        body: JSON.stringify(input)
      });

      if (!result.ok) {
        const payload = (await result.json()) as { error?: string };
        throw new Error(payload.error ?? `Analysis failed with status ${result.status}`);
      }

      if (!result.body) {
        throw new Error("Analysis stream was not available");
      }

      await readAnalysisStream(result.body, (event) => {
        if (event.type === "agent") {
          setStreamMode(event.mode);
          setStreamedAgents((current) => mergeAgent(current ?? [], event.agent));
        }
        if (event.type === "final") {
          setStreamMode(event.response.mode);
          setStreamedAgents(event.response.agents);
          setResponse(event.response);
        }
        if (event.type === "error") {
          throw new Error(event.error);
        }
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app-shell">
      <OperationForm disabled={loading} onSubmit={analyze} />

      <div className="stack agent-column">
        <AgentConsole
          agents={response?.agents ?? streamedAgents}
          loading={loading}
          mode={response?.mode ?? streamMode}
          totalLatencyMs={response?.total_latency_ms}
          scorecard={response?.contest_scorecard}
          collaborationSummary={response?.collaboration_summary}
        />
        {error ? <div className="error-box">{error}</div> : null}
      </div>

      <div className="stack decision-column">
        <DecisionPanel
          decision={response?.final_decision ?? null}
          loading={loading}
          evidenceSnippets={response?.evidence_snippets}
          rationale={response?.decision_rationale}
          scorecard={response?.contest_scorecard}
          verificationMatrix={response?.verification_matrix}
        />
        <AuditPanel response={response} />
      </div>
    </main>
  );
}

function shouldForceMockAi() {
  return typeof window !== "undefined" && new URLSearchParams(window.location.search).get("ai") === "mock";
}

async function readAnalysisStream(
  body: ReadableStream<Uint8Array>,
  onEvent: (event: AnalyzeOperationStreamEvent) => void
) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (line.trim()) {
        onEvent(JSON.parse(line) as AnalyzeOperationStreamEvent);
      }
    }

    if (done) {
      break;
    }
  }

  if (buffer.trim()) {
    onEvent(JSON.parse(buffer) as AnalyzeOperationStreamEvent);
  }
}

function mergeAgent(current: AgentResult[], agent: AgentResult): AgentResult[] {
  return [...current.filter((item) => item.id !== agent.id), agent];
}
