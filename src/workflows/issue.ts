import type { AuditStore, GitHubAdapter, LlmAdapter } from "../domain/ports.js";
import type { ApprovalRequest, DiscordThread, GitHubIssue, IssueDraft, RepositoryRef } from "../domain/types.js";
import { newId } from "../domain/ids.js";
import { createApprovalRequest, markCompleted } from "./approval.js";
import { recordAudit } from "./audit.js";

export interface CreateIssueInput {
  thread: DiscordThread;
  repo: RepositoryRef;
  requestedBy: string;
  approvedBy?: string;
  github: GitHubAdapter;
  llm: LlmAdapter;
  auditStore: AuditStore;
}

export interface CreateIssueResult {
  taskId: string;
  draft: IssueDraft;
  approval: ApprovalRequest;
  issue?: GitHubIssue;
}

export async function createIssueFromThread(input: CreateIssueInput): Promise<CreateIssueResult> {
  const taskId = newId("task");
  const draft = await input.llm.draftIssue(input.thread);
  const approval = createApprovalRequest({
    taskId,
    action: "create_issue",
    requestedBy: input.requestedBy,
    approvedBy: input.approvedBy,
    preview: `${draft.title}\n\n${draft.problemSummary}`
  });

  if (approval.status !== "approved") {
    return { taskId, draft, approval };
  }

  const issue = await input.github.createIssue({
    repo: input.repo,
    title: draft.title,
    body: draft.body,
    labels: draft.labels
  });

  await recordAudit(input.auditStore, {
    action: "github.create_issue",
    actor: approval.approvedBy ?? input.requestedBy,
    target: `${input.repo.owner}/${input.repo.repo}#${issue.number}`,
    status: "success",
    metadata: {
      threadId: input.thread.id,
      approvalId: approval.id,
      issueUrl: issue.url
    }
  });

  return {
    taskId,
    draft,
    approval: markCompleted(approval),
    issue
  };
}
