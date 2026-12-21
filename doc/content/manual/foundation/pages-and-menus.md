---
title: Pages & menus
metaDescription: "Learn how NocoBase 3's four extensible areas (main menu, top menu, System settings, and Personal settings) host built-in plugin pages and agent-added pages, how menus compose freely, and how page and menu permissions work."
---

The **main menu, top menu, System settings, and Personal settings** introduced in [Understand the app interface](../start/app-interface.md) are the four extensible areas built into every application. When you enable [plugins](plugins.md) or ask an agent to build business features, new pages and entries attach directly to these four areas and can be rearranged freely without touching the core framework.

## Four extensible areas

A fresh blank application starts with only **Home** in the left main menu. As you enable built-in plugins or ask an agent to create business modules, pages and entries automatically land in the matching area:

| Area | Location or entry | What goes here |
| --- | --- | --- |
| **Main menu** | Left navigation bar (starting at `/`) | Everyday business pages and workspaces, such as Home, custom business modules, and enabled Approvals, Mailboxes, Knowledge, or My Apps |
| **Top menu** | Top-right bar (quick action buttons and account avatar menu) | Cross-page shortcuts (such as Inbox, AI Agent, or custom header buttons) and the account dropdown (Personal settings, language, theme, sign out) |
| **System settings** | `/settings` | Administrator configuration and management pages, such as Users, Departments, Roles & permissions, AI, Notifications, File storage, Plugins, and business rules |
| **Personal settings** | `/me` (or opened as a dialog via Appearance) | Self-service account security, interface preferences, notification subscriptions, and personal API keys for each member |

You can change the application name, logo, theme, sidebar style, and whether System settings appears in the sidebar or header online under **System settings › Appearance** (see [Appearance](appearance.md)).

## Built-in plugin pages and agent-added pages

Official plugins and agent-built business modules plug into the four areas the same way, with no need to modify the core framework or redraw the layout.

### Built-in plugin pages

Many NocoBase 3 capabilities ship with ready-made pages that appear in the matching menu as soon as the plugin is enabled, so the agent does not need to rebuild them:

- **Main menu**: Business workspaces such as **My Apps**, **My portals**, **Approvals**, **Mailboxes**, and **Knowledge** appear directly in the left main menu when enabled.

![Main menu after enabling built-in plugins, showing My Apps, My portals, Approvals, and Mailboxes alongside the My Apps list](/assets/manual/foundation/pages-and-menus-plugin-main.webp)

- **System settings menu**: Admin pages such as **Users**, **Departments**, **Roles & permissions**, **Authentication**, **Notifications**, **Appearance**, **File storage**, **Schedules**, and **Audit logs** are collected automatically under `/settings`.

![System settings menu automatically listing admin pages from built-in plugins, including Users, Roles & permissions, Notifications, Appearance, File storage, and Audit logs](/assets/manual/foundation/pages-and-menus-plugin-settings.webp)

- **Top menu and Personal settings menu**: The top-right bar holds **Inbox** (`/inbox`), the **AI Agent** drawer and full-screen workspace (`/chat`), and the account dropdown (Personal settings, CLI and MCP setup guides, language, and theme); the `/me` Personal settings menu provides **Account & security**, **Preferences**, **Agent**, **Notifications**, and **Personal API keys**.

![Top menu and Personal settings menu: Personal settings navigation on the left with Inbox, AI Agent, and the open account dropdown at the top right](/assets/manual/foundation/pages-and-menus-plugin-personal.webp)

If a built-in plugin page only needs field or interaction tweaks, you can ask an agent to take over that single page for customization without blocking upgrades for the rest of the plugin.

### Adding pages with an agent

When you need new business features, tell the agent which area each page belongs in and who uses it. The agent registers it in the matching menu with breadcrumbs, return paths, and responsive layouts automatically:

- **Simple scenarios (direct menu entries)**: Typical business pages (such as Customers and Orders lists and details) mount straight into the **main menu** and open inside the main layout as tables, detail views, boards, drawers, or frameless standalone pages; matching rule pages (such as Order numbering rules) mount under **System settings**, member preferences under **Personal settings**, and cross-page shortcuts in the **top menu**.

![Simple scenario: agent-added Customers and Orders pages mounted directly in the main menu, opening the Customers table inside the main layout](/assets/manual/foundation/pages-and-menus-agent-simple.webp)

- **Complex scenarios (dedicated workspace sidebar)**: For multi-view modules like **Approvals** or **Mailboxes** that also need a primary action button and module administration entry, listing every view in the main menu gets crowded while adding an inner sidebar creates double sidebars. Ask the agent to enable a **dedicated workspace sidebar** instead: the module keeps a single entry in the main menu, and opening it switches the left sidebar into that module's own navigation with Back and primary action controls at the top, grouped views in the middle, and module settings at the bottom.

