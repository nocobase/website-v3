---
title: People, joiners and leavers
description: "See the devices, accessories and entitlement seats in each employee's name in NocoITAM, prepare joiners' devices from onboarding kits, and take back assets and hand over records when an employee leaves."
---

People are the employees in the register, kept in **Reference data › People**. Employees have no NocoITAM account; only the IT team signs in, and an IT person's person record is connected to their account through **Linked user account**.

A person's **Status** follows the dates: **Joining** before their hire date, **Left** once their leave date has come, and **Active** otherwise. Their **Position** is chosen from the positions of their department, and onboarding kits are matched by department and position.

## What a person holds

The **In their name** tab on a person's page lists everything in their name:

- **Devices**: the devices assigned or lent to them, and the devices reserved for them.
- **Accessories, consumables and components**: the accessories issued to them, and the consumables they have taken.
- **Entitlement seats**: the seats assigned to them.

Each row can be taken back directly, such as **Return** for a device or **Reclaim** for a seat. Tick several rows to **Take back** them together; the status and location the devices return to are entered only once. A device in repair can only be returned once the repair is finished.

## Onboarding kits and preparing joiners

An **onboarding kit** sets out what a joiner should receive. It is set on the **Onboarding kits** tab of **Reference data › Departments**:

- Each department has a **Department default kit**. A department without its own uses its parent department's kit.
- Each position in a department can use the department default kit, or turn on **Own kit**, which copies the default kit for you to change.
- Each item in a kit has an asset type, then a specific model, a category (any model in it) or a software product, and a quantity.

Create a person in **Reference data › People** with their department, position and a future hire date, and they become a joiner. They appear in the **Staff changes** column on the [To-dos](workbench-and-reports.md#to-dos) page until they are fully equipped. A joiner's **Onboarding owner** is the IT person who prepares their devices, by default the person who entered them. People whose hire date is more than 30 days before they are entered are recorded as existing employees, and are not prepared from an onboarding kit.

At the top of a joiner's **In their name** tab is the **Onboarding** card, which lists each item of the onboarding kit and shows "N of M prepared":

- **Picked from stock**: for devices, those at the joiner's office location with the longest warranty come first; for accessories and consumables, stock with enough quantity; for entitlements, ones with free seats. A per-device entitlement's seat goes to the joiner's computer. If you are not happy with a device it picked, select **Change**.
- **Item by item**: before the joiner starts, select **Reserve** to hold a device until their first day; after they start, select **Assign**. For accessories, select **Issue**, and for entitlements, **Assign a seat**. **Do all** carries out every suggestion in order; if one fails, it carries on with the others and says why.
- **Items not needed**: when a joiner brings their own monitor or does not need a second computer, **Mark as not needed** on that item, and it no longer counts towards the progress.

When stock is short, the card looks for other sources first: purchase orders already placed that can arrive before the hire date, and devices returned by colleagues who leave before then, with the date each becomes available. What is still missing shows "N missing" and the last day to order, which is the hire date minus the days to ready a joiner's device and the purchase lead time (3 and 7 days by default, set in the reminder thresholds in **System settings › Asset management settings › General**). Missing items are bought with an ordinary [purchase order](purchases.md), with the reason New hire and the joiner's department and hire date; if they have not been ordered by the last day to order, "Joiner items past their last order day" appears in **Needs attention**.

The items on the card are picked by rules that look only at stock, location and warranty. Select **Choose**, and Asset Steward also considers the number of repairs, replacement plans and more to choose devices for the joiner, explaining why, for the onboarding owner to confirm or change. You can turn this off in the AI assistant section of **System settings › Asset management settings › General**.

## Offboarding and handover

On a person's page, select **Mark as left**, and their leave date is recorded as today; you can also enter a leave date in advance, and they become Left that night. When an employee becomes Left:

- The system records the assets in their name at that moment and the records they own, as a list to recover.
- If they have a NocoITAM account, it is disabled automatically and their sessions end. If it cannot be disabled automatically (for example, they are the last administrator, or it is your own account), **In their name** prompts you to disable it by hand in **System settings › Users**. If the leaving is undone, an account disabled because of it is restored.
- That night, the system notifies the owner of each asset in their name, so each owner handles their own part.

Leavers appear in the **Staff changes** column on the To-dos page, and their card shows "N of M settled". On their **In their name** tab:

- **Taking back assets**: take back devices, accessories and seats one by one, or tick them and select **Take back**. Items already returned, transferred, disposed of or marked lost show "Settled".
- **Handing over records**: when the leaver is an IT person, the devices, stock records and entitlements they own, their open purchase orders, disposals, repairs and audit tasks, and the joiners they are onboarding owner for must be passed to a colleague who is still active. Select **Hand over** to choose a new owner, or tick several and select **Hand over** for them together.

Once everything is settled, the leaver disappears from the To-dos page. People who have left cannot be issued assets, and do not appear in the list of owners to choose from.
