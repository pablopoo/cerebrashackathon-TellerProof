import { afterEach, describe, expect, it, vi } from "vitest";
import { CEREBRAS_MODEL, createCerebrasRequestBody } from "@/lib/cerebras";
import { analyzeOperation } from "@/lib/agents";
import { DEMO_OPERATION_INPUT } from "@/lib/mockBankData";

describe("Cerebras Gemma wrapper", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("always targets gemma-4-31b with high reasoning", () => {
    const body = createCerebrasRequestBody({
      system: "Return JSON only.",
      user: "Summarize the task.",
      schemaName: "test_schema"
    });

    expect(CEREBRAS_MODEL).toBe("gemma-4-31b");
    expect(body.model).toBe("gemma-4-31b");
    expect(body.reasoning_effort).toBe("high");
  });

  it("does not call the network when the API key is missing", async () => {
    vi.resetModules();
    vi.stubEnv("CEREBRAS_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { callCerebrasJson } = await import("@/lib/cerebras");

    const result = await callCerebrasJson({
      system: "Return JSON only.",
      user: "Return {}",
      schemaName: "empty",
      mockData: { ok: true }
    });

    expect(result.mode).toBe("mock");
    expect(result.data).toEqual({ ok: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("resolves public sample image paths into Cerebras image data URLs", async () => {
    vi.resetModules();
    vi.stubEnv("CEREBRAS_API_KEY", "test-key");
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: "{\"ok\":true}"
            }
          }
        ]
      })
    }));
    vi.stubGlobal("fetch", fetchMock);
    const { callCerebrasJson } = await import("@/lib/cerebras");

    await callCerebrasJson({
      system: "Return JSON only.",
      user: "Read the synthetic scan.",
      schemaName: "scan_test",
      images: [
        {
          name: "clean-deposit-proceed-scan.png",
          assetPath: "/sample-documents/clean-deposit-proceed-scan.png"
        }
      ],
      mockData: { ok: false }
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [, requestInit] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(requestInit.body as string);
    const content = body.messages[1].content;

    expect(content[1].type).toBe("image_url");
    expect(content[1].image_url.url).toMatch(/^data:image\/png;base64,/);
    expect(content[1].image_url.url.length).toBeGreaterThan(100_000);
  });

  it("falls back to mock data when Cerebras returns non-object JSON", async () => {
    vi.resetModules();
    vi.stubEnv("CEREBRAS_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: "[]"
              }
            }
          ]
        })
      }))
    );
    const { callCerebrasJson } = await import("@/lib/cerebras");

    const result = await callCerebrasJson({
      system: "Return JSON only.",
      user: "Return an object.",
      schemaName: "object_only",
      mockData: { ok: true }
    });

    expect(result.mode).toBe("mock");
    expect(result.data).toEqual({ ok: true });
    expect(result.error).toBe("Cerebras response was not valid object JSON");
  });

  it("uses AI API for every agent when Cerebras calls succeed and labels deterministic sources", async () => {
    vi.stubEnv("CEREBRAS_API_KEY", "test-key");
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: "{}"
            }
          }
        ]
      })
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await analyzeOperation(DEMO_OPERATION_INPUT);

    expect(fetchMock).toHaveBeenCalledTimes(8);
    expect(result.agents).toHaveLength(8);
    expect(result.agents.every((agent) => agent.sources.includes("ai_api"))).toBe(true);
    expect(result.agents.find((agent) => agent.id === "bank_api_agent")?.sources).toEqual(["deterministic_api", "ai_api"]);
    expect(result.agents.find((agent) => agent.id === "operation_agent")?.sources).toEqual(["deterministic_rules", "ai_api"]);
  });
});
