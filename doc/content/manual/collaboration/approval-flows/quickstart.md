---
title: Quick start
description: Register the Approvals plugin, generate a leave approval from one sentence with an Agent, activate it and take one approval request through to approval.
---

This walkthrough registers the plugin, has an Agent generate a leave approval, activates it, and then has an employee start a request that a department manager approves. You need a NocoBase 3 application and its source directory. Register the Community plugin for the Community features, or both plugins for the Pro features. The account working in approval management needs the View and Publish approval permissions; administrator accounts have them by default.

## Register the plugin

Both approval packages are installed from the NocoBase commercial package registry; they are not on the public npm registry. Before registering, configure the registry on the machine that runs the commands, with a token that can download both packages. See [Configure the commercial package registry](../../../core/developing-apps/overview.md#configure-the-commercial-package-registry). Applications created from the Professional or Enterprise template already have both packages preinstalled, but preinstalling does not enable a plugin, so you still register them.

For the Community features only, run from the application root:

```bash
pnpm nocobase plugin register approvals
```

For Pro features such as the designer and the online Agent, register both plugins in one command, with the Community plugin first:

```bash
pnpm nocobase plugin register approvals approvals-pro
```

The command installs the packages (a preinstalled package is installed into `dependencies` at the version recorded in `package.json`), writes the server, client and CLI registrations, and syncs the plugins' approval Skills into the application repository. Add `--dry-run` to see which files it would change first.

If the application was not created from the Professional or Enterprise template, install the packages the designer's code editor uses before registering the Pro plugin, at versions the Pro plugin's `peerDependencies` accept. Without them the client build cannot resolve these packages:

```bash
pnpm add @codemirror/commands @codemirror/lang-javascript @codemirror/lang-json @codemirror/language @codemirror/merge @codemirror/search @codemirror/state @codemirror/view @lezer/highlight
```

After registering, check the following. Missing any one leaves the setup incomplete:

| Where | What you should see | If it is missing |
| --- | --- | --- |
| `package.json` | `@nocobase/app-plugin-approvals` in `dependencies` (and `@nocobase/app-plugin-approvals-pro` for Pro) | The plugin is not installed on deployment |
| `server/plugins.ts`, `client/plugins.ts` | The Approvals plugin registered in both; for Pro, the Pro plugin registered in both | No Todo center, approval management or approval APIs; Pro features work on one side only |
| `cli/plugins.ts` | A default export of `@nocobase/app-plugin-approvals/cli` (and `@nocobase/app-plugin-approvals-pro/cli` for Pro) | No `approvals` commands; a build can succeed but leaves the approval definitions out. Without the Pro entry, offline checks do not recognize Pro settings |

We recommend also registering the approvals configuration section in `server/config/index.ts`, so `pnpm nocobase config check` validates the `approvals` section of `config.yml`. See [Reference](reference.md#configuration-and-environment-variables).

Restart the application. A **Todo center** button in the top right of the header and **Approvals** in System settings show that the plugin is registered.

## Generate a leave approval with an Agent

In the application repository, tell a local coding agent such as Claude Code or Codex. This works with Community and Pro:

```prompt
Create a leave approval: employees fill in the leave type, start date, end date, number of days and reason, and can upload supporting documents. The department manager approves first, then HR gets a copy.
```

If the application has no matching "department manager" or "HR" role, the Agent asks who should handle those steps before it continues. The Agent writes the approval directory under `approvals/leave/`, runs the checks and tests, and replies with:

- the new approval's name and key;
- the check and test results;
- what it filled in by common practice, such as field descriptions and the approval request title, for you to adjust;
- anything left for you, such as assigning people to a step.

Restart the application (during development, restart `pnpm dev`) and it imports the approval.

With Pro you can also use the in-app online Agent: open **System settings › Approvals**, click **✦ Describe it to the Agent** on the Flows tab and give the same request. The online Agent creates a candidate version in the application directly, without a restart. See [the two ways to use an Agent](design-with-agent.md#two-ways-to-work).

## Activate and open submissions

Once the new approval is imported, V1 is the current version, but the approval is disabled and nobody else can see it yet:

1. Open the Flows tab of **System settings › Approvals**, find the leave approval and open it to review the fields, the flow and the handlers.
2. Turn on the switch in the leave approval's row.

With Pro in an environment that allows online editing (the default during development), an import or the online Agent produces a candidate version waiting to be enabled instead. Open the designer; if the header says there are problems to resolve, open them and fix each one. Then click **Enable** in the header, review the change summary, the data it accesses and the latest test results in the confirmation dialog, keep **Also enable this approval flow** checked and confirm. If you enable the version without that option, the approval stays disabled.

## Start a request and approve it

1. Sign in as an employee, click **Todo center** in the header, then **Start an approval**, and choose the leave approval.
2. Fill in the form and click **Submit**. The approval flow beside the form shows which steps the request will go through and who handles each one.
3. Sign in as the department manager, open the request from **Waiting for me** in the Todo center and click **Approve**.
4. Back in the employee's account, **Started by me** shows the request as approved, and HR finds it in **Copied to me**.

Next: adapt the approval to your business with [Create and adjust flows with an Agent](design-with-agent.md), or prepare to ship it with your application to other environments with [Versions, publishing and delivery](versions.md).
