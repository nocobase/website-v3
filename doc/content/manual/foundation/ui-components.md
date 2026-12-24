---
title: UI component library
metaDescription: "Understand the NocoBase UI Library and how it relates to the default template: shadcn-registry source components and business blocks that Coding Agents automatically discover, install, compose, and customize."
---

The **[NocoBase UI Library](https://ui.nocobase.com/)** provides open-source React components and business blocks for enterprise applications, distributed through a **shadcn Registry**. Instead of locking you into opaque packages, installing a component copies **readable, editable source code** straight into your app so your Coding Agent can assemble pages quickly and customize every detail freely.

- **Live preview**: Browse **[ui.nocobase.com](https://ui.nocobase.com/)** to test every component and business block across desktop, tablet, and mobile viewports in light and dark themes.

![NocoBase UI Library preview showing business component categories on the left, live component canvas, and copyable install command and viewport switches on top](https://static-docs.nocobase.com/v3/manual/foundation/ui-library-overview.webp)

## Relation to the default template

The default layout introduced in [Application interface](../start/app-interface.md) and [Pages and menus](pages-and-menus.md) is assembled directly from this library. Every new app ships with:

- **App shell and page scaffolds**: The four-region shell (main menu, top menu, system settings, personal settings) plus page containers, headers, data tables, dialogs, drawers, and child pages.
- **Common business blocks**: Sign-in forms, split login layouts, device approval, and file upload, list, and preview controls.
- **Primitives and theme tokens**: Standard shadcn UI primitives connected to light and dark theme variables controlled by [Appearance](appearance.md).
- **Pre-configured registry and MCP**: The official `@nocobase` registry, Skills, and shadcn MCP server are ready out of the box so your Coding Agent can search and install additional blocks automatically.

![Sales orders page assembled with the default template and NocoBase UI components, combining navigation, filters, data table, status badges, and actions](https://static-docs.nocobase.com/v3/manual/start/first-feature-orders-v2.webp)

Because the shell, scaffolds, and blocks live as standard source files in your repository, the default layout is only a starting point—ask your Coding Agent anytime to adjust styling, switch to top navigation, or rebuild screens from an HTML prototype.

## Included components and blocks

Beyond standard shadcn primitives, [NocoBase UI Library](https://ui.nocobase.com/) provides higher-level business components across core enterprise scenarios:

| Category | Representative items | Typical uses |
| --- | --- | --- |
| **Page scaffolds & data display** | Page container, page header, data table, route dialog, route drawer, record link | Consistent list views, filter bars, drawer/modal editors, and detail pages |
| **Business Agent UI** | Agent chat, agent queue, run history, composer, agent picker | Embed chat panels, live agent queues, run history, or custom inputs into workspaces |
| **Approvals & lifecycles** | Approval progress, timeline, action bar, lifecycle status bars | Display approval stages, transition history, and action bars on business records |
| **Auth & authorization** | Sign-in forms, auth methods, centered/split login layouts, device approval, permission editor, role list | Customize sign-in flows or reuse role and permission screens in domain modules |
| **Files, inbox & task center** | File upload & preview, in-app inbox, notification logs, task center | Attach document previews to contracts or surface alerts and async jobs anywhere |

## How your Coding Agent uses them

You do not need to memorize component names or run install commands manually:

1. **Reuse existing app components first**: Keeps tables, headers, dialogs, and light/dark themes consistent across screens.
2. **Pull official blocks on demand**: Searches the `@nocobase` registry via MCP when a feature needs blocks such as approval timelines, file previews, or an agent queue, then copies the source in and wires routes and translations.
3. **Connect real APIs and customize freely**: UI blocks handle presentation and interaction only (hiding a button never replaces server authorization). Your Coding Agent wires them to real APIs and [roles and permissions](roles-and-permissions.md) and adapts the source to fit your workflow.

## Ask your Coding Agent to compose or customize UI components

```prompt
Add an approval progress bar, approval timeline, and file upload/preview section to the Purchase Contract detail page. Reuse existing app components and the approval/file blocks from NocoBase UI Library, wire them to our contract approval and file storage APIs, and support both light and dark themes.
```

```prompt
I prefer a denser table layout: tighten the default list row height, make headers sticky, and add a consistent top filter bar across list pages. Update the Orders page first so I can review it.
```

## Related documentation

- Four-region default shell and menu organization: [Pages and menus](pages-and-menus.md)
- Live branding, default theme, and sidebar styles: [Appearance](appearance.md)
- Prototype screens in HTML before implementation: [Continuous development](../agent/workflow.md)
- Developer reference for component conventions and layouts: [Develop › UI components and interactions](../../core/developing-apps/pages-and-interactions.md) · [Develop › Page layouts](../../core/developing-apps/page-layouts.md)
