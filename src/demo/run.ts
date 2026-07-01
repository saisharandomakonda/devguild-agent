import { createDemoServices } from "./services.js";
import { sampleRepo, sampleThread } from "./sample-data.js";
import { createIssueFromThread } from "../workflows/issue.js";
import { explainThread } from "../workflows/explain.js";
import { createFixFromThread } from "../workflows/fix.js";
import { reviewPullRequest } from "../workflows/review.js";
import { fileURLToPath } from "node:url";

export type DemoScenario = "issue" | "explain" | "fix" | "review";

export interface DemoOptions {
  approve?: boolean;
}

export async function runDemoScenario(scenario: DemoScenario, options: DemoOptions = {}): Promise<string> {
  const services = createDemoServices();
  const approvedBy = options.approve ? "Maintainer" : undefined;

  if (scenario === "issue") {
    const result = await createIssueFromThread({
      thread: sampleThread,
      repo: sampleRepo,
      requestedBy: "Maintainer",
      approvedBy,
      github: services.github,
      llm: services.llm,
      auditStore: services.auditStore
    });

    return [
      "DevGuild Agent demo: /issue",
      `Draft title: ${result.draft.title}`,
      `Problem: ${result.draft.problemSummary}`,
      `Approval status: ${result.approval.status}`,
      result.issue ? `Created issue: ${result.issue.url}` : "Issue not created until approval is provided."
    ].join("\n");
  }

  if (scenario === "explain") {
    const result = await explainThread({
      thread: sampleThread,
      llm: services.llm
    });

    return [
      "DevGuild Agent demo: /explain",
      `Summary: ${result.summary}`,
      `Likely cause: ${result.likelyCause}`,
      "Debugging steps:",
      ...result.debuggingSteps.map((step) => `- ${step}`)
    ].join("\n");
  }

  if (scenario === "fix") {
    const result = await createFixFromThread({
      thread: sampleThread,
      repo: sampleRepo,
      requestedBy: "Maintainer",
      approvedBy,
      github: services.github,
      agent: services.agent,
      auditStore: services.auditStore
    });

    return [
      "DevGuild Agent demo: /fix",
      `Summary: ${result.summary}`,
      `Changed files: ${result.changedFiles.join(", ")}`,
      `Tests: ${result.testOutput}`,
      `Approval status: ${result.approval.status}`,
      result.pullRequest ? `Opened PR: ${result.pullRequest.url}` : "PR not opened until approval is provided."
    ].join("\n");
  }

  const result = await reviewPullRequest({
    repo: sampleRepo,
    pullNumber: 1,
    github: services.github,
    llm: services.llm
  });

  return [
    "DevGuild Agent demo: /review",
    result.summary,
    "Findings:",
    ...result.findings.map((finding) => `- [${finding.severity}] ${finding.category}: ${finding.message}`)
  ].join("\n");
}

async function main() {
  const scenario = process.argv[2] as DemoScenario | undefined;
  const approve = process.argv.includes("--approve");

  if (!scenario || !["issue", "explain", "fix", "review"].includes(scenario)) {
    throw new Error("Usage: npm run demo:issue | demo:explain | demo:fix | demo:review");
  }

  const output = await runDemoScenario(scenario, { approve });
  console.log(output);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
