---
title: Approval center
description: "Start approvals, follow progress, withdraw or cancel requests, handle tasks, set up delegation, view copies, and print and export requests in the approval center."
---

Click **Approvals** in the main menu to open the approval center. Every signed-in user has access, and you see only requests related to you. The approval center uses a two-pane workspace—a sidebar, a request list and the selected document beside it—so you can move through items with `J` and `K`. Badges in the menu and sidebar show pending tasks, returned requests and unread copies.

| List | What it contains |
| --- | --- |
| Waiting for me | Requests waiting for you to handle (including tasks delegated to you, labeled with the delegator) |
| Started by me | Requests you submitted, your drafts, and returned or withdrawn requests under the Returned tab |
| Handled by me | Requests you have handled |
| Copied to me | Requests copied to you |
| Delegated by me (Pro) | Requests handled by your delegates, with tabs for Needs assignee, Pending and Handled |

## Start an approval

1. Click **Start an approval** and search for the approval or find it by category.
2. Fill in the form and check the steps and handlers shown beside it.
3. Click **Submit**.

![The start form, with the numbered expected approval flow shown on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/start-form-20261225.webp)

Not finished yet? Click **Save draft**, then continue or delete it later under **Started by me › Drafts**. When a flow (such as a manual [Subflow](nodes.md#subflow) step) creates a draft for you to complete, it appears in **Started by me › Drafts** labeled **To submit** with a red count on the tab and a link to the parent request.

## Follow progress

Open the request in Started by me. The progress bar shows which step it is at and who it is waiting for, and Activity shows each person's comment and time.

- **Remind the handler** (Pro): click **Remind**, at most once an hour for each request.
- **Revise a returned request**: open it under the Returned tab in **Started by me**, make your changes and click **Resubmit**. The flow starts over.
- **Parallel approval and subflow progress** (Pro): for a [Parallel approval](nodes.md#parallel-approval), Progress and Activity group each branch with its status, comments, and early-closed state; for a [Subflow](nodes.md#subflow), Activity shows the child approval's status, returned results, and a direct link when you have access to open it. Canceling, terminating, or discarding a subflow-linked child request first explains what will happen to the parent.

You are notified when your request is approved, rejected or returned.

![Parent request Activity in the two-pane approval center: waiting on the Advance petty cash subflow step and showing the linked Petty cash request status](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-subflow-activity-20261231.webp)

![A returned request in the two-pane workspace: selected under Started by me › Returned, with who returned it and their comment at the top](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-returned-20261225.webp)

### Withdraw or cancel

**Withdraw** takes a request back so that you can change it. **Cancel request** drops it for good. To give up a request in progress, withdraw it first, then cancel it.

| | Withdraw | Cancel request |
| --- | --- | --- |
| When you can use it | While in progress | After withdrawing or a return |
| Afterwards | Revise and resubmit | Ended, cannot be resubmitted |
| Business quota it holds | Still held | Released |

- By default, you can withdraw only before anyone has handled the request. Transferring and adding a signer also count. If you cannot withdraw, hover over the button to see why.
- The last row applies to approvals that hold a quota, such as a budget or leave balance, as soon as you submit; the details depend on the approval's settings. If you will not submit again, cancel the request so that the quota is released.

![A request the applicant withdrew under Started by me › Returned: it can be changed and resubmitted, or canceled](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-withdrawn-20261225.webp)

## Handle tasks

1. Select a request in **Waiting for me** and review the content on the right.
2. Enter your **Approval comment**.
3. Choose an action and confirm; the list moves on to the next task automatically, or use `J` and `K` to switch items.

![A request opened by the manager in the two-pane approval center: Waiting for me list on the left, comment box and Approve, Reject and Return buttons on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-handler-20261225.webp)

When you hold tasks in multiple parallel branches—or hold both your own seat and a delegated or added-signer task—tabs appear at the top of the task card so you can switch between them and submit each decision independently.

![Multi-branch parallel tasks in the two-pane approval center: the same reviewer holds Legal review and Finance review tasks and switches between them via tabs on the task card](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-parallel-tasks-20261231.webp)

Available actions depend on the node type and flow settings:

**Approval node actions**

| Action | Result | Comment requirement |
| --- | --- | --- |
| Approve | Moves on, or waits for other approvers | Optional by default (configurable) |
| Reject | Ends the request | Required by default (configurable or disableable) |
| Return | Sends the request back to the applicant, previous step, or an earlier visited step | Always required |

When voting by ratio or count, a rejection counts as one vote against and does not end the request immediately. The application may also offer [custom actions](../../../develop/app/approvals/extensions.md#custom-approval-actions), such as **Ask for feedback** in the screenshot below, which asks an earlier reviewer a question.

**Handling node action**

A handling node is for filling in information or completing a task rather than voting to approve or reject. Once the required fields are completed, click **Complete** (comment optional by default) to advance the request to the next step.

**General action**

**Comment** can be used at any stage to leave a message (comment required) without affecting flow routing.

### Transfer and add signers

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Both actions are under **More** on the task card (comment optional):

- **Transfer**: have someone else handle this step. Choose who takes over and explain why.
- **Add signer**: works in one of two modes configured on the node—either **continue forward** (the added signer approves, rejects, returns, or completes the step just like the original handler) or **return for decision** (the added signer submits **Agree** or **Disagree**—with a comment required when disagreeing—without rejecting the request, and the original handler makes the final decision).

When a people range is configured for the approval or step, the picker lists only people within that range.

![The Pro task card: the More menu provides Transfer and other collaboration actions, with the custom action Ask for feedback shown on the action bar](https://static-docs.nocobase.com/v3/manual/foundation/approvals/task-more-menu-20261225.webp)

## Copies

Copied requests are for information only and require no approval action. Select them in **Copied to me** to view or comment. Click **Mark as read** after reading; simply opening a request does not mark it as read.

![The two-pane Copied to me list, with requests under the All, Unread and Read tabs](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-cc-20261225.webp)

## Approval delegations

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Before you travel or take leave, you can have someone else handle the approvals that arrive while you are away. Delegation uses two entries in the approval center: **Delegation rules** at the bottom of the sidebar manages your rules, and **Delegated by me** lists the requests delegated away beside each document.

### Delegation rules

Open **Delegation rules** at the bottom of the sidebar, which contains two tabs:

- **My delegations**: click **New delegation**, choose the delegate and the start and end dates (both days included), and save.
  - Only approvals arriving during the active period go to the delegate; those already assigned remain with the original handler.
  - Steps that disallow delegation still require the original handler, and a delegate never decides their own request.
  - Delegation applies one level only: approvals someone else delegated to you are not forwarded to your own delegate.
  - You can edit or cancel a delegation that has not started. For one already in effect, use **Change end date** or **End now**.
- **Delegated to me**: lists delegations others assigned to you. Delegated requests appear directly in **Waiting for me**, labeled with the person you are handling them for, and the activity log records on whose behalf the action was taken.

![New delegation drawer: choose the delegate, dates and time zone, with a preview of the period below](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegation-new-20261225.webp)

### Delegated by me and recall

Open **Delegated by me** in the approval center sidebar to track delegated requests beside each document under **All**, **Needs assignee**, **Pending** and **Handled**. When a delegation ends, requests the delegate has not yet handled do not return automatically:

- **You recall them**: select the request in **Delegated by me** and click **Recall** in the header to handle it yourself.
- **The delegate returns them**: the delegate clicks **Give back** under **More** on the task card.

If a delegate's account is disabled or the delegate is the applicant, the delegation does not apply and the request appears under **Needs assignee** with a red badge. Open it and click **Choose an assignee** to assign it to yourself or someone else.

![The two-pane Delegated by me list, with tabs for All, Needs assignee, Pending and Handled, and Choose an assignee on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegated-list-20261225.webp)

## Print and export

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Open a submitted request, click **Print** in the header and choose a template:

- **Standard document**: choose what to print, preview it and click **Print**. To save a PDF, choose "Save as PDF" in the browser's print window.
- **Word template**: preview it and click **Download Word** to get a filled-in `.docx` file, then print it from Word.

The Standard document can show approval results in two ways: **Results of each step** lists only the latest submission, and **Full process** lists every submission, including returns and transfers.

![Print preview of the Standard document, with templates and contents on the left and the preview on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/print-dialog-20261225.webp)

To work with the approval history in a spreadsheet, click **More actions › Export approval record (CSV)**.
