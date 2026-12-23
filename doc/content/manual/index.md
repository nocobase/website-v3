---
title: What is NocoBase
metaDescription: NocoBase is the open-source foundation for building business software with AI, with 30+ built-in enterprise capabilities including authentication, permissions, organization management, and approvals so coding agents ship faster and more reliably.
---

NocoBase is the open-source foundation for building business software with AI. It ships the hardest, highest-risk parts of enterprise software—authentication, fine-grained permissions, organization structure, approvals, notifications, mail, file storage, scheduled jobs, audit logs, and business agents—as ready-to-use modules with built-in admin screens, so your coding agent focuses on business code from day one.

![A sales order app built on NocoBase combining custom business pages with built-in approvals, mail, knowledge base, and system settings](/assets/manual/start/first-feature-orders.webp)

## Why NocoBase

AI writes business code fast, but real enterprise software should never rebuild core infrastructure from scratch on every project.

- **Proven capabilities out of the box**: Authentication, row- and field-level permissions, organization structure, approvals, file storage, and audit logs ship production-tested with management UIs. Coding agents stop reinventing them, and admins adjust rules without touching code.
- **Consistent engineering standards**: Every app includes a standard project structure, API contracts, and Skills so code stays reviewable and consistent across teammates, coding tools, and models.
- **Full ownership, ready to scale**: Business code lives in your own repository with no lock-in to coding tools, models, or databases. Any built-in screen or API can be locally customized (`eject`), deployed apps run independently, and the same foundation scales to multi-portal, multi-app, multi-tenant, and clustered deployments.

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

## Manual structure

- **Quick start**: Follow [Create and start an application](start/create-and-start.md), tour the [application interface](start/app-interface.md), ship your [first business feature](start/first-feature.md), and learn when to [ask your Coding Agent first](agent/ask-coding-agent.md).
- **Developing with AI**: Iterate smoothly with HTML prototypes, built-in reuse checks, local customization, and cross-model reviews.
- **Built-in capabilities**: Browse the sidebar for configuration, security boundaries, and prompts across identity, workflow, data, AI, and interface modules.
- **Operations & platform**: Go from single-node production deployment and upgrades to HA clustering, multi-portal, multi-app, and multi-tenant SaaS delivery.
- **Source-level development**: Visit [Develop](../core/index.md) for framework APIs, project layout, and plugin authoring.

## Next steps

- [Create and start an application](start/create-and-start.md)
- [Application interface](start/app-interface.md)
- [FAQ](../faq/index.md)
