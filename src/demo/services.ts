import { MockAgentRunner } from "../adapters/agent/index.js";
import { MockDiscordAdapter } from "../adapters/discord/index.js";
import { MockGitHubAdapter } from "../adapters/github/index.js";
import { MockLlmAdapter } from "../adapters/llm/mock-llm-adapter.js";
import { MemoryAuditStore } from "../storage/audit-store.js";
import { sampleThread } from "./sample-data.js";

export function createDemoServices() {
  const threads = new Map([[sampleThread.id, sampleThread]]);

  return {
    discord: new MockDiscordAdapter(threads),
    github: new MockGitHubAdapter(),
    llm: new MockLlmAdapter(),
    agent: new MockAgentRunner(),
    auditStore: new MemoryAuditStore()
  };
}
