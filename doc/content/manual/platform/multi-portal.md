---
title: Multi-portal
metaDescription: "Organize multiple business portals inside an Enterprise application: enable multi-portal via template or capability toggle, add and install portals, switch from My portals, and configure three-layer portal permissions for roles and API keys."
minimumEdition: enterprise
---

When a single NocoBase 3 application serves several distinct business lines (such as inventory, orders, and asset management) and each needs its own branding, navigation, and landing page while sharing one user directory, runtime, and release cadence, use **Multi-portal**.

## What is Multi-portal

A portal is an **independent business entry point inside the same application**. When a user enters a portal, the interface switches to that portal's own layout, logo, and sidebar navigation while preserving shared application header actions such as notifications, Online Agents, and the account menu.

::figure architecture-style+architecture-portals | Multiple business portals run inside one application and share authentication and runtime.

Keep the scope of a portal clear:

- **Shared sign-in and releases**: all portals share one set of users, roles, configuration, and runtime, and are built, deployed, and upgraded together with the application.
- **Not a tenant or app boundary**: data access across portals is still enforced by role permissions and data scopes; an app can attach multiple database connections rather than storing every portal's tables in one database. When business areas need independent releases, isolated databases, and separate operational lifecycles, use [Multi-app](multi-app.md) or [Multi-tenancy](multi-tenant.md).

## Create or enable Multi-portal

Multi-portal is an Enterprise capability; the template, plugin, and portal generator come from the commercial registry. Before starting, prepare Node.js 24+, pnpm 11, and [configure commercial registry access](../../core/developing-apps/overview.md).

### Create a new multi-portal application

Specify the `multi-portal` template alias when creating a project, or ask a local coding agent in the parent directory:

```bash
pnpm create @nocobase/app@beta my-portals --template=multi-portal --template-tag=beta
cd my-portals
pnpm nocobase config init
pnpm nocobase config check
pnpm dev
```

Or ask your local agent directly:

```prompt
Create a NocoBase 3 multi-portal application for local development in the my-portals directory.
Confirm the database and access URL with me first, and share the URL and initial admin account once it is running.
```

### Enable in an existing Enterprise application

If you already have an Enterprise application (`@nocobase/app-template-enterprise`), preview and enable the `multi-portal` capability in the project root without recreating the project:

```bash
pnpm app:enable multi-portal
pnpm app:enable multi-portal --apply
pnpm install
pnpm nocobase config check
```

Enabling only registers the multi-portal plugin and adds the portal generator dependency; it leaves existing layouts, routes, and business code untouched. Community applications must [upgrade to Enterprise](../operations/upgrade.md) first. After restarting the app, **My portals** (`/portals`) appears in the sidebar and **Portals** (`/settings/portals`) appears under System settings.

## Add and manage portals

**System settings › Portals** manages portals **already bundled in the application source**; it does not download packages from an online store. To add a portal, generate and register its package first, then install and enable it in the UI.

### Add a portal with an Agent or the generator

Ask a local agent in the application root to generate a portal and build its pages and endpoints:

```prompt
Add an Inventory portal to this application with the title "Inventory",
description "Manage stock levels, warehouses, and replenishment.", and the Warehouse icon.
Start with three pages: Overview, Materials, and Warehouses.
```

Or run the portal generator manually:

```bash
pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存管理' \
  --description 'en-US=Manage stock levels, warehouses, and replenishment.' \
  --description 'zh-CN=管理物料库存、仓库与补货单。' \
  --icon Warehouse
```

The generator creates a portal package under `packages/app-portal-inventory/`, installs dependencies, and registers it on both the client and server. Title, description, icon, tone, and URL key (`nocobase.portal.key`) live in that package's `package.json`. Keep `key` unchanged after release so saved links and portal API paths stay valid.

### Install, enable, disable, and uninstall portals

After restarting the dev server (or rebuilding and deploying in production), the new portal appears under **System settings › Portals** with status **Not installed**.

![Portals page under System settings showing enabled and uninstalled portals with status filters and actions](/assets/manual/platform/multi-portal-settings.webp)

Use the **…** menu on each row to manage its lifecycle:

| Status | Available actions | Behavior |
| --- | --- | --- |
| **Not installed** | Install | Checks portal dependencies, runs database migrations and seeds, and enables entry once finished |
| **Enabled** | Enter, Disable, Uninstall | **Disable** immediately blocks access for all users, API keys, and agents while preserving data and grants so you can re-enable later |
| **Disabled** | Enable, Uninstall | Restores entry immediately with existing role and API key grants intact |
| **Failed** | Retry | After fixing missing dependencies or database issues, resumes using recorded database task history |

