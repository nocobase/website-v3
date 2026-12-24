---
title: Approval review
description: The Approval review agent checks approval requests against the approval standards and writes a recommendation and a draft decision comment for the approver.
---

When someone submits an approval request, the Approval review agent analyses it against your approval standards and writes a recommendation for the approver. Only the approvers the request went to can see it: not the applicant, and not an administrator who is not an approver. It also waits in their [To decide](inbox.md) page.

![An approval request with an Approval review card for the approver](https://static-docs.nocobase.com/v3/apps/crm/approval-detail.webp)

## When it runs

It runs automatically when an approval request is submitted (the trigger **An approval is submitted**). To analyse it again, click **Run Approval review** on the request. For the switch, see [Managing the agents](agents.md#automatic-triggers).

## Recommendation card

| Part | Content |
| --- | --- |
| Recommendation | **Approve**, **Approve on conditions**, **Reject** or **Ask for more** |
| **Why** | The reasoning in a few sentences |
| **Asked vs standard** | What the request asks for against the standard, and the effect on the amount |
| **Conditions** | The conditions an approval should carry |
| **Grounds** | The facts the recommendation rests on |
| **Taken together** | The opportunity's other approvals, looked at as a whole |
| **Earlier requests** | Similar requests already decided |
| **Risks** and **To add** | What could go wrong, and what the request is missing |
| **Decision comment** | A comment drafted for your decision |

**Approve as advised** and **Reject as advised** make the decision with the drafted comment. You can also decide on the request page yourself. For **Ignore**, **Adjust** and **Discuss**, see [Handle suggestions](agents.md#handle-suggestions).

If the request is decided elsewhere or withdrawn, the recommendation is marked as no longer applying. For how to submit and decide requests, see [Approvals](approvals.md).

## Approval standards

The approval standards are in two [skills](agents.md#skills), `approval-review` and `opportunity-follow-up`. Opportunity follow-up uses them to judge which terms need approval. The built-in skills carry the sample standards below. Change them to your company's rules:

| Term | Within the standard | Needs approval |
| --- | --- | --- |
| Discount | Up to 10% | Over 10% |
| Payment terms | Full payment within 30 days | Anything else |
| Contract terms | Standard contract | Non-standard terms |
| Delivery commitments | None | A committed go-live date or custom features |

When you change them, change both skills the same way.
