import "dotenv/config";
import { resolve } from "node:path";

export type LlmProvider = "mock" | "openai" | "anthropic";
export type AgentRunnerKind = "mock" | "shell";

export interface AppConfig {
  demoMode: boolean;
  port: number;
  databasePath: string;
  discordToken?: string;
  discordClientId?: string;
  discordGuildId?: string;
  githubToken?: string;
  llmProvider: LlmProvider;
  openAiApiKey?: string;
  anthropicApiKey?: string;
  agentRunner: AgentRunnerKind;
  agentCommand: string;
  agentArgs: string[];
}

function asBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) {
    return fallback;
  }

  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}

function asProvider(value: string | undefined): LlmProvider {
  if (value === "openai" || value === "anthropic") {
    return value;
  }

  return "mock";
}

function asAgentRunner(value: string | undefined): AgentRunnerKind {
  return value === "shell" ? "shell" : "mock";
}

function splitArgs(value: string | undefined): string[] {
  if (!value?.trim()) {
    return [];
  }

  return value.match(/(?:[^\s"]+|"[^"]*")+/g)?.map((part) => part.replace(/^"|"$/g, "")) ?? [];
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const hasExternalCredentials = Boolean(env.DISCORD_TOKEN && env.GITHUB_TOKEN);
  const demoMode = asBoolean(env.DEMO_MODE, !hasExternalCredentials);

  return {
    demoMode,
    port: Number(env.PORT ?? 4317),
    databasePath: env.DATABASE_PATH
      ? resolve(env.DATABASE_PATH)
      : resolve(process.cwd(), "devguild.sqlite"),
    discordToken: env.DISCORD_TOKEN,
    discordClientId: env.DISCORD_CLIENT_ID,
    discordGuildId: env.DISCORD_GUILD_ID,
    githubToken: env.GITHUB_TOKEN,
    llmProvider: asProvider(env.LLM_PROVIDER),
    openAiApiKey: env.OPENAI_API_KEY,
    anthropicApiKey: env.ANTHROPIC_API_KEY,
    agentRunner: asAgentRunner(env.AGENT_RUNNER),
    agentCommand: env.AGENT_COMMAND ?? "codex",
    agentArgs: splitArgs(env.AGENT_ARGS)
  };
}
