---
title: Leads
description: Create and follow up on leads in NocoCRM, from New to Working, Nurturing, Invalid or Converted, share them through the lead pool, and merge duplicates.
---

A lead is a sales opportunity that has not been verified yet. Follow it up until you convert it into a company, a contact and an opportunity, or decide it is invalid or should be nurtured.

![The leads board, with New, Working, Nurturing and Converted columns](/assets/apps/crm/leads.webp)

## Create a lead

When you create a lead, you can paste an email, a chat or notes and let the AI fill in the form (see [Form capture](form-capture.md#new-lead)), or fill it in yourself. Keep the customer's own words in **Original message**: follow-ups are based on it.

A lead also carries the [custom fields](custom-fields.md) an administrator has added to companies and contacts. Making someone else the owner needs the **Assign records to others** permission; see [Roles and permissions](roles-and-permissions.md).

## Follow up on a lead

| Status | Meaning |
| --- | --- |
| **New** | No one has contacted them yet. |
| **Working** | Being contacted. A lead becomes Working on its own when a task on it is completed, someone comments on it, or emails are exchanged; scheduling a task does not count. |
| **Nurturing** | No need for now; check back later. |
| **Converted** | Converted into a company, a contact and an opportunity. Reached only by [converting the lead](#convert-a-lead). |
| **Invalid** | No longer followed up, with an **Invalid reason**. |

On the board, you can also change a lead's status by dragging its card to another column. On a touch screen, press and hold the card for a moment, then drag. With the keyboard, select the card with Tab, press Space to pick it up, use the left and right arrow keys to change columns, press Space again to drop it, or Esc to cancel. Moving a lead to Invalid asks for the reason, and you can only drag leads you are allowed to edit. A lead cannot be dragged into Converted.

Record what happens with the customer as a comment or a completed task, and the [Lead follow-up](lead-follow-up.md) Agent suggests the next step from it.

When you accept a follow-up's **Nurture** suggestion, a review task is scheduled with it: at the time the customer mentioned, or otherwise after the number of days in [Time limits](settings.md#time-limits) (90 by default). When it is due, the daily pass follows up on the lead again. Setting a lead to Nurturing by hand schedules no review.

## The lead pool

Leads without an owner are in the lead pool, where anyone in sales can claim them. Select **Pool** above the lead list to see only these.

![The Pool tab of the lead list, where every lead can be claimed](/assets/apps/crm/lead-pool.webp)

- **Claim**: click **Claim** in the list or on the lead, and it is yours. There is no limit on how many. You can edit and follow up on a lead once you have claimed it.
- **Release to pool**: give up a lead you cannot follow with **Release to pool** and say why; the reason is recorded on the timeline. Someone with the **Assign records to others** permission can release anyone's lead, and its former owner is notified. Converted and invalid leads cannot be released.
- **Assign**: someone with the **Assign records to others** permission can give a pooled lead an owner directly, or create a lead without one.

When a lead goes to the pool, the AI suggestions waiting on it no longer apply, and the Agents do not follow it up until someone claims it.

### Return stalled leads automatically

When an administrator turns on **Stalled leads return to the lead pool** in [Business settings](settings.md#defaults), the system checks at 08:30 every day and returns to the pool the leads that have had no contact for longer than the stall threshold (7 days by default) and have nothing planned. The owner is told the day before: contacting the customer or scheduling a task that day keeps the lead. This is off by default.

## Duplicate leads and merging

Open leads may be duplicates when they share an email, a phone number or a LinkedIn profile, or have the same name and similar company names. A **Possible duplicate leads** card then appears at the top of the lead, saying why and offering **Merge**.

When you merge, you choose which lead to keep and which value to keep for each field that differs; the AI suggests one and says why. The other lead's tasks, comments and attachments move to the lead you keep, then the other lead is deleted, and its old values are recorded on the kept lead's timeline. Merging needs edit permission on both leads.

When you create a lead by organising with AI and a lead for the same person already exists, you can merge the content into it instead of creating another.

## Convert a lead

A lead needs an owner to be converted, so claim a pooled lead first. When you are sure there is a real opportunity, choose **Convert** on the lead. The company, contact and opportunity can each be created new or linked to an existing record: NocoCRM matches a company by name or website domain, and a contact by email, phone or the same name, and links the match by default when there is only one. Linking an existing record fills only its empty fields, unless you tick the fields to overwrite.

![The lead conversion dialog, with its company and contact sections](/assets/apps/crm/lead-convert.webp)

A new company starts as **Qualified**, and a new opportunity starts at **Qualification**. A converted lead becomes read-only, and its tasks move to the company and the opportunity.
