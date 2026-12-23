---
title: UI component library
metaDescription: "Understand the NocoBase UI Library and how it relates to the default template: shadcn-registry source components and business blocks that Coding Agents automatically discover, install, compose, and customize."
---

The **[NocoBase UI Library](https://ui.nocobase.com/)** provides enterprise-ready frontend components and business blocks distributed through a **shadcn Registry**. Rather than locking you into opaque npm packages, installing an item copies **readable, editable React source files** straight into your app—so your Coding Agent can compose pages quickly and customize every interaction freely.

- **Live preview**: Browse **[ui.nocobase.com](https://ui.nocobase.com/)** to inspect every component and business block across desktop, tablet, and mobile viewports in both light and dark themes.

![NocoBase UI Library preview showing business component categories (Agents, Approval, Authentication, Authorization, Data Table) on the left, live component canvas, and copyable shadcn install command and viewport switches on top](/assets/manual/foundation/ui-library-overview.webp)

## How it relates to the default template

The default layout introduced in [App interface](../start/app-interface.md) and [Pages and menus](pages-and-menus.md) is **built directly on top of this UI library**. Every project created from the default template already ships with:

- **App shell and page scaffolds**: The four-region `AppLayout` plus ready-to-use `PageContainer`, `PageHeader`, `DataTable`, `RouteDialog`, `RouteDrawer`, and `RouteChildPage` components in `client/components/`.
- **Pre-installed business blocks**: Authentication forms and split sign-in layout, device approval, and file upload/list/preview controls in `client/extensions/`.
- **Primitives and theme tokens**: Standard shadcn UI primitives (`client/components/ui/`) wired to light/dark CSS variables controlled by [Appearance](appearance.md).
- **Pre-configured registry and MCP**: `components.json` already points `@nocobase` to `https://ui.nocobase.com/r/{name}.json`, paired with project Skills and the shadcn MCP server so your Coding Agent can search and install blocks out of the box.

Because every shell, scaffold, and block lives as **editable source code inside your repository**, the default template is simply a productive starting point—ask your Coding Agent anytime to adjust styling, switch to top navigation, or rebuild screens from your own HTML prototype.

## What is in the library

Beyond standard shadcn primitives, [NocoBase UI Library](https://ui.nocobase.com/) provides higher-level business components and blocks across core enterprise scenarios:

| Category | Representative items | Typical uses |
| --- | --- | --- |
| **Page scaffolds & data display** | `PageContainer`, `PageHeader`, `DataTable`, `RouteDialog`, `RouteDrawer`, Record Link | Consistent list views, filter bars, modal/drawer editors, and detail pages |
| **Business Agent UI** | `Agent Chat`, `Agent Queue`, `Agent Run History`, `Agent Composer`, `Agent Picker` | Embed chat panels, live agent queues, run history, or custom prompts into any workspace |
| **Approvals & lifecycles** | `Approval UI` (progress, timeline, action bar), `Lifecycle` status bars | Display approval stages, transition history, and action bars on business records |
| **Auth & authorization** | Auth forms, auth methods, centered/split sign-in layouts, device approval, Permission Editor, Role List | Customize sign-in flows or embed role and permission matrices into domain modules |
| **Files, inbox & task center** | File upload & preview, in-app Inbox, notification delivery logs, Task Center | Attach document previews to orders/contracts or surface alerts and async jobs anywhere |

## How your Coding Agent composes components

You do not need to memorize component names or run CLI commands by hand—your Coding Agent follows a clean three-step workflow:

1. **Reuse what is already in the app**: It checks `client/components/` first so tables, headers, dialogs, and themes stay consistent across every screen.
2. **Pull official blocks on demand**: When a feature needs specialized blocks (such as approval timelines, file previews, or an agent queue), it searches the `@nocobase` registry via MCP, copies the source into `client/components/` or `client/extensions/nocobase-<name>/`, and wires up translations and routes.
3. **Connect real data and customize freely**: UI blocks handle presentation and interaction only (for example, `Approval UI` does not replace a backend approval engine, and hiding a button never replaces server authorization). Your Coding Agent wires them to real APIs and [roles and permissions](roles-and-permissions.md) and adapts the source to match your exact workflow.

## Asking your Coding Agent to compose or customize UI

```prompt
Add an approval progress bar, approval timeline, and file upload/preview section to the Purchase Contract detail page. Reuse existing app components and the approval/file blocks from NocoBase UI Library, wire them to our contract approval and file storage APIs, and support both light and dark themes.
```

```prompt
I prefer a denser operations-table style: tighten the default DataTable row height, make headers sticky, and add a consistent top filter bar across list pages. Update the Orders page first so I can review the look.
```

## Related documentation

- Four-region default shell and menu organization: [Pages and menus](pages-and-menus.md)
- Live branding, default theme, and sidebar styles: [Appearance](appearance.md)
- Prototype screens in HTML before implementation: [Build with AI › Workflow](../agent/workflow.md)
- Developer reference for component conventions and layouts: [Develop › UI components and interactions](../../core/developing-apps/pages-and-interactions.md) · [Develop › Page layouts](../../core/developing-apps/page-layouts.md)
