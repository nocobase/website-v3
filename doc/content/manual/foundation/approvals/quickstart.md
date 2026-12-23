---
title: Quick start
description: Describe what you need to an Agent to create an expense claim approval, enable it, then start and approve a request. Install Pro when you need it.
---

This walkthrough takes one expense claim approval from start to finish: the Agent creates it, you review and enable it, an employee starts a request, and a manager approves it.

Before you start, prepare:

- A NocoBase 3 application and its source directory, plus an Agent that can work in that directory, such as Claude Code or Codex.
- Accounts in the application: an employee, a manager, a finance reviewer, an accounts payable clerk and an administrator.

The result matches the example application [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim), so you can compare as you go.

## Describe what you need to the Agent

In the application's source directory, tell the Agent:

```prompt
Create an expense claim approval. Employees fill in a title, an expense type (travel, meals or office supplies), an amount in US dollars, the date and a description. The manager approves first. If the amount is over 1,000 dollars, finance approves next. Once approved, send a copy to accounts payable. The manager is mike, finance is fiona and accounts payable is carol.
```

Replace the usernames with accounts in your application. The Agent enables the Community Approvals plugin that comes with the default template, creates the approval, checks and tests it, and then tells you:

- the name of the approval and what the checks and tests found;
- anything you did not mention that it filled in by common practice;
- what you still need to decide, such as who handles a step.

Finally, ask the Agent to restart the application, and the new approval appears in approval management.

To enable the plugin without creating an approval yet, say:

```prompt
Enable the Approvals plugin for me.
```

It is enabled when **Approvals** appears both in the main menu and in System settings. To run the commands yourself, see [Install and register manually](../../../core/using-plugins/approvals/index.md#install-and-register-manually).

## Install Pro

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Pro provides the designer, online Agent, printing, transfers, delegation and more. Before you install it, you need:

- a NocoBase commercial license;
- [the commercial package registry configured](../../../core/developing-apps/overview.md#configure-the-commercial-package-registry) on the machine where the Agent runs. Configure the token yourself and never send it to the Agent.

Then tell the Agent:

```prompt
Install the Pro Approvals plugin for me.
```

After the restart, Pro is active when **New approval** appears in **System settings › Approvals**. Existing approvals and requests are kept.

The Agent also tries to install Pro when your requirements need it. Without a license, it tells you why it could not.

## Enable the approval

V1 of a new approval is already the current version, but the approval is not enabled yet, so other people cannot see it:

1. Open **System settings › Approvals** and, on the Flows tab, open the approval you just created (Expense claim in the example).
2. Check the fields, flow and handlers.
3. Click **Enable** in the header. In Pro, a confirmation dialog opens; keep **Also enable this approval flow** checked and confirm.

![The Flows tab of approval management, listing each approval's category, current version and status](/assets/manual/foundation/approvals/admin-flows.png)

## Start a request and approve it

1. Sign in as the employee, open **Approvals** in the main menu, click **Start an approval** and choose the expense claim.
2. Fill in the form and click **Submit**. The panel on the right shows which steps the request will go through and who handles them.

   ![The expense claim start form, with the steps for the current amount on the right](/assets/manual/foundation/approvals/start-form.png)

3. Sign in as the manager, open the request in Waiting for me, enter a comment and click **Approve**.
4. Back in the employee account, Started by me shows the request as approved. Accounts payable can see it in Copied to me.

When the amount is over 1,000 dollars, finance must also approve after the manager.

Next, [adjust the flow with an Agent](design-with-agent.md) to fit your own business, or learn how to [release approvals to other environments](versions.md#deliver-with-git).
