---
title: Approval center
description: Start approvals, follow progress, withdraw or cancel requests, handle tasks, set up delegation, view copies, and print and export requests in the approval center.
---

Click **Approvals** in the main menu to open the approval center. Every signed-in user has access and sees only requests related to them. The badge on the menu shows the number of pending tasks.

| List | What it contains |
| --- | --- |
| Waiting for me | Requests awaiting handling or revision by the current user |
| Started by me | Requests and drafts submitted by the current user |
| Handled by me | Requests handled by the current user |
| Copied to me | Requests copied to the current user |
| Approval delegation (Pro) | Delegations created by or assigned to the current user |

## Start an approval

1. Click **Start an approval** and search for the approval or find it by category.
2. Fill in the form and check the steps and handlers shown beside it.
3. Click **Submit**.

![The start form, with the steps this request will go through on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/start-form.png)

Not finished yet? Click **Save draft**, then continue or delete it later in Started by me.

## Follow progress

Open the request in Started by me. The progress bar shows which step it is at and who it is waiting for, and Activity shows each person's comment and time.

- **Remind the handler** (Pro): click **Remind**, at most once an hour for each request.
- **Revise a returned request**: open it under To revise in Waiting for me, make your changes and click **Resubmit**. The flow starts over.

The applicant is notified when a request is approved, rejected or returned.

![A returned request, with who returned it and their comment at the top](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-returned.png)

### Withdraw or cancel

**Withdraw** takes a request back so that you can change it. **Cancel request** drops it for good. To give up a request in progress, withdraw it first, then cancel it.

| | Withdraw | Cancel request |
| --- | --- | --- |
| When you can use it | While in progress | After withdrawing or a return |
| Afterwards | Revise and resubmit | Ended, cannot be resubmitted |
| Business quota it holds | Still held | Released |

- By default, you can withdraw only before anyone has handled the request. Transferring and adding a signer also count. If you cannot withdraw, hover over the button to see why.
- The last row applies to approvals that hold a quota, such as a budget or leave balance, as soon as you submit; the details depend on the approval's settings. If you will not submit again, cancel the request so that the quota is released.

![A request the applicant withdrew: it is waiting to be revised, and can be changed and resubmitted, or canceled](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-withdrawn.png)

## Handle tasks

1. Open the request in Waiting for me and check the content.
2. Enter your **Approval comment**.
3. Choose an action, then click **Next item** to continue.

![A request opened by the manager, with a comment box and the Approve, Reject and Return buttons on the task card](https://static-docs.nocobase.com/v3/manual/foundation/approvals/document-handler.png)

Available actions depend on the node type and flow settings:

**Approval node actions**

| Action | Result |
| --- | --- |
| Approve | Moves on, or waits for other approvers |
| Reject | Ends the request |
| Return | Sends the request back to the applicant or an earlier step |

When voting by ratio or count, a rejection counts as one vote against and does not end the request immediately. The application may also offer [custom actions](../../../core/using-plugins/approvals/actions.md), such as Request info in the screenshot below, which asks an earlier reviewer a question.

**Handling node action**

A handling node is for filling in information or completing a task rather than voting to approve or reject. Once the required fields are completed, click **Complete** to advance the request to the next step.

**General action**

**Comment** can be used at any stage to leave a message without affecting flow routing.

### Transfer and add signers

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Both actions are under **More** on the task card:

- **Transfer**: have someone else handle this step. Choose who takes over and explain why.
- **Add signer**: have someone handle it with you, or give an opinion first. Choose who to add and say what they should confirm.

When added as a signer for an opinion, choose **Agree** or **Disagree** and explain; the original handler makes the final decision.

![The Pro task card: the More menu holds Transfer, Add signer and the example's custom action Request info](https://static-docs.nocobase.com/v3/manual/foundation/approvals/task-more-menu.webp)

## Approval delegation

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Before you travel or take leave, you can have someone else handle the approvals that arrive while you are away. Open **Approval delegation**, which has three tabs.

### My delegations

Click **New delegation**, choose the delegate and the start and end dates, and save. Both days are included.

- Only approvals arriving during the active period go to the delegate; those already assigned remain with the original handler.
- Steps that disallow delegation still require the original handler.
- Delegation applies one level only: approvals delegated by another user are not forwarded to a second delegate.
- You can edit or cancel a delegation that has not started. For one already in effect, use **Change end date** or **End now**.

![New delegation: choose the delegate, dates and time zone, with a preview of the period below](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegation-new.webp)

### Delegated to me

Lists delegations assigned to the current user by others. Delegated requests also appear in Waiting for me and are handled in the same way, with the activity log recording on whose behalf the action was taken.

### Delegated approvals and recall

Delegated approvals lists requests handled by a delegate so the delegator can track progress at any time. When a delegation ends, requests the delegate has not yet handled do not return automatically:

- **Recalled by the delegator**: click **Recall** in Delegated approvals to take them back.
- **Returned by the delegate**: the delegate clicks **Give back** under **More** on the task card.

If a delegate's account is disabled, unhandled requests show "Needs an assignee" and the delegator is notified. In Delegated approvals, click **Choose an assignee** to assign them back or to someone else.

## Copies

Copied requests are for information only and require no approval action. Open them in Copied to me to view or comment. Click **Mark as read** after reading; simply opening a request does not mark it as read.

![The Copied to me list, with requests under the Unread and Read tabs](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-cc.png)

## Print and export

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Open a submitted request, click **Print** in the header and choose a template:

- **Standard document**: choose what to print, preview it and click **Print**. To save a PDF, choose "Save as PDF" in the browser's print window.
- **Word template**: preview it and click **Download Word** to get a filled-in `.docx` file, then print it from Word.

The Standard document can show approval results in two ways: **Results of each step** lists only the latest submission, and **Full process** lists every submission, including returns and transfers.

![Print preview of the Standard document, with templates and contents on the left and the preview on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/print-dialog.webp)

To work with the approval history in a spreadsheet, click **More actions › Export approval record (CSV)**.
