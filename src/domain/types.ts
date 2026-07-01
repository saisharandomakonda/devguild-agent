export interface RepositoryRef {
  owner: string;
  repo: string;
  defaultBranch?: string;
}

export interface DiscordMessage {
  id: string;
  author: string;
  content: string;
  createdAt: string;
  attachments?: string[];
}

export interface DiscordThread {
  id: string;
  channelId: string;
  guildId?: string;
  title: string;
  repo?: RepositoryRef;
  messages: DiscordMessage[];
}

export type EngineeringTaskKind = "issue" | "explain" | "fix" | "review";

export interface EngineeringTask {
  id: string;
  kind: EngineeringTaskKind;
  threadId: string;
  repo?: RepositoryRef;
  requestedBy: string;
  status: "pending" | "running" | "awaiting_approval" | "completed" | "failed";
  createdAt: string;
  updatedAt: string;
}

export interface IssueDraft {
  title: string;
  problemSummary: string;
  reproductionSteps: string[];
  expectedBehavior: string;
  actualBehavior: string;
  logs: string[];
  body: string;
  labels: string[];
}

export interface ExplanationResult {
  summary: string;
  likelyCause: string;
  debuggingSteps: string[];
  confidence: "low" | "medium" | "high";
}

export interface AgentRunResult {
  status: "succeeded" | "failed";
  summary: string;
  changedFiles: string[];
  diff: string;
  testsRun: string[];
  testOutput: string;
  riskNotes: string[];
}

export interface FixResult {
  taskId: string;
  summary: string;
  changedFiles: string[];
  diff: string;
  testsRun: string[];
  testOutput: string;
  riskNotes: string[];
  approval: ApprovalRequest;
  pullRequest?: GitHubPullRequest;
}

export interface ReviewFinding {
  severity: "low" | "medium" | "high";
  category: "bug" | "risk" | "missing_test" | "suggestion";
  message: string;
  file?: string;
}

export interface ReviewResult {
  summary: string;
  findings: ReviewFinding[];
  suggestedChanges: string[];
}

export type ApprovalStatus = "pending" | "approved" | "rejected" | "completed" | "failed";

export interface ApprovalRequest {
  id: string;
  taskId: string;
  action: "create_issue" | "open_pull_request";
  status: ApprovalStatus;
  requestedBy: string;
  approvedBy?: string;
  createdAt: string;
  resolvedAt?: string;
  preview: string;
}

export interface GitHubIssue {
  number: number;
  title: string;
  body: string;
  url: string;
  labels: string[];
}

export interface GitHubPullRequest {
  number: number;
  title: string;
  body: string;
  url: string;
  headBranch: string;
  baseBranch: string;
}

export interface AuditLogEntry {
  id: string;
  action: "github.create_issue" | "github.create_branch" | "github.commit_changes" | "github.open_pull_request";
  actor: string;
  target: string;
  status: "success" | "failure";
  metadata: Record<string, unknown>;
  createdAt: string;
}
