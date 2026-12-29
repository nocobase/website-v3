---
title: Runtimes
metaDescription: "Connect nocobase-runner hosts to power online Coding Agents across 22 coding tools with personal/shared scopes, concurrency limits, quota auto-pause, and disk space protection."
---

**Runtimes (`nocobase-runner`)** is the **execution host and coding-tool foundation** for online **Coding Agents**—sitting alongside [Model services](models.md), which powers Chat Agents. By connecting your own servers, VMs, or developer machines, online Coding Agents can drive locally signed-in coding tools to inspect code, run tests, call the app CLI, and handle complex multi-step engineering tasks.

If your team only uses LLM-backed [Chat Agents](business-agents.md), you do not need any runtimes.

- **Admin management**: **System settings › AI › Runtimes** (`/main/settings/runtimes`)
- **Personal runtimes**: Any signed-in member can connect their own personal workstation directly under **Personal settings › Agent** (`/main/me/agent`) with no admin rights.

![System settings › AI › Runtimes list showing shared servers and personal workstations with online status, active concurrency, signed-in coding tools, sharing scope, and runtime version](https://static-docs.nocobase.com/v3/manual/foundation/ai-runtimes.webp)

## Supported coding tools and scopes

Twenty-two major coding tools are supported out of the box (including Claude Code, Codex, OpenCode, Cursor, Gemini CLI, Antigravity CLI, Qwen Code, and Kimi CLI, with Codex and Claude Code selected by default). Every runtime declares an explicit scope:

- **Personal**: Accepts runs triggered only by its owner and receives only the owner's environment variables—ideal for connecting a personal workstation or dev box.
- **Shared**: Accepts runs from anyone on the team. Only admins with runtime management permission can create shared runtimes, or an owner can promote a personal one after security confirmation.

> [!WARNING] A runtime is not a sandbox
> Coding tools run with the full local permissions of the host OS user executing `nocobase-runner`. Deploy shared or production runtimes in dedicated VMs, containers, or isolated hosts—never on workstations with sensitive personal files or primary production database servers.

## Connecting a host and going live

1. **Create the runtime and issue a one-time token**: Click **Add runtime**, pick the scope (Personal / Shared), allowed coding tools, and max concurrency (default `3`, range `1–64`, with optional per-tool caps) to generate a **10-minute one-time registration token**.
2. **Install and register on the target machine**: Hand the generated prompt to an agent on the host to verify **Node.js 24+**, tool sign-in, and daemon setup (macOS `launchd` / Linux `systemd`), or run the one-line installer on `macOS`, `Linux`, or `Windows (WSL)`.
3. **Enable the Coding Agent**: Once online, the host reports its signed-in coding tools and available models automatically. Open **[System settings › AI › Agents](business-agents.md)**, click **Add agent**, choose **Coding Agent**, and check the tool and model you want to expose.

> [!WARNING] Prepare the application CLI
> An online runtime only means the host is connected. To handle a conversation, an online Coding Agent also installs the application CLI package from your app. If the package is missing, the conversation fails before any reply with `cliUnavailable`.
>
> - **Production**: `pnpm build` packages the application CLI automatically.
> - **Local development**: `pnpm dev` does not package it. Run `pnpm nocobase cli build --universal` in the app root first; no app restart is needed afterwards.

## Operational guardrails

- **Quota monitoring and auto-pause**: Tools reporting usage windows display live utilization and reset times; set a **Pause at** threshold (`1–100%`) per tool to stop claiming new runs until quota resets.
- **Disk protection and workspace retention**: Hosts pause claiming new runs when free disk falls below the safety floor (without interrupting active runs) and keep workspaces with uncommitted changes so work is never lost.
- **Host-side policy and self-updates**: Allowed repositories and passthrough environment variable names in `~/.nocobase-runner/policy.json` are maintained locally on the host and shown read-only in the UI (secret values never upload). Daemons self-update between runs, or run `nocobase-runner update`.
- **Revocation and ownership**: Active hosts must be **revoked** first (invalidating tokens and requeuing pending runs) before deletion. Name, concurrency, and quota edits belong to the owner; admins can toggle tools on shared hosts, clear quota holds, or revoke any host in an emergency.

## Related documentation

- Enable reported coding tools as online assistants: [Business agents](business-agents.md)
- Connect cloud and local LLMs for Chat Agents and Knowledge base: [Model services](models.md)
- Set pricing or subscription `$0` rules for coding tools: [Usage and pricing](usage.md)
- Maintain shared SOPs and rules read by online agents: [Skills](skills.md)
- Install and use the application CLI, or connect over MCP: [CLI and MCP](cli-and-mcp.md)
- Developer guide to configuring, packaging, and distributing the application CLI: [Develop › Application CLI](../../develop/app/cli/app-cli.md)
