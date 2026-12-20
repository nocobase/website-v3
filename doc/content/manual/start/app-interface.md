---
title: Understand the app interface
metaDescription: "Get a quick overview of the four parts of a default NocoBase 3 application: main menu and home, top toolbar, system settings, and personal settings."
---

## Interface overview

After signing in to a newly created app, the interface is organized into four areas:

| Area | Path | Audience | Purpose |
| --- | --- | --- | --- |
| Main menu & home | `/` | All users | Business navigation and workspace, with the System settings entry at the bottom left |
| Top toolbar | Top right | All users | Open online Agents, check inbox messages, switch language or theme, and open personal settings |
| System settings | `/settings` | Administrators | Manage users, roles and permissions, AI capabilities, notifications, schedules, files, database, and plugins |
| Personal settings | `/me` | All users | Manage personal account and security, preferences, notification devices, Agent settings, and personal API keys |

## Main menu and home

By default, the left navigation menu contains only **Home** (`/`), which displays prompt guidance and built-in capability shortcuts as the starting point for your workspace. Business pages built with a local Agent mount into this menu and respect each role's page permissions.

The bottom of the sidebar holds the **System settings** entry (which can be moved or hidden via configuration) along with application branding.

![Default application home page with main menu, System settings entry, top toolbar, prompt guidance, and built-in capabilities](/assets/manual/start/home.png)

## Top toolbar

The top-right toolbar groups global actions available from anywhere in the app:

- **Inbox**: displays an unread badge and opens in-app messages or the full `/inbox` page.
- **AI Agent**: opens the right-hand chat panel or switches to the full-page `/chat` view so an online Agent can assist within the current user's permissions (see [Online Agent](../agent/online-agent.md)).
- **Account menu**: shows the signed-in user, links to **Personal settings**, switches interface language and light/dark theme, and signs out.

![AI Agent side panel opened from the top-right toolbar](/assets/manual/start/agent-panel.png)

## System settings

`/settings` is the administration center. It shows only the categories and modules the signed-in user is permitted to open; categories without permitted entries are hidden automatically.

The default template provides five categories:

| Category | Default modules | Scope and manual chapter |
| --- | --- | --- |
| Accounts & permissions | Users, Roles & permissions, Authentication, API keys | Accounts, permissions, sign-in methods, and keys — see [Users](../foundation/users.md), [Roles & permissions](../foundation/roles-and-permissions.md), [Authentication](../foundation/authentication.md), and [API keys](../foundation/api-keys.md) |
| Workflows & automation | Schedules | Inspect and toggle scheduled tasks — see [Schedules](../foundation/schedules.md) |
| Communications | Notifications | Channels, kinds, and delivery logs — see [Notifications](../foundation/notifications.md) |
| AI | Agents, Model services, Runtimes, Skills, Usage | Configure Agents, model services, skills, and usage — see [Agents](../foundation/agents/index.md) |
| System | File storage, Database, Plugins | Storage disks, table browsing, and enabled plugins — see [File storage](../foundation/file-storage.md), [Database](../foundation/database.md), and [Plugins](../foundation/plugins.md) |

Two additional notes:

- **Enterprise template default**: the Enterprise template adds **Cluster readiness** under **System** (shown in the screenshot below; see [Cluster deployment](../operations/cluster/index.md)).
- **Appearance & global configuration**: change the app title, logo, default language, theme, and sidebar layout online under **Application & appearance › Interface and appearance** (`/settings/appearance`; see [Appearance](../foundation/appearance.md)). Other runtime settings live on each owning module's settings page, and global configuration sources and node status are inspected with `pnpm nocobase config` (see [Configuration](../operations/configuration.md)).

![System settings with five default categories on the left sidebar](/assets/manual/start/system-settings.png)

## Personal settings

Open `/me` from the top-right account menu for self-service settings. Personal settings are outside role page permissions and only read or update the signed-in user's own data:

- **Account**: **Account & security** (profile, password, active sessions, and linked accounts), **Preferences** (theme, color scheme, and language), **Agent** preferences, and **Notifications** (in-app and browser push devices).
- **Integrations**: manage personal **API keys**.

![Personal settings grouped into Account and Integrations](/assets/manual/start/personal-settings.png)

## Next steps

- Build your first business feature with a local Agent: [Build apps with a local Agent](../agent/local-agent.md)
- Manage team accounts and permissions: [Users](../foundation/users.md) and [Roles & permissions](../foundation/roles-and-permissions.md)
