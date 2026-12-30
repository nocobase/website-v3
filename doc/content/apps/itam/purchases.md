---
title: Purchasing
description: "Create purchase orders in NocoITAM and submit them for approval, then receive what actually arrives after ordering. Devices, stock and entitlements are recorded automatically on receipt."
---

A purchase order records what to buy, why, and for which department, and follows it from approval until the goods are received. The **Purchases** list is a board with a column for each status by default, and you can switch it to a table.

![The board of the Purchases list](https://static-docs.nocobase.com/v3/apps/itam/purchases.webp)

## Purchase orders

In the **Purchases** list, select **New purchase order**. You can fill it in yourself under **Fill in a form**, or switch to **AI organise** and paste a purchase request, an email or a quote, or upload a document: AI organises it into a purchase order and matches each line to a model or software product in the register, and you check it before saving; see [AI organise](form-capture.md).

| Part | Contents |
| --- | --- |
| **Basic information** | Owner, reason (New hire, Batch replacement, Stock replenishment, Project, Fault replacement or Other), description, department, needed-by date, vendor and currency |
| **Purchase lines** | Each line is one model or software product, with its quantity and unit price. The item type follows the model's category: device, accessory, consumable, component, or entitlement (perpetual or subscription) |

A model or software product that is not yet in the register has to be created in [Reference data](master-data.md) before it can be added as a line. On a draft, **Parse a document** adds lines from a quote, an invoice or a delivery note.

The **Owner** is the IT person who follows up the purchase order, by default the person who created it. Only the owner can edit, submit and withdraw it. When the owner is on leave or has left, anyone who can edit purchase orders can hand it over to someone else while it is still open.

## Approval

When the purchase order is ready, select **Submit for approval** and choose one approver from the people who may approve; saving a draft needs no approver. If others may approve, you cannot choose yourself. Who may approve is set in [Business settings](settings.md#who-may-approve), by default the IT Asset Manager.

After it is submitted:

- The approver is notified in the [Inbox](inbox.md#inbox), the purchase order appears in the **To approve** column on their [Workbench](workbench-and-reports.md#workbench), and **Waiting for me** in the **Purchases** list includes it too.
- The [Approval assistant](approval-review.md) starts reviewing it: it checks whether stock or idle devices could cover it, compares past prices and similar requests, and gives a recommendation with a drafted comment. It appears in the approver's [To decide](inbox.md#to-decide) and on the purchase order's page; the approver can use it or decide alone.
- The approver selects **Approve** or **Reject** on the purchase order's page. Rejecting needs a comment. The owner is notified of the result.

A purchase order pending approval cannot be edited; to change it, **Withdraw** it first, and it goes back to draft. A rejected purchase order can be edited and then sent again with **Resubmit for approval**.

Once approved, a purchase order's reason, description, department, needed-by date, vendor, currency and lines can no longer be changed, because the approval covered what it said at that time. If something is wrong, cancel the purchase order and request again. Purchase orders that are pending approval, approved or ordered can be cancelled with **Cancel order**, by the submitter or the approver; a draft is simply deleted.

### Manage approvals

Approvals of purchase orders and disposals run on the Approvals plugin. In **System settings › Approvals**, system administrators can:

- switch purchase or disposal approvals off under **Flows**. While a flow is off, nothing new can be submitted, and approvals under way finish as usual; switch it on again to resume.
- see every approval under **Items**, and terminate one that is stuck. The purchase order or disposal then goes back to draft.

Approving, rejecting and withdrawing are done only on the purchase order's or disposal's own page.

## Receiving

After you order from the vendor, select **Mark as ordered** and enter the order date and the expected delivery date. If not everything has arrived by the expected delivery date, the purchase order's card shows "Delivery N days overdue" and moves to the top of the **Purchasing** column on the Workbench.

When the goods arrive, select **Receive** on the **Purchase lines** and enter what actually arrived this time in one form, leaving out what has not:

| Item type | What to enter |
| --- | --- |
| **Devices** | One row per device, with its serial number. You can paste a whole column of serial numbers from a spreadsheet, or scan them in one by one with a barcode scanner. The location, owning department, warranty end date and owner are entered once per line |
| **Accessories, consumables, components** | The quantity received, and whether it goes into **An existing record** (a stock record of the same model) or **A new record** (enter the name, location and owner) |
| **Entitlements** | The number of seats received, and whether they go into **An existing entitlement** or **A new entitlement**. An existing one keeps its terms; for a new one, enter the licensing model, billing, renewal date and so on |

When you receive, the system checks the whole form: if a quantity is more than what is still outstanding, the same serial number appears twice or is already in the register, or a serial number is missing for a category that requires one, nothing in the batch is received, and the problems are marked. Once the check passes, devices are recorded as "In stock", stock quantities and seats go up, and everything is linked to the purchase order. A partly delivered purchase order can be received several times, and becomes "Completed" when the last delivery is in.

When the vendor sends a delivery note, you can select **Receive from delivery note**: paste the delivery note, or upload an Excel, CSV or Word file or a text-based PDF. AI matches the goods to the purchase lines and fills in the form, and points out short deliveries, serial numbers that do not add up and order numbers that do not match; you check it, then receive. AI never saves by itself. Its usage is shown on form capture's page in **Agents**; see [Receiving from delivery notes](form-capture.md#receiving-from-delivery-notes).

The **Received records** tab on a purchase order lists every device, stock record and entitlement received through it.
