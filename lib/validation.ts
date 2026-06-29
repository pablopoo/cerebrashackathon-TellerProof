import type { UploadedImage } from "@/lib/types";

export const ANALYZE_OPERATION_LIMITS = {
  maxImages: 5,
  maxDocumentTextLength: 50000,
  maxImageBytes: 5 * 1024 * 1024,
  maxOptionalTextLength: 1000
};

const IMAGE_DATA_URL_PATTERN = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([a-z0-9+/=\s]+)$/i;
const SAMPLE_ASSET_PATH_PATTERN = /^\/sample-documents\/[a-z0-9][a-z0-9-]*\.(?:png|jpg|jpeg|webp|gif)$/i;

export function validateDocumentText(documentText: unknown): string | null {
  if (typeof documentText === "undefined" || documentText === null) {
    return null;
  }
  if (typeof documentText !== "string") {
    return "document_text must be a string";
  }
  if (documentText.length > ANALYZE_OPERATION_LIMITS.maxDocumentTextLength) {
    return `document_text must be ${ANALYZE_OPERATION_LIMITS.maxDocumentTextLength} characters or fewer`;
  }

  return null;
}

export function validateOptionalTextField(field: string, value: unknown): string | null {
  if (typeof value === "undefined" || value === null) {
    return null;
  }
  if (typeof value !== "string") {
    return `${field} must be a string`;
  }
  if (value.length > ANALYZE_OPERATION_LIMITS.maxOptionalTextLength) {
    return `${field} must be ${ANALYZE_OPERATION_LIMITS.maxOptionalTextLength} characters or fewer`;
  }

  return null;
}

export function validateUploadedImages(images: unknown): string | null {
  if (typeof images === "undefined" || images === null) {
    return null;
  }
  if (!Array.isArray(images)) {
    return "images must be an array";
  }
  if (images.length > ANALYZE_OPERATION_LIMITS.maxImages) {
    return `images must contain ${ANALYZE_OPERATION_LIMITS.maxImages} files or fewer`;
  }

  for (const image of images) {
    if (!isUploadedImageLike(image)) {
      return "each image must include a name and image data URL or sample asset path";
    }
    if (image.dataUrl) {
      if (!IMAGE_DATA_URL_PATTERN.test(image.dataUrl)) {
        return "each image must be a base64 image data URL";
      }
      if (!hasValidImageSignature(image.dataUrl)) {
        return "each image data URL must contain valid image bytes";
      }
      if (estimateBase64Bytes(image.dataUrl) > ANALYZE_OPERATION_LIMITS.maxImageBytes) {
        return `each image must be ${ANALYZE_OPERATION_LIMITS.maxImageBytes} bytes or smaller`;
      }
    }
    if (image.assetPath && !SAMPLE_ASSET_PATH_PATTERN.test(image.assetPath)) {
      return "each image asset path must be a sample document image";
    }
  }

  return null;
}

function isUploadedImageLike(value: unknown): value is UploadedImage {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<UploadedImage>;
  return typeof candidate.name === "string" && (typeof candidate.dataUrl === "string" || typeof candidate.assetPath === "string");
}

function hasValidImageSignature(dataUrl: string): boolean {
  const match = IMAGE_DATA_URL_PATTERN.exec(dataUrl);

  if (!match) {
    return false;
  }

  const mime = match[1].toLowerCase();
  const base64 = match[2].replace(/\s/g, "");

  switch (mime) {
    case "png":
      return base64.startsWith("iVBORw0KGgo");
    case "jpg":
    case "jpeg":
      return base64.startsWith("/9j/");
    case "gif":
      return base64.startsWith("R0lGOD");
    case "webp":
      return base64.startsWith("UklGR");
    default:
      return false;
  }
}

function estimateBase64Bytes(dataUrl: string): number {
  const base64 = dataUrl.split(",", 2)[1]?.replace(/\s/g, "") ?? "";
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}
