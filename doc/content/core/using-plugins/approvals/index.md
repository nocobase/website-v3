---
title: Approvals developer reference
description: "An approvals reference for application developers: plugin packages and registration, approval center entry points, public extension APIs, and where to find approval directory files, hooks, custom actions, custom form pages and the command line."
---

For using and managing approvals, see [Approvals](../../../manual/foundation/approvals/overview.md) in the user guide. This section is for developers who write approvals in the application repository or extend approvals with plugin code.

## Plugin packages and registration

| Package | Edition | Description |
| --- | --- | --- |
| `@nocobase/app-plugin-approvals` | Community | The approvals core: engine, approval center, approval management and local commands. Included in the default application template; needs to be registered |
| `@nocobase/app-plugin-approvals-pro` | Pro | A commercial extension registered together with the Community plugin: designer, online Agent, sync commands, custom form pages and more |

`pnpm nocobase plugin register approvals` (for Pro, `approvals approvals-pro`) writes the registration in three places: `server/plugins.ts`, `client/plugins.ts` and `cli/plugins.ts`. It also creates `server/config/approvals.ts` and registers the `approvals` section in `server/config/index.ts`; when Pro is registered too, that file uses `defineApprovalsProConfig()`. The command line registration also registers the build hook: without it the build can succeed, but the output leaves out the approval definitions. For the registration steps, see [Quick start](../../../manual/foundation/approvals/quickstart.md#register-the-plugins).

The Approvals plugin shares no tables, routes or global names with the deprecated `@nocobase/app-plugin-approval` and `@nocobase/app-plugin-task-center`, so they can be installed in the same application; it neither reads nor migrates those plugins' data.

## Approval center entry points

The approval center (`/approvals`) appears in the main menu by default, with the pending count. To adjust it, change the application's client configuration:

- In `appMenu`, hide the main menu entry with `hide('@nocobase/app-plugin-approvals:approvals')`.
- In `client/config/header-menu.ts`, add `headerAction('approval-flows-todo')` to show a to-do button in the header; its number is the count of pending tasks.

Approval management is at `/settings/approvals`: the "Flows" tab (`/settings/approvals/flows`) and the designer need "View approval flows", and the "Items" tab (`/settings/approvals/items`) needs "View all approvals".

## Extension APIs

| Entry | Export | Purpose |
| --- | --- | --- |
| `@nocobase/app-plugin-approvals/hooks` | `defineHook` | Declare hooks in `hooks/*.ts` of an approval directory; see [Hooks and notification events](hooks.md) |
| `@nocobase/app-plugin-approvals/server` | `registerApprovalAction` | Register a custom approval action; see [Approval actions](actions.md#add-a-custom-approval-action) |
| | `registerApprovalNoticeEvent` | Register a custom notification event; see [Custom notification events](hooks.md#custom-notification-events) |
| | `defineApprovalFunction`, `approvalFunctionsToken` | Define and register server functions that hooks can call; see [Call server functions](hooks.md#call-server-functions) |
| | `defineApprovalsConfig` | Define the `approvals` configuration section in `server/config/approvals.ts`, generated when you register the plugin; see [Configuration and environment variables](cli.md#configuration-and-environment-variables) |
| `@nocobase/app-plugin-approvals/client` | `registerApprovalActionButton` | Register a custom action's button |
| | `ApprovalTaskBoxView`, `useTaskCounts` | Reuse the approval center's lists and counts in extension pages |

Register extensions in your plugin's Provider. The registration functions for buttons, actions and notification events return an unregister function or handle to call on shutdown; server functions go away with the application container and need no unregistering. You do not need to override the approval pages or APIs.

## In this section

| Page | Contents |
| --- | --- |
| [Approval directory files](files.md) | The format of each file in `approvals/<key>/`, and test cases |
| [Hooks and notification events](hooks.md) | When hooks run and how to write them, reading and writing business data, built-in notification events, custom notification events |
| [Approval actions](actions.md) | Built-in actions and settings for each role, adding and testing custom approval actions |
| [Custom form pages](form-pages.md) | Pro: write form pages for steps with `steps/*.tsx` |
| [Command line and configuration](cli.md) | Local commands and application CLI commands, `config.yml` settings, permissions, error codes |
