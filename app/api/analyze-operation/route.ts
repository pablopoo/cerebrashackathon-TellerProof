import { NextResponse } from "next/server";
import { parseAnalyzeOperationRequestBody } from "@/lib/analyzeOperationRequest";
import { analyzeOperation } from "@/lib/agents";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = parseAnalyzeOperationRequestBody(body);

    if (!parsed.input) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const response = await analyzeOperation(parsed.input, {
      forceMockAi: request.headers.get("x-tellerproof-ai-mode") === "mock"
    });

    return NextResponse.json(response);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to analyze operation"
      },
      { status: 500 }
    );
  }
}
