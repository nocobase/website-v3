---
title: Quick start
description: Register the Approvals plugin, generate a leave approval from one sentence with an Agent, activate it and take one approval request through to approval.
---

This walkthrough registers the plugin, has an Agent generate a leave approval, activates it, and then has an employee start a request that a department manager approves. You need a NocoBase 3 application on the Professional or Enterprise edition and its source directory. The account working in approval management needs the View, Create, Design and Publish approval permissions; administrator accounts have them by default.

## Register the plugin

From the application root, run:

```bash
pnpm nocobase plugin register approval-flows
```

Then check all three registrations. Missing any one of them leaves the setup incomplete:

| Where | What you should see | If it is missing |
| --- | --- | --- |
| `package.json` | `@nocobase/app-plugin-approval-flows` in `dependencies` | Deployments do not install the plugin |
| `server/plugins.ts`, `client/plugins.ts` | The Approvals plugin registered in both | No Todo center, approval management or approval APIs |
| `cli/plugins.ts` | A default export from `@nocobase/app-plugin-approval-flows/cli` | No `approval-flows` commands; a build can succeed without the approval definitions |

Also register the approvals configuration section in `server/config/index.ts`, so `pnpm nocobase config check` can check the `approvals` section of `config.yml`. See [Reference](reference.md#configuration-and-environment-variables).

Restart the application. A **Todo center** button in the top right of the header and **Approvals** in System settings show that the plugin is registered.

## Generate a leave approval with an Agent

Both the online Agent and a local Coding Agent can do this step; see [Create and adjust flows with an Agent](design-with-agent.md#two-ways-to-work) for the differences. With the online Agent, open **System settings › Approvals** and click **✦ Describe it to the Agent** on the Flows tab. With a local Coding Agent, ask it in the application repository.

```prompt
Create a leave approval. Employees fill in the leave type, start date, end date, number of days and a reason, and can attach supporting documents. Their department manager approves it, and HR gets a copy once it is approved.
```

If the application has no matching department manager or HR role, the Agent first asks who should handle those steps. When it finishes, the Agent replies with:

- The new approval's name, key and candidate version (V1 for a new approval), with a link to the designer.
- The check results, the simulated paths and the test results.
- What it filled in from common practice, such as field help texts and the request title, for you to adjust.
- What is left for you, such as assigning people to a step or reviewing and enabling the version.

## Activate and open submissions

1. Open the designer link from the Agent and review the fields, the flow and the handlers. If the header says there are problems to resolve, open them and fix each one.
2. Click **Enable** in the header. The confirmation dialog lists this version's change summary, the data it accesses and its latest test results.
3. Keep **Also enable this approval flow** checked and confirm.

V1 is now the current version and the approval accepts submissions. If you enable the version without that option, the approval stays disabled and nobody else can see it.

## Start a request and approve it

1. Sign in as an employee, click **Todo center** in the header, then **Start an approval**, and choose the leave approval.
2. Fill in the form and click **Submit**. The approval flow beside the form shows which steps the request will go through and who handles each one.
3. Sign in as the department manager, open the request from **Waiting for me** in the Todo center and click **Approve**.
4. Back in the employee's account, **Started by me** shows the request as approved, and HR finds it in **Copied to me**.

Next: adapt the approval to your business with [Create and adjust flows with an Agent](design-with-agent.md), or prepare to ship it with your application to other environments with [Versions, publishing and delivery](versions.md).
