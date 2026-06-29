import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("Gemma build delegation workflow", () => {
  it("defines specialized Gemma build roles and context sections", async () => {
    const workflow = await import("../scripts/cerebras-build-workflow.mjs");

    expect(workflow.BUILD_AGENT_ROLES).toEqual(["planner", "test-writer", "implementer", "debugger", "reviewer"]);
    expect(workflow.createBuildAgentSystem("implementer")).toContain("unified diff");
    expect(workflow.createBuildAgentSystem("debugger")).toContain("root cause");

    const prompt = workflow.createBuildAgentPrompt({
      prompt: "Add better source labels",
      context: {
        files: [{ path: "components/AgentConsole.tsx", content: "export function AgentConsole() {}" }],
        diff: "diff --git a/components/AgentConsole.tsx b/components/AgentConsole.tsx",
        testOutput: "Expected 8 AI API badges"
      }
    });

    expect(prompt).toContain("## Task");
    expect(prompt).toContain("## Relevant Files");
    expect(prompt).toContain("components/AgentConsole.tsx");
    expect(prompt).toContain("## Current Git Diff");
    expect(prompt).toContain("## Test Or Debug Output");
  });

  it("exposes npm scripts for the role-based Gemma build loop", async () => {
    const packageJson = JSON.parse(await readFile(join(process.cwd(), "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };

    expect(packageJson.scripts["cerebras:plan"]).toContain("--role planner");
    expect(packageJson.scripts["cerebras:test-plan"]).toContain("--role test-writer");
    expect(packageJson.scripts["cerebras:implement"]).toContain("--role implementer");
    expect(packageJson.scripts["cerebras:debug"]).toContain("--role debugger");
    expect(packageJson.scripts["cerebras:review"]).toContain("--role reviewer");
  });
});
