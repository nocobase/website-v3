---
title: Use Studio from a local Coding Agent
metaDescription: Connect Claude Code, Codex, OpenCode, or another local Coding Agent to NocoBase Studio via nb-studio to check tasks, raise requests, and follow delivery in natural language.
---

If you prefer working inside a **Coding Agent on your own computer** (such as locally installed Claude Code, Codex, OpenCode, or Pi), you can connect it to your team's NocoBase Studio using the `nb-studio` CLI. Once connected, you can stay in your local conversation to query pending tasks, turn local docs into Studio requests, diagnose blockers, or post replies in natural language—while actual coding, automated checks, and cross-model reviews still run on your team's shared runtimes.

If you are a team administrator looking to deploy runners, inspect clusters, troubleshoot logs, and tune Studio from your local Coding Agent, see [Operate Studio with a local Agent](../admin/local-agent-ops.md).

## Prerequisites

- **Node.js 24+** and **npm** installed locally.
- At least one local Coding Agent installed and signed in.
- Network access to your team's Studio URL and an active Studio account.

## Connect in one step

1. Sign in to Studio, open the avatar menu in the top-right corner, and select **Use Studio in your agent**.
2. Copy the generated setup prompt and paste it directly into your local Coding Agent.
3. The Agent downloads the matching version of the `nb-studio` CLI from your Studio instance and outputs a browser authorization URL. Open that link in your browser to confirm sign-in (keep the terminal command running until authorization finishes).
4. Once authorized, the Agent verifies your identity and installs the official `nb-studio-cli` skill automatically.

![Copy the Studio setup instructions into your local Coding Agent](https://static-docs.nocobase.com/v3/studio/local-agent-connect-en-20261225.webp)

> [!NOTE] Link expiry and permissions
> The download link in the setup prompt expires after 30 minutes; generate a fresh one from the avatar menu if it times out. Sign-in credentials are stored in your OS keychain rather than plaintext files. `nb-studio` strictly enforces your personal account permissions and cannot access unauthorized projects.

## Everyday natural-language workflows

Once connected, there is no need to memorize CLI flags—just talk to your local Coding Agent in plain language:

```prompt
Check which Studio tasks are waiting for me and list them by urgency.
```

```prompt
Read docs/supplier-rating.md and create tasks for its requirements in the Supplier Management project. Leave them in Backlog without starting them yet.
```

```prompt
Check what is blocking PUR-23 and tell me which business rules need clarification. Do not post a comment yet.
```

You can also paste any Studio task URL straight from your browser so your local Agent can read the task context, analyze the situation, or draft a reply.

## Check status and switch environments

To manually verify your sign-in, inspect commands supported by the connected server, or switch between multiple Studio instances from the terminal, run:

```bash
nb-studio whoami
nb-studio docs
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio update
```

See the [nb-studio CLI reference](../reference/cli.md) for all subcommands and options. If you prefer chatting directly in the browser with an Agent running on your team's runtime, use [My Sessions](runner-agent.md).
