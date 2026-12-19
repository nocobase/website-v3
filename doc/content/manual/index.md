---
title: What is NocoBase 3
metaDescription: Understand NocoBase 3 from the User Guide perspective—its ready-to-use application foundation, three-layer Agent workflow, and a roadmap across Getting Started, Built-in Foundation, Operations, and Platform capabilities.
---

NocoBase 3 is an open-source platform for building and running enterprise business systems with AI: **people define requirements, set rules, and review outcomes; agents write business code and assist with daily operations; the application foundation provides reliable shared capabilities and security boundaries**.

Unlike coding every subsystem from scratch or dragging widgets inside a proprietary no-code runtime, a NocoBase 3 project produces a **standard, standalone business application**—TypeScript, React, and Node.js source code and data that you fully own—without asking AI to reinvent authentication, permissions, database tooling, file storage, notifications, or AI orchestration on every project.

## How NocoBase 3 works: Foundation + Three Agent Layers

Building and running an application with NocoBase 3 rests on two pillars working together:

### 1. A ready-to-use application foundation

Every newly created application ships with enterprise essentials maintained and upgraded by NocoBase:

- **Accounts & access control**: users, roles with page/operation/row-level data scopes, multiple authentication providers, least-privilege API keys, and audit logs;
- **Core operational building blocks**: multi-database support and database explorer, local and S3 file storage, scheduled jobs, in-app and multi-channel notifications, mailboxes, and plugin management;
- **Built-in AI infrastructure**: model services, agent runtimes, Online Agents, versioned Skills, permission-aware Knowledge bases, and usage tracking;
- **Consistent engineering conventions**: standard project layout, `AGENTS.md` rules, and development Skills so different people, models, and coding tools stay aligned on one maintainable architecture.

### 2. Three layers of Agent collaboration

Across building, daily operations, and external automation, people and agents collaborate across three layers sharing **one unified authentication, role, and row-level permission model** (see [Using Agents › Overview](agent/overview.md)):

| Layer | What it solves | How you use it |
| --- | --- | --- |
| **[Build apps with a local agent](agent/local-agent.md)** | Develop and iterate on business features in the codebase | Use Codex, Claude Code, Antigravity, DeepSeek Harness, or OpenCode to create tables, pages, and APIs, [reuse built-in capabilities](agent/built-in-capabilities.md), and run tests |
| **[Online Agent](agent/online-agent.md)** | Help team members with daily business work inside the running app | Work with Chat Agents and Coding Agents from the side panel or record pages to query data, draft forms, triage issues, and follow team Skills |
| **[Application CLI](agent/app-cli.md)** | Let terminals, CI, and external agents act on the running app safely | Connect the branded CLI and bundled Skill from the account menu to invoke permission-filtered business commands as your user or a scoped API key |

Whether a human clicks in the UI, collaborates with an Online Agent, or runs an Application CLI command, the server enforces the same role and row-level rules, and high-risk actions can be marked `humanOnly` so they always require direct human confirmation in the UI.

## Who this guide is for & where to start

- **Trying NocoBase 3 for the first time or building solo**: start with [Prepare environment & agent](start/prepare-environment.md), [create and launch your app](start/create-and-start.md), tour the [application interface](start/app-interface.md), and build your first module with a local agent.
- **Adding AI collaboration to an existing app**: read [Using Agents](agent/overview.md) to learn how to [reuse built-in capabilities](agent/built-in-capabilities.md) and enable [Online Agents](agent/online-agent.md) and the [Application CLI](agent/app-cli.md).
- **Administrators & operations teams**: configure built-in modules under [Application Foundation](foundation/users.md), deploy and scale with [Deployment & Operations](operations/deployment.md), or adopt [Platform Capabilities](platform/multi-portal.md).

## How this guide is organized

The sidebar follows the full lifecycle from first launch to production scale:

| Section | What it covers | Key entry points |
| --- | --- | --- |
| **Quick Start** | Environment & coding tool setup, creating and running an app, interface tour | [Prepare environment & agent](start/prepare-environment.md) · [Create and start](start/create-and-start.md) · [App interface](start/app-interface.md) |
| **Using Agents** | Three-layer agent workflow, building features, wiring capabilities, Online Agents, CLI, prompts | [Overview](agent/overview.md) · [Local agent](agent/local-agent.md) · [Online Agent](agent/online-agent.md) · [Application CLI](agent/app-cli.md) · [Common prompts](agent/prompts.md) |
| **Application Foundation** | Configuring built-in System settings modules | [Users](foundation/users.md) · [Roles & permissions](foundation/roles-and-permissions.md) · [Authentication](foundation/authentication.md) · [API keys](foundation/api-keys.md) · [Agents](foundation/agents.md) · [Knowledge](foundation/knowledge.md) |
| **Business collaboration** | Approvals designed with an Agent or the designer, delivered with Git, and handled by people in the Todo center (Professional+) | [Approvals overview](collaboration/approval-flows/index.md) · [Quick start](collaboration/approval-flows/quickstart.md) · [Start and handle approvals](collaboration/approval-flows/participate.md) |
| **Deployment & Operations** | Configuration, production deployment, upgrades, and clustering | [Configuration](operations/configuration.md) · [Deployment](operations/deployment.md) · [Upgrade](operations/upgrade.md) · [Cluster](operations/cluster.md) |
| **Platform Capabilities** | Enterprise architecture for multi-portal, multi-app, and multi-tenant scenarios | [Multi-portal](platform/multi-portal.md) · [Multi-app](platform/multi-app.md) · [Multi-tenant](platform/multi-tenant.md) |

## How User Guide relates to Develop and Studio

- **User Guide (this section)**: for app builders, operators, and administrators—focuses on working with agents, configuring built-in capabilities, and deploying applications.
- **[Develop](../core/index.md)**: for developers working deep in source code and extensions—covers architecture, server/client framework APIs, plugin authoring, and technical references.
- **[Studio](../studio/index.md)**: a collaborative agent workbench for multi-person, multi-project teams—manages agent teams, review workflows, quality gates, and spend governance. Individuals and small teams can start independently with this guide, and deployed applications always run independently of Studio.

## Next steps

- Set up Node.js 24+ and your local coding agent: [Prepare environment & agent](start/prepare-environment.md)
- Create and launch a running NocoBase 3 app: [Create and start an application](start/create-and-start.md)
- Compare NocoBase 3 with Vibe Coding, no-code platforms, or NocoBase 2: [FAQ](../faq/index.md)
