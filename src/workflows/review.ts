import type { GitHubAdapter, LlmAdapter } from "../domain/ports.js";
import type { RepositoryRef, ReviewResult } from "../domain/types.js";

export async function reviewPullRequest(input: {
  repo: RepositoryRef;
  pullNumber: number;
  github: GitHubAdapter;
  llm: LlmAdapter;
}): Promise<ReviewResult> {
  const pullRequest = await input.github.getPullRequest({
    repo: input.repo,
    pullNumber: input.pullNumber
  });
  const diff = await input.github.getPullRequestDiff({
    repo: input.repo,
    pullNumber: input.pullNumber
  });

  return input.llm.reviewDiff({
    repo: input.repo,
    pullRequest,
    diff
  });
}
