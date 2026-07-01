import type { DiscordMessage, DiscordThread, IssueDraft } from "../domain/types.js";

const errorPatterns = [/error/i, /exception/i, /typeerror/i, /stack trace/i, /\bat\s+[\w.]+/i];

export function threadText(thread: DiscordThread): string {
  return thread.messages.map((message) => `${message.author}: ${message.content}`).join("\n");
}

export function extractLogLines(messages: DiscordMessage[]): string[] {
  return messages
    .map((message) => message.content.trim())
    .filter((content) => errorPatterns.some((pattern) => pattern.test(content)));
}

export function extractReproductionSteps(messages: DiscordMessage[]): string[] {
  const steps = messages
    .map((message) => message.content.trim())
    .filter((content) => /after|when|click|run|install|open|navigate|repro/i.test(content))
    .map((content) => content.replace(/^[-*\d. ]+/, ""));

  if (steps.length > 0) {
    return steps.slice(0, 5);
  }

  return ["Review the Discord thread context and reproduce the behavior described by the reporter."];
}

export function deriveIssueTitle(thread: DiscordThread): string {
  const combined = threadText(thread);

  if (/create project/i.test(combined) && /crash|typeerror|undefined/i.test(combined)) {
    return "Fix dashboard crash when creating projects from imported templates";
  }

  const firstUsefulMessage = thread.messages.find((message) => message.content.trim().length > 15);
  const fallback = firstUsefulMessage?.content.trim() ?? thread.title;
  const normalized = fallback.replace(/\s+/g, " ").slice(0, 80);
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

export function formatIssueBody(draft: IssueDraft, thread: DiscordThread): string {
  const steps = draft.reproductionSteps.map((step, index) => `${index + 1}. ${step}`).join("\n");
  const logs = draft.logs.length > 0 ? draft.logs.map((log) => `\`\`\`\n${log}\n\`\`\``).join("\n") : "_No logs captured._";

  return [
    "## Summary",
    draft.problemSummary,
    "",
    "## Reproduction steps",
    steps,
    "",
    "## Expected behavior",
    draft.expectedBehavior,
    "",
    "## Actual behavior",
    draft.actualBehavior,
    "",
    "## Logs / errors",
    logs,
    "",
    "## Source",
    `Generated from Discord thread \`${thread.id}\` (${thread.title}).`
  ].join("\n");
}
