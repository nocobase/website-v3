---
title: Approvals
description: Ask a supervisor to approve a refund, a discount, a service extension or another exception before you promise it to a customer, and handle the approvals sent to you.
---

When a customer asks for something you cannot decide yourself, such as a refund or a discount, request approval before you promise it. A supervisor decides, and the result is recorded on the ticket.

![The approval list, showing the requests waiting for a decision](https://static-docs.nocobase.com/v3/apps/support/approvals.webp)

## Request approval

In **Approvals** in the ticket's right pane, click **New approval**. You can also create one on the **Approvals** page and choose the ticket there.

1. Choose the item: **Refund**, **Discount**, **Service extension**, **Out-of-scope support** or **Other**.
2. Describe what you are asking for and why. Add an **Amount** and files if they help.
3. **Submit for approval**, or **Save draft** and submit it later.

You do not choose an approver: every supervisor is notified, and any one of them decides.

While an approval is pending it cannot be changed, but you can **Withdraw** it. A withdrawn approval cannot be submitted again; create a new one if you still need it. An approval belongs to one ticket, which cannot be changed later.

The Agent never requests approval. When a customer asks for a refund or a discount, it hands the ticket to a support agent.

## Handle approvals

The number next to **Approvals** in the menu is how many are waiting for you. The page has three views: **Assigned to me**, **Created by me** and **All**. By default only supervisors can see All.

Open an approval and choose:

- **Approve**: a comment is optional.
- **Reject**: give the reason.
- **Return**: say what to change. The applicant edits the approval and submits it again.

The applicant is notified of the decision, and a line is added to the ticket's timeline.

> [!NOTE]
> Approving only records the decision. It does not refund or discount anything: the person responsible still does that, then replies to the customer.

You can comment on an approval at any stage. Comments cannot carry files; the applicant adds files while editing a draft or a returned approval.

## Statuses

| Status | Meaning |
| --- | --- |
| **Draft** | Not submitted yet. Only the applicant can see, edit or delete it; supervisors and administrators cannot open it |
| **Pending** | Waiting for a supervisor |
| **Returned** | Sent back to the applicant to change and submit again |
| **Approved**, **Rejected** | Decided |
| **Withdrawn** | Taken back by the applicant |
| **Terminated** | Ended by an administrator |

Only drafts can be deleted. A ticket with an approval, even a draft, cannot be deleted.

## Who can approve

Everyone with the **Supervisor** role is an approver. An administrator gives the role in **System settings › Users**; see [Roles and permissions](roles-and-permissions.md#assign-roles). While no one has it, approvals cannot be submitted.

A supervisor can also request approval. The request goes to every supervisor, including the one who made it.

## Pause approvals and resolve stuck ones

Both are for administrators, in **System settings › Approvals**:

- **Pause approvals**: turn off **Business approval** in the list of flows. No new approval can be submitted, and those in progress still finish.
- **Resolve a stuck approval**: **Needs attention** counts approvals that cannot move on, for example because no approver is left. Give someone the Supervisor role, or open the approval under **Items** and choose **Terminate** in its menu.
