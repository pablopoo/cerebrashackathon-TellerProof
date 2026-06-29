import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeOperation } from "@/lib/agents";
import { DEMO_OPERATION_INPUT } from "@/lib/mockBankData";
import { validateUploadedImages } from "@/lib/validation";

const ONE_PIXEL_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=";

describe("focused security hardening", () => {
  beforeEach(() => {
    vi.stubEnv("CEREBRAS_API_KEY", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("rejects fake image data URLs that do not contain image bytes", () => {
    expect(validateUploadedImages([{ name: "fake.png", dataUrl: "data:image/png;base64,aGVsbG8=" }])).toBe(
      "each image data URL must contain valid image bytes"
    );
  });

  it("accepts data URLs with valid image magic bytes", () => {
    expect(validateUploadedImages([{ name: "pixel.png", dataUrl: ONE_PIXEL_PNG }])).toBeNull();
  });

  it("rejects traversal-like sample asset paths", () => {
    const paths = ["/sample-documents/../.env", "/sample-documents/%2e%2e/.env", "C:\\Windows\\system32\\drivers\\etc\\hosts"];

    for (const assetPath of paths) {
      expect(validateUploadedImages([{ name: "bad.png", assetPath }])).toBe("each image asset path must be a sample document image");
    }
  });

  it("does not include uploaded image data or API secrets in the audit response", async () => {
    const secret = "test-cerebras-secret-value";

    vi.stubEnv("CEREBRAS_API_KEY", secret);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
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
      }))
    );

    const response = await analyzeOperation({
      ...DEMO_OPERATION_INPUT,
      images: [
        {
          name: "pixel.png",
          dataUrl: ONE_PIXEL_PNG
        }
      ]
    });
    const auditJson = JSON.stringify(response.audit);

    expect(auditJson).not.toContain(secret);
    expect(auditJson).not.toContain("CEREBRAS_API_KEY");
    expect(auditJson).not.toContain("data:image/");
    expect(response.audit.input_snapshot.image_count).toBe(1);
    expect(response.audit.input_snapshot).not.toHaveProperty("images");
  });
});
