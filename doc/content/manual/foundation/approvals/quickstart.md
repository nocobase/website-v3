---
title: Quick start
description: Register the Approvals plugin, generate an expense claim approval with a local Agent, enable it, then start a request and approve it.
---

Starting from registering the plugin, you will have a local coding agent generate an expense claim approval, enable it, and then have an employee submit a request that a manager approves.

Before you start, you need:

- A NocoBase 3 application and its source directory.
- A few accounts in the application: one each for an employee (the applicant), a manager, finance and accounts payable, plus an administrator account. The account working in approval management needs permission to view and configure approvals; administrator accounts have both by default. The approval names its handlers by username, so create these accounts before the application imports the approval.

The result matches the example application [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/15566c541867c015ed1d24ad805983caf76b686f/apps/approvals-expense-claim), which you can compare against; you can also create its four demo accounts.

## Register the plugins

The default application template already includes the Community approvals package, but does not enable it automatically. From the application root, run:

```bash
pnpm nocobase plugin register approvals
```

This command writes the registration in three places (server, client and command line), creates the approvals configuration file `server/config/approvals.ts` and registers it in `server/config/index.ts`, and syncs the approval Skills into the application repository. Add `--dry-run` to see which files it would change first.

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

For Pro features such as the designer and the online Agent, register in two steps. The Pro package is installed from the NocoBase commercial package registry, so first [configure the registry](../../../core/developing-apps/overview.md#configure-the-commercial-package-registry) on the machine that runs the command.

1. Install the packages used by the designer's code editor. They run in the application's own client, so keep them in its dependencies. pnpm installs missing peer dependencies by default; with that turned off, the client build fails when they are not listed:

   ```bash
   pnpm add @codemirror/commands @codemirror/lang-javascript @codemirror/lang-json @codemirror/language @codemirror/merge @codemirror/search @codemirror/state @codemirror/view @lezer/highlight
   ```

2. Register both plugins in one command, with the Community plugin first:

   ```bash
   pnpm nocobase plugin register approvals approvals-pro
   ```

   Use the same command in an application that already has Community registered; `server/config/approvals.ts` switches to the Pro configuration. If you have changed that file, the command keeps it and tells you. Switch it to `defineApprovalsProConfig()` yourself as shown in [Command line and configuration](../../../core/using-plugins/approvals/cli.md#configuration-and-environment-variables).

After registering, check the following places. Missing any one leaves the setup incomplete:

| Where | What you should see | If it is missing |
| --- | --- | --- |
| `package.json` | `@nocobase/app-plugin-approvals` in `dependencies` (and `@nocobase/app-plugin-approvals-pro` for Pro) | The plugin cannot be installed on deployment |
| `server/plugins.ts`, `client/plugins.ts` | The Approvals plugin registered in both; for Pro, the Pro plugin registered in both | No approval center, approval management or approval APIs; Pro features work on one side only |
| `cli/plugins.ts` | `@nocobase/app-plugin-approvals/cli` registered (and `@nocobase/app-plugin-approvals-pro/cli` for Pro) | No `approvals` commands; the build can succeed, but the output leaves out the approval definitions |
| `server/config/approvals.ts`, `server/config/index.ts` | The first exports `defineApprovalsConfig()` (`defineApprovalsProConfig()` for Pro), and the second registers `approvals` | `config check` does not recognize the `approvals` settings; Pro reports missing settings at startup. Run the registration command above again to add them |

Restart the application. **Approvals** in the main menu and **Approvals** in System settings show that registration succeeded.

## Generate an expense claim approval with an Agent

In the application repository, tell a local coding agent (such as Claude Code or Codex). This works with both Community and Pro:

```prompt
Create an expense claim approval: employees fill in a title, expense type (travel, meals, office supplies), amount in US dollars, date and description. The manager approves first; if the amount is over $1,000, finance approves next. Once approved, send a copy to accounts payable.
```

If the application has no matching manager, finance or accounts payable people, the Agent first asks you who should handle those steps. After you confirm, it writes the approval directory under `approvals/expense-claim/`, runs the checks and test cases, and then tells you:

- the new approval's name and key;
- the check and test results;
- what it added by common practice, such as field descriptions and the request title;
- anything left for you, such as assigning people to a step.

Restart the application (during development, restart `pnpm dev`) and it imports the approval.

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

With Pro you can also complete this step with the online Agent in the application, without restarting. See [Create and adjust flows with an Agent](design-with-agent.md#use-the-online-agent-in-the-application).

## Enable the approval

Once the new approval is imported, V1 is the current version, but submissions are closed and nobody else can see it yet:

1. Open **System settings › Approvals**, find the expense claim approval you just generated on the "Flows" tab ("Expense claim" in the example) and open its version page to review the fields, flow and handlers. In Community, the version page is read-only.
2. Click **Enable** in the version page header. The approval is now open for submissions. Pro opens the designer instead, which also has **Enable** in its header; check the option to enable the approval in the confirmation dialog.

![The "Flows" tab of approval management, listing each approval's category, current version and enabled status](/assets/manual/foundation/approvals/admin-flows.png)

Changes you deliver after this do not take effect directly; they become candidate versions waiting to be activated. See [Versions and delivery](versions.md).

## Start a request and approve it

1. Sign in as an employee, open **Approvals** in the main menu, click **Start an approval** and choose the expense claim approval.
2. Fill in the form and click **Submit**. The approval flow beside the form shows which steps this request will go through and who handles each one.

   ![The expense claim start form, with the steps the request will go through for the current amount on the right](/assets/manual/foundation/approvals/start-form.png)

3. Sign in as the manager, open the request in **Waiting for me**, enter a comment and click **Approve**.
4. Back in the employee's account, **Started by me** shows the request as "Approved"; accounts payable can see it in **Copied to me**. For amounts over $1,000, finance also approves after the manager.

Next: adapt this approval to your business with [Create and adjust flows with an Agent](design-with-agent.md), or ship it with the application to other environments with [Versions and delivery](versions.md).
