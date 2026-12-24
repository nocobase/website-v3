---
title: Business settings
description: "NocoITAM's business settings for administrators: currency, time zone, AI working language, approvers, reminder thresholds and numbering rules, and where to find the other settings."
---

**System settings › Business settings** adapts NocoITAM to the way your company works; changes apply to everyone. The gear button at the top right opens System settings. Business settings has four tabs, **General**, **Reminder thresholds**, **Numbering rules** and **MDM**. By default, IT Asset Managers and IT Support can both view and change them.

## General

![The General tab of Business settings](https://static-docs.nocobase.com/v3/apps/itam/settings.webp)

| Setting | What it does |
| --- | --- |
| **Currency** | The default currency of new records, as a currency code such as `CNY` or `USD` |
| **Time zone** | Scheduled tasks run in this time zone, and the AI uses it to tell today's date; enter a time zone name such as `Asia/Shanghai` |
| **Date format** | How dates are displayed, such as `YYYY-MM-DD` |
| **AI working language** | The language of what the AI writes in the background: Follow the system default, 中文（简体） or English. See [AI working language](agents.md#ai-working-language) |

The initial values depend on the system's default language: CNY and Shanghai time for Chinese, US dollars and US Eastern time for other languages.

### Who may approve

**Who may approve purchases** and **Who may approve disposals** decide which approvers a requester can choose when submitting for approval. Choose by **Roles**, by **People**, or both, and meeting either is enough; with neither chosen, everyone with the approval permission can be chosen. The default is IT Asset Manager.

The card lists the approvers who can be chosen now. An approver must be active and hold the approval permission. A change affects only requests created afterwards; existing requests, drafts included, keep the range from when they were created.

## Reminder thresholds

The days and ratios that the reminders and figures on the [Workbench](workbench-and-reports.md#needs-attention) use:

| Setting | Default | What it does |
| --- | --- | --- |
| **Warranty expiry notice** | 30 | How many days before a warranty ends the reminders start |
| **Perpetual maintenance expiry notice (days)** | 30 | How many days before a perpetual entitlement's maintenance ends the reminders start |
| **Subscription expiry notice (days)** | 7 | How many days before a subscription renews or expires the reminders start |
| **Idle stock threshold** | 90 | How many days a device can stay in stock before it counts as idle |
| **Audit overdue threshold** | 365 | How many days a device can go without an audit before a reminder |
| **Idle seat ratio** | 30% | When unassigned seats exceed this share of all seats, the entitlement counts as idle |
| **Default stock minimum** | 5 | The default minimum level of a new stock record |
| **Days to ready a joiner’s device** | 3 | The days needed after a device is returned or delivered to wipe it, install the system and label it; onboarding uses this to judge whether there is enough time |
| **Purchase lead time (days)** | 7 | The days from ordering to delivery; the latest order date for an onboarding gap is worked back from this |

## Numbering rules

Set the **Prefix**, **Width** and **Start** of device, purchase order, disposal and repair numbers. The default prefixes are `DE-`, `PO-`, `DP-` and `RP-`, with 6 digits starting from 1, such as `DE-000001`.

Start is the minimum for the next number; lowering it does not restart the sequence.

## MDM

Connect Intune and Jamf Pro and set the review rules; see [Connect Intune and Jamf](device-sync.md).

## Where to find the other settings

| What you want to set | Where |
| --- | --- |
| Members, roles and permissions | **Users** and **Roles & permissions** in System settings; see [Roles and permissions](roles-and-permissions.md) |
| Model services, skills, business guidance and usage | **AI** in System settings; see [Agents](agents.md) |
| The agents' switches, models, skills and instructions, and the **Ask box at the bottom of pages** | The [Agents page](agents.md#the-agents-page) in the menu |
| Notification channels, templates and the sending log | **Notifications** in System settings; see [Inbox](inbox.md#inbox) |
| Switching approvals off, or unblocking a stuck request | **Approvals** in System settings; see [Approval for purchase orders](purchases.md#manage-approvals) |
| Theme, logo and interface style | **Appearance** in System settings |
| Seeing how scheduled tasks ran | **Schedules** in System settings |

NocoITAM has four business tasks that run on a schedule and need no configuration:

| Task | When | What it does |
| --- | --- | --- |
| **Device sync** | Every day at 01:30 | Pulls the device list from the connected MDM platforms and links register devices by serial number |
| **People employment status update** | Every day at 01:50 | Joiners whose start date has come become active; people whose leave date has come are marked as left |
| **Asset daily maintenance** | Every day at 02:00 | Rolls the expiry dates of auto-renewing subscriptions forward, releases lapsed reservations and sends notifications of overdue loans |
| **Asset monthly depreciation** | 03:00 on the 1st of every month | Recalculates each device's book value and accumulated depreciation by its depreciation method |
