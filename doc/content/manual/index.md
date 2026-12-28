---
title: What is NocoBase
metaDescription: NocoBase is the open-source foundation for building business software with AI, with 30+ built-in enterprise capabilities including authentication, permissions, organization management, and approvals so coding agents ship faster and more reliably.
---

NocoBase is the open-source foundation for building business software with AI. With 30+ built-in enterprise capabilities—including authentication, permissions, organization management, and approvals—coding agents focus directly on your business code, shipping faster and more reliably.

![A coding agent creates tables and pages in the project on the left; the sales dashboard it built runs on NocoBase on the right](https://static-docs.nocobase.com/v3/manual/start/agent-builds-app.webp)

## Why start on NocoBase

AI writes code fast, but reliable business software should not be built from scratch every time.

- **Proven capabilities out of the box**: High-risk modules such as authentication, fine-grained permissions, organization structure, approvals, files, notifications, and audit logs ship ready to use with management UIs, so AI never has to reinvent them per project and admins can adjust rules without touching code.
- **Consistent standards that prevent drift**: Every project includes a standard layout, clear API contracts, and Skills, keeping architecture aligned across developers, coding tools, and models.
- **Full ownership and room to grow**: Business code stays in your repository with no lock-in to coding tools, models, or databases. Standard features can be customized locally per page or API (`eject`), apps run independently once deployed, and the same foundation scales to multi-portal, multi-app, multi-tenancy, and high availability.

## Core capabilities

Every NocoBase app comes with these enterprise modules ready to reuse or enable on demand:

| Area | Capabilities |
| --- | --- |
| **Identity & access** | [Users](foundation/users.md), [organization structure](foundation/organization.md), [roles & permissions](foundation/roles-and-permissions.md) (page, action, row-level, and field access), [authentication](foundation/authentication.md) (SSO, LDAP, 2FA, passkeys), [API keys](foundation/api-keys.md), [audit logs](foundation/audit-logs.md) |
| **Workflow & collaboration** | [Approvals](foundation/approvals/overview.md), [record lifecycles](foundation/lifecycles.md), [notifications](foundation/notifications.md), [mail](foundation/mail.md), [scheduled jobs](foundation/schedules.md) |
| **Data & files** | [Database](foundation/database.md) (8 databases, external connections, versioned migrations, read-only explorer), [file storage](foundation/file-storage.md) (local and S3/OSS, browser preview), [template printing](foundation/template-print.md) |
| **AI** | [Business agents](foundation/business-agents.md) (inherited user permissions and human sign-off), [models](foundation/models.md), [runtimes](foundation/runtimes.md), [skills](foundation/skills.md), [knowledge base](foundation/knowledge.md), [usage](foundation/usage.md), [app CLI & MCP](foundation/cli-and-mcp.md) |
| **Interface & extensions** | [UI components](foundation/ui-components.md), [pages & menus](foundation/pages-and-menus.md), [appearance](foundation/appearance.md), [plugins](foundation/plugins.md), and granular source ejection |
| **Operations & platform** | [Configuration](operations/configuration.md), [production deployment](operations/deployment/overview.md), [upgrades](operations/upgrade.md), [clustering](operations/cluster/overview.md), [multi-portal / multi-app / multi-tenant](platform/overview.md) |

## Next steps

- Create a project and run it locally: [Create and start an application](start/create-and-start.md)
- Build and verify your first business feature with a Coding Agent: [Build your first business feature](start/first-feature.md)
- Project structure, framework APIs, and plugin authoring: [Develop › Developer overview](../develop/index.md)
- Coordinate multiple team members and Coding Agents in one workspace: [What is Studio](../studio/index.md)
