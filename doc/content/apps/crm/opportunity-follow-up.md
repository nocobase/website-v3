---
title: Opportunity follow-up
description: The Opportunity follow-up agent reviews opportunities and suggests the next step. It also checks the terms and suggests the approvals to request.
---

The Opportunity follow-up agent reads everything on an opportunity: its fields, company, contacts, tasks, comments, approvals, emails and WhatsApp messages. Then it suggests the next step. It also reads the company's [company signals](company-signals.md) from the last 30 days. It never changes anything on its own. The suggestion appears as a card in the opportunity's timeline and waits in the owner's [To decide](inbox.md) page.

![An Opportunity follow-up card with a recommendation, terms and the next step](https://static-docs.nocobase.com/v3/apps/crm/opportunity-detail.webp)

## When it runs

| Trigger | Description |
| --- | --- |
| **An opportunity is opened** | An opportunity is created, on its own or by converting a lead |
| **The daily check** | Stalled opportunities, opportunities whose expected close date is near or past, paused opportunities due to resume, and opportunities whose company has news |
| **A task is completed** | A task on the opportunity is completed |
| **Its approvals are decided** | All the approvals submitted together have been decided |
| **The customer writes** | The customer's email is synced to the opportunity's timeline, or 30 minutes pass after the customer's last WhatsApp message |

The days come from [Time limits](settings.md#time-limits). Won and lost opportunities are not followed up. To start a follow-up yourself, click **Run Opportunity follow-up** at the top of the opportunity. For the switches and the daily check's rules, see [Managing the agents](agents.md#automatic-triggers).

## Opportunity card

| Part | Content |
| --- | --- |
| Recommendation | **Advance** to a stage, **Keep at it**, **Pause** (with a task to resume) or **Mark lost** (with a reason) |
| Confidence | **Likely**, **Possible** or **Unlikely** |
| **Risks** | What could make the deal fail |
| **Terms** | Each condition the customer asked for, marked **Within the standard**, **Approved**, **Awaiting approval**, **Rejected** or **Needs approval** |
| **Approvals to request** | Terms beyond the [approval standards](approval-review.md#approval-standards); accepting submits them to the sales managers |
| **Contacts and roles** | The people on the customer's side and their part in the decision |
| **Suggested changes** | The amount, currency, expected close date and other fields |
| **Next step** | A task or an email, as on the [lead card](lead-follow-up.md#lead-card) |

If the opportunity's company profile is incomplete (missing its website, industry, size, location or introduction) and it has not been looked up in the last 90 days, the Opportunity follow-up agent uses its model to look the company up on the web before following up. The card shows **Looked the company up on the web**, and you can tick the values found to write them into the company. For the models that can search, see [Web search](agents.md#web-search).

While any term needs approval or is awaiting one, the agent does not advance the opportunity to Contract or Won.

For the general way to handle a card, see [Handle suggestions](agents.md#handle-suggestions). **Accept and submit** submits the approvals listed. Do not promise the customer these terms until they are approved.

## Adjust the follow-up

- Change how long before an opportunity counts as stalled, and when to check the expected close date, in [Time limits](settings.md#time-limits).
- Write what you sell, at what price and when approval is needed in the [business guidance](agents.md#business-guidance).
- The method itself is in the `opportunity-follow-up` skill, including the sales stages and the evidence each stage needs; see [Skills](agents.md#skills).
