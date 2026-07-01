import type { DiscordThread, RepositoryRef } from "../domain/types.js";

export const sampleRepo: RepositoryRef = {
  owner: "example",
  repo: "dashboard",
  defaultBranch: "main"
};

export const sampleThread: DiscordThread = {
  id: "thread_demo_create_project_crash",
  channelId: "channel_support",
  guildId: "guild_devguild",
  title: "Dashboard crashes when clicking Create Project",
  repo: sampleRepo,
  messages: [
    {
      id: "m1",
      author: "User A",
      content: "After npm install, dashboard crashes when clicking Create Project.",
      createdAt: "2026-07-01T10:00:00.000Z"
    },
    {
      id: "m2",
      author: "User B",
      content: "Stack trace: TypeError: Cannot read properties of undefined (reading 'id') at createProject.",
      createdAt: "2026-07-01T10:01:00.000Z"
    },
    {
      id: "m3",
      author: "User C",
      content: "Looks like project.owner is missing for imported templates.",
      createdAt: "2026-07-01T10:02:00.000Z"
    },
    {
      id: "m4",
      author: "Maintainer",
      content: "/fix",
      createdAt: "2026-07-01T10:03:00.000Z"
    }
  ]
};
