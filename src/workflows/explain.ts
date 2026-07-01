import type { LlmAdapter } from "../domain/ports.js";
import type { DiscordThread, ExplanationResult } from "../domain/types.js";

export async function explainThread(input: {
  thread: DiscordThread;
  llm: LlmAdapter;
}): Promise<ExplanationResult> {
  return input.llm.explainThread(input.thread);
}
