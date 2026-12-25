---
title: Multi-portal
metaDescription: "Organize multiple business portals inside one NocoBase Enterprise app: capability boundaries, portal lifecycle and safe uninstall, My portals switcher, 3-tier role and API key permissions, and Coding Agent prompts."
minimumEdition: enterprise
---

Use **Multi-portal** when one NocoBase 3 application serves multiple business lines—such as Inventory, Orders, and Assets—and each needs its own brand, home page, and navigation while continuing to share one user directory, runtime, and release schedule.

## Capability boundaries

Entering a portal switches the frame to that portal's own layout, logo, and navigation menu while keeping the application's shared top-right actions (inbox, Business Agent, and account menu):

::figure architecture-style+architecture-portals | Multiple business portals run inside one app, sharing authentication and runtime.

- **Shared identity and releases**: All portals share users, roles, configuration, and runtime, and build, deploy, and upgrade together with the application.
- **Not a tenant boundary**: Portals organize business workspaces inside one app; data access stays controlled by role permissions and data scopes (your app can still connect to multiple [databases](../foundation/database.md)). When you need separate codebases, databases, and release schedules, use [Multi-app](multi-app.md) or [Multi-tenant](multi-tenant/overview.md).

## Creating and developing portals

Multi-portal is an Enterprise capability (obtain commercial licensing via NocoBase Customer Portal). Start from the `multi-portal` template, or ask your Coding Agent in an existing Enterprise app to enable Multi-portal and scaffold business portals (see the [prompt example](#ask-your-coding-agent-to-add-and-extend-portals) below), keeping four conventions in mind:

- **Package layout & workflow**: Each portal is created as a local package under `packages/app-portal-<name>/` (`package.json` metadata, `client/` routes and `PortalLayout`, `server/` APIs and permissions, `database/main/` migrations and seeds) and registered automatically. Ask your Coding Agent to add pages, APIs, and permissions using the bundled plugin Skill.
- **Routes & API conventions**: Page paths are relative to `/portals/<key>` (`<key>` defaults to the short package name), server APIs mount automatically under `/api/portals/<key>` and are called via `usePortalApi()`, and all page and operation grants sit behind the portal's master switch.
- **Keep `key` stable after release**: Once published, keep `nocobase.portal.key` in `package.json` and page identifiers unchanged so saved links and role grants stay valid.
- **Local install for preview**: Generated portals start uninstalled. Restart `pnpm dev`, click **Install** under **Settings › Portals**, and open the portal from **My portals**.

<details>
<summary>Manual CLI reference (click to expand)</summary>

Without a Coding Agent, run the following from your Enterprise app root:

```bash
# Enable Multi-portal
pnpm app:enable multi-portal && pnpm app:enable multi-portal --apply

# Scaffold and register a business portal (add --dry-run --json to preview)
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage materials, stock movements, and alerts' \
  --icon Warehouse
```

</details>

## Managing portal lifecycle

**Settings › Portals** manages every portal registered in the application's source code (portals are bundled with your app rather than downloaded dynamically from an external store):

![Settings › Portals list filtering All, Enabled, Disabled, and Not installed portals, showing Inventory and Orders enabled and Assets not installed](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-settings.webp)

Use each row's action menu to manage a portal's lifecycle:

| Status | Available actions | Behavior & guarantees |
| --- | --- | --- |
| **Not installed** | Install | Checks dependencies and runs initialization database tasks, then enables the portal automatically |
| **Enabled** | Open, Disable, Uninstall | **Disabling** immediately blocks access for all members, API keys, and Agents while preserving data and role grants for instant re-enabling |
| **Disabled** | Enable, Uninstall | Restores entry with all previous role and API key grants intact |
| **Failed** | Retry | Resumes recovery from the failed step once dependency or database issues are fixed |

> [!NOTE] Uninstalling preserves business data
> **Uninstalling a portal** closes its entry point and stops runtime resources while **preserving all business data, configuration, and migration history** so it can be reinstalled later. If another installed portal depends on it, the platform blocks uninstallation until dependent portals are removed first.

## Opening and switching from My portals

Signed-in members open **My portals** from the main sidebar to see cards for every enabled portal they are allowed to access; administrators also get a top-right **Portals** shortcut to the management page:

![My portals page showing cards for the enabled Inventory and Orders portals the signed-in member can enter](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-my-portals.webp)

Click any card to enter that portal's dedicated workspace:

![Inventory portal workspace with its own logo, portal switcher, permitted sidebar pages, and shared application header controls](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-workspace.webp)

- The top-left displays the portal's own brand and **portal switcher**, letting members jump directly between authorized portals or return to **My portals**.
- The sidebar automatically hides pages the member is not allowed to open. If every permitted page requires a specific record parameter, the portal opens a helpful landing view pointing members to their record links.
- The top-right keeps the app's shared notifications, mail, Business Agent, and personal settings controls.

## Portal permissions

Portals reuse the app's existing [Roles & permissions](../foundation/roles-and-permissions.md)—no separate accounts are needed. Newly installed portals are **visible only to system administrators by default** until granted explicitly.

Under **Settings › Roles & permissions**, select a role, open the **Portals** tab, and pick a portal at the top to configure its **master switch plus two sub-tabs**:

1. **Master switch**: Controls whether the role can enter this portal at all. Turning it off hides the portal from **My portals** and the switcher and blocks every page and API route while **preserving saved checkbox selections** if you re-enable it later.
2. **Page access**: Controls which pages the role can open. Check individual pages or toggle **All pages** (automatically covering future pages added to this portal). Turning on the master switch without granting at least one page still denies entry.

![Roles & permissions › Portals › Page access showing portal selector pills, the Inventory master switch, All pages, and individual page checkboxes](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-role-pages.webp)

3. **Business operations**: Controls server-declared resource actions (view, create, edit, delete, etc.) and data scopes inside the portal. If a role is granted a page without the matching view action, the UI flags the gap so you can fix it cleanly.

![Roles & permissions › Portals › Business operations showing resource actions inside the Inventory portal](https://static-docs.nocobase.com/v3/manual/platform/multi-portal-role-operations-v2.webp)

- **Admin vs. business access**: Permissions to install, disable, or uninstall portals live under the role's System settings permissions and are restricted to interactive user sessions.
- **API key portal grants**: Scoped [API keys](../foundation/api-keys.md) can be granted a portal's **master switch** and **business operations** (never page access or portal management). A key never exceeds its creator's permissions and is checked live on every request against both portal status and creator grants.

## Building and upgrading with the app

Portals ship and upgrade as part of the host application rather than versioning separately. When upgrading the application database, only **installed** portals run incremental migrations; uninstalled portals remain untouched. Keep the source and migrations of disabled or uninstalled portals intact so future checks and reinstalls succeed cleanly.

## Ask your Coding Agent to add and extend portals

Describe your business workspace in plain language and let your Coding Agent scaffold the portal, pages, and permissions:

```prompt
Enable Multi-portal in this Enterprise app and add an "Inventory" portal:
- Include Overview, Materials, and Warehouses pages using our app's standard table and drawer patterns;
- Separate "View materials", "Create stock-in", and "Manage warehouses" operations so warehouse clerks can view and record stock-in while finance has read-only access.
```

## Related docs

- Compare Multi-portal, Multi-app, and Multi-tenant: [Platform overview](overview.md)
- Split independent apps or customer instances: [Multi-app](multi-app.md) · [Multi-tenant](multi-tenant/overview.md)
- Configure role grants and API keys: [Roles & permissions](../foundation/roles-and-permissions.md) · [API keys](../foundation/api-keys.md)
