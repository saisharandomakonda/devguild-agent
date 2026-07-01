import type { AgentRunner, AuditStore, GitHubAdapter } from "../domain/ports.js";
import type { DiscordThread, FixResult, RepositoryRef } from "../domain/types.js";
import { newId } from "../domain/ids.js";
import { createApprovalRequest, markCompleted } from "./approval.js";
import { recordAudit } from "./audit.js";

export interface CreateFixInput {
  thread: DiscordThread;
  repo: RepositoryRef;
  requestedBy: string;
  approvedBy?: string;
  github: GitHubAdapter;
  agent: AgentRunner;
  auditStore: AuditStore;
}

export async function createFixFromThread(input: CreateFixInput): Promise<FixResult> {
  const taskId = newId("task");
  const agentResult = await input.agent.runFix({
    taskId,
    repo: input.repo,
    thread: input.thread
  });

  const branch = `devguild/${taskId.slice(0, 12)}`;
  const baseBranch = input.repo.defaultBranch ?? "main";
  const approval = createApprovalRequest({
    taskId,
    action: "open_pull_request",
    requestedBy: input.requestedBy,
    approvedBy: input.approvedBy,
    preview: [
      agentResult.summary,
      "",
      `Changed files: ${agentResult.changedFiles.join(", ") || "none"}`,
      "",
      agentResult.diff.slice(0, 1200)
    ].join("\n")
  });

  const baseResult: FixResult = {
    taskId,
    summary: agentResult.summary,
    changedFiles: agentResult.changedFiles,
    diff: agentResult.diff,
    testsRun: agentResult.testsRun,
    testOutput: agentResult.testOutput,
    riskNotes: agentResult.riskNotes,
    approval
  };

  if (approval.status !== "approved") {
    return baseResult;
  }

  await input.github.createBranch({
    repo: input.repo,
    branch,
    fromBranch: baseBranch
  });
  await recordAudit(input.auditStore, {
    action: "github.create_branch",
    actor: approval.approvedBy ?? input.requestedBy,
    target: `${input.repo.owner}/${input.repo.repo}:${branch}`,
    status: "success",
    metadata: { threadId: input.thread.id, approvalId: approval.id }
  });

  await input.github.commitChanges({
    repo: input.repo,
    branch,
    message: agentResult.summary,
    diff: agentResult.diff
  });
  await recordAudit(input.auditStore, {
    action: "github.commit_changes",
    actor: approval.approvedBy ?? input.requestedBy,
    target: `${input.repo.owner}/${input.repo.repo}:${branch}`,
    status: "success",
    metadata: {
      changedFiles: agentResult.changedFiles,
      testsRun: agentResult.testsRun
    }
  });

  const pullRequest = await input.github.openPullRequest({
    repo: input.repo,
    title: agentResult.summary,
    body: [
      "## Summary",
      agentResult.summary,
      "",
      "## Tests",
      agentResult.testOutput || "_No test output captured._",
      "",
      "## Approval",
      `Approved by ${approval.approvedBy ?? input.requestedBy} from Discord thread ${input.thread.id}.`
    ].join("\n"),
    headBranch: branch,
    baseBranch
  });
  await recordAudit(input.auditStore, {
    action: "github.open_pull_request",
    actor: approval.approvedBy ?? input.requestedBy,
    target: `${input.repo.owner}/${input.repo.repo}#${pullRequest.number}`,
    status: "success",
    metadata: {
      pullRequestUrl: pullRequest.url,
      threadId: input.thread.id,
      approvalId: approval.id
    }
  });

  return {
    ...baseResult,
    approval: markCompleted(approval),
    pullRequest
  };
}
