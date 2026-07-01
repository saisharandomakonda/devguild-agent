import "dotenv/config";
import { REST, Routes } from "discord.js";
import { loadConfig } from "../../config.js";
import { commandDefinitions } from "./command-definitions.js";

async function main() {
  const config = loadConfig();

  if (!config.discordToken) {
    throw new Error("DISCORD_TOKEN is required to register slash commands.");
  }

  if (!config.discordClientId) {
    throw new Error("DISCORD_CLIENT_ID is required to register slash commands.");
  }

  const rest = new REST({ version: "10" }).setToken(config.discordToken);
  const route = config.discordGuildId
    ? Routes.applicationGuildCommands(config.discordClientId, config.discordGuildId)
    : Routes.applicationCommands(config.discordClientId);
  const scope = config.discordGuildId ? `guild ${config.discordGuildId}` : "global";

  console.log(`Registering ${commandDefinitions.length} DevGuild commands for ${scope}...`);
  await rest.put(route, { body: commandDefinitions });
  console.log("Registered commands: /issue, /explain, /fix, /review");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
