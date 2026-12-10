---
title: Audits
description: "Create audit tasks in NocoITAM by location, department or category, check devices one by one, then settle each device with a difference, not found or unregistered."
---

An audit task checks whether the devices in the register match what is on site. Audits cover devices only; quantity differences in accessories, consumables and components are corrected with [Adjust quantity](stock.md#stock-and-locations) on the stock record. The **Audits** list is a board with a column for each status by default: Not started, In progress, To handle, Completed and Cancelled.

**Create an audit task.** In the **Audits** list, select **New audit task**, enter a name, the owner, the executors (at least one) and the planned date, then choose the **Scope**: filter by location, department, category or specific devices, with at least one condition. The dialog shows how many devices are in scope. The owner is responsible for the whole task, by default the person who created it; the executors are the people who actually do the count.

**Start the audit.** When it starts, the system creates the audit items from the scope as it is at that moment, and the scope can no longer be changed. The executors are notified in the [Inbox](workbench-and-reports.md#inbox), and the task appears in the **Auditing** column on their [To-dos](workbench-and-reports.md#to-dos) page and the owner's.

**Count.** In **Audit items**, check the devices one by one, finding them by number, name or serial number, and choose a result for each:

| Result | When to choose it |
| --- | --- |
| **Matched** | The device is there, and its location, assignment and status all match the register |
| **Difference** | The device is there, but its location, assignment or status differs from the register. Record what you actually found; at least one value must differ from the register |
| **Not found** | It could not be found on site |

When you find a device on site that is not in the register, record it with **Add unregistered device**. The count progress is shown above the items, and you can filter by counted, uncounted and each result.

**Finish the audit.** **Finish count** appears only once every device has been counted. With no differences, the task is completed straight away; with differences, it moves to "To handle" and you settle them one by one:

| Difference | How to settle it |
| --- | --- |
| **Difference** | **Update to what was counted**: write the recorded location, assignment and status back to the device |
| **Not found** | **Mark lost**: the device becomes lost, and can be restored if it is found |
| **Unregistered** | **Register**: create a device record for it |

You can also choose **Leave as is** for any of them. When there are many differences, select **Explain the differences**: Asset Steward groups them by their most likely cause (moved desk, wrong user recorded, in repair, not returned by a leaver, truly lost and so on) and suggests how to handle each. Once all are settled, the task is completed, and each device counted records the time of this audit.

Devices not audited for a certain number of days appear in "Devices not audited for N days" in **Needs attention**; the number of days is set in the reminder thresholds in **System settings › Asset management settings › General**. Coverage and differences for each audit are in **Audit results** in [Reports](workbench-and-reports.md#reports).
