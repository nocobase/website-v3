---
title: Devices
description: "Manage computers, monitors, phones and other devices one by one in NocoITAM: create their records, change their status through operations such as assigning, lending, returning and transferring, and follow up loans that are overdue."
---

Devices are assets managed one by one, with one record for each, such as laptops, monitors, phones and servers. Accessories, consumables and components are managed by quantity; see [Accessories, consumables and components](stock.md).

## Device records

A device record shows what the device is, who has it and what it is worth:

| Group | Contents |
| --- | --- |
| **Basic information** | The status and who it is assigned to, the owner, number, name, serial number and model; the category and manufacturer follow the model |
| **Ownership & location** | Ownership (owned, leased, borrowed or employee-owned), owning department, location and assignment date |
| **Purchase & finance** | Purchase order, vendor, purchase date and price, warranty end date, planned replacement date, depreciation method, book value and amount depreciated |
| **Extended fields** | Other fields the category defines, such as memory and disk size |

A leased or borrowed device also needs the lender and the return date.

The **Owner** is the IT person responsible for the device, not the employee who uses it: when a loan of the device is overdue, the owner is notified, and when the user reported by the MDM disagrees with the register, the plan goes to the owner.

Serial numbers must be unique; the comparison ignores case and leading and trailing spaces. When you create a device, the extended fields filled in on its model are copied in as defaults, and after that each side changes on its own. The planned replacement date is the purchase date plus the category's replacement cycle, and the book value is depreciated automatically on the 1st of each month by the category's depreciation method. For category settings, see [Reference data](master-data.md).

Devices bought through a purchase order are recorded automatically when they are [received](purchases.md#receiving), and linked to the purchase order. Register other devices in the **Devices** list with **New device**; when you create one, you can set it directly to in stock, in use or on loan. Deleting a device is under **More** on its page, and only system administrators can do it.

A device's page has these tabs:

- **History**: every operation on the device and every field change. You can also comment and @mention colleagues here.
- **Related assets**: other devices assigned to this device, the components installed in it, and the entitlement seats assigned to it.
- **Attachments**: invoices, photos and other files.
- **Related work**: the device's purchase orders, repairs and disposals.

When Intune or Jamf is connected, the device's page also shows what the platform reports; see [Connect Intune and Jamf](device-sync.md).

## The device list

![The device list](https://static-docs.nocobase.com/v3/apps/itam/devices.webp)

In the list's toolbar you can switch between board and table, use **Filters**, and import and export; see [Import and export](import-and-export.md). Click a column header to sort.

### Table settings

Click **Table settings** to arrange the table the way you like. Changes apply at once, are saved automatically and apply only to you:

| Tab | What you can change |
| --- | --- |
| **Columns** | Which columns show, their order and display names, and how many leading columns stay frozen. Drag a column's edge in the header to change its width |
| **Sort** | The fields the table sorts by when it opens |
| **Default filter** | The rows the table shows when it opens; filters on the table narrow them further |
| **Display** | Row height and rows per page |

**Restore defaults** clears your own settings. IT Asset Managers can also **Set as default for everyone**, which people without settings of their own then see. Stock, entitlements, purchases, repairs, disposals, audits and the other main lists have the same table settings.

## Statuses and how they change

A device's status changes automatically with operations, and cannot be edited directly:

| Status | How a device gets there |
| --- | --- |
| **In stock** | Newly recorded or received, returned, reservation released, found again, or reactivated |
| **In use** | Assigned to a person, a location or another device |
| **On loan** | Lent to a person with an agreed return date |
| **In repair** | A [repair](repairs.md) is created |
| **Retired** | A device in stock that is neither used nor assigned for now, but stays in the register and in audits |
| **Pending disposal** | A [disposal](disposals.md) is approved, or a repair ends by moving it to pending disposal |
| **Disposed** | The disposal is executed. From then on the device is read-only |
| **Lost** | Marked lost. If it is found again, select **Restore to stock** to return it to stock |

The list is a table by default; as a board it has a column for each status, and each card shows who has the device, where it is kept and whether its loan is overdue.

If a record is wrong, select **Correct status** under **More** on the device's page, give a reason, and correct it. Correcting is only for fixing mistakes; for day-to-day changes, use the matching operation.

## Assigning, returning and transferring

| Operation | From status | What it does |
| --- | --- | --- |
| **Assign** | In stock | Assigns the device to a person, a location or another device. The location changes to the recipient's location by default, and you can change it |
| **Transfer** | In use | Moves it to another person or location; the history records from whom to whom |
| **Return** | In use, on loan | Takes the device back. Record its condition and choose its status after the return: in stock, in repair, pending disposal or retired |
| **Reserve** | In stock | Holds it for someone until a deadline; while reserved, it does not count as available |
| **Release reservation** | In stock (reserved) | Makes the device available again |

A reserved device can only be assigned to the person it is reserved for, and cannot be lent; to give it to someone else, release the reservation first. Reservations past their deadline are released automatically every night. A joiner's devices are usually reserved before they join and assigned on their first day; see [People, joiners and leavers](people.md#onboarding-kits-and-preparing-joiners).

When an employee leaves, the devices in their name are taken back together in **In their name** on their person page; see [Offboarding and handover](people.md#offboarding-and-handover).

## Loans and overdue reminders

For a device someone uses temporarily, select **Loan**. The borrower and the expected return date are required. When the device comes back, select **Return**.

When a device is past its expected return date and has not been returned:

- It appears in the **Loans overdue** column on the [Workbench](workbench-and-reports.md#workbench), and its card shows who has it and how many days it is overdue. This column is visible to the whole team, not only the owner.
- That night, the system notifies the device's owner in the [Inbox](inbox.md#inbox). Each loan is notified only once.

Borrowers are employees in the register and usually have no account, so it is the owner who chases the return.
