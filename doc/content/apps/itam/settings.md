---
title: Business settings
description: "NocoITAM's business settings for administrators: currency, time zone, AI working language, reminder thresholds, numbering rules, approvers and scheduled tasks."
---

NocoITAM's business settings are under **Business configuration** on the **System settings** home page: **Asset management settings** has four tabs, **General**, **MDM**, **Flows** and **Receiving from delivery notes**. By default, IT Asset Managers and IT Support can both view and change them.

**General › General**

| Setting | What it does |
| --- | --- |
| **Currency** | The default currency of new records, as a currency code such as `CNY` or `USD` |
| **Time zone** | Scheduled tasks run in this time zone, and the AI uses it to tell today's date; enter a time zone name such as `Asia/Shanghai` |
| **Date format** | How dates are displayed, such as `YYYY-MM-DD` |
| **AI working language** | The language of what the AI writes in the background: Follow the system default, 中文（简体） or English. See [Models, skills and instructions](agents.md#models-skills-and-instructions) |

The initial values depend on the system's default language: CNY and Shanghai time for Chinese, US dollars and US Eastern time for other languages.

**General › Reminder thresholds**: the days and ratios that the reminders and figures on [To-dos](workbench-and-reports.md) use.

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

**General › Numbering rules**: the **Prefix**, **Width** and **Start** of device numbers, purchase order numbers, disposal numbers and repair numbers. The default prefixes are `DE-`, `PO-`, `DP-` and `RP-`, with 6 digits starting from 1, such as `DE-000001`.

**General › AI assistant**

| Setting | Default | What it does |
| --- | --- | --- |
| **Onboarding suggestions** | On | The onboarding owner can click **Choose** on a joiner's **Onboarding** card, and Asset Steward chooses devices, accessories and entitlements from stock and explains why. When it is off, preparation can only be done in a conversation. |
| **Ask box at the bottom of pages** | On | Applies to everyone. When it is off, use Asset Steward from the ✨ button at the top right. |

**MDM**: connect Intune and Jamf Pro and set the review rules; see [Connect Intune and Jamf](device-sync.md).

**Flows**: one tab each for purchases, repairs, stocktakes, disposals and devices, with a flowchart of every step from start to finish. The flows are defined by the system and can only be viewed here, and who may take each step is also enforced by the system.

The purchase and disposal tabs also have **Who may approve**: by **Roles**, by **People**, or both, and meeting either is enough; with neither chosen, everyone with the approval permission can be chosen. The default is IT Asset Manager. When submitting for approval, the requester chooses the approver from this range, and the approver must be active and hold the approval permission. A change affects only requests created afterwards; existing requests, drafts included, keep the range from when they were created.

**Receiving from delivery notes**: the boundary of the AI's reading of delivery notes and how its results are accepted; see [Receiving from delivery notes](form-capture.md#receiving-from-delivery-notes).

**Related items elsewhere in System settings**

- **System settings › Notifications**: the templates and send log of the in-app notifications NocoITAM sends.
- **System settings › Schedules**: NocoITAM has four tasks that run every night. They need no configuration, and you can see the result of every run here.

| Task | When | What it does |
| --- | --- | --- |
| **Device sync** | Every day at 01:30 | Pulls the device list from the connected MDM platforms and links register devices by serial number |
| **People employment status update** | Every day at 01:50 | Joiners whose start date has come become active; people whose leave date has come are marked as left |
| **Asset daily maintenance** | Every day at 02:00 | Rolls the expiry dates of auto-renewing subscriptions forward, releases lapsed reservations, and recalculates the "Needs attention" reminders on To-dos |
| **Asset monthly depreciation** | 03:00 on the 1st of every month | Recalculates each device's book value and accumulated depreciation by its depreciation method |
