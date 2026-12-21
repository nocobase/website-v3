---
title: Plugins
metaDescription: Inspect enabled, preinstalled, and attention-needed plugins under System settings › Plugins, understand CLI-based enabling, dependency guards, data retention, and how to ask Agents to manage or customize plugins.
---

Open **System settings › Plugins** (`/settings/plugins`, provided by `@nocobase/app-plugin-foundation`; legacy `/settings/foundation` and `/settings/capabilities` paths redirect here) to see every plugin declared or registered in your application, check versions and setup health, and copy ready-to-run commands to enable, repair, update, or disable them.

## Why plugins are viewed here and toggled via CLI

Unlike legacy admin panels with live toggle switches, **plugins in NocoBase 3 are part of your application's source code and dependencies**. Every enabled plugin is declared under `dependencies` in `package.json` and statically registered in the matching composition roots (`client/plugins.ts`, `server/plugins.ts`, and `cli/plugins.ts`), so plugin changes stay version-controlled in Git, type-checked, tested, and bundled cleanly into deployments.

Because of this, **System settings › Plugins** changes nothing directly. Instead, it serves two purposes:

- **Health overview**: Lists all enabled, preinstalled, and partially configured plugins in one place.
- **Command assistant**: Generates copyable commands tailored to your project's package manager (`pnpm`, `npm`, or `yarn`), complete with dependency ordering and disable checks.

## Reading the plugin list and status alerts

![System settings › Plugins list showing the attention banner, counted filter tabs, top-pinned setup issues, Enterprise badges, and Commands buttons](/assets/manual/foundation/plugins-list.webp)

### Search, filters, and edition badges

- **Search and counted tabs**: Search by display name or package name and filter across **All**, **Enabled**, **Not enabled**, and **Needs attention**. Enabled plugins appear first, not-enabled plugins follow, and any plugin needing attention is pinned to the top.
- **Edition and policy badges**: Commercial plugins show **Professional** or **Enterprise** badges; retired legacy plugins show **Deprecated**. Click **Refresh** in the top-right corner at any time to re-read plugin state.

### Status meanings and fixing items that need attention

The page reports the exact same classification as `pnpm nocobase plugin inspect <name>`:

| Status | Meaning |
| --- | --- |
| **Enabled** | Declared in `dependencies` with all required entries registered |
| **Enabled · Skills only** | Ships only Agent Skills; declaring it in `dependencies` enables it |
| **Not enabled · Preinstalled** | Installed in `devDependencies` with synchronized Skills ready to enable locally; omitted from production deployments |
| **Not enabled** | Declared in `dependencies` but not registered in runtime entries |
| **Enabled / Not enabled · Needs attention** | Setup is incomplete or missing a required plugin; the plain-language reason appears directly under the row |
| **Can't tell · Rebuild** | Built before CLI registration manifests were recorded; rebuild with `pnpm build` and redeploy to inspect it |

Common **Needs attention** reasons include partial registration (missing browser pages, server data/API, or `pnpm nocobase` commands), an enabled plugin left in `devDependencies` (missing on deployment), a missing `package.json` entry, or an unenabled required dependency. Click **Commands** on that row and run the **Repair** command, then restart.

## Enabling, updating, disabling, and removing plugins

### Enabling a preinstalled or disabled plugin

Switch to **Not enabled** and click **How to enable** on any plugin to open its setup dialog:

![Enable Knowledge base dialog showing the copyable pnpm nocobase plugin register command alongside local dev, live deployment, and data retention guidance](/assets/manual/foundation/plugins-enable-dialog.webp)

- **Automatic dependency ordering**: Uses `pnpm nocobase plugin register <name>` (accepting short names or full package names). When required plugins are not enabled yet, the dialog includes them first in the right order (for example `pnpm nocobase plugin register agents knowledge`). Optional companion plugins are listed separately without being forced on.
- **Restart and tables**: In local development, restart `pnpm dev` and refresh the page; for live deployments, commit the change, run `pnpm build --tar`, and deploy the new build. Required database tables are created automatically on first start.

