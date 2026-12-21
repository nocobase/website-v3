---
title: Agents overview
metaDescription: Overview of NocoBase 3's built-in Agents foundation, covering Chat Agents vs Coding Agents, the six System settings › AI pages, chat panel and /chat workspace, personal preferences, App CLI, and MCP access.
---

Every NocoBase 3 application ships with a built-in **Agents** foundation (`@nocobase/app-plugin-agents`). Your team can chat with AI inside the app, govern models and costs, and expose business APIs to external AI clients without building custom chat UIs, key stores, or metering from scratch.

## What the foundation includes

The Agents foundation spans three application surfaces and two external client gateways:

| Area | Entry point | Purpose |
| --- | --- | --- |
| **[Agents management](agents.md)** | System settings › AI › Agents (`/settings/agents`) | Manage Chat Agents and Coding Agents, set the team default, and control audience and action permissions |
| **[Model services](models.md)** | System settings › AI › Model services (`/settings/models`) | Connect LLM providers for Chat Agents as well as embedding and reranking models for modules such as Knowledge |
| **[Runtimes](runtimes.md)** | System settings › AI › Runtimes (`/settings/runtimes`) | Connect `nocobase-runner` nodes on servers, VMs, or developer machines to run Coding Agent tools |
| **[Skills](skills.md)** | System settings › AI › Skills (`/settings/skills`) | Maintain reusable team playbooks (Agent Skills) with versioning and global default attachment |
| **[Usage & prices](usage.md)** | System settings › AI › Usage (`/settings/usage`) | Track tokens, run duration, and estimated costs across agents, people, dates, and models |
| **[My conversations & side panel](chat.md)** | Header `✦` panel, `/chat`, and Personal settings `/me/agent` | Daily chat with page context, attachments, read-only snapshot sharing, and personal defaults |
| **[App CLI & MCP](cli-and-mcp.md)** | System settings › AI › MCP (`/settings/mcp`) and the account menu | Connect external tools such as Claude Code, Cursor, Codex, and OpenCode via App CLI or MCP |

## Chat Agents vs Coding Agents

The foundation supports two types of online agents. You can use either one on its own or enable both together:

| Dimension | Chat Agent | Coding Agent |
| --- | --- | --- |
| **Backed by** | A chat model from [Model services](models.md) | A coding tool (such as Claude Code or Codex) reported by a connected [Runtime](runtimes.md) |
| **Where it runs** | Inside the application server with a built-in isolated sandbox; no extra machine required | On a connected runtime machine with workspace file access and shell commands |
| **Best suited for** | Business Q&A, permission-scoped lookups and actions, form drafting, web search, structured analysis | Multi-step engineering tasks, log and code investigation, running tests, async dispatch |
| **Lifecycle** | Edit, disable, or delete (existing chats stay readable) | Edit or disable (cannot be deleted) |

## Fastest setup paths

Choose the shortest path for what you want to turn on first:

- **Start chatting inside the app**: Add a provider under [Model services](models.md) and select chat models (saving automatically creates matching **Chat Agents** by default). Optionally set a **Team default Agent** under [Agents management](agents.md), then click `✦` in the header or press `⌘J` / `Ctrl+J`.
- **Run coding tools and multi-step tasks**: Generate an install command under [Runtimes](runtimes.md) to connect a machine signed in to Codex or Claude Code, then add the corresponding **Coding Agent** under [Agents management](agents.md).
- **Connect external AI tools to your running app**: Follow [App CLI & MCP](cli-and-mcp.md) to either enable **MCP access** (zero local install, API key auth) or grant **Use application CLI** (best for scripts and file-heavy workflows).

## Surfaces and permission boundaries

The Agents foundation separates everyday use, read-only visibility, and high-risk administration in [Roles & permissions](../roles-and-permissions.md):

- **Chat and personal preferences**: Every signed-in member can use the chat panel, `/chat`, and **Personal settings › Agent** (`/me/agent`), but only sees agents they are allowed to chat with. Managing agents does not bypass role restrictions; only unrestricted administrators (`root`) can chat with every agent.
- **Independent admin permissions**: **Agents**, **Model services**, **Runtimes**, **Skills**, **MCP**, and **Usage** each have their own page access plus separate View and Manage permissions, so you can delegate Usage viewing or Runtime operations independently.
- **Human-only (`humanOnly`) controls**: Changing agent config, model services, runtimes, prices, or MCP settings, as well as minting App CLI download tokens, requires a signed-in human session and cannot be performed by API keys.
- **Caller-bound business data**: Whether actions run through chat, App CLI, or MCP, the server enforces the caller's roles and row-level data rules and automatically excludes `humanOnly` business operations.

## Related guides

- Integrate page context, AI form drafting, and background calls into business modules: [Online Agents](../../agent/online-agent.md)
- Deep dive into App CLI dynamic command discovery and custom commands: [App CLI](../../agent/app-cli.md)
- Configure page access, business actions, and row-level rules: [Roles & permissions](../roles-and-permissions.md)
- Issue least-privilege scoped keys for MCP clients or scripts: [API keys](../api-keys.md)
- Developer reference for extending the plugin: [Develop › Agents plugin](../../../core/using-plugins/agents-and-knowledge/agents.md)
