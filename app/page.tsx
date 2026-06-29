"use client";

import { useState } from "react";
import { AgentConsole } from "@/components/AgentConsole";
import { AuditPanel } from "@/components/AuditPanel";
import { DecisionPanel } from "@/components/DecisionPanel";
import { OperationForm } from "@/components/OperationForm";
import type { AnalyzeOperationRequest, AnalyzeOperationResponse } from "@/lib/types";

export default function Home() {
  const [response, setResponse] = useState<AnalyzeOperationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function analyze(input: AnalyzeOperationRequest) {
    setLoading(true);
    setError(null);

    try {
      const result = await fetch("/api/analyze-operation", {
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

      const payload = (await result.json()) as AnalyzeOperationResponse;
      setResponse(payload);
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
        <AgentConsole agents={response?.agents ?? null} loading={loading} mode={response?.mode ?? null} totalLatencyMs={response?.total_latency_ms} />
        {error ? <div className="error-box">{error}</div> : null}
      </div>

      <div className="stack decision-column">
        <DecisionPanel decision={response?.final_decision ?? null} loading={loading} />
        <AuditPanel response={response} />
      </div>
    </main>
  );
}

function shouldForceMockAi() {
  return typeof window !== "undefined" && new URLSearchParams(window.location.search).get("ai") === "mock";
}
