---
title: Start and handle approvals
description: Start approvals, save drafts, follow up and handle requests in the approval center, set up delegation, view copies, activity, attachments and notifications, and learn what changes after a handover.
---

Everyone who is signed in can open the approval center without extra permissions: click **Approvals** in the main menu, or open `/approvals`. Each person sees only the requests they started, handled or were copied on. The number on the menu is how many requests are waiting for you. Application developers can also add a to-do button to the header; see [Approvals developer reference](../../../core/using-plugins/approvals/index.md#approval-center-entry-points).

## Lists in the approval center

The lists are on the left, and the numbers show how many are pending or unread:

| List | URL | What it contains |
| --- | --- | --- |
| Waiting for me | `/approvals/pending` | Requests it is your turn to handle, including added-signer requests and "Asked for your opinion" |
| Handled by me | `/approvals/done` | Requests you approved, rejected, returned or completed |
| Started by me | `/approvals/mine` | Requests and drafts you submitted, viewable by tabs such as "In progress", "Drafts" and "Finished" |
| Copied to me | `/approvals/cc` | Requests copied to you, viewable by the "Unread" and "Read" tabs |
| Delegated approvals (Pro) | `/approvals/delegations?tab=tasks` | Requests handed to your delegate under your delegation rules, which you can view; it is the Delegated approvals tab of the Approval delegation page, and the old address `/approvals/delegated` redirects here |

Above the list you can filter by approval and search by title or number. Click an item to open the request details (`/approvals/<number>`). On mobile, lists appear as cards; scroll down to load more.

![The "Started by me" list, showing requests the applicant submitted and their status](/assets/manual/foundation/approvals/center-mine.png)

## Start and save drafts

1. In the approval center, click **Start an approval**, and search for the approval or find it by category. Only enabled approvals you can start are listed; if you cannot find one, the approval is not enabled or you are not among its applicants, so contact an administrator.
2. Fill in the form; items marked "Required" must be filled in. As you fill it in, the approval flow beside the form shows which steps this request will go through, who handles each one, and which steps will be skipped.
3. Click **Submit** to open the request details.

![The start form, with the approval flow on the right showing the steps this request will go through](/assets/manual/foundation/approvals/start-form.png)

When the approval allows drafts, you can click **Save draft** first, and later open the draft in "Started by me" to continue, or **Delete draft**. If the approval has been updated when you open a draft, the page tells you which filled-in content will no longer be submitted; complete it as prompted.

If the network drops or the page stops responding while you submit, do not start a new request and do not close the page. First click **Check status**. If a number is found, the request was submitted successfully, and changes you make on the page afterwards are not written to it; if nothing is found yet, check again, and only after confirming it was not submitted, click **Retry original submission**. This avoids submitting two requests for the same thing. Saving a draft works the same way with **Retry original save**. If you refreshed the page, restore the original content as prompted and then check. If you still cannot confirm, ask an approval administrator to look into it rather than starting another request.

When a step's custom form page fails to load, the page falls back to the default form and shows a notice; filling in and approval actions are not affected.

## Follow up

Open your request in "Started by me":

- **Withdraw**: ends the request, so you can start it again if needed. Whether you can withdraw depends on the approval's settings: before the first node is handled, before the flow ends, or never. When the button is unavailable, hover over it to see why.
- **Remind** (Pro): reminds the current handlers. A request can be reminded only once an hour; when it shows "Reminder recorded only (no notification sent)", the reminder is only recorded and no notification is sent.
- **Resubmit after a return**: when the request is returned to you, its status is "Returned", and the return comment appears at the top of the page. Change the fields you are allowed to change according to the comment, and click **Resubmit**. The page shows only the fields you may view and change in this round; if you are also a handler or CC recipient, or have permission to view all approvals, you can see the corresponding content too. You can also **Cancel request** to end it. After resubmitting, the flow starts over and still follows the original version.

![A returned request, with the person who returned it and their comment at the top of the page](/assets/manual/foundation/approvals/document-returned.png)

## Handle

Open the request in "Waiting for me". The bottom of the task card (the bottom action bar on mobile) lists the actions available to you in this step; what appears on screen is what applies:

![Request details opened by a handler: the task card has a comment box and the Approve, Reject and Return buttons, and the comment box for everyone is below Activity on the right](/assets/manual/foundation/approvals/document-handler.png)

| Action | Description |
| --- | --- |
| Approve | Approve after filling in the fields this step asks of you; a comment is required when the approval's settings say so |
| Reject | The request ends immediately and does not go back to the applicant; when you only want the applicant to make changes, use "Return". When voting by ratio or count, a rejection counts as one vote against |
| Complete | Used in handling nodes: fill in the result and complete |
| Return | Return to the applicant or an earlier step; a comment is required |
| Transfer (Pro) | In the **More** menu. Someone you choose handles this step instead of you; a node can turn off transfers |
| Add signer (Pro) | In the **More** menu. Ask someone else to handle it with you: "the added signer handles it and the flow moves on", or "the added signer gives an opinion and it comes back to you", as the approval's settings decide. Fill in this step's required fields before adding a signer |
| Comment | Write it in the comment box below **Activity** on the right and click **Send**. Only leaves a message without changing the flow; everyone who can see the request can see it |

![The Pro task card: the More menu holds Transfer and Add signer, next to a custom action button added by a plugin](/assets/manual/foundation/approvals/task-more-menu.webp)

![The Transfer dialog: choose who takes over and add a note](/assets/manual/foundation/approvals/transfer-dialog.webp)

![The Add signer dialog: choose the signer and add a comment; after you approve, the signer handles it before the next step](/assets/manual/foundation/approvals/add-signer-dialog.webp)

A plugin in the application may also add [custom actions](../../../core/using-plugins/approvals/actions.md) to a step; their buttons appear with the other actions. For example, the [expense claim example](../../../core/using-plugins/approvals/actions.md#add-a-custom-approval-action) puts **Request info** in the **More** menu at finance review: finance chooses an earlier reviewer and writes a question, that person gets an inbox notification and answers with **Answer request** in the request header, the exchange is recorded in the activity, and the request stays at its step.

After you write a comment in **Comment on this step** on the task card, approving includes it directly, and the dialogs for rejecting, returning, transferring and adding signers are prefilled with it. When returning, choose in the dialog whether to return to the applicant or to an earlier step the request went through:

![The return dialog, where you can return to the applicant or the manager review step and enter a return comment](/assets/manual/foundation/approvals/return-dialog.png)

When you are asked for your opinion (Pro), you only need to **Agree** or **Disagree** and write a comment (required when you disagree). Your opinion goes back to the person who asked; it does not reject the request. Once everyone has answered, the original handler decides.

After you handle one, the page offers **Next item**, which opens the next request in the order of your to-do list. If someone else handled the same request before you, the page tells you the request has changed; refresh and act again, and the comment you entered is kept.

## Delegation

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

When you travel or take leave, open **Delegation › Approval delegation** in the approval center sidebar (`/approvals/delegations`) and click **New delegation**: choose the delegate, the dates (first and last day included) and the time zone. After you save, approvals that reach you during that period go to the delegate. Tasks you already have stay with you, and steps whose node turns off "Allow delegation" still need you.

![New delegation: choose the delegate, the dates and the time zone, with a preview of the period below](/assets/manual/foundation/approvals/delegation-new.webp)

The Approval delegation page has three tabs:

- **My delegations**: your delegations grouped as in effect, upcoming and ended; you can edit or cancel them.
- **Delegated to me**: periods others have delegated to you. The delegate sees these to-dos in "Waiting for me", and their handling is marked as on the other person's behalf.
- **Delegated approvals**: requests handed to your delegate; you can view them but cannot handle them.

![My delegations on the Approval delegation page: one upcoming delegation that can be edited or canceled](/assets/manual/foundation/approvals/delegations.webp)

If the delegate transfers one on, the new handler does not inherit the delegation.

## Copies and read status

Requests copied to you are in "Copied to me", with one entry for each copy (by round, step and arrival time). Copies are for your information only: you do not need to handle them, and they do not affect the result; you can view and comment.

![The "Copied to me" list, showing requests copied to you under the Unread and Read tabs](/assets/manual/foundation/approvals/center-cc.png)

Opening a request does not change its read status. Click **Mark as read** or **Mark as unread** on the card or in the details; only you can mark your own copies, and you can still mark them after the request ends. In-app message read status is tracked separately.

## Request activity and attachments

At the top of the request details is a progress bar showing who did what at each step and when; on the right are "Activity" and "Information":

- **Activity**: lists in time order the submission, each handling, comments, reminders, withdrawals, handovers and other events, plus the steps in progress and those not yet reached. When a handling changed fields, the field changes you can see appear below it, for example "Amount: 1000 → 800". For a request resubmitted after a return, each earlier submission is collapsed at the top and can be expanded.
- **Information**: the request number, approval, version (the version at submission, followed to the end), current step, submission time and end time.

With Pro, a submitted request can be printed with **Print approval record** or exported with **Export approval record (CSV)** under **More actions**, including the activity of every round; drafts do not have these two options.

The request content shows the latest values after all changes are merged. Attachment fields are uploaded in the form; previewing and downloading attachments in the details checks your view permission on this request. Which fields you can see depends on your role on this request: applicant, a handler of the current step, or CC recipient.

## Notifications

You receive a notification when:

- you have a new to-do, or are reminded (handlers; reminders are Pro);
- you are copied (CC recipients);
- the request is approved, rejected, returned for changes, or terminated by an administrator (applicants).

Notifications are sent as in-app messages by default, and also through other channels the application has enabled. Click the link in a notification to open the request details; your view permission is checked again when it opens. The approval administrator sets notification titles and bodies.

## Changes after a handover

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Handover by person comes with Pro. After an administrator hands over a person's work, the to-dos and added-signer tasks still in progress under your name go to the person taking over, who sees them in "Waiting for me". Later steps determine handlers by role when the request reaches them. Copies do not move with a handover and stay with the original person.

With Pro, an administrator may also transfer a task on a request to someone else, or assign handlers to a step that found none; these actions are all recorded in the request's activity. In Community, the activity still shows earlier transfer records.
