import { describe, expect, it } from "vitest";
import { createDemoServices } from "../src/demo/services.js";
import { runDemoScenario } from "../src/demo/run.js";
import { sampleRepo, sampleThread } from "../src/demo/sample-data.js";
import { createIssueFromThread } from "../src/workflows/issue.js";
import { explainThread } from "../src/workflows/explain.js";
import { createFixFromThread } from "../src/workflows/fix.js";
import { reviewPullRequest } from "../src/workflows/review.js";

describe("DevGuild Agent MVP workflows", () => {
  it("/issue extracts structured issue fields from a messy Discord thread", async () => {
    const services = createDemoServices();

    const result = await createIssueFromThread({
      thread: sampleThread,
      repo: sampleRepo,
      requestedBy: "Maintainer",
      approvedBy: "Maintainer",
      github: services.github,
      llm: services.llm,
      auditStore: services.auditStore
    });

    expect(result.draft.title).toContain("dashboard crash");
    expect(result.draft.problemSummary).toContain("owner");
    expect(result.draft.reproductionSteps.join(" ")).toContain("Create Project");
    expect(result.draft.logs.join(" ")).toContain("TypeError");
    expect(result.issue?.url).toBe("https://github.com/example/dashboard/issues/1");
  });

  it("/explain returns a useful debugging explanation", async () => {
    const services = createDemoServices();

    const result = await explainThread({
      thread: sampleThread,
      llm: services.llm
    });

    expect(result.summary).toContain("owner");
    expect(result.likelyCause).toContain("createProject");
    expect(result.debuggingSteps.length).toBeGreaterThanOrEqual(3);
    expect(result.confidence).toBe("high");
  });

  it("/fix does not open a PR before approval", async () => {
    const services = createDemoServices();

    const result = await createFixFromThread({
      thread: sampleThread,
      repo: sampleRepo,
      requestedBy: "Maintainer",
      github: services.github,
      agent: services.agent,
      auditStore: services.auditStore
    });

    expect(result.approval.status).toBe("pending");
    expect(result.pullRequest).toBeUndefined();
    expect(services.github.pullRequests).toHaveLength(0);
  });

  it("/fix opens a mock PR after approval", async () => {
    const services = createDemoServices();

    const result = await createFixFromThread({
      thread: sampleThread,
      repo: sampleRepo,
      requestedBy: "Maintainer",
      approvedBy: "Maintainer",
      github: services.github,
      agent: services.agent,
      auditStore: services.auditStore
    });

    expect(result.approval.status).toBe("completed");
    expect(result.pullRequest?.url).toBe("https://github.com/example/dashboard/pull/1");
    expect(result.changedFiles).toContain("src/projects/createProject.ts");
    expect(result.testOutput).toContain("passed");
  });

  it("/review identifies at least one risk or test concern from a sample diff", async () => {
    const services = createDemoServices();

    const result = await reviewPullRequest({
      repo: sampleRepo,
      pullNumber: 1,
      github: services.github,
      llm: services.llm
    });

    expect(result.findings.length).toBeGreaterThanOrEqual(1);
    expect(result.findings.some((finding) => finding.category === "missing_test" || finding.category === "risk")).toBe(true);
  });

  it("writes audit logs for GitHub write actions", async () => {
    const services = createDemoServices();

    await createFixFromThread({
      thread: sampleThread,
      repo: sampleRepo,
      requestedBy: "Maintainer",
      approvedBy: "Maintainer",
      github: services.github,
      agent: services.agent,
      auditStore: services.auditStore
    });

    const auditLogs = await services.auditStore.list();
    expect(auditLogs.map((entry) => entry.action)).toEqual([
      "github.create_branch",
      "github.commit_changes",
      "github.open_pull_request"
    ]);
    expect(auditLogs.every((entry) => entry.status === "success")).toBe(true);
  });

  it("demo commands run without external credentials", async () => {
    await expect(runDemoScenario("issue")).resolves.toContain("Issue not created until approval");
    await expect(runDemoScenario("explain")).resolves.toContain("Likely cause");
    await expect(runDemoScenario("fix", { approve: true })).resolves.toContain("Opened PR");
    await expect(runDemoScenario("review")).resolves.toContain("Findings");
  });
});
