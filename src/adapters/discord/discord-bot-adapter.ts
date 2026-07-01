import {
  ChatInputCommandInteraction,
  Client,
  GatewayIntentBits,
  type Interaction,
  type TextBasedChannel
} from "discord.js";
import type { DiscordAdapter, GitHubAdapter, LlmAdapter, AgentRunner, AuditStore } from "../../domain/ports.js";
import type { DiscordThread, RepositoryRef } from "../../domain/types.js";
import { createFixFromThread } from "../../workflows/fix.js";
import { createIssueFromThread } from "../../workflows/issue.js";
import { explainThread } from "../../workflows/explain.js";
import { reviewPullRequest } from "../../workflows/review.js";

export class DiscordBotAdapter implements DiscordAdapter {
  private client: Client;

  constructor(
    private readonly deps: {
      token: string;
      github: GitHubAdapter;
      llm: LlmAdapter;
      agent: AgentRunner;
      auditStore: AuditStore;
      defaultRepo?: RepositoryRef;
    }
  ) {
    this.client = new Client({
      intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent]
    });

    this.client.on("interactionCreate", (interaction) => {
      void this.handleInteraction(interaction);
    });
  }

  async start(): Promise<void> {
    await this.client.login(this.deps.token);
  }

  async fetchThread(threadId: string): Promise<DiscordThread> {
    const channel = await this.client.channels.fetch(threadId);

    if (!channel || !("messages" in channel)) {
      throw new Error(`Discord channel ${threadId} cannot be read as a message thread.`);
    }

    return this.channelToThread(channel as TextBasedChannel & { id: string; name?: string });
  }

  async postMessage(threadId: string, content: string): Promise<void> {
    const channel = await this.client.channels.fetch(threadId);

    if (!channel || !("send" in channel)) {
      throw new Error(`Discord channel ${threadId} cannot receive messages.`);
    }

    await channel.send(content);
  }

  private async handleInteraction(interaction: Interaction): Promise<void> {
    if (!interaction.isChatInputCommand()) {
      return;
    }

    await interaction.deferReply();

    try {
      const thread = await this.interactionToThread(interaction);
      const approvedBy = interaction.options.getBoolean("approve") ? interaction.user.username : undefined;

      if (interaction.commandName === "issue") {
        const result = await createIssueFromThread({
          thread,
          repo: this.resolveRepo(thread, interaction),
          requestedBy: interaction.user.username,
          approvedBy,
          github: this.deps.github,
          llm: this.deps.llm,
          auditStore: this.deps.auditStore
        });

        await interaction.editReply(result.issue ? `Created issue: ${result.issue.url}` : `Approval required before creating issue:\n${result.draft.title}`);
        return;
      }

      if (interaction.commandName === "explain") {
        const result = await explainThread({ thread, llm: this.deps.llm });
        await interaction.editReply(`Summary: ${result.summary}\nLikely cause: ${result.likelyCause}`);
        return;
      }

      if (interaction.commandName === "fix") {
        const result = await createFixFromThread({
          thread,
          repo: this.resolveRepo(thread, interaction),
          requestedBy: interaction.user.username,
          approvedBy,
          github: this.deps.github,
          agent: this.deps.agent,
          auditStore: this.deps.auditStore
        });

        await interaction.editReply(
          result.pullRequest
            ? `Opened PR: ${result.pullRequest.url}\nSummary: ${result.summary}`
            : `Approval required before opening PR.\nSummary: ${result.summary}\nChanged files: ${result.changedFiles.join(", ")}`
        );
        return;
      }

      if (interaction.commandName === "review") {
        const pullNumber = interaction.options.getInteger("pull") ?? 1;
        const result = await reviewPullRequest({
          repo: this.resolveRepo(thread, interaction),
          pullNumber,
          github: this.deps.github,
          llm: this.deps.llm
        });

        await interaction.editReply(
          [`${result.summary}`, ...result.findings.map((finding) => `- [${finding.severity}] ${finding.message}`)].join("\n")
        );
      }
    } catch (error) {
      await interaction.editReply(`DevGuild Agent failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private async interactionToThread(interaction: ChatInputCommandInteraction): Promise<DiscordThread> {
    if (!interaction.channel || !("messages" in interaction.channel)) {
      throw new Error("Run this command in a readable text channel or thread.");
    }

    return this.channelToThread(interaction.channel as TextBasedChannel & { id: string; name?: string });
  }

  private async channelToThread(channel: TextBasedChannel & { id: string; name?: string }): Promise<DiscordThread> {
    const fetched = await channel.messages.fetch({ limit: 25 });
    const messages = [...fetched.values()]
      .reverse()
      .map((message) => ({
        id: message.id,
        author: message.author.username,
        content: message.content,
        createdAt: message.createdAt.toISOString(),
        attachments: [...message.attachments.values()].map((attachment) => attachment.url)
      }));

    return {
      id: channel.id,
      channelId: channel.id,
      title: channel.name ?? "Discord command context",
      repo: this.deps.defaultRepo,
      messages
    };
  }

  private resolveRepo(thread: DiscordThread, interaction: ChatInputCommandInteraction): RepositoryRef {
    const owner = interaction.options.getString("owner");
    const repo = interaction.options.getString("repo");

    if (owner && repo) {
      return { owner, repo, defaultBranch: "main" };
    }

    if (thread.repo) {
      return thread.repo;
    }

    if (this.deps.defaultRepo) {
      return this.deps.defaultRepo;
    }

    throw new Error("No GitHub repo configured. Pass owner/repo options or configure defaultRepo.");
  }
}
