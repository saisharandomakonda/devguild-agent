import type {
  AgentRunResult,
  AuditLogEntry,
  DiscordThread,
  ExplanationResult,
  GitHubIssue,
  GitHubPullRequest,
  IssueDraft,
  RepositoryRef,
  ReviewResult
} from "./types.js";

export interface DiscordAdapter {
  fetchThread(threadId: string): Promise<DiscordThread>;
  postMessage(threadId: string, content: string): Promise<void>;
}

export interface GitHubAdapter {
  createIssue(input: {
    repo: RepositoryRef;
    title: string;
    body: string;
    labels: string[];
  }): Promise<GitHubIssue>;

  getPullRequest(input: {
    repo: RepositoryRef;
    pullNumber: number;
  }): Promise<GitHubPullRequest>;

  getPullRequestDiff(input: {
    repo: RepositoryRef;
    pullNumber: number;
  }): Promise<string>;

  createBranch(input: {
    repo: RepositoryRef;
    branch: string;
    fromBranch: string;
  }): Promise<void>;

  commitChanges(input: {
    repo: RepositoryRef;
    branch: string;
    message: string;
    diff: string;
  }): Promise<void>;

  openPullRequest(input: {
    repo: RepositoryRef;
    title: string;
    body: string;
    headBranch: string;
    baseBranch: string;
  }): Promise<GitHubPullRequest>;
}

export interface LlmAdapter {
  draftIssue(thread: DiscordThread): Promise<IssueDraft>;
  explainThread(thread: DiscordThread): Promise<ExplanationResult>;
  reviewDiff(input: {
    repo: RepositoryRef;
    pullRequest: GitHubPullRequest;
    diff: string;
  }): Promise<ReviewResult>;
}

export interface AgentRunner {
  runFix(input: {
    taskId: string;
    repo: RepositoryRef;
    thread: DiscordThread;
  }): Promise<AgentRunResult>;
}

export interface AuditStore {
  append(entry: AuditLogEntry): Promise<void>;
  list(): Promise<AuditLogEntry[]>;
  clear(): Promise<void>;
}