> [!NOTE]
> **Uninstalling a portal** closes its entry point and stops portal-owned resources while **retaining business data, configuration, and migration history**; it never deletes source code or database tables. If another installed portal depends on it, uninstall is blocked until the dependent portal is uninstalled first. You can reinstall at any time to resume.

## Enter and switch from My portals

Signed-in users open **My portals** (`/portals`; legacy `/workbench` redirects here) from the main sidebar to see cards for every running portal they are allowed to access. Administrators with management permissions also see a **Portals** shortcut in the top-right corner.

![My portals page showing cards for all enabled portals accessible to the current user](/assets/manual/platform/multi-portal-my-portals.webp)

Select any card to enter that portal's dedicated workspace:

![Inventory portal workspace with its own brand, portal switcher, sidebar navigation, and shared application header actions](/assets/manual/platform/multi-portal-workspace.webp)

- The top-left area displays the portal's own logo and **portal switcher**, letting users jump directly to other authorized portals or return to **My portals**.
- The sidebar lists only the pages granted to the current user inside that portal.
- The top-right header retains shared application controls such as notifications, Online Agents, and the account menu.

## Configure portal permissions for roles and API keys

Portals share the application's users and roles. Newly installed portals are visible only to system administrators by default; ordinary members require explicit grants under [Roles & permissions](../foundation/roles-and-permissions.md).

### Portal master switch, page access, and business operations

Open **System settings › Roles & permissions**, select a role, and switch to the **Portals** tab. The top bar lists all registered portals with their current status (uninstalled or disabled portals appear with status labels, keep existing grants, and cannot be opened until running).

For each running portal, permissions are structured as **one master switch plus two sub-tabs**:

1. **Master switch**: turns access to the portal on or off for the role. When off, the portal disappears from **My portals** and the switcher, and every page and business endpoint is denied; previous page and operation selections are preserved and restored when switched back on.
2. **Page access**: controls which portal pages the role can open. Select pages individually or choose **All pages** (which also covers pages added later). Turning on the master switch without granting at least one page still denies entry to the portal.

![Roles & permissions Portals tab showing portal selector pills, the Inventory master switch, and Page access checkboxes](/assets/manual/platform/multi-portal-role-pages.webp)

3. **Business operations**: controls server-declared business actions (such as View, Create, Edit, Delete, and Approve) and their record scopes. If a business page is opened without its matching View action, the UI flags the gap and provides a one-click **Turn on View** shortcut.

![Roles & permissions Portals tab switched to Business operations, listing module actions and page-operation linkage warnings](/assets/manual/platform/multi-portal-role-operations.webp)

> [!NOTE]
> Portal **management permissions** (viewing the catalog, installing, enabling/disabling, and uninstalling) belong to System settings permissions, separate from business access, and require a human user session.

### Portal grants for API keys

When creating a scoped [API key](../foundation/api-keys.md) for scripts, CI, or external agents, you can grant the **portal master switch** and **Business operations** (page access and portal management are reserved for human users).

An API key can never receive more portal permissions than its creator holds, and every call is checked live: disabling or uninstalling the portal, or revoking the creator's access, restricts the key immediately.

## Upgrade and deploy with the application

Portal code ships as packages inside the application repository rather than as independently versioned artifacts:

- **Deployment archives**: running `pnpm build --tar` bundles all registered portals into the application release archive.
- **Database upgrades**: application startup or `pnpm nocobase db apply` runs pending migrations and seeds only for **installed** portals; uninstalled portals are never auto-installed.
- **Keep migration history**: even when a portal is disabled or uninstalled, keep its migration and seed source files so validation and future reinstallation work reliably.

## Further reading

- Build portal pages, customize layouts, and author portal business APIs: [Core › Develop portals](../../core/architecture/multi-portal/develop.md)
- Page authorization declarations and server API enforcement details: [Core › Portal access](../../core/architecture/multi-portal/access.md)
- Failure recovery and full portal lifecycle management: [Core › Manage portals](../../core/architecture/multi-portal/manage.md)
- Legacy multi-portal migration and full API reference: [Core › Enable in an existing app](../../core/architecture/multi-portal/enable-in-existing-app.md), [Core › Portal reference](../../core/architecture/multi-portal/reference.md)
