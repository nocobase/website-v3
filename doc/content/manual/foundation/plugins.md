---
title: Plugins
metaDescription: Understand how NocoBase delivers built-in and commercial capabilities as source-tracked plugins, how to enable, update, and disable them, and how to inspect status in System settings › Plugins.
---

NocoBase's built-in capabilities and commercial extensions (such as Approvals, Knowledge Base, Template Printing, Audit Logs, and Multi-tenancy) are delivered as **plugins**. Unlike runtime hot-swap systems, **NocoBase plugins are part of your application source and dependencies**: enabling a plugin adds it to `package.json` and registers its client, server, or CLI entrypoints statically so everything stays under Git, typechecking, tests, and builds.

## Enable, update, and disable plugins

In day-to-day work you do not need to memorize package names or CLI commands—simply describe the business capability to your coding agent and it checks and enables the right plugin for you. When running commands manually in your **application source directory**:

- **Enable**: Run `pnpm nocobase plugin register <name>` (missing prerequisites are wired in order). Restart `pnpm dev` locally, or rebuild and deploy for production.
- **Update**: Run `pnpm nocobase plugin update <name>`; bundled Skills sync automatically.
- **Disable or remove**: Run `pnpm nocobase plugin unregister <name>` to remove runtime registration, or `pnpm nocobase plugin remove <name>` to remove the dependency and Skills as well.

Three safeguards apply when changing plugins:

- **Dependency guardrails**: If another enabled plugin or your business source still imports the plugin, disabling is blocked with the exact plugins or file paths to clear first.
- **Historical data is preserved**: Disabling or removing a plugin never drops existing database tables or records automatically.
- **Production is read-only**: Deployed artifacts do not include source files. Always change plugins in the source repository, commit, and redeploy.

## Extensions and partial eject

When a built-in plugin needs business-specific behavior, progress from lightest to deepest:

- **Extension points first**: Most adjustments (copy overrides, extra fields, lifecycle hooks, custom providers) work via plugin options and service APIs without affecting future upgrades.
- **Partial source eject (`plugin eject`)**: To customize a single plugin page or route (such as adding company-specific columns to the Users screen), eject only that unit into your project while the rest of the plugin keeps upgrading normally. After upgrades, `pnpm nocobase plugin eject --status` lists any ejected units whose upstream changed.
- **Cross-project internal plugins**: Package shared domain modules (like a common contracts engine or ERP connector) as internal plugins so each project pins and upgrades versions independently.

## View status in System settings

Open **System settings › Plugins** (`/main/settings/plugins`) to audit every enabled, preinstalled, or misconfigured plugin and copy ready-to-run register, repair, update, or disable commands (commercial plugins show **Professional** or **Enterprise** badges, and items needing attention float to the top):

![System settings › Plugins showing enabled, preinstalled, and attention states](https://static-docs.nocobase.com/v3/manual/foundation/plugins-overview-v2.webp)

| Status | Meaning |
| --- | --- |
| **Enabled** | Declared in `dependencies` and all required entrypoints are registered |
| **Not enabled (preinstalled)** | Included in `devDependencies` by the template for quick local activation, excluded from production builds |
| **Needs attention** | Missing an entrypoint (client, server, or CLI) or a required dependency; open **Commands** to run **Repair** or ask your coding agent to fix it |

## Related documentation

- Verify how Coding Agents reuse and locally customize built-in capabilities: [Reusing and customizing built-in capabilities](../agent/built-in-capabilities.md)
- Upgrade NocoBase versions or switch to Professional and Enterprise: [Upgrading versions](../operations/upgrade.md)
- Developer reference for authoring reusable plugins and ejectable units: [Develop › When to write a plugin](../../develop/plugins/start/when-to-write.md), [Source customization](../../develop/plugins/delivery/source-customization.md)
