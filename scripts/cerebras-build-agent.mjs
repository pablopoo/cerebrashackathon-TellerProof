#!/usr/bin/env node
import nextEnv from "@next/env";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import {
  createBuildAgentPrompt,
  createBuildAgentSystem,
  loadWorkflowContext,
  normalizeRole,
  readArg
} from "./cerebras-build-workflow.mjs";

const projectDir = process.cwd();
const { loadEnvConfig } = nextEnv;
loadEnvConfig(projectDir);

const MODEL = "gemma-4-31b";
const REASONING_EFFORT = "high";
const BASE_URL = (process.env.CEREBRAS_BASE_URL ?? "https://api.cerebras.ai/v1").replace(/\/$/, "");

const role = normalizeRole(readArg(process.argv, "--role") ?? "general");
const name = readArg(process.argv, "--name") ?? `${role}-subagent`;
const prompt = readArg(process.argv, "--prompt") ?? readArg(process.argv, "--task");
const outPath = readArg(process.argv, "--out");

if (!prompt) {
  console.error(
    [
      "Usage: npm run cerebras:agent -- --name <name> --prompt <prompt> [--out <path>]",
      "Optional: --role planner|test-writer|implementer|debugger|reviewer",
      "Optional context: --files app/page.tsx,lib/agents.ts --diff --test-output tmp/test.log --context-file notes.md"
    ].join("\n")
  );
  process.exit(2);
}

if (!process.env.CEREBRAS_API_KEY) {
  console.error("CEREBRAS_API_KEY is not set. Add it to .env or the shell environment.");
  process.exit(1);
}

const system = createBuildAgentSystem(role);
const context = await loadWorkflowContext(projectDir, process.argv);
const userPrompt = createBuildAgentPrompt({ prompt, context });

const body = {
  model: MODEL,
  reasoning_effort: REASONING_EFFORT,
  temperature: 0.2,
  messages: [
    {
      role: "system",
      content: system
    },
    {
      role: "user",
      content: userPrompt
    }
  ]
};

const started = performance.now();
const response = await fetch(`${BASE_URL}/chat/completions`, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.CEREBRAS_API_KEY}`,
    "Content-Type": "application/json"
  },
  body: JSON.stringify(body)
});

const elapsedMs = Math.round(performance.now() - started);

if (!response.ok) {
  const text = await response.text();
  console.error(`Cerebras build agent failed (${response.status}) after ${elapsedMs}ms.`);
  console.error(text.slice(0, 1000));
  process.exit(1);
}

const payload = await response.json();
const content = payload?.choices?.[0]?.message?.content ?? "";
const output = [
  `# ${name}`,
  "",
  `Role: ${role}`,
  `Model: ${MODEL}`,
  `Reasoning effort: ${REASONING_EFFORT}`,
  `Latency: ${elapsedMs}ms`,
  "",
  content.trim()
].join("\n");

if (outPath) {
  const absoluteOut = resolve(projectDir, outPath);
  await mkdir(dirname(absoluteOut), { recursive: true });
  await writeFile(absoluteOut, output, "utf8");
  console.log(`Wrote ${absoluteOut}`);
} else {
  console.log(output);
}
