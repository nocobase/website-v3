---
title: Approval assistant
description: When a purchase order or disposal is submitted for approval, the approval assistant analyses the request for the approver, recommends a decision and drafts the decision comment.
---

When a purchase order or disposal is submitted for approval, the approval assistant reads the related records with the approver's permissions, works out whether and how the request should be approved, and drafts the decision comment. The suggestion is shown only to the approver; neither the requester nor anyone else can see it. The approver makes the final decision.

What it reads:

| Request | What it reads |
| --- | --- |
| Purchase order | The reason, owner, department and notes; the model or software product, quantity and unit price of each line; devices in stock and idle devices of the same model or category that could be assigned straight away; the unit price of the same model on other purchase orders (not read when the approver cannot see prices) |
| Disposal | The reason and method; each device's purchase date, book value and repair history |
| Both | Recently decided requests of the same kind and their decision comments; the [business guidance](agents.md#business-guidance) |

**When it runs**: automatically when a request is submitted for approval (the **Sent for approval** trigger; for the switches, see [Automatic triggers](agents.md#automatic-triggers)). While a request is waiting for your approval and has no suggestion waiting, **Waiting on you** on the request's page offers **Review**, so you can start it by hand; if a review did not finish, the card offers **Review again**.

The **suggestion card** appears in [To decide](inbox.md#to-decide) and under **Waiting on you** on the request's page:

| Part | Content |
| --- | --- |
| Recommendation | **Recommends approving**, **Recommends approving on conditions**, **Recommends rejecting** or **Recommends asking for more**, with a one-sentence summary |
| **What is asked** | The quantity, amount or book value, with the working shown |
| **Conditions** | For an approval on conditions, the conditions to attach, such as "first assign the 2 in stock and buy only the remaining 3" |
| **Basis and details** | Collapsed by default. Holds the **Basis**, **What could serve instead** from stock or idle devices, **Earlier requests of the kind**, **Risks** and **To add** |
| **Decision comment** | The drafted comment, which you can edit directly |

![The approval assistant's suggestion in To decide](https://static-docs.nocobase.com/v3/apps/itam/approval-suggestion.webp)

The card's button follows the recommendation: **Approve** when it recommends approving, with or without conditions, and **Reject** when it recommends rejecting or asking for more. Clicking it makes the decision with the decision comment. Rejecting needs a comment. There is no "returned for more information" status, so when more material is needed, the comment says what to add, and the requester changes the request and submits it again.

- **Dismiss**: sets this suggestion aside. The request keeps waiting for your approval, and you can decide it yourself on the request's page.
- **Revise**: write what you want, such as "buy only 3", and click **Adjust**. The approval assistant redoes the suggestion your way and replaces the original.

If the request has already been decided or withdrawn elsewhere, the suggestion is marked **Handled elsewhere**. Deleting a purchase order or disposal deletes its suggestions with it.

**Adjust how it judges**: the approval assistant has no built-in amount or quantity thresholds. Write your budgets, standard equipment and replacement cycles in the [business guidance](agents.md#business-guidance), and it follows them first. Its method is written in the `approval-review` skill, which you can change in **System settings › AI › Skills**; its model, skills and instructions are set on its page in **Agents**; see [Models, skills and instructions](agents.md#models-skills-and-instructions). Who may approve is set in [Business settings](settings.md#who-may-approve).