### Updating and safely disabling plugins

Click **Commands** on an enabled plugin to view **Repair** (when needed), **Update**, and **Disable**:

![Commands for Scheduled jobs dialog showing Repair and Update commands along with disable guards citing a source file import and optional dependents](/assets/manual/foundation/plugins-commands-dialog.webp)

- **Update**: Run `pnpm nocobase plugin update <name>` (preview first with `--dry-run`); updated plugin Skills sync automatically afterward.
- **Disable without losing data**: Running `pnpm nocobase plugin unregister <name>` removes runtime registrations and keeps the package as a development dependency—**existing database tables and records are preserved**.
- **Built-in disable guards**: Before offering a disable command, the page checks both plugin dependencies and your application's source imports. If other enabled plugins require it, the page withholds the disable command and lists the exact order in which to disable dependents first; if your own code still imports it (such as `server/config/scheduler.ts`), it names the exact files to clean up first. Plugins that use it only **optionally** do not block disabling—they are noted so you know which extra features will turn off.

### Removing completely and deprecated plugin protection

- **Full removal**: When you no longer need a plugin or its local Skills, run `pnpm nocobase plugin remove <name>` to remove registrations, dependency declarations, and synchronized Skills under `.agents/skills/` (historical database tables are still left untouched for you to manage explicitly).
- **Deprecated plugin guard**: Plugins marked **Deprecated** (such as legacy approval, task center, or organization plugins) are refused by `plugin register` by default so new projects do not adopt retired packages. Only pass `--allow-deprecated` when explicitly maintaining a legacy setup.

## Permissions and live deployment behavior

- **Read-only access**: Opening **System settings › Plugins** requires page access, and loading the catalog requires **System › Plugins › View** (`foundation.plugins/read`, read-only with no database queries; scoped API keys can also read the list if granted).
- **Local development vs deployed builds**:
  - Under local `pnpm dev`, every refresh re-reads your workspace files so newly registered plugins show immediately after restarting.
  - On deployed builds, a banner notes that plugins must be enabled in the source project and redeployed. Because deployments do not include raw source files, copy commands into your source repo where the CLI verifies code imports before committing and deploying.

## Managing and customizing plugins with Agents

In day-to-day development, you rarely need to type commands manually. Preinstalled plugins already sync their Skills into `.agents/skills/`, so you can ask your local Agent in plain language:

```prompt
Check which plugins are currently enabled or preinstalled, then enable the Knowledge base plugin, sync Skills, restart the app, and confirm it appears in the menu and System settings.
```

```prompt
The Plugins page says Scheduled jobs is missing its CLI commands. Run the repair command, restart, and verify the warning clears.
```

When you need to customize a plugin's built-in page or API route (such as adding a custom field to the Users list), never edit `node_modules`. Ask your Agent to inspect `pnpm nocobase plugin eject <plugin> --list` and eject only the target unit into `client/overrides/` or `server/overrides/` so the rest of the plugin keeps following upgrades:

```prompt
List the ejectable pages and routes for the users plugin, eject the user list and edit drawer into our app source, and add an Employee ID field while keeping all other Users features following plugin upgrades.
```

## Related guides

- See how plugins plug into the four application UI areas: [Pages & menus](pages-and-menus.md)
- How local Agents reuse built-in and optional plugins: [Reusing foundation capabilities](../agent/built-in-capabilities.md)
- Grant page and action permissions for plugin settings: [Roles & permissions](roles-and-permissions.md)
- Build and deploy applications after changing plugins: [Deployment](../operations/deployment/overview.md) and [Upgrade](../operations/upgrade.md)
- Developer references for composition roots and building plugins: [Manage plugins](../../core/developing-apps/manage-plugins.md) and [Write your first plugin](../../core/extension-development/write-your-first-plugin.md)
