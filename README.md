# DevGuild Agent

DevGuild Agent is a Discord-native AI coding teammate for developer communities. It turns Discord threads into GitHub issues, explanations, fix proposals, and pull requests.

The MVP is built to run locally without real Discord, GitHub, or LLM credentials. In demo mode it uses realistic mock adapters so the whole portfolio flow is visible:

```text
Discord thread -> AI summary -> GitHub issue draft -> sandboxed fix attempt -> approval -> GitHub PR flow
```

## What It Does

- `/issue`: turns a Discord thread into a structured GitHub issue draft, then creates the issue only after approval.
- `/explain`: explains logs, errors, and likely causes from the current thread.
- `/fix`: runs a coding-agent abstraction, generates a diff and test output, then opens a PR only after approval.
- `/review`: reviews a GitHub PR diff and posts findings in Discord.

## Architecture

```mermaid
flowchart LR
  Discord[Discord thread or command] --> Workflows[Workflow services]
  Workflows --> LLM[LLM adapter]
  Workflows --> Agent[Agent runner adapter]
  Workflows --> GitHub[GitHub adapter]
  Workflows --> Audit[SQLite audit store]
  GitHub --> Result[Issue or PR link]
  Result --> Discord
```

The implementation keeps SDK-specific code outside the product logic:

```text
src/
  app.ts
  config.ts
  domain/
  adapters/
    discord/
    github/
    llm/
    agent/
  storage/
  workflows/
  demo/
tests/
```

## Local Setup

Requirements:

- Node.js 22.5 or newer
- npm

Install dependencies:

```bash
npm install
```

Run type checks:

```bash
npm run build
```

Run tests:

```bash
npm test
```

Register Discord slash commands after setting `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, and optionally `DISCORD_GUILD_ID`:

```bash
npm run discord:register
```

Start the local app:

```bash
npm run dev
```

By default, the app runs in demo mode if external credentials are missing. The Fastify server exposes:

```text
GET /health
GET /demo/issue
GET /demo/explain
GET /demo/fix
GET /demo/review
```

## Demo Commands

These commands run without Discord, GitHub, or LLM credentials:

```bash
npm run demo:issue
npm run demo:explain
npm run demo:fix
npm run demo:review
```

`demo:fix` uses explicit demo approval through `--approve` in the package script. The production path does not auto-approve writes.

## Example Scenario

Input Discord thread:

```text
User A: After npm install, dashboard crashes when clicking Create Project.
User B: Stack trace: TypeError: Cannot read properties of undefined (reading 'id') at createProject.
User C: Looks like project.owner is missing for imported templates.
Maintainer: /fix
```

Ideal bot behavior:

```text
Summary: Adds owner validation for imported templates and regression coverage for project creation.
Changed files: src/projects/createProject.ts, tests/createProject.test.ts
Tests: PASS tests/createProject.test.ts
Approval required before opening PR.
```

After approval:

```text
Opened PR: https://github.com/example/dashboard/pull/1
Summary: Adds owner validation for imported templates and regression coverage for project creation.
```

## Environment Variables

Copy `.env.example` and fill values as needed:

```text
DEMO_MODE=true
PORT=4317
DISCORD_TOKEN=
DISCORD_CLIENT_ID=
GITHUB_TOKEN=
LLM_PROVIDER=mock
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
DATABASE_PATH=
```

If `DEMO_MODE=true`, DevGuild uses mock adapters. If `DEMO_MODE=false` and credentials are present, the app can start the Discord bot and use the real GitHub adapter for supported operations.

## Security Model

- GitHub writes require approval.
- `/fix` can generate a diff before approval, but it does not create a branch, commit, or PR until approved.
- All GitHub write actions are recorded in the audit log.
- The default agent runner is a deterministic mock.
- The shell agent runner is disabled unless `ALLOW_SHELL_AGENT=true`.
- The real GitHub adapter intentionally does not implement arbitrary patch commits in the MVP.
- Secrets are read from environment variables and are not posted to Discord.

## Approval Model

Approval states:

```text
pending -> approved -> completed
pending -> rejected
pending -> failed
```

MVP behavior:

- `/issue` creates a draft first.
- `/fix` creates a diff preview first.
- GitHub write actions happen only when `approvedBy` is present.
- Demo scripts can pass approval explicitly for a clean portfolio walkthrough.

## Audit Log

The app includes a SQLite-backed audit store using Node's built-in `node:sqlite` module. It records:

- `github.create_issue`
- `github.create_branch`
- `github.commit_changes`
- `github.open_pull_request`

Tests use an in-memory audit store. The app uses `devguild.sqlite` by default.

## Current Limitations

- The LLM adapter is deterministic mock logic, not a live OpenAI or Anthropic implementation.
- The agent runner is a mock by default. A shell runner skeleton exists but is disabled for safety.
- The real GitHub adapter can create issues, read PRs, read diffs, create branches, and open PRs, but safe patch application is intentionally left for the next milestone.
- Discord slash command registration is not automated yet. The adapter includes handlers for the four command names.
- No billing, dashboard, SSO, or multi-repo admin UI in this MVP.

## Roadmap

1. Add Discord slash command registration.
2. Add a GitHub App installation flow.
3. Add a real LLM adapter.
4. Add Docker sandbox execution for Codex CLI, Claude Code, Aider, or OpenHands.
5. Add safe patch application and commit creation.
6. Add maintainer dashboard for approvals and audit logs.
7. Add per-repo `.devguild.yml` config for install, test, lint, allowed paths, and blocked paths.
8. Add PR review comments on GitHub after Discord review preview.
