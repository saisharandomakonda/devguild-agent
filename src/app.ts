import Fastify from "fastify";
import { GenericShellAgentRunner, MockAgentRunner } from "./adapters/agent/index.js";
import { DiscordBotAdapter } from "./adapters/discord/index.js";
import { MockGitHubAdapter, RealGitHubAdapter } from "./adapters/github/index.js";
import { MockLlmAdapter } from "./adapters/llm/index.js";
import { loadConfig } from "./config.js";
import { sampleRepo } from "./demo/sample-data.js";
import { runDemoScenario, type DemoScenario } from "./demo/run.js";
import { SqliteAuditStore } from "./storage/sqlite-audit-store.js";

const config = loadConfig();
const app = Fastify({
  logger: true
});

app.get("/health", async () => ({
  ok: true,
  product: "DevGuild Agent",
  demoMode: config.demoMode
}));

app.get<{ Params: { scenario: DemoScenario } }>("/demo/:scenario", async (request, reply) => {
  const scenario = request.params.scenario;

  if (!["issue", "explain", "fix", "review"].includes(scenario)) {
    return reply.status(400).send({ error: "scenario must be issue, explain, fix, or review" });
  }

  const output = await runDemoScenario(scenario, {
    approve: scenario === "fix"
  });

  return { output };
});

async function start() {
  const auditStore = new SqliteAuditStore(config.databasePath);
  const github = config.githubToken && !config.demoMode
    ? new RealGitHubAdapter(config.githubToken)
    : new MockGitHubAdapter();
  const llm = new MockLlmAdapter();
  const agent = config.agentRunner === "shell"
    ? new GenericShellAgentRunner(config.agentCommand, config.agentArgs)
    : new MockAgentRunner();

  if (config.discordToken && !config.demoMode) {
    const discord = new DiscordBotAdapter({
      token: config.discordToken,
      github,
      llm,
      agent,
      auditStore,
      defaultRepo: sampleRepo
    });
    await discord.start();
    app.log.info("Discord bot started.");
  } else {
    app.log.info("Running in demo mode. Discord/GitHub writes use mock adapters.");
  }

  await app.listen({
    port: config.port,
    host: "0.0.0.0"
  });
}

start().catch((error) => {
  app.log.error(error);
  process.exitCode = 1;
});
