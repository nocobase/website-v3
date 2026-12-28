---
title: Approvals developer reference
description: "An approvals reference for application developers: plugin packages and registration, approval center entry points, public extension APIs, and where to find approval directory files, hooks, custom actions, custom form pages and the command line."
deprecated: true
---

For using and managing approvals, see [Approvals](../../../manual/foundation/approvals/overview.md) in the user guide. This section is for developers who write approvals in the application repository or extend approvals with plugin code.

## Plugin packages and registration

| Package | Edition | Description |
| --- | --- | --- |
| `@nocobase/app-plugin-approvals` | Community | The approvals core: engine, approval center, approval management and local commands. Included in the default application template; needs to be registered |
| `@nocobase/app-plugin-approvals-pro` | Pro | A commercial extension registered together with the Community plugin: designer, online Agent, sync commands, custom form pages and more |

`pnpm nocobase plugin register approvals` (for Pro, `approvals approvals-pro`) writes the registration in three places: `server/plugins.ts`, `client/plugins.ts` and `cli/plugins.ts`. It also creates `server/config/approvals.ts` and registers the `approvals` section in `server/config/index.ts`; when Pro is registered too, that file uses `defineApprovalsProConfig()`. The command line registration also registers the build hook: without it the build can succeed, but the output leaves out the approval definitions. For the registration steps, see [Install and register manually](#install-and-register-manually).

The Approvals plugin shares no tables, routes or global names with the deprecated `@nocobase/app-plugin-approval` and `@nocobase/app-plugin-task-center`, so they can be installed in the same application; it neither reads nor migrates those plugins' data.

## Install and register manually

Usually an Agent does this; see [Quick start](../../../manual/foundation/approvals/quickstart.md). Follow these steps to do it yourself.

The default application template already includes the Community approvals package, but does not enable it automatically. From the application root, run:

```bash
pnpm nocobase plugin register approvals
```

This command writes the registration in three places (server, client and command line), creates the approvals configuration file `server/config/approvals.ts` and registers it in `server/config/index.ts`, and syncs the approval Skills into the application repository. Add `--dry-run` to see which files it would change first.

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

For Pro features such as the designer and the online Agent, register in two steps. The Pro package is installed from the NocoBase commercial package registry, so first [configure the registry](../../developing-apps/overview.md#configure-the-commercial-package-registry) on the machine that runs the command.

1. Install the packages used by the designer's code editor. They run in the application's own client, so keep them in its dependencies. pnpm installs missing peer dependencies by default; with that turned off, the client build fails when they are not listed:

   ```bash
   pnpm add @codemirror/commands @codemirror/lang-javascript @codemirror/lang-json @codemirror/language @codemirror/merge @codemirror/search @codemirror/state @codemirror/view @lezer/highlight
   ```

2. Register both plugins in one command, with the Community plugin first:

   ```bash
   pnpm nocobase plugin register approvals approvals-pro
   ```

   Use the same command in an application that already has Community registered; `server/config/approvals.ts` switches to the Pro configuration. If you have changed that file, the command keeps it and tells you. Switch it to `defineApprovalsProConfig()` yourself as shown in [Configuration and environment variables](cli.md#configuration-and-environment-variables).

After registering, the application contains the following. If something is missing, run the registration command again:

| Where | What you should see | If it is missing |
| --- | --- | --- |
| `package.json` | `@nocobase/app-plugin-approvals` in `dependencies` (and `@nocobase/app-plugin-approvals-pro` for Pro) | The plugin cannot be installed on deployment |
| `server/plugins.ts`, `client/plugins.ts` | The Approvals plugin registered in both; for Pro, the Pro plugin registered in both | No approval center, approval management or approval APIs; Pro features work on one side only |
| `cli/plugins.ts` | `@nocobase/app-plugin-approvals/cli` registered (and `@nocobase/app-plugin-approvals-pro/cli` for Pro) | No `approvals` commands; the build can succeed, but the output leaves out the approval definitions |
| `server/config/approvals.ts`, `server/config/index.ts` | The first exports `defineApprovalsConfig()` (`defineApprovalsProConfig()` for Pro), and the second registers `approvals` | `config check` does not recognize the `approvals` settings; Pro reports missing settings at startup. Run the registration command above again to add them |

Restart the application for the change to take effect.

## Approval center entry points

The approval center (`/approvals`) appears in the main menu by default, with the pending count. To adjust it, change the application's client configuration:

- In `appMenu`, hide the main menu entry with `hide('@nocobase/app-plugin-approvals:approvals')`.
- In `client/config/header-menu.ts`, add `headerAction('approval-flows-todo')` to show a to-do button in the header; its number is the count of pending tasks.

Approval management is at `/settings/approvals`, and the role needs access to that page. In addition, the "Flows" tab (`/settings/approvals/flows`) and the designer need "View approval flows", and the "Items" tab (`/settings/approvals/items`) needs "View all approvals".

## Extension APIs

| Entry | Export | Purpose |
| --- | --- | --- |
| `@nocobase/app-plugin-approvals/hooks` | `defineHook` | Declare hooks in `hooks/*.ts` of an approval directory; see [Hooks and notification events](hooks.md) |
| `@nocobase/app-plugin-approvals/server` | `registerApprovalAction` | Register a custom approval action; see [Approval actions](actions.md#add-a-custom-approval-action) |
| | `registerApprovalNoticeEvent` | Register a custom notification event; see [Custom notification events](hooks.md#custom-notification-events) |
| | `defineApprovalFunction`, `approvalFunctionsToken` | Define and register server functions that hooks can call; see [Call server functions](hooks.md#call-server-functions) and [Call external services](hooks.md#call-external-services) |
| | `defineApprovalsConfig` | Define the `approvals` configuration section in `server/config/approvals.ts`, generated when you register the plugin; see [Configuration and environment variables](cli.md#configuration-and-environment-variables) |
| `@nocobase/app-plugin-approvals/client` | `registerApprovalActionButton` | Register a custom action's button |
| | `ApprovalTaskBoxView`, `useTaskCounts` | Reuse the approval center's lists and counts in extension pages |

Register extensions in your plugin's Provider. The registration functions for buttons, actions and notification events return an unregister function or handle to call on shutdown; server functions go away with the application container and need no unregistering. You do not need to override the approval pages or APIs.

## In this section

| Page | Contents |
| --- | --- |
| [Approval directory files](files.md) | The format of each file in `approvals/<key>/`, and test cases |
| [Hooks and notification events](hooks.md) | When hooks run and how to write them, reading and writing business data, calling external services, built-in notification events, custom notification events |
| [Approval actions](actions.md) | Built-in actions and settings for each role, adding and testing custom approval actions |
| [Custom form pages](form-pages.md) | Pro: write form pages for steps with `steps/*.tsx` |
| [Command line and configuration](cli.md) | Local commands and application CLI commands, `config.yml` settings, permissions, error codes |
