---
title: Quick start
description: Build an expense claim approval with Community. Describe it to an Agent, enable it, then start and approve a request. Install Pro when you need it.
---

Build an expense claim approval with Community, from creating and enabling it to an approved request. Before you start, prepare:

- A NocoBase 3 application and its source directory, plus an Agent that can work in that directory, such as Claude Code or Codex.
- Accounts in the application: an administrator, an employee, a manager, a finance reviewer and an accounts payable clerk.

The result matches the example application [approvals-expense-claim](https://github.com/nocobase/docs-examples-v3/tree/3123e46257239b0e93dac66ae5ea7091bddb4d24/apps/approvals-expense-claim), so you can compare as you go.

## Describe what you need to the Agent

In the application's source directory, send the following request to the Agent, replacing the usernames with accounts in the application:

```prompt
Create an expense claim approval. Employees fill in a title, an expense type (travel, meals or office supplies), an amount in US dollars, the date and a description. The manager approves first. If the amount is over 1,000 dollars, finance approves next. Once approved, send a copy to accounts payable. The manager is mike, finance is fiona and accounts payable is carol.
```

The Agent enables the Approvals plugin, creates the approval, runs checks and tests, and returns:

- the name of the approval and what the checks and tests found;
- details not specified in the prompt that were filled in by common practice;
- decisions that still require human confirmation, such as who handles a step.

Finally, ask the Agent to restart the application, and the new approval appears in approval management.

To enable only the plugin, say "Enable the Approvals plugin for me". To run the commands yourself, see [Install and register manually](../../../core/using-plugins/approvals/index.md#install-and-register-manually).

## Enable the approval

V1 of a new approval is already the current version, but the approval is not enabled yet, so other people cannot start it:

1. As an administrator, open **System settings › Approvals** and, on the Flows tab, open the approval you just created (Expense claim in the example).
2. Check the fields, flow and handlers.
3. Click **Enable** in the header.

![The Flows tab of approval management, listing each approval's category, current version and status](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-flows-20261225.webp)

## Complete one request

1. Sign in as the employee, open **Approvals** in the main menu, click **Start an approval** and choose the expense claim.
2. Fill in the form, check the steps and handlers shown on the right, and click **Submit**.

   ![The expense claim start form, with the numbered steps for the current amount on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/start-form-20261225.webp)

3. Sign in as the manager, open the request in **Waiting for me**, enter a comment and click **Approve**.
4. If the amount is over 1,000 dollars, approve once more as finance.
5. Back in the employee account, **Started by me** shows the request as approved. Accounts payable can see it in **Copied to me**.

Next, [design a flow with an Agent](design-with-agent.md) for actual business scenarios, or learn how to [deliver approvals to other environments with Git](versions.md#git-delivery).

## Install Pro (optional)

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Install Pro when you need the designer, online Agent, transfers, delegation or printing. Prepare:

- a NocoBase commercial license;
- [the commercial package registry configured](../../operations/upgrade.md#switch-to-professional-or-enterprise) on the machine where the Agent runs. Administrators should configure the token directly and never send it to the Agent.

Then tell the Agent:

```prompt
Install the Pro Approvals plugin for me.
```

After the restart, Pro is active when **New approval** appears in **System settings › Approvals**. Existing approvals and requests are kept.

### Simulate submissions in the designer

Continue with the expense claim approval created above to try Pro's visual designer and dry-run simulation:

1. Open the expense claim approval in **System settings › Approvals** to enter the flow designer and review the manager step and amount-based finance branch.

   ![The diagram on the Flow design tab: a manager review and a finance review by amount, with the start node's settings on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261225.webp)

2. Click **Simulate** in the header, select the employee account as the submitter and enter `1500` as the amount. Confirm that the path on the right goes through both manager and finance reviews. Change the amount to `800` and confirm it passes through the manager only. Simulating creates no real requests.

   ![Simulating a submission: after data is entered, the steps and handlers it goes through are shown](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-sim-20261225.webp)

### Add Pro capabilities with the online Agent

The online Agent needs a chat model. First [add a service and enable a chat model](../models.md#setup-and-operational-essentials) in **System settings › AI › Model services**. A new Agent has no approval management permission by default, so an administrator also needs to open it in **System settings › AI › Agents**, choose **Custom scope** under **Action permissions**, and select "View approval flows" and "Manage approval flows"; see [Online Agent permissions and limits](design-with-agent.md#online-agent-permissions-and-limits). Then use the online Agent directly in the browser to add Pro capabilities to the existing approval:

1. In the expense claim designer, click **Ask Agent** and send:

   ```prompt
   Change the finance review threshold to 1,500 dollars and allow finance to add signers during review.
   ```

2. Because V1 already has a request, the online Agent copies it into a V2 draft and runs tests. In the designer, verify the version number, updated amount condition and the finance step marked `Changed`.

   ![A V2 draft in the designer, with the version number, amount condition and finance review marked](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-version-20261226.webp)

3. Review the test results and click **Use this version** to activate V2. When finance opens a pending task in the approval center, Pro actions such as **Transfer** and **Add signer** are available under **More** on the task card.

   ![The Pro task card in the two-pane approval center: the More menu provides Transfer, and custom actions or Add signer appear when enabled on the step](https://static-docs.nocobase.com/v3/manual/foundation/approvals/task-more-menu-20261225.webp)

## Next steps

- Design and evolve approval flows with local or online Agents: [Design with an Agent](design-with-agent.md)
- Configure forms, conditions, handlers, and node notifications visually: [Flow designer](designer.md)
- Submit requests, process tasks, and print records in daily use: [Approval center](center.md)
