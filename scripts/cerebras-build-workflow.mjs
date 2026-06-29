import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { relative, resolve } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export const BUILD_AGENT_ROLES = ["planner", "test-writer", "implementer", "debugger", "reviewer"];

const ROLE_PROMPTS = {
  general: [
    "You are a focused build subagent helping implement TellerProof Express.",
    "Use the repository specification as source of truth.",
    "Prefer small, typed, buildable Next.js App Router code.",
    "Return concise Markdown with concrete file/function guidance and code snippets only when useful."
  ],
  planner: [
    "You are the Gemma build planner for TellerProof Express.",
    "Produce a concise implementation plan with affected files, sequencing, risk areas, and verification commands.",
    "Do not write full code patches unless a tiny snippet clarifies the plan."
  ],
  "test-writer": [
    "You are the Gemma test-design subagent for TellerProof Express.",
    "Propose failing Vitest or Playwright tests before implementation.",
    "Name the exact files, assertions, expected red failure, and verification command."
  ],
  implementer: [
    "You are the Gemma implementer subagent for TellerProof Express.",
    "Draft small, typed patches that follow the existing code style.",
    "Prefer unified diff blocks with exact file paths.",
    "If a unified diff is too large, provide exact search/replace blocks and explain the smallest safe edit."
  ],
  debugger: [
    "You are the Gemma debugging subagent for TellerProof Express.",
    "Find the root cause from the supplied error output before suggesting fixes.",
    "Return the smallest likely patch and the command that should prove it works."
  ],
  reviewer: [
    "You are the Gemma release-review subagent for TellerProof Express.",
    "Lead with concrete release blockers, missing tests, regressions, or security issues.",
    "If there are no blockers, say Decision: PROCEED."
  ]
};

const COMMON_RULES = [
  "Never expose secrets. Never suggest client-side use of CEREBRAS_API_KEY.",
  "Use gemma-4-31b high reasoning assumptions for build guidance.",
  "Keep deterministic guardrails and tests intact unless the task explicitly asks to change them.",
  "Use only allowed teller decision labels when discussing app behavior: PROCEED, PROCEED_WITH_NOTE, NEEDS_CORRECTION, SUPERVISOR_REQUIRED, ESCALATE_OR_STOP."
];

export function normalizeRole(role) {
  if (!role) {
    return "general";
  }

  const normalized = role.trim();
  if (normalized === "general" || BUILD_AGENT_ROLES.includes(normalized)) {
    return normalized;
  }

  throw new Error(`Unknown Cerebras build role "${role}". Use one of: ${BUILD_AGENT_ROLES.join(", ")}`);
}

export function createBuildAgentSystem(role = "general") {
  const normalizedRole = normalizeRole(role);
  return [...(ROLE_PROMPTS[normalizedRole] ?? ROLE_PROMPTS.general), ...COMMON_RULES].join("\n");
}

export function createBuildAgentPrompt({ prompt, context = {} }) {
  const sections = [`## Task\n${prompt.trim()}`];

  if (context.extra) {
    sections.push(`## Additional Context\n${context.extra.trim()}`);
  }

  if (context.files?.length) {
    const fileSections = context.files
      .map((file) => [`### ${file.path}`, "```", file.content.trimEnd(), "```"].join("\n"))
      .join("\n\n");
    sections.push(`## Relevant Files\n${fileSections}`);
  }

  if (context.diff) {
    sections.push(`## Current Git Diff\n\`\`\`diff\n${context.diff.trimEnd()}\n\`\`\``);
  }

  if (context.testOutput) {
    sections.push(`## Test Or Debug Output\n\`\`\`\n${context.testOutput.trimEnd()}\n\`\`\``);
  }

  sections.push(
    [
      "## Response Contract",
      "- Be specific about files and functions.",
      "- State assumptions and blockers.",
      "- For implementer role, prefer unified diff blocks.",
      "- Do not claim local commands passed; Codex will verify locally."
    ].join("\n")
  );

  return sections.join("\n\n");
}

export function readArg(argv, name) {
  const index = argv.indexOf(name);
  if (index === -1) {
    return null;
  }
  return argv[index + 1] ?? null;
}

export function hasFlag(argv, name) {
  return argv.includes(name);
}

export function splitList(value) {
  return value
    ? value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
}

export async function loadWorkflowContext(projectDir, argv) {
  const files = await readContextFiles(projectDir, splitList(readArg(argv, "--files")));
  const diff = hasFlag(argv, "--diff") ? await readGitDiff(projectDir, files.map((file) => file.path)) : "";
  const testOutput = await readOptionalWorkspaceFile(projectDir, readArg(argv, "--test-output"));
  const contextFile = await readOptionalWorkspaceFile(projectDir, readArg(argv, "--context-file"));
  const inlineContext = readArg(argv, "--context") ?? "";
  const extra = [inlineContext, contextFile].filter(Boolean).join("\n\n");

  return {
    files,
    diff,
    testOutput,
    extra
  };
}

async function readContextFiles(projectDir, filePaths) {
  const files = [];

  for (const filePath of filePaths) {
    const absolutePath = safeWorkspacePath(projectDir, filePath);
    const content = await readFile(absolutePath, "utf8");
    files.push({
      path: relative(projectDir, absolutePath),
      content
    });
  }

  return files;
}

async function readOptionalWorkspaceFile(projectDir, filePath) {
  if (!filePath) {
    return "";
  }

  return readFile(safeWorkspacePath(projectDir, filePath), "utf8");
}

async function readGitDiff(projectDir, filePaths) {
  const args = ["diff", "--", ...(filePaths.length ? filePaths : ["."])];

  try {
    const { stdout } = await execFileAsync("git", args, {
      cwd: projectDir,
      maxBuffer: 1024 * 1024
    });
    return stdout;
  } catch (error) {
    return `Unable to read git diff: ${error instanceof Error ? error.message : "unknown error"}`;
  }
}

function safeWorkspacePath(projectDir, filePath) {
  const absolutePath = resolve(projectDir, filePath);
  const relativePath = relative(projectDir, absolutePath);

  if (relativePath.startsWith("..") || relativePath === "") {
    throw new Error(`Context path must stay inside the project: ${filePath}`);
  }

  return absolutePath;
}
