import { NextResponse } from "next/server";
import { getMockAccount } from "@/lib/mockBankData";

export async function GET(_request: Request, context: { params: Promise<{ accountId: string }> }) {
  const { accountId } = await context.params;
  const account = getMockAccount(accountId);

  if (!account) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  return NextResponse.json(account);
}
