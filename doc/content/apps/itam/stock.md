---
title: Accessories, consumables and components
description: "Manage accessories, consumables and components by quantity in NocoITAM: record stock and where it is kept, issue it to people or locations, install it in devices, and get a reminder when it falls below its minimum."
---

Items such as mice, toner cartridges and memory modules are not recorded one by one, but managed by quantity. The three kinds go different ways:

| Kind | Examples | Going out | Can it come back |
| --- | --- | --- | --- |
| **Accessories** | Mice, keyboards, docks, monitor arms | **Issue** to a person or location | Yes, **Return** puts it back in stock |
| **Consumables** | Toner, paper, batteries | **Consume**, recording who took it | No, once used it is gone |
| **Components** | Memory modules, disks, graphics cards | **Install** in a device | Yes, **Remove** puts it back in stock |

Anything whose serial number, warranty and user you need to track one by one should be managed as a [device](devices.md).

## Stock and locations

A stock record is one model's items at one location, such as "Logitech MX Master 3S at the Shanghai office". The same model kept in two places makes two records. When you create one, choose the model, and the name, category and manufacturer come from it; then choose the location and owner, and enter the quantity and the **Minimum stock**. If you leave the minimum empty, the **Default stock minimum** in the [reminder thresholds](settings.md#reminder-thresholds) applies.

A record's page shows three quantities:

- **In stock**: how many can still be issued, consumed or installed.
- **Out**: how many have been issued or installed and not yet taken back, and who holds them; for consumables, the total consumed.
- **Stocked total**: the sum of everything ever stocked in.

Quantities change only through operations, and every change is recorded in **Movements**:

- **Stock in**: adds quantity by hand, such as stock you already had before your first count. Items bought through a purchase order are added to an existing record or a new one when the order is [received](purchases.md#receiving), and linked to the purchase order; the record's **Purchases** tab lists those purchase orders and their unit prices.
- **Adjust quantity**: corrects the quantity when a count finds more, or items are found, lost, damaged or written off. Choose a reason; if the reason is Other, a note is required. A decrease cannot exceed the quantity in stock; take back what is out first.

When the quantity in stock falls below the minimum, "Accessories below minimum", "Consumables below minimum" or "Components below minimum" appears in **Needs attention** on the [Workbench](workbench-and-reports.md#needs-attention) page. The top of the list also counts the records below minimum, the ones out of stock, and the quantity moved out this month.

## Issuing and taking back

On a stock record's page, select **Issue** (accessories) or **Consume** (consumables), choose a person or location, and enter the quantity, which cannot exceed the quantity in stock. People who have left cannot be issued anything.

To take accessories back, open **Movements**, switch to **Out**, and select **Return** on the holder's row; the items go back into stock. When an employee leaves, the accessories they hold are also listed in **In their name** on their person page, and can be taken back together with their devices; see [Offboarding and handover](people.md#offboarding-and-handover).

## Installing in devices

Components can only be installed in devices. On a component's record page, select **Install**, then choose the device and the quantity; **Related assets** on the device's page lists the components installed in it.

To take a component out, find the device in **Out** under **Movements** and select **Remove**; the component goes back into stock. When a device is disposed of, the components installed in it return to stock automatically once the disposal is approved.
