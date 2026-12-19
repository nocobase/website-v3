---
title: Start and handle approvals
description: Start approvals and save drafts in the Todo center, follow up on and handle approval requests, set up delegation, read copies, activity, attachments and notifications, and see what changes after a handover.
---

Everyone who is signed in can open the Todo center without any extra permission: click **Todo center** in the top right of the header, or open `/approvals`. Each person sees only the approval requests they started, handled or were copied on. The number on the button is how many requests are waiting for you.

## Sources in the Todo center

The left side groups requests by source, and each source by approval. The numbers count what is still unhandled:

| Source | Address | What it holds |
| --- | --- | --- |
| Waiting for me | `/approvals/pending` | Requests waiting for you, including requests where someone added you as a signer or asked for your opinion |
| Handled by me | `/approvals/done` | Requests you approved, rejected, returned or completed |
| Started by me | `/approvals/mine` | Requests and drafts you submitted, with tabs such as In progress and Finished |
| Copied to me | `/approvals/cc` | Requests copied to you, with Unread and Read tabs |
| Delegated (Pro) | `/approvals/delegated` | Requests your delegation rules passed to a delegate, which you can view |

Above the list you can filter by approval and search by title or number. Click a row to open the approval details (`/approvals/<number>`). On a phone the list shows cards; scroll down to load more.

## Starting and drafts

1. In the Todo center, click **Start an approval** and search for the approval or find it by category. Only enabled approvals you may start are listed. If one is missing, it is not enabled or you are not among its applicants; contact your administrator.
2. Fill in the form; fields marked as required must be filled. While you type, the approval flow beside the form shows which steps the request will go through, who handles each one and which steps are skipped.
3. Click **Submit** to open the approval details.

When the approval allows drafts, you can click **Save draft** first, open the draft from Started by me later to continue, or click **Delete draft**. If the approval changed since you saved the draft, the page tells you which saved values will no longer be submitted; fill in what it asks for.

If the network drops or the page stops responding while you submit, do not start a new request and do not close the page. Click **Check status** first. If it finds a request number, your submission went through, and changes you make on the page afterwards are not written to the submitted request. If nothing is found yet, check again; only after confirming that nothing was submitted, click **Retry original submission**, so one matter never ends up as two requests. Saving a draft works the same way with **Retry original save**. If you refreshed the page, restore the original content as prompted before checking; if you still cannot tell, ask an approval administrator instead of starting another request.

When a step's custom form page fails to load, the page uses the generated form with a notice, and filling in and acting on the request still work.

## Following up

Open your request from Started by me:

- **Withdraw**: ends the request; start a new one if needed. The approval's settings decide when you may withdraw: before the first node is handled, before the flow ends, or never. When the button is unavailable, hover over it to see why.
- **Remind** (Pro): reminds the current handlers. You can remind once per hour per request. **Record reminder without notifying** means the reminder is recorded but no notification is sent.
- **Resubmit after a return**: when the request comes back to you, its status is Returned and the return comment appears at the top. Change the fields you are allowed to change and click **Resubmit**. The page shows only the fields this round lets you see and change; if you are also a handler, a copy recipient or can view all approvals, you also see what those allow. Or click **Cancel request** to end it. A resubmitted request starts the flow again on the same version.

## Handling

Open a request from Waiting for me. The bottom of the task card (the action bar at the bottom on a phone) shows the actions available at your step; what you see on the page is what you can do:

| Action | What it does |
| --- | --- |
| Approve | Approve after filling in the fields your step asks for; a comment is required when the approval's settings say so |
| Reject | Ends the request without sending it back to the applicant; use Return when the applicant should change it. In ratio or count voting, a rejection counts as one vote against |
| Complete | For handling nodes: fill in the result and complete the step |
| Return | Send the request back to the applicant or an earlier step; a comment is required |
| Transfer (Pro) | Someone you choose handles this step instead of you; a node can turn transfers off |
| Add signer (Pro) | Ask someone else to take part: either they handle it before it moves on, or they give their opinion and it comes back to you, depending on the approval's settings. Fill in the fields required at your step before adding a signer |
| Comment | Leave a message without changing the flow; everyone who can see the request can read it |

A comment written in the task card's comment box is sent with Approve, and it is prefilled in the dialogs for Reject, Return, Transfer and Add signer.

When you are asked for your opinion (Pro), choose **Agree** or **Disagree** and write a comment (required when you disagree). Your opinion goes back to the person who asked; it never rejects the request. Once everyone has answered, the original handler decides.

After you handle one request, **Next item** opens the next one in the order of your todo list. If someone else handled the same request first, the page says the request has changed; refresh before acting. Your comment is kept.

## Delegation (Pro)

Before a trip or leave, add a delegation rule under **Approval delegation** in your personal settings to pass your tasks to a delegate. The delegate finds them in Waiting for me, and handling them shows that it is on your behalf. You can view them in Delegated but cannot handle them. When the delegate transfers a task on, the new handler does not inherit the delegation.

## Copies and read status

Requests copied to you appear in Copied to me, one entry per copy (by round, step and arrival time). A copy is for your information: you do not handle it, and it does not affect the outcome. You can view the request and comment on it.

Opening a request does not change its read status. Click **Mark as read** or **Mark as unread** on the card or in the details. Only you can mark your copy, even after the request has ended. The read status of in-app messages is tracked separately.

## Request activity and attachments

The approval details show a progress bar at the top, with who did what at each step and when. The right side has Activity and Information:

- **Activity** lists, in time order, the submission, every handling action, comments, reminders, withdrawals, handovers and other events, followed by the steps in progress and those not reached yet. When handling changed fields, the changes you can see appear below it, for example "Amount: 1000 → 800". For a request resubmitted after a return, each earlier submission is collapsed at the top and can be expanded.
- **Information** shows the request number, the approval, the version (the one it was submitted on and follows to the end), the current step, and the submitted and finished times.

In Pro, a submitted request offers **Print approval record** and **Export approval record (CSV)** under **More actions**, covering the activity of every round; drafts have neither.

The request content shows the latest values after all changes. Attachments are uploaded in the form; previewing or downloading one from the details checks your permission to view this request. Which fields you see depends on your role in this request: applicant, handler of the current step or CC recipient.

## Notifications

You are notified when:

- A new task is waiting for you, or you are reminded (handlers; reminders are a Pro feature).
- A request is copied to you (CC recipients).
- Your request is approved, rejected, returned for changes or terminated by an administrator (applicants).

Notifications are sent as in-app messages by default, and also through other channels the application provides. The link in a notification opens the approval details and checks your permission to view the request again. The approval administrator sets the titles and bodies.

## After a handover

Handover by person is a Pro feature. After an administrator hands over someone's work, the open tasks and signer tasks that were in their name move to the person taking over, who finds them in Waiting for me. Later steps pick their handlers by role when the request reaches them. Copies do not move with a handover and stay with the original person.

In Pro, an administrator can also transfer a task on a single request to someone else, or assign a handler to a step that found nobody. These actions are recorded in the request's activity. Community still shows earlier transfers in the activity.
