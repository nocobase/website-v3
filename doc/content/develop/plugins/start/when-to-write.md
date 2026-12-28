---
title: When to write a plugin
metaDescription: Decide when to extract a NocoBase 3 feature into a plugin for cross-app reuse or single-app modularity, and understand local plugin development inside an App workspace.
---

In NocoBase 3, a plugin packages a feature as an independent module that an App adopts on demand. There are two main reasons to write a plugin: **code reuse** across applications and **modular organization** within one application. Either one is enough to justify a plugin.

## 1. Code reuse

When multiple applications share the same capability, extract the common part into a plugin instead of copying code across repositories.

For example, if several business apps integrate with the same SMS provider, encapsulate message delivery, provider configuration, and error handling inside one plugin. Each app decides when to trigger notifications (orders, approvals, alerts) while sharing one maintained implementation.

Bug fixes and enhancements stay centralized in the plugin, and apps upgrade on their own schedule. Plugins expose stable public contracts; each App owns its business wiring and configuration.

Before building a new plugin, verify whether an existing built-in or community plugin already covers the capability (see [Building and publishing](../delivery/build-and-publish.md)).

## 2. Modular code organization

Even with a single App, plugins help keep growing domains cleanly separated. Grouping related pages, routes, services, and database migrations inside one package clarifies boundaries and eases ownership and upgrades.

For example, an application with orders, inventory, and reporting can organize each domain under `packages/`:

```text
my-app/
├── client/                        # App UI composition and entrypoints
├── server/                        # App server composition and entrypoints
├── packages/
│   ├── app-plugin-orders/         # Orders module
│   ├── app-plugin-inventory/      # Inventory module
│   └── app-plugin-reports/        # Reports module
├── package.json
└── pnpm-workspace.yaml
```

Each plugin maintains its own implementation, public entrypoints, configuration, and tests, while the App decides which plugins to register and how to compose them. When plugins collaborate (for example, reports reading order data), communicate through exported ServiceTokens or documented HTTP endpoints rather than importing private source files.

## Develop plugins inside an App

Start by creating and installing an application (see [Create and start an app](../../../manual/start/create-and-start.md)). Applications support pnpm workspaces out of the box: local plugins live under `packages/`, link via `workspace:*`, and develop, test, and build together with the App—no NocoBase framework checkout required.

**A local plugin can serve just the current App without publishing to npm.** Publish it only when multiple repositories need independent versioning and distribution. A plugin's scope matches its feature: it can ship a single CLI command or reusable components, or combine client pages, server APIs, jobs, and database migrations.

## Choose the right structure

Plugins are one organizational tool among several. Simple app-specific pages and workflows belong directly in the App; pure helper functions or shared types work well as ordinary modules or shared utility packages. Choose a plugin when you want a self-contained, opt-in capability with clear runtime boundaries or cross-app reuse.

- Next, follow [Write your first plugin](first-plugin.md) to scaffold a plugin and walk through API routes, pages, menus, tests, and App registration end to end.
- After running your first plugin, review [Plugin structure](plugin-structure.md) for the full directory layout, capability mapping, dependency rules, and build boundaries.
- When you are ready to share and version across apps, read [Building and publishing](../delivery/build-and-publish.md).
