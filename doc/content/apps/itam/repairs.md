---
title: Repairs
description: "Create repairs for devices in NocoITAM, record vendor quotes and weigh repairing against replacing, and when the repair is complete, return the device to its previous status or move it to pending disposal."
---

A repair records a device's journey from being sent for repair to being fixed, or to the decision not to fix it. Only devices can be repaired; accessories, consumables and components have no repairs.

**Create a repair.** On a device's page or in the **Repairs** list, select **New repair**. Devices in use, on loan or in stock can be sent for repair, and once the repair is created the device becomes **In repair**. The top of the form shows the device's warranty, age, book value and number of repairs; a device under warranty goes back to its vendor under **Vendor warranty** by default.

Describe the fault first, then select **Repair diagnosis**: Asset Steward tidies up the fault description, fills in the kind of fault and the repair method, and suggests repairing it, inspecting it first, or replacing it straight away. If it suggests replacing, you can select **Request disposal instead** to fill in a [disposal](disposals.md). Diagnosis needs an AI model; you can also skip it and fill in the form yourself:

| Field | Contents |
| --- | --- |
| **Kind of fault** | Screen, Keyboard / touchpad, Battery, Power / start-up, Storage, Network, System / software, Ports / peripherals, Physical damage, Other |
| **Repair method** | Vendor warranty, Sent out, Internal |
| **Vendor, Sent on, Expected back** | Where it goes and when it will be back |
| **Owner** | The IT person who follows up the repair; by default the person who created it, and it can be changed |

**Record the quote.** When the vendor quotes, select **Record quote** on the repair and paste the quote or upload it; AI fills in the amount and the proposed work. Asset Steward compares the quote with the device's book value, age and number of repairs, recommends repairing it, replacing it, or checking the quote first, and explains why. You then choose:

- **Keep repairing**: the repair carries on.
- **Dispose instead**: the repair ends as "Disposed instead", the device moves to pending disposal, and you then create a disposal for it.

**Complete the repair.** When the device is back, select **Complete repair**, record the result (Repaired, Unrepairable, Replaced or Cancelled), the cost and notes, and choose where the device goes afterwards: back to its status before the repair (its previous user, borrower or stock), or to pending disposal. You can upload the repair report or invoice, and AI fills in the result, cost and notes; it warns you if the document is about a different device.

The repair's owner completes it. When the owner is away or has left, IT Asset Managers and administrators can complete it too. Repairs in progress appear in the **In repair** column on the [Workbench](workbench-and-reports.md#workbench) page, and show how many days they are overdue once past the expected return date.

A repair created by mistake can be deleted, and the device goes back to its status before the repair; only IT Asset Managers and administrators may delete repairs. Repair records are summarised in **Repairs** in [Reports](workbench-and-reports.md#reports), with failure rates by model and performance by vendor.
