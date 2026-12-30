---
title: Approvals
description: Request approval for discounts, payment terms and other conditions on an opportunity, and handle the approval requests sent to you.
---

When a customer asks for something beyond your standards, such as a bigger discount or longer payment terms, request approval before you promise it. The approver decides with the help of a review the AI prepares.

![The To approve tab of the approval list](https://static-docs.nocobase.com/v3/apps/crm/approvals.webp)

## Request approval

On the opportunity's **Approvals** tab, or with **New approval** on the **Approvals** page, choose what needs approval and describe the conditions you are asking for and why the customer needs them. Only an opportunity's owner can request approval for it. You can **Save draft** first and submit when you are ready.

You do not choose an approver: the request goes to every sales manager, and any one of them decides.

The [Opportunity follow-up](opportunity-follow-up.md#opportunity-card) Agent also lists the approvals an opportunity needs, and **Accept and submit** sends them straight away.

Once submitted, a request can no longer be edited, only withdrawn; after withdrawing it you can change it and submit it again. An approved or rejected request cannot be resubmitted; to ask again, create a new one.

## Handle requests

The number of requests waiting for you appears next to **Approvals** in the menu. The page has four tabs:

| Tab | What it shows |
| --- | --- |
| **All** | Every approval you can see |
| **My requests** | The requests and drafts you created |
| **To approve** | Requests waiting for your decision |
| **Decided by me** | Requests you decided |

The last two appear only for approvers.

Open a request and choose **Approve** or **Reject**. A comment is optional when you approve; when you reject, say why, so the applicant knows what to change. The decision is final, and the applicant is notified. [Approval review](approval-review.md) on the request suggests a decision and drafts a comment, which you can use as it is, or you can decide on your own.

## Who can approve

Everyone with the **Sales manager** role is an approver. An administrator assigns the role in **System settings › Users**; see [Roles and permissions](roles-and-permissions.md#add-members-and-assign-roles). While no one has it, requests cannot be submitted.

A sales manager's own request is decided by the other sales managers; they decide it themselves only when there is no other.

In **System settings › Approvals**, an administrator can disable the deal approval or unblock a stuck request. Once disabled, no new request can be submitted, and those in progress still finish.

## Approval criteria

What needs approval is written in a skill. The built-in skill comes with a set of example criteria: discounts over 10%, payment other than in full within 30 days, non-standard contract terms, and commitments to go-live dates or custom features. Change them to match your company's rules; see [Approval criteria](approval-review.md#approval-standards).
