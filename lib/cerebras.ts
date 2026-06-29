import { readFile } from "node:fs/promises";
import path from "node:path";
import type { UploadedImage } from "@/lib/types";

export const CEREBRAS_MODEL = "gemma-4-31b";
export const CEREBRAS_REASONING_EFFORT = "high";
export const CEREBRAS_BASE_URL =
  process.env.CEREBRAS_BASE_URL?.replace(/\/$/, "") ?? "https://api.cerebras.ai/v1";

interface CerebrasJsonInput<TMock> {
  system: string;
  user: string;
  schemaName: string;
  images?: UploadedImage[];
  mockData: TMock;
  forceMock?: boolean;
}

export interface CerebrasJsonResult<TData> {
  mode: "cerebras" | "mock";
  data: TData;
  latency_ms: number;
  raw?: unknown;
  error?: string;
}

interface CreateBodyInput {
  system: string;
  user: string;
  schemaName: string;
  images?: UploadedImage[];
}

export function createCerebrasRequestBody(input: CreateBodyInput) {
  const imageContent = (input.images ?? [])
    .filter((image): image is UploadedImage & { dataUrl: string } => Boolean(image.dataUrl))
    .map((image) => ({
      type: "image_url",
      image_url: {
        url: image.dataUrl
      }
    }));
  const content =
    imageContent.length > 0
      ? [
          {
            type: "text",
            text: jsonOnlyUserPrompt(input.user, input.schemaName)
          },
          ...imageContent
        ]
      : jsonOnlyUserPrompt(input.user, input.schemaName);

  return {
    model: CEREBRAS_MODEL,
    reasoning_effort: CEREBRAS_REASONING_EFFORT,
    temperature: 0.1,
    response_format: {
      type: "json_object"
    },
    messages: [
      {
        role: "system",
        content: `${input.system}\nReturn JSON only. Do not wrap the JSON in Markdown.`
      },
      {
        role: "user",
        content
      }
    ]
  };
}

export async function callCerebrasJson<TData>(input: CerebrasJsonInput<TData>): Promise<CerebrasJsonResult<TData>> {
  const started = performance.now();
  const apiKey = process.env.CEREBRAS_API_KEY;

  if (input.forceMock || process.env.TELLERPROOF_AI_MODE === "mock") {
    return {
      mode: "mock",
      data: input.mockData,
      latency_ms: elapsed(started),
      error: input.forceMock ? "Request forced mock AI mode" : "TELLERPROOF_AI_MODE is mock"
    };
  }

  if (!apiKey) {
    return {
      mode: "mock",
      data: input.mockData,
      latency_ms: elapsed(started),
      error: "CEREBRAS_API_KEY is not set"
    };
  }

  try {
    const images = await resolveImages(input.images);
    const response = await fetch(`${CEREBRAS_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(createCerebrasRequestBody({ ...input, images }))
    });

    if (!response.ok) {
      const message = await response.text();
      return {
        mode: "mock",
        data: input.mockData,
        latency_ms: elapsed(started),
        error: `Cerebras request failed: ${response.status} ${message.slice(0, 240)}`
      };
    }

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = json.choices?.[0]?.message?.content;
    const parsed = safeJsonParse<unknown>(content);
    const isObject = isPlainObject(parsed);

    return {
      mode: isObject ? "cerebras" : "mock",
      data: isObject ? (parsed as TData) : input.mockData,
      latency_ms: elapsed(started),
      raw: json,
      error: isObject ? undefined : "Cerebras response was not valid object JSON"
    };
  } catch (error) {
    return {
      mode: "mock",
      data: input.mockData,
      latency_ms: elapsed(started),
      error: error instanceof Error ? error.message : "Unknown Cerebras request error"
    };
  }
}

async function resolveImages(images: UploadedImage[] | undefined): Promise<UploadedImage[] | undefined> {
  if (!images?.length) {
    return images;
  }

  const resolved = await Promise.all(
    images.map(async (image) => ({
      ...image,
      dataUrl: image.dataUrl ?? (await readPublicAssetAsDataUrl(image.assetPath))
    }))
  );

  return resolved.filter((image) => Boolean(image.dataUrl));
}

async function readPublicAssetAsDataUrl(assetPath: string | undefined): Promise<string | undefined> {
  if (!assetPath) {
    return undefined;
  }

  const publicDir = path.resolve(process.cwd(), "public");
  const normalizedPath = assetPath.startsWith("/") ? assetPath.slice(1) : assetPath;
  const filePath = path.resolve(publicDir, normalizedPath);

  if (!filePath.startsWith(`${publicDir}${path.sep}`)) {
    return undefined;
  }

  try {
    const bytes = await readFile(filePath);
    return `data:${mimeTypeForPath(filePath)};base64,${Buffer.from(bytes).toString("base64")}`;
  } catch {
    return undefined;
  }
}

function mimeTypeForPath(filePath: string): string {
  switch (path.extname(filePath).toLowerCase()) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    default:
      return "image/png";
  }
}

export function mergeAiData<T extends object>(fallback: T, aiData: unknown): T {
  if (!isPlainObject(aiData)) {
    return fallback;
  }

  const merged = { ...fallback } as Record<string, unknown>;

  for (const [key, value] of Object.entries(aiData)) {
    const fallbackValue = (fallback as Record<string, unknown>)[key];

    if (Array.isArray(fallbackValue) && !Array.isArray(value)) {
      continue;
    }
    if (isPlainObject(fallbackValue) && !isPlainObject(value)) {
      continue;
    }

    merged[key] = value;
  }

  return merged as T;
}

function jsonOnlyUserPrompt(user: string, schemaName: string): string {
  return `${user}\n\nReturn a single JSON object for schema "${schemaName}". Use only the requested fields.`;
}

function safeJsonParse<T>(value: string | undefined): T | null {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    const start = value.indexOf("{");
    const end = value.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(value.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function elapsed(started: number): number {
  return Math.round(performance.now() - started);
}
