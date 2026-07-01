import type { AgentRunner } from "../../domain/ports.js";
import type { AgentRunResult } from "../../domain/types.js";
import { threadText } from "../../workflows/thread-analysis.js";

export class MockAgentRunner implements AgentRunner {
  async runFix(input: Parameters<AgentRunner["runFix"]>[0]): Promise<AgentRunResult> {
    const text = threadText(input.thread);
    const ownerCrash = /project\.owner|owner is missing|create project|undefined/i.test(text);

    if (!ownerCrash) {
      return {
        status: "succeeded",
        summary: "Generated a narrow defensive fix based on the Discord thread.",
        changedFiles: ["src/app.ts", "tests/regression.test.ts"],
        diff: [
          "diff --git a/src/app.ts b/src/app.ts",
          "@@",
          "+// Guard the edge case described in the Discord report.",
          "+export const regressionGuard = true;"
        ].join("\n"),
        testsRun: ["npm test"],
        testOutput: "PASS tests/regression.test.ts",
        riskNotes: ["Mock runner output should be replaced by a sandboxed coding agent before production use."]
      };
    }

    return {
      status: "succeeded",
      summary: "Adds owner validation for imported templates and regression coverage for project creation.",
      changedFiles: ["src/projects/createProject.ts", "tests/createProject.test.ts"],
      diff: [
        "diff --git a/src/projects/createProject.ts b/src/projects/createProject.ts",
        "--- a/src/projects/createProject.ts",
        "+++ b/src/projects/createProject.ts",
        "@@",
        "-  const ownerId = project.owner.id;",
        "+  if (!project.owner) {",
        "+    return { ok: false, error: 'Project owner is required' };",
        "+  }",
        "+  const ownerId = project.owner.id;",
        "diff --git a/tests/createProject.test.ts b/tests/createProject.test.ts",
        "+++ b/tests/createProject.test.ts",
        "@@",
        "+test('returns validation error when imported template has no owner', () => {",
        "+  expect(createProject({ template: 'imported' }).ok).toBe(false);",
        "+});"
      ].join("\n"),
      testsRun: ["npm test"],
      testOutput: "PASS tests/createProject.test.ts\nTests run: npm test. Result: passed.",
      riskNotes: ["Verify the real project schema before applying this patch outside demo mode."]
    };
  }
}
