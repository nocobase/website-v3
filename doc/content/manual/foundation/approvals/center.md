---
title: Approval center
description: Start approvals, follow progress, withdraw or cancel requests, handle tasks, set up delegation, view copies, and print and export requests in the approval center.
---

Click **Approvals** in the main menu to open the approval center. Everyone who is signed in can use it, and each person sees only the requests that involve them. The number on the menu is how many are waiting for you.

| List | What it contains |
| --- | --- |
| Waiting for me | Requests to handle or revise |
| Started by me | Your requests and drafts |
| Handled by me | Requests you have handled |
| Copied to me | Requests copied to you |
| Approval delegation (Pro) | Delegations by you and to you |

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

You are notified when a request is approved, rejected or returned.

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

Which actions you can use depends on the approval's settings:

| Action | Result |
| --- | --- |
| Approve | Moves on, or waits for others |
| Reject | Ends the request |
| Return | Back to the applicant or an earlier step |
| Complete | Moves on once filled in |
| Comment | Leaves a message only |

When voting by ratio or count, a rejection counts as one vote against and does not end the request right away. The application may also offer [custom actions](../../../core/using-plugins/approvals/actions.md), such as Request info in the screenshot below, which asks an earlier reviewer a question.

### Transfer and add signers

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Both actions are under **More** on the task card:

- **Transfer**: have someone else handle this step. Choose who takes over and explain why.
- **Add signer**: have someone handle it with you, or give an opinion first. Choose who to add and say what they should confirm.

When someone asks for your opinion, choose **Agree** or **Disagree** and explain. The original handler makes the decision.

![The Pro task card: the More menu holds Transfer, Add signer and the example's custom action Request info](https://static-docs.nocobase.com/v3/manual/foundation/approvals/task-more-menu.webp)

## Approval delegation

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Before you travel or take leave, you can have someone else handle the approvals that arrive while you are away. Open **Approval delegation**, which has three tabs.

### My delegations

Click **New delegation**, choose the delegate and the start and end dates, and save. Both days are included.

- Only approvals that arrive during the period go to the delegate. Those already waiting for you stay with you.
- Steps that do not allow delegation still need you.
- Delegation goes one level only: approvals delegated to you are not passed on to your own delegate.
- You can edit or cancel a delegation that has not started. For one already in effect, use **Change end date** or **End now**.

![New delegation: choose the delegate, dates and time zone, with a preview of the period below](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegation-new.webp)

### Delegated to me

This tab lists the delegations other people have given you. Their requests also appear in Waiting for me, and you handle them like your own. The activity shows on whose behalf you acted.

### Delegated approvals and recall

Delegated approvals lists the requests your delegate handles, and you can check their progress at any time. When the delegation ends, requests the delegate has not handled do not come back automatically:

- **You recall them**: click **Recall** in Delegated approvals to handle them yourself.
- **The delegate gives them back**: the delegate clicks **Give back** under **More** on the task card.

If the delegate's account is disabled, the requests they had not handled show "Needs an assignee", and you are notified. In Delegated approvals, click **Choose an assignee** and pick yourself or someone else to continue.

## Copies

Requests copied to you are for your information and need no action. Open them in Copied to me; you can also comment. When you have read one, click **Mark as read**; opening it does not change its read status.

![The Copied to me list, with requests under the Unread and Read tabs](https://static-docs.nocobase.com/v3/manual/foundation/approvals/center-cc.png)

## Print and export

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Open a submitted request, click **Print** in the header and choose a template:

- **Standard document**: choose what to print, preview it and click **Print**. To save a PDF, choose "Save as PDF" in the browser's print window.
- **Word template**: preview it and click **Download Word** to get a filled-in `.docx` file, then print it from Word.

The Standard document can show approval results in two ways: **Results of each step** lists only the latest submission, and **Full process** lists every submission, including returns and transfers.

![Print preview of the Standard document, with templates and contents on the left and the preview on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/print-dialog.webp)

To work with the approval history in a spreadsheet, click **More actions › Export approval record (CSV)**.
