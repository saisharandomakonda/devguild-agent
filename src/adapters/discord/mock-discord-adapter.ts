import type { DiscordAdapter } from "../../domain/ports.js";
import type { DiscordThread } from "../../domain/types.js";

export class MockDiscordAdapter implements DiscordAdapter {
  postedMessages: Array<{ threadId: string; content: string }> = [];

  constructor(private readonly threads: Map<string, DiscordThread>) {}

  async fetchThread(threadId: string): Promise<DiscordThread> {
    const thread = this.threads.get(threadId);

    if (!thread) {
      throw new Error(`Mock Discord thread not found: ${threadId}`);
    }

    return thread;
  }

  async postMessage(threadId: string, content: string): Promise<void> {
    this.postedMessages.push({ threadId, content });
  }
}
