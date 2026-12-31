---
title: Approval delegations
minimumEdition: professional
description: "Configure personal approval delegation rules in NocoBase 3 Pro so incoming requests route to a delegate while you are away, and track, recall, or assign delegated tasks."
---

Before you travel or take leave, you can have someone else handle the approvals that arrive while you are away. Delegation uses two entries in the approval center: **Delegation rules** at the bottom of the sidebar manages your rules, and **Delegated by me** lists the requests delegated away beside each document.

## Delegation rules

Open **Delegation rules** at the bottom of the sidebar, which contains two tabs:

- **My delegations**: click **New delegation**, choose the delegate and the start and end dates (both days included), and save.
  - Only approvals arriving during the active period go to the delegate; those already assigned remain with the original handler.
  - Steps that disallow delegation still require the original handler, and a delegate never decides their own request.
  - Delegation applies one level only: approvals someone else delegated to you are not forwarded to your own delegate.
  - You can edit or cancel a delegation that has not started. For one already in effect, use **Change end date** or **End now**.
- **Delegated to me**: lists delegations others assigned to you. Delegated requests appear directly in **Waiting for me**, labeled with the person you are handling them for, and the activity log records on whose behalf the action was taken.

![New delegation drawer: choose the delegate, dates and time zone, with a preview of the period below](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegation-new-20261225.webp)

## Delegated by me and recall

Open **Delegated by me** in the approval center sidebar to track delegated requests beside each document under **All**, **Needs assignee**, **Pending** and **Handled**. When a delegation ends, requests the delegate has not yet handled do not return automatically:

- **You recall them**: select the request in **Delegated by me** and click **Recall** in the header to handle it yourself.
- **The delegate returns them**: the delegate clicks **Give back** under **More** on the task card.

If a delegate's account is disabled or the delegate is the applicant, the delegation does not apply and the request appears under **Needs assignee** with a red badge. Open it and click **Choose an assignee** to assign it to yourself or someone else.

![The two-pane Delegated by me list, with tabs for All, Needs assignee, Pending and Handled, and Choose an assignee on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/delegated-list-20261225.webp)
