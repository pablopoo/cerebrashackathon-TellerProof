import { NextResponse } from "next/server";
import { runMockRiskCheck } from "@/lib/mockBankData";
import type { AnalyzeOperationRequest } from "@/lib/types";

export async function POST(request: Request) {
  const body = (await request.json()) as Pick<AnalyzeOperationRequest, "amount" | "operation_type">;
  return NextResponse.json(runMockRiskCheck(body));
}
