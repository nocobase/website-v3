---
title: Understand the app interface
metaDescription: "Get a quick overview of the four areas of a default NocoBase 3 application: main menu and home, top menu, system settings, and personal settings."
---

## Interface overview

After signing in to a newly created app, the interface is organized into four areas:

| Area | Entry | Audience | Purpose |
| --- | --- | --- | --- |
| Main menu & home | Left sidebar (starting at `/`) | All users | Hosts the home page, built-in workspaces, and business pages, with the System settings entry at the bottom left |
| Top menu | Top right | All users | Open inbox messages, launch the online AI Agent panel, and access personal settings plus CLI and MCP setup guides from the account menu |
| System settings | `/settings` | Administrators | Manage users, departments, roles and permissions, AI capabilities, notifications, mailboxes, schedules, storage, database, appearance, and plugins |
| Personal settings | `/me` | All users | Self-service account security, language and theme preferences, Agent settings, notification devices, and personal API keys |

## Main menu and home

By default, the left navigation sidebar contains **Home** (`/`) and **Mailboxes** (`/mailboxes`, which switches the sidebar into the dedicated Mail workspace; see [Mail](../foundation/mail/overview.md)). Enabling optional or Enterprise plugins such as **Multi-app**, **Multi-portal**, or **Approvals** adds their workspace entries to the main menu as well (as shown in the Enterprise screenshot below). **Home** shows prompt guidance for your local Coding Agent along with shortcuts to built-in capabilities the signed-in user can open. Business pages built by a local Agent mount into this menu and respect each role's page permissions.

The bottom of the sidebar holds the **System settings** entry (which can be moved to the top bar or hidden under [Appearance](../foundation/appearance.md)) and the application edition and version badge.

![Default application home page with main menu, System settings entry, top menu, prompt guidance, and built-in capabilities](/assets/manual/start/home.webp)

## Top menu

The left side of the header holds the sidebar collapse toggle and breadcrumbs. The right side groups global actions available from anywhere in the app:

- **Inbox**: displays an unread badge and previews messages or opens `/inbox`.
- **AI Agent**: opens the right-hand chat panel (or switches to full screen at `/chat`) so an online Agent can assist within the signed-in user's permissions (see [Online Agent](../agent/online-agent.md)).
- **Account menu**: shows the signed-in user, links to **Personal settings**, opens setup guides for **Use in agent** ([App CLI](../agent/app-cli.md)) and **Use in MCP client**, switches interface language and theme, and signs out.

![AI Agent side panel opened from the top menu](/assets/manual/start/agent-panel.webp)

## System settings

`/settings` is the administration center. The left sidebar provides **Back** and a live **Search settings** box, lists built-in modules flat by default, and collapses **AI** into a single submenu. Only modules the signed-in user is allowed to open appear.

The table below lists built-in modules in menu order (items marked Optional or Enterprise appear in those editions or once the corresponding plugin is enabled):

| Module | Purpose | Manual chapter |
| --- | --- | --- |
| Users | Manage accounts, invitations, status, and active sessions | [Users](../foundation/users.md) |
| Departments | Manage the department tree, member assignments, heads, and job titles | [Departments and members](../foundation/departments/members.md) |
| Roles & permissions | Configure page access, business actions, and row-level data rules per role | [Roles & permissions](../foundation/roles-and-permissions.md) |
| Authentication | Configure sign-in and sign-up methods, password rules, 2FA, and SSO | [Authentication](../foundation/authentication.md) |
| API keys | Issue, review, and revoke system and personal access keys | [API keys](../foundation/api-keys.md) |
| AI (collapsible submenu) | Configure **Agents**, **Model services**, **Runtimes**, **Skills**, **MCP**, and **Usage** | [Agents](../foundation/agents/overview.md) |
| Notifications | Configure in-app and external notification channels, kinds, and delivery logs | [Notifications](../foundation/notifications.md) |
| Mailboxes | Configure mail providers, sync policies, and administrator settings | [Mail](../foundation/mail/overview.md) |
| Approvals (optional) | Manage approval workflow definitions, form versions, and routing rules | [Approval](../../core/using-plugins/collaboration/approval.md) |
| Schedules | Inspect, toggle, and monitor scheduled jobs and run history | [Schedules](../foundation/schedules.md) |
| File storage | Configure storage disks and policies for uploads and attachments | [File storage](../foundation/file-storage.md) |
| Database | Browse tables, columns, indexes, and constraints read-only | [Database](../foundation/database.md) |
| Appearance | Edit app title, logo, watermark, default language, theme, and sidebar layout online | [Appearance](../foundation/appearance.md) |
| Portals (Enterprise, optional) | Manage business portal catalogs, access boundaries, and portal switching within one app | [Multi-portal](../platform/multi-portal.md) |
| Application hosting (Enterprise, collapsible submenu) | Manage **Build artifacts**, **Application instances**, **External apps**, **Runtime nodes**, and **Deployment records** | [Multi-app](../platform/multi-app.md) |
| Plugins | Inspect enabled plugins and manage built-in capabilities | [Plugins](../foundation/plugins.md) |
| Audit logs (Enterprise, optional) | Search, filter, and export application audit records and configure retention policies | [Audit logs](../foundation/audit-logs.md) |
| Cluster readiness (Enterprise) | Diagnose shared services, storage, config sync, and ID generation gaps before multi-instance rollout | [Cluster deployment](../operations/cluster/overview.md) |

Outside these online settings pages, inspect global configuration sources and node sync status with `pnpm nocobase config` (see [Configuration](../operations/configuration.md)).

![System settings with search box, flat module list, and collapsible AI submenu](/assets/manual/start/system-settings.webp)

## Personal settings

Open `/me` from the top-right account menu for self-service settings. Personal settings sit outside role page permissions, read and update only the signed-in user's own data, and can also be configured under **System settings › Appearance** to open in a dialog:

- **Account & security**: review sign-in details, change password, and manage signed-in devices.
- **Preferences**: choose a personal interface language, color scheme, and theme density (overrides the application default).
- **Agent**: configure personal online Agent preferences.
- **Notifications**: manage in-app subscriptions and browser push devices.
- **Personal API keys**: create and revoke personal API keys.

![Personal settings sidebar with the expanded top-right account menu](/assets/manual/start/personal-settings.webp)

## Next steps

- Learn how pages mount into the four areas, how menus are composed, and how permissions apply: [Pages and menus](../foundation/pages-and-menus.md)
- Build your first business feature with a local Agent: [Build apps with a local Agent](../agent/local-agent.md)
- Manage team accounts and permissions: [Users](../foundation/users.md) and [Roles & permissions](../foundation/roles-and-permissions.md)
