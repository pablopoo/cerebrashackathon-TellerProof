import { NextResponse } from "next/server";
import { analyzeOperation } from "@/lib/agents";
import type { AnalyzeOperationRequest, OperationType } from "@/lib/types";
import { validateDocumentText, validateOptionalTextField, validateUploadedImages } from "@/lib/validation";

const OPERATION_TYPES = new Set<OperationType>([
  "third_party_withdrawal",
  "corporate_withdrawal",
  "high_value_deposit"
]);

const OPTIONAL_TEXT_FIELDS = ["person_name", "person_id", "company_name", "company_tax_id", "purpose", "teller_notes"] as const;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validation = validateInput(body);

    if (validation) {
      return NextResponse.json({ error: validation }, { status: 400 });
    }

    const payload = body as Record<string, unknown>;

    const input: AnalyzeOperationRequest = {
      operation_type: payload.operation_type as OperationType,
      amount: Number(payload.amount),
      account_id: optionalText(payload.account_id) ?? "",
      person_name: optionalText(payload.person_name),
      person_id: optionalText(payload.person_id),
      company_name: optionalText(payload.company_name),
      company_tax_id: optionalText(payload.company_tax_id),
      purpose: optionalText(payload.purpose),
      teller_notes: optionalText(payload.teller_notes),
      document_text: optionalText(payload.document_text) ?? "",
      images: (payload.images as AnalyzeOperationRequest["images"] | undefined) ?? []
    };
    const response = await analyzeOperation(input, {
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

function validateInput(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "Request body must be an object";
  }

  const payload = body as Record<string, unknown>;

  if (typeof payload.operation_type !== "string" || !OPERATION_TYPES.has(payload.operation_type as OperationType)) {
    return "Invalid operation_type";
  }
  if (typeof payload.account_id !== "string" || !payload.account_id.trim()) {
    return "account_id is required";
  }
  if (!Number.isFinite(Number(payload.amount)) || Number(payload.amount) <= 0) {
    return "amount must be greater than zero";
  }

  for (const field of OPTIONAL_TEXT_FIELDS) {
    const validation = validateOptionalTextField(field, payload[field]);
    if (validation) {
      return validation;
    }
  }

  return validateDocumentText(payload.document_text) ?? validateUploadedImages(payload.images);
}

function optionalText(value: unknown) {
  return typeof value === "string" ? value.trim() : undefined;
}
