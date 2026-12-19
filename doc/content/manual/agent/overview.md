---
title: Overview
metaDescription: Understand the three Agent collaboration layers in NocoBase 3—local Agents, online Agents, and the application business CLI—along with their shared permission boundaries and when to use each.
---

## Three Agent layers and their roles

In NocoBase 3, people and Agents work across three layers: local Agents build features in source code, online Agents assist with day-to-day work inside the running app, and the application business CLI exposes domain commands for terminals and automation. All three share the same foundation, data models, and permission system:

| Layer | Where it runs | Primary role | Authorization and guardrails |
| --- | --- | --- | --- |
| **[Build apps with a local Agent](local-agent.md)** | Local application source directory (Codex, Claude Code, Antigravity, DeepSeek Harness, OpenCode, etc.) | Writes code: tables, pages, APIs, plugin integration, and tests | Development-time work governed by Git history and automated tests |
| **[Online Agent](online-agent.md)** | In-app side panel or `/chat` | Answers questions, summarizes data, and runs day-to-day business tasks in the running app | Inherits the signed-in user's roles and row-level rules; excludes `humanOnly` actions |
| **[Application CLI](app-cli.md)** | Terminal, scripts, or external Agents | Runs application business commands for batch tasks and automation | Authorized via user sign-in or API keys under the same roles and row-level rules |

## Shared permission boundaries

Whether a user clicks a button in the UI, asks an online Agent to act, or invokes a command through the business CLI, every request goes through the **same authentication and authorization layer**:

- **Consistent roles and row-level rules**: online Agents and the business CLI never exceed the caller's role permissions, and see or modify only records allowed by row-level rules.
- **`humanOnly` protection**: sensitive operations marked `humanOnly` cannot be executed by online Agents or API keys and must be performed directly by a person in the UI.
- **Centralized governance**: roles, API keys, and AI usage are all managed under **System settings** (see [Roles & permissions](../foundation/roles-and-permissions.md) and [API keys](../foundation/api-keys.md)).

## Choosing the right approach

- **Adding modules, pages, fields, or business workflows**: work in the project directory with a [local Agent](local-agent.md), and keep [Common prompts](prompts.md) handy.
- **Letting team members query data or handle routine tasks inside the app**: configure models and Agents for [Online Agent](online-agent.md).
- **Running batch commands, scripts, or controlled external Agent integrations**: enable [Application CLI](app-cli.md).
