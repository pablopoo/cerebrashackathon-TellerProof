import { NextResponse } from "next/server";
import { getMockAuthorizedSigners } from "@/lib/mockBankData";

export async function GET(_request: Request, context: { params: Promise<{ companyTaxId: string }> }) {
  const { companyTaxId } = await context.params;
  return NextResponse.json(getMockAuthorizedSigners(decodeURIComponent(companyTaxId)));
}
