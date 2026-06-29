import { parseAnalyzeOperationRequestBody } from "@/lib/analyzeOperationRequest";
import { analyzeOperationProgress } from "@/lib/agents";
import type { AnalyzeOperationStreamEvent } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = parseAnalyzeOperationRequestBody(body);

    if (!parsed.input) {
      return Response.json({ error: parsed.error }, { status: 400 });
    }

    const encoder = new TextEncoder();
    const forceMockAi = request.headers.get("x-tellerproof-ai-mode") === "mock";
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: AnalyzeOperationStreamEvent) => {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        };

        try {
          const response = await analyzeOperationProgress(parsed.input!, { forceMockAi }, send);
          send({ type: "final", response });
        } catch (error) {
          send({
            type: "error",
            error: error instanceof Error ? error.message : "Unable to stream analysis"
          });
        } finally {
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        "Cache-Control": "no-cache, no-transform",
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "X-Accel-Buffering": "no"
      }
    });
  } catch (error) {
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Unable to stream analysis"
      },
      { status: 500 }
    );
  }
}
