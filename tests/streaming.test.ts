import { describe, expect, it, vi, afterEach, beforeEach } from "vitest";
import { POST as streamPost } from "@/app/api/analyze-operation-stream/route";
import { analyzeOperationProgress } from "@/lib/agents";
import { SAMPLE_TEMPLATES } from "@/lib/sampleTemplates";
import type { AnalyzeOperationStreamEvent } from "@/lib/types";

const EXPECTED_AGENT_ORDER = [
  "operation_agent",
  "document_agent",
  "authority_agent",
  "identity_agent",
  "bank_api_agent",
  "amount_risk_agent",
  "decision_agent",
  "audit_agent"
];

describe("progressive operation analysis", () => {
  beforeEach(() => {
    vi.stubEnv("CEREBRAS_API_KEY", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("emits each completed agent before returning the final response", async () => {
    const template = SAMPLE_TEMPLATES.find((item) => item.id === "corporate-supervisor-required");
    const progress: AnalyzeOperationStreamEvent[] = [];

    expect(template).toBeDefined();

    const response = await analyzeOperationProgress(template!.input, { forceMockAi: true }, (event) => {
      progress.push(event);
    });

    const agentEvents = progress.filter((event) => event.type === "agent");

    expect(agentEvents).toHaveLength(8);
    expect(agentEvents.map((event) => event.agent.id)).toEqual(EXPECTED_AGENT_ORDER);
    expect(progress.at(-1)?.type).not.toBe("final");
    expect(response.agents.map((agent) => agent.id)).toEqual(EXPECTED_AGENT_ORDER);
    expect(response.final_decision.status).toBe("SUPERVISOR_REQUIRED");
  });

  it("streams newline-delimited agent events before the final event from the API route", async () => {
    const template = SAMPLE_TEMPLATES.find((item) => item.id === "corporate-supervisor-required");

    expect(template).toBeDefined();

    const response = await streamPost(jsonRequest(template!.input));
    const events = parseNdjsonEvents(await response.text());

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/x-ndjson");
    expect(events[0]).toMatchObject({
      type: "agent",
      agent: {
        id: "operation_agent",
        status: "complete"
      }
    });
    expect(events.at(-1)).toMatchObject({
      type: "final",
      response: {
        final_decision: {
          status: "SUPERVISOR_REQUIRED"
        }
      }
    });
    expect(events.filter((event) => event.type === "agent")).toHaveLength(8);
  });
});

function jsonRequest(body: unknown) {
  return new Request("http://localhost/api/analyze-operation-stream", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-tellerproof-ai-mode": "mock"
    },
    body: JSON.stringify(body)
  });
}

function parseNdjsonEvents(text: string): AnalyzeOperationStreamEvent[] {
  return text
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as AnalyzeOperationStreamEvent);
}
