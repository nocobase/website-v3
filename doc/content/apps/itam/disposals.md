---
title: Disposals
description: "Request the disposal of one or more devices in NocoITAM, execute it after approval, and record the recipient, the proceeds and costs, and the data wipe."
---

A disposal takes devices out of the register after approval: scrapped, sold, donated, returned to the lessor, or written off when lost. Disposals cover devices only; the components installed in a device and the entitlement seats assigned to it are reclaimed automatically when the disposal is approved. The **Disposals** list is a board with a column for each status by default: Draft, Pending approval, Approved, Rejected and Executed.

**Create a disposal.** On a device's page, select **Request disposal** to dispose of that device alone; to dispose of several devices together, select **New disposal request** in the **Disposals** list and add the devices. When a [repair](repairs.md) ends with the decision not to repair, you can also go straight from it to a disposal.

| Field | Contents |
| --- | --- |
| **Owner** | The IT person who follows up the disposal, by default the person who created it |
| **Reason** | End of life, Damaged beyond repair, Uneconomical to repair, Insufficient performance, Lost, Lease ended, Other |
| **Devices to dispose of** | The devices to dispose of, at least one |
| **Method** | Scrap, Sale, Donation, Return to lessor, Loss write-off, Other |
| **Recipient** | Choose a vendor, or enter the name of another recipient |
| **Data wipe** | Wiped, Not wiped or Not required; when wiped, also choose how: Format, Secure erase or Physical destruction |

Select **Disposal diagnosis**, and Asset Steward tidies up your description, fills in the reason, method and data wipe, and points out devices that should not be disposed of yet, such as those still under warranty, with a high book value, or leased. If a device is still managed by Intune or Jamf, the form reminds you to wipe or lock it remotely in the MDM first.

**Approval.** You can save a disposal as a draft, or choose an approver and **Submit for approval** straight away. Approval works as it does for purchase orders: you choose one approver, the [Approval assistant](approval-review.md) prepares a recommendation and a comment for them, and they **Approve** or **Reject**, with a comment required to reject; see [Approval for purchase orders](purchases.md#approval). A disposal pending approval has to be withdrawn with **Withdraw** before it can be edited, and goes back to draft; a rejected one can be edited and sent again with **Resubmit for approval**.

Once approved, the listed devices become **Pending disposal** and can no longer be assigned, and their components and seats are reclaimed automatically. At this point the recipient and data wipe can still be changed, but nothing else.

**Execute the disposal.** When the devices have actually been handed over, select **Execute disposal**, and enter the disposal date, the proceeds, the expenses and who executed it (you by default), and how the data was finally handled. You can upload the recycling certificate or data destruction certificate, and AI fills in the recipient, date, amounts and wipe method, and checks the serial numbers on the certificate against the devices in the disposal. Once executed, the devices become **Disposed** and are read-only for good.

The submitter or the approver executes the disposal. Disposals waiting for approval and waiting to be executed appear in the **To approve** and **Disposing** columns on the [Workbench](workbench-and-reports.md#workbench).
