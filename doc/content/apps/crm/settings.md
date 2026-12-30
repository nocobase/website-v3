---
title: Business settings
description: "NocoCRM's business settings for administrators: currency, time zone, AI working language, returning leads to the pool, and the days behind reminders and stalled records."
---

Administrators set NocoCRM's company-wide business rules in **System settings › Business settings**, on two tabs: **Defaults** and **Time limits**. The gear button at the top right opens System settings.

## Defaults

![The Defaults tab of Business settings](https://static-docs.nocobase.com/v3/apps/crm/settings.webp)

| Setting | What it does |
| --- | --- |
| **Currency** | The default currency of new opportunities. |
| **Business timezone** | The time zone for due dates, overdue tasks and the daily check. |
| **AI working language** | The language the Agents use when they work on their own, any of the 12 languages the interface supports. See [AI working language](agents.md#ai-working-language). |
| **Stalled leads return to the lead pool** | Checks once a day and returns stalled leads to the pool, telling the owner the day before. Off by default. See [The lead pool](leads.md#the-lead-pool). |

The initial currency and time zone follow the system's default language: US dollars and US Eastern Time for English.

## Time limits

| Setting | Default | Used for |
| --- | --- | --- |
| **Task reminder (minutes before)** | 30 | Reminders for tasks with a set time |
| **Opportunity close reminder (days before)** | 7 | **Closing soon** on the Overview, and the daily check |
| **New lead uncontacted after (days)** | 2 | New leads the daily check finds have not been contacted in time |
| **Lead and opportunity stall threshold (days)** | 7 | **Stalled leads** and **Stalled opportunities**, returning leads to the pool, and the daily check |
| **Company inactivity threshold (days)** | 14 | **Quiet companies** on the Overview |
| **Nurture review after (days)** | 90 | When a nurtured lead is reviewed if the customer gave no time |

The built-in [business guidance](agents.md#business-guidance) uses the same numbers of days.

## Where to find the other settings

| What you want to set | Where in System settings |
| --- | --- |
| Extra fields on companies and contacts | **Custom fields**; see [Custom fields](custom-fields.md) |
| Members, roles and permissions | **Users** and **Roles & permissions**; see [Roles and permissions](roles-and-permissions.md) |
| Model services, skills, business guidance and usage | **AI**; see [Managing the Agents](agents.md) |
| Notification channels, templates and the sending log | **Notifications**; see [Inbox](inbox.md#inbox) |
| Mail providers and how syncing is going | **Mailboxes**; see [Mail](mail.md) |
| WhatsApp numbers | **WhatsApp**; see [WhatsApp](whatsapp.md#connect-a-number) |
| Switching approvals off, or unblocking a stuck request | **Approvals**; see [Approvals](approvals.md#who-can-approve) |
| Theme and interface style | **Appearance** |
