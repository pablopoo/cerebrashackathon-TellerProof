export const BUILD_AGENT_ROLES: string[];

export interface BuildAgentContext {
  extra?: string;
  files?: Array<{
    path: string;
    content: string;
  }>;
  diff?: string;
  testOutput?: string;
}

export function normalizeRole(role?: string | null): string;
export function createBuildAgentSystem(role?: string): string;
export function createBuildAgentPrompt(input: { prompt: string; context?: BuildAgentContext }): string;
export function readArg(argv: string[], name: string): string | null;
export function hasFlag(argv: string[], name: string): boolean;
export function splitList(value?: string | null): string[];
export function loadWorkflowContext(projectDir: string, argv: string[]): Promise<BuildAgentContext>;
