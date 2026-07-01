import type { GitHubAdapter } from "../../domain/ports.js";
import type { GitHubIssue, GitHubPullRequest } from "../../domain/types.js";

export class MockGitHubAdapter implements GitHubAdapter {
  issues: GitHubIssue[] = [];
  pullRequests: GitHubPullRequest[] = [];
  branches: string[] = [];
  commits: Array<{ branch: string; message: string; diff: string }> = [];

  async createIssue(input: Parameters<GitHubAdapter["createIssue"]>[0]): Promise<GitHubIssue> {
    const issue: GitHubIssue = {
      number: this.issues.length + 1,
      title: input.title,
      body: input.body,
      labels: input.labels,
      url: `https://github.com/${input.repo.owner}/${input.repo.repo}/issues/${this.issues.length + 1}`
    };

    this.issues.push(issue);
    return issue;
  }

  async getPullRequest(input: Parameters<GitHubAdapter["getPullRequest"]>[0]): Promise<GitHubPullRequest> {
    return (
      this.pullRequests.find((pullRequest) => pullRequest.number === input.pullNumber) ?? {
        number: input.pullNumber,
        title: "Fix project creation owner crash",
        body: "Mock pull request for local review flows.",
        url: `https://github.com/${input.repo.owner}/${input.repo.repo}/pull/${input.pullNumber}`,
        headBranch: "devguild/fix-project-owner",
        baseBranch: input.repo.defaultBranch ?? "main"
      }
    );
  }

  async getPullRequestDiff(): Promise<string> {
    return [
      "diff --git a/src/projects/createProject.ts b/src/projects/createProject.ts",
      "--- a/src/projects/createProject.ts",
      "+++ b/src/projects/createProject.ts",
      "@@",
      "-  const ownerId = project.owner.id;",
      "+  if (!project.owner) {",
      "+    return { ok: false, error: 'Project owner is required' };",
      "+  }",
      "+  const ownerId = project.owner.id;"
    ].join("\n");
  }

  async createBranch(input: Parameters<GitHubAdapter["createBranch"]>[0]): Promise<void> {
    this.branches.push(`${input.repo.owner}/${input.repo.repo}:${input.branch}`);
  }

  async commitChanges(input: Parameters<GitHubAdapter["commitChanges"]>[0]): Promise<void> {
    this.commits.push({
      branch: input.branch,
      message: input.message,
      diff: input.diff
    });
  }

  async openPullRequest(input: Parameters<GitHubAdapter["openPullRequest"]>[0]): Promise<GitHubPullRequest> {
    const pullRequest: GitHubPullRequest = {
      number: this.pullRequests.length + 1,
      title: input.title,
      body: input.body,
      url: `https://github.com/${input.repo.owner}/${input.repo.repo}/pull/${this.pullRequests.length + 1}`,
      headBranch: input.headBranch,
      baseBranch: input.baseBranch
    };

    this.pullRequests.push(pullRequest);
    return pullRequest;
  }
}
