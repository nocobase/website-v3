---
title: Opportunities
description: Track opportunities through their stages in NocoCRM, with the amount, expected close date, contacts and their roles, and mark them won, lost or paused.
---

An opportunity is a confirmed sales opportunity: a company has a clear need and is talking with you about a specific deal. Move it through the stages until it is won or lost. You can create an opportunity directly, or when you [convert a lead](leads.md#convert-a-lead).

![The opportunities board, with a column for each stage](/assets/apps/crm/opportunities.webp)

## Stages

Each stage has a win probability, used for the weighted pipeline in [Reports](overview-and-reports.md#reports).

| Stage | Win probability | An opportunity is at this stage when |
| --- | --- | --- |
| **Initial contact** | 10% | There is a contact, and they show initial interest. |
| **Qualification** | 25% | The customer has said what they want, at what scale, and what deployment or edition they need. |
| **Validation** | 45% | A demo, proof of concept or trial has taken place, and feedback has come back. |
| **Proposal** | 60% | A formal quote has been sent. |
| **Negotiation** | 75% | Price, payment, licensing or contract terms are being negotiated. |
| **Contract** | 90% | The terms are agreed, non-standard terms are approved, and the contract is with the customer to sign. |
| **Won** | 100% | The signed contract is back. |
| **Lost** | 0% | The deal is lost. |
| **Paused** | 0% | The deal is on hold for now. |

The [Opportunity follow-up](opportunity-follow-up.md#opportunity-card) Agent suggests stages by these conditions. As long as any terms still need approval, it does not suggest Contract or Won.

Marking an opportunity lost needs a lost reason; pausing it needs a pause reason, and you can add an expected resume date. Winning an opportunity sets its company's status to **Customer**.

On the board, you can also change the stage by dragging an opportunity's card to another column. It works with a mouse, a touch screen and the keyboard, as on the [leads board](leads.md#follow-up-on-a-lead). Moving a card to Lost or Paused asks for the reason.

## Contacts and their roles

An opportunity's contacts come from the company it belongs to. Each one is marked with their role in the decision: Decision maker, Champion, Evaluator, Influencer, End user, Blocker or Other.

![An opportunity's page, with the follow-up card, tabs and details](/assets/apps/crm/opportunity-detail.webp)

## Approvals

When the customer asks for a discount, payment terms or other conditions beyond your standards, request approval on the opportunity's **Approvals** tab; see [Approvals](approvals.md).

## Close date reminders

Opportunities whose expected close date is near or past appear on the [Overview](overview-and-reports.md#overview), and the daily pass follows them up. How many days count as near is set in [Time limits](settings.md#time-limits) (7 by default).
