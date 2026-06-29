import { describe, expect, it } from "vitest";
import { ANALYZE_OPERATION_LIMITS, validateOptionalTextField, validateUploadedImages } from "@/lib/validation";

describe("image validation", () => {
  it("accepts generated public sample asset paths", () => {
    expect(
      validateUploadedImages([
        {
          name: "clean-deposit-proceed-scan.png",
          assetPath: "/sample-documents/clean-deposit-proceed-scan.png"
        }
      ])
    ).toBeNull();
  });

  it("rejects sample asset paths outside the public sample document directory", () => {
    expect(
      validateUploadedImages([
        {
          name: "bad.png",
          assetPath: "/../.env"
        }
      ])
    ).toBe("each image asset path must be a sample document image");
  });
});

describe("optional text validation", () => {
  it("rejects optional prompt fields that exceed the shared length limit", () => {
    expect(validateOptionalTextField("purpose", "x".repeat(ANALYZE_OPERATION_LIMITS.maxOptionalTextLength + 1))).toBe(
      `purpose must be ${ANALYZE_OPERATION_LIMITS.maxOptionalTextLength} characters or fewer`
    );
  });
});
