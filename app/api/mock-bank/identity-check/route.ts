import { NextResponse } from "next/server";
import { runMockIdentityCheck } from "@/lib/mockBankData";
import type { AnalyzeOperationRequest } from "@/lib/types";

export async function POST(request: Request) {
  const body = (await request.json()) as Pick<AnalyzeOperationRequest, "person_name" | "person_id">;
  return NextResponse.json(runMockIdentityCheck(body));
}
