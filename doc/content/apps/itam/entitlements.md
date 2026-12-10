---
title: Software and entitlements
description: "Manage software products and their entitlements in NocoITAM: perpetual licences and subscriptions, seats assigned to people or devices, renewal dates and maintenance expiry, and checks for over-allocated or idle seats."
---

An entitlement is the right to use a software product that you have bought. There are two kinds:

- **Perpetual**: bought outright. The licence itself never expires; only its maintenance does.
- **Subscription**: paid monthly, quarterly or yearly, and renewed automatically or ended on the renewal date. Licences with a fixed term are also recorded as subscriptions.

Both kinds are managed in the **Entitlements** list; licences and subscriptions are not two separate sets of records.

## Software products

A software product records what software you bought. Products are kept in **Reference data › Software products**, with their name, category, manufacturer and delivery (on-premises, SaaS, or both). When you create one, write the vendor and product name, such as "Figma Professional", and AI fills in the rest for you to check and save; see [Reference data](master-data.md).

A software product can have several entitlements, such as two batches bought in different years, or separate subscriptions for two departments. An entitlement's category and manufacturer follow its software product and are not entered separately. The **Entitlements** tab on a software product's page lists all its entitlements.

## Entitlements and seats

When you create an entitlement, choose the software product and the kind of entitlement, then the **Licensing model**:

| Licensing model | Seats go to | Seats counted |
| --- | --- | --- |
| **Per user** | People | Yes |
| **Per device** | Devices | Yes |
| **Site license** | Not assigned | No |
| **Free** | Not assigned | No |

**Total seats** is entered when the entitlement is created and cannot be edited directly afterwards. It changes only in two ways:

- When a purchase order is [received](purchases.md#receiving), the seats bought are added to an existing entitlement or to a new one.
- For changes outside purchasing, use **Adjust seats**: enter how many seats are added or removed and why, and the change is recorded in the history. The seats already assigned are the lower limit; reclaim seats before reducing below it.

On the entitlement's **Seats** tab, select **Assign seat** and choose a person or a device, depending on the licensing model. A subscription seat can also record an account; enter a person, an account, or both. A seat can have its own key; without one, it uses the entitlement's **Shared key**. Keys are hidden by default; select **Show key** when you need one. When a seat is no longer needed, select **Reclaim**.

When a seat holder leaves, their seat is marked "Left" on the **Seats** tab, and the entitlement's page prompts you to reclaim all of them. You can also take them back together with their other assets in **In their name** on their person page; see [Offboarding and handover](people.md#offboarding-and-handover).

## Subscriptions and renewals

A subscription's cost is set by its **Billing**, **Billing cycle** and **Unit price**:

- **Per seat**: the unit price is the price of one seat per cycle.
- **Flat fee**: the unit price is the total price per cycle. Site-licence and free subscriptions are billed as a flat fee.

From these, the system works out the **Annualised cost**, counting the seats bought, not the seats assigned.

The **Renewal date** is the day the current cycle ends, and **Auto-renews** decides what happens on that day:

- When it is on, the provider charges you automatically on the renewal date, and once that date has passed, the system moves it on by one cycle.
- When it is off, the subscription ends on the renewal date. If someone still holds a seat after it ends, "Subscriptions ended but still holding seats" is shown.

**Needs attention** on the [To-dos](workbench-and-reports.md#needs-attention) page warns in advance about three kinds of expiry, each needing something different:

| Reminder | What to do |
| --- | --- |
| **Subscriptions auto-renewing within N days** | You will be charged automatically. If you do not want to renew, cancel now. Monthly renewals are not included |
| **Subscriptions ending within N days** | Auto-renewal is off, so it stops on that date. If you want to keep using it, renew now |
| **Perpetual maintenance ending within N days** | The licence itself does not expire; what stops is support and updates |

Before a renewal, the reminder card also shows the seats in use and the seats still held by leavers, to help you decide how many to renew. How many days ahead you are warned is set in the reminder thresholds in **System settings › Asset management settings › General**.

## Compliance checks

Each time a seat is assigned or reclaimed, the system recalculates the entitlement's **Compliance**:

| Status | Meaning |
| --- | --- |
| **Compliant** | No more seats are assigned than owned, and not too many are free |
| **Over-allocated** | More seats are assigned than owned |
| **Idle** | The share of unassigned seats in the total is above the threshold (**Idle seat ratio**) |

Entitlements that do not count seats (site licence, free) are always compliant. Over-allocated entitlements and subscriptions with too many free seats appear in **Needs attention**; **Software compliance** in [Reports](workbench-and-reports.md#reports) lists each entitlement's seats and how many are assigned, with the over-allocated and idle ones.

Compliance only compares the seats bought with the seats assigned. NocoITAM does not scan the software installed on devices, and does not measure how seats are actually used.
