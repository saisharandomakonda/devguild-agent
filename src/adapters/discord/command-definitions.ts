import { SlashCommandBuilder } from "discord.js";

const issueCommand = new SlashCommandBuilder()
  .setName("issue")
  .setDescription("Draft and optionally create a GitHub issue from the current Discord thread.");
issueCommand.addBooleanOption((option) =>
  option
    .setName("approve")
    .setDescription("Create the GitHub issue immediately. Use only if you are a maintainer.")
    .setRequired(false)
);
issueCommand.addStringOption((option) =>
  option
    .setName("owner")
    .setDescription("GitHub owner or organization. Uses default repo if omitted.")
    .setRequired(false)
);
issueCommand.addStringOption((option) =>
  option
    .setName("repo")
    .setDescription("GitHub repository name. Uses default repo if omitted.")
    .setRequired(false)
);

const explainCommand = new SlashCommandBuilder()
  .setName("explain")
  .setDescription("Explain the current thread, logs, or error context.");

const fixCommand = new SlashCommandBuilder()
  .setName("fix")
  .setDescription("Generate a fix proposal and require approval before opening a PR.");
fixCommand.addBooleanOption((option) =>
  option
    .setName("approve")
    .setDescription("Open the PR immediately after the fix proposal. Use only in trusted demo flows.")
    .setRequired(false)
);
fixCommand.addStringOption((option) =>
  option
    .setName("owner")
    .setDescription("GitHub owner or organization. Uses default repo if omitted.")
    .setRequired(false)
);
fixCommand.addStringOption((option) =>
  option
    .setName("repo")
    .setDescription("GitHub repository name. Uses default repo if omitted.")
    .setRequired(false)
);

const reviewCommand = new SlashCommandBuilder()
  .setName("review")
  .setDescription("Review a GitHub pull request diff and post findings in Discord.");
reviewCommand.addIntegerOption((option) =>
  option
    .setName("pull")
    .setDescription("Pull request number")
    .setRequired(false)
);
reviewCommand.addStringOption((option) =>
  option
    .setName("owner")
    .setDescription("GitHub owner or organization. Uses default repo if omitted.")
    .setRequired(false)
);
reviewCommand.addStringOption((option) =>
  option
    .setName("repo")
    .setDescription("GitHub repository name. Uses default repo if omitted.")
    .setRequired(false)
);

export const commandDefinitions = [
  issueCommand.toJSON(),
  explainCommand.toJSON(),
  fixCommand.toJSON(),
  reviewCommand.toJSON()
];
