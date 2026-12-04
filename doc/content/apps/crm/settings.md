---
title: Business configuration
description: "NocoCRM's business configuration for administrators: currency, time zone, AI working language, reminders, notifications and approvers."
---

Administrators set NocoCRM's company-wide business rules under **Business configuration** in **System settings**, on two pages: **General** and **Approval process**.

## General

![The General page with its defaults and reminders](/assets/apps/crm/settings.png)

### Defaults

| Setting | What it does |
| --- | --- |
| **Currency** | The default currency of new opportunities. |
| **Business timezone** | The time zone for due dates, overdue tasks and the daily check. |
| **AI working language** | The language the agents use when they work on their own, any of the 12 languages the interface supports. See [AI working language](agents.md#ai-working-language). |

The initial values depend on the server's language: in English, US dollars and US Eastern Time.

### Reminders

| Setting | Default | Used for |
| --- | --- | --- |
| **Task reminder (minutes before)** | 30 | Reminders for tasks with a set time |
| **Opportunity close reminder (days before)** | 7 | **Closing soon** on the Overview, and the daily check |
| **New lead uncontacted after (days)** | 2 | **New leads** on the Overview, and the daily check |
| **Lead and opportunity stall threshold (days)** | 14 | **Stalled leads** and **Stalled opportunities**, and the daily check |
| **Company inactivity threshold (days)** | 14 | **Quiet companies** on the Overview |
| **Nurture review after (days)** | 90 | When a nurtured lead is reviewed if the customer gave no time |

The built-in [business guidance](agents.md#business-guidance) uses the same numbers of days.

### In-app notifications

Four switches decide which notifications NocoCRM sends to everyone. All are on by default:

- **Approval notifications**: a request submitted, withdrawn or decided.
- **Record change notifications**: a change of owner, a task participant added or removed, a task rescheduled or cancelled, and company news.
- **Comment notifications**: being mentioned, and new replies in a discussion you took part in.
- **Task reminders**.

## Approval process

Set the approvers in **Who may approve**: by role, by person, or both. By default, sales managers approve. Approvers must be enabled and have the **Decide approvals** permission. Changes apply only to requests created afterwards.

![The Approval process page showing a request's statuses and who may approve](/assets/apps/crm/approval-flow.png)
