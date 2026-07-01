import { Octokit } from "@octokit/rest";
import type { GitHubAdapter } from "../../domain/ports.js";
import type { GitHubIssue, GitHubPullRequest } from "../../domain/types.js";

export class RealGitHubAdapter implements GitHubAdapter {
  private octokit: Octokit;

  constructor(token: string) {
    this.octokit = new Octokit({ auth: token });
  }

  async createIssue(input: Parameters<GitHubAdapter["createIssue"]>[0]): Promise<GitHubIssue> {
    const response = await this.octokit.issues.create({
      owner: input.repo.owner,
      repo: input.repo.repo,
      title: input.title,
      body: input.body,
      labels: input.labels
    });

    return {
      number: response.data.number,
      title: response.data.title,
      body: response.data.body ?? "",
      url: response.data.html_url,
      labels: input.labels
    };
  }

  async getPullRequest(input: Parameters<GitHubAdapter["getPullRequest"]>[0]): Promise<GitHubPullRequest> {
    const response = await this.octokit.pulls.get({
      owner: input.repo.owner,
      repo: input.repo.repo,
      pull_number: input.pullNumber
    });

    return {
      number: response.data.number,
      title: response.data.title,
      body: response.data.body ?? "",
      url: response.data.html_url,
      headBranch: response.data.head.ref,
      baseBranch: response.data.base.ref
    };
  }

  async getPullRequestDiff(input: Parameters<GitHubAdapter["getPullRequestDiff"]>[0]): Promise<string> {
    const response = await this.octokit.request("GET /repos/{owner}/{repo}/pulls/{pull_number}", {
      owner: input.repo.owner,
      repo: input.repo.repo,
      pull_number: input.pullNumber,
      headers: {
        accept: "application/vnd.github.v3.diff"
      }
    });

    return String(response.data);
  }

  async createBranch(input: Parameters<GitHubAdapter["createBranch"]>[0]): Promise<void> {
    const sourceRef = await this.octokit.git.getRef({
      owner: input.repo.owner,
      repo: input.repo.repo,
      ref: `heads/${input.fromBranch}`
    });

    await this.octokit.git.createRef({
      owner: input.repo.owner,
      repo: input.repo.repo,
      ref: `refs/heads/${input.branch}`,
      sha: sourceRef.data.object.sha
    });
  }

  async commitChanges(): Promise<void> {
    throw new Error("RealGitHubAdapter.commitChanges is intentionally not implemented in the MVP. Use the mock adapter or wire a safe patch application flow.");
  }

  async openPullRequest(input: Parameters<GitHubAdapter["openPullRequest"]>[0]): Promise<GitHubPullRequest> {
    const response = await this.octokit.pulls.create({
      owner: input.repo.owner,
      repo: input.repo.repo,
      title: input.title,
      body: input.body,
      head: input.headBranch,
      base: input.baseBranch
    });

    return {
      number: response.data.number,
      title: response.data.title,
      body: response.data.body ?? "",
      url: response.data.html_url,
      headBranch: input.headBranch,
      baseBranch: input.baseBranch
    };
  }
}
