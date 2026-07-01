import type { LlmAdapter } from "../../domain/ports.js";
import type { DiscordThread, ExplanationResult, IssueDraft, ReviewResult } from "../../domain/types.js";
import { deriveIssueTitle, extractLogLines, extractReproductionSteps, formatIssueBody, threadText } from "../../workflows/thread-analysis.js";

export class MockLlmAdapter implements LlmAdapter {
  async draftIssue(thread: DiscordThread): Promise<IssueDraft> {
    const text = threadText(thread);
    const logs = extractLogLines(thread.messages);
    const title = deriveIssueTitle(thread);
    const problemSummary = /project\.owner|owner is missing|undefined/i.test(text)
      ? "The dashboard can crash during project creation when imported templates do not include an owner object."
      : "The Discord thread describes a reproducible product bug that should be tracked in GitHub.";

    const draftWithoutBody: Omit<IssueDraft, "body"> = {
      title,
      problemSummary,
      reproductionSteps: extractReproductionSteps(thread.messages),
      expectedBehavior: "The action should complete without crashing and should show a useful validation state when required data is missing.",
      actualBehavior: logs.length > 0
        ? "The app throws an error and interrupts the user workflow."
        : "The actual behavior differs from the expected workflow described in Discord.",
      logs,
      labels: ["bug", "from-discord"]
    };

    const draft: IssueDraft = {
      ...draftWithoutBody,
      body: ""
    };

    draft.body = formatIssueBody(draft, thread);
    return draft;
  }

  async explainThread(thread: DiscordThread): Promise<ExplanationResult> {
    const text = threadText(thread);
    const hasUndefinedOwner = /project\.owner|owner is missing|undefined/i.test(text);

    return {
      summary: hasUndefinedOwner
        ? "The thread points to a null or undefined owner object during project creation."
        : "The thread contains enough context to start debugging, but the exact failing input should be confirmed.",
      likelyCause: hasUndefinedOwner
        ? "Imported templates can bypass the path that normally attaches project.owner, so createProject reads owner.id before owner exists."
        : "The failure is likely caused by an unhandled edge case in the code path referenced by the logs.",
      debuggingSteps: [
        "Reproduce the flow from the Discord thread using the same input data.",
        "Add a regression test around the failing path before changing behavior.",
        "Guard the missing field and return a clear validation error instead of throwing."
      ],
      confidence: hasUndefinedOwner ? "high" : "medium"
    };
  }

  async reviewDiff(input: Parameters<LlmAdapter["reviewDiff"]>[0]): Promise<ReviewResult> {
    const findings: ReviewResult["findings"] = [];

    if (/owner\.id|project\.owner/.test(input.diff) && !/expect|test\(/i.test(input.diff)) {
      findings.push({
        severity: "medium",
        category: "missing_test",
        message: "The diff changes owner handling but does not include visible regression coverage.",
        file: "tests/createProject.test.ts"
      });
    }

    if (/throw new Error|console\.log/.test(input.diff)) {
      findings.push({
        severity: "low",
        category: "risk",
        message: "The diff includes behavior that may leak implementation details or noisy logs."
      });
    }

    if (findings.length === 0) {
      findings.push({
        severity: "low",
        category: "suggestion",
        message: "No obvious correctness issue was detected in the sampled diff; verify behavior with the configured test command."
      });
    }

    return {
      summary: `Reviewed PR #${input.pullRequest.number} for ${input.repo.owner}/${input.repo.repo}.`,
      findings,
      suggestedChanges: [
        "Keep the fix narrow and validate the failing Discord scenario.",
        "Add or confirm regression coverage for the reported crash path."
      ]
    };
  }
}
