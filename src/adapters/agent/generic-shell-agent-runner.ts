import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { AgentRunner } from "../../domain/ports.js";
import type { AgentRunResult } from "../../domain/types.js";

const execFileAsync = promisify(execFile);

export class GenericShellAgentRunner implements AgentRunner {
  constructor(private readonly command: string, private readonly args: string[] = []) {}

  async runFix(input: Parameters<AgentRunner["runFix"]>[0]): Promise<AgentRunResult> {
    if (process.env.ALLOW_SHELL_AGENT !== "true") {
      return {
        status: "failed",
        summary: "Shell agent runner is disabled by default for safety.",
        changedFiles: [],
        diff: "",
        testsRun: [],
        testOutput: "",
        riskNotes: [
          "Set ALLOW_SHELL_AGENT=true and configure a sandbox before running arbitrary coding tools.",
          `Requested task was ${input.taskId} for ${input.repo.owner}/${input.repo.repo}.`
        ]
      };
    }

    const { stdout, stderr } = await execFileAsync(this.command, this.args, {
      timeout: 120_000,
      maxBuffer: 1024 * 1024
    });

    return {
      status: "succeeded",
      summary: "Shell agent command completed. Parse the generated workspace diff before opening a PR.",
      changedFiles: [],
      diff: stdout,
      testsRun: [this.command, ...this.args],
      testOutput: stderr || stdout,
      riskNotes: ["GenericShellAgentRunner does not apply isolation by itself; run it only inside a sandbox."]
    };
  }
}