![Complex scenario: opening the Approvals workspace switches the left bar into an Approvals-specific sidebar with Back, Start an approval, grouped views with badges, and Approval administration at the bottom](/assets/manual/foundation/pages-and-menus-workspace-sidebar.webp)

## Composing menus and entries freely

Which pages exist is separate from how menus are arranged. Menu layouts for all four areas live together in the application's `client/config/` directory, defaulting to the natural order of plugins and business pages. You can rearrange them freely without touching business page code or hurting upgrades:

![Composed main menu: business pages grouped under a collapsible Sales submenu, Workspace combining plugin pages with optional My conversations and Inbox, and Users promoted to open directly inside the main menu](/assets/manual/foundation/pages-and-menus-composed.webp)

- **Shape the main menu**: Reorder entries, add titled groups, collapsible submenus, and dividers, customize localized titles and icons, or hide unused entries. Keeping an automatic catch-all slot at the end ensures newly installed plugins or newly added pages still show up automatically.
- **Compose across areas**: Promote frequently used System settings pages (such as **Users** or **Roles & permissions**) into the main menu so they open inside the main sidebar without switching to System settings, bring optional top-bar pages (**My conversations**, **Inbox**) into the main menu, or turn off a dedicated workspace sidebar to place its views back in the main menu.
- **Organize System settings and Personal settings**: Reorder, group, or hide settings items to fit how your team administers the app. Changes to the System settings menu stay in sync with the order shown on the Roles & permissions page.
- **Streamline the top menu**: Add, remove, reorder, divide, or group both top-right action buttons and account dropdown items—for example, hiding language and theme pickers in a fixed-theme single-language app, or placing quick buttons for System settings, Mailboxes, or Approvals in the header.

On desktop, the sidebar collapses into an icon rail at any time; on mobile, it turns into a drawer automatically; when the header holds too many actions, overflow items fold into a **More** menu.

## Page and menu permissions

Pages and menu entries across all four areas stay automatically aligned with [Roles & permissions](roles-and-permissions.md):

![System settings › Roles & permissions › Page access tab showing per-role page toggles, with Customers and Orders enabled for the Sales role while Sales reports and Mailboxes stay unchecked](/assets/manual/foundation/pages-and-menus-system-settings.webp)

- **Role-based visibility and entry**: Administrators choose which pages each role may open under **System settings › Roles & permissions › Page access**. Business and System settings pages default to administrator-only until granted; **Personal settings** is open to all signed-in members and reads or writes only their own data.
- **Automatic hiding and URL blocking**: After sign-in, pages a member cannot open disappear from the main menu, System settings, header actions, and breadcrumbs, and empty groups collapse automatically. Typing the URL directly is blocked as well.
- **Two boundaries to keep clear**: Hiding an entry in menu configuration only removes it from navigation and does not revoke permission; page access controls only whether a page can be opened, while data queries, mutations, and row-level scope are still enforced independently on the server (see [Roles & permissions](roles-and-permissions.md)).

## Adjusting pages and menus with natural language

When giving instructions to a local agent, describe in plain language which area to add to, how to arrange entries, and who should have access:

```prompt
Add Customers and Orders pages under a collapsible "Sales" submenu in the main menu,
and add an "Order numbering rules" configuration page under System settings.
Allow the Sales role to open Customers and Orders, and restrict Order numbering rules to administrators.
```

```prompt
Place Users and Roles & permissions under a "Team" section in the main menu so opening them stays in the main sidebar instead of switching to System settings.
Also add My conversations to the main menu right after Mailboxes.
```

```prompt
Enable a dedicated workspace sidebar for the Support tickets module so it takes only one entry in the main menu.
At the same time, hide the language and theme items from the account menu and add a "Help docs" button in the top bar.
```

Afterward, open **System settings › Roles & permissions › Page access** to confirm the new pages are registered, then sign in as an unauthorized account to verify that restricted menus stay hidden and direct URLs are blocked.

## Related docs

- Learn the four areas of a default application: [Understand the app interface](../start/app-interface.md)
- Change brand assets, themes, sidebar styles, and entry placement online: [Appearance](appearance.md)
- Configure page access, business operations, and row-level data rules: [Roles & permissions](roles-and-permissions.md)
- Explore and enable more built-in business plugins: [Plugins](plugins.md)
- More practical request examples: [Prompt patterns](../agent/prompts.md)
- Developer references for routing and menus: [Pages, routes & navigation](../../core/developing-apps/pages-routes-and-navigation.md) and [Plugin pages, routes & menus](../../core/extension-development/pages-and-menus.md)
