---
title: MDM difference follow-up
description: After each sync from MDM, MDM difference follow-up turns the places where the register and MDM disagree into a plan, for the people responsible to confirm and carry out.
---

The [MDM review](device-sync.md#mdm-review) lists the devices on which the register and MDM disagree, and MDM difference follow-up works out for you, device by device, how to handle each one. Devices whose user in MDM differs from the register go to the device's owner; records that are only in MDM and not on the register, and devices with no owner, go to the IT Asset Managers. Every item comes with a reason, and anything it is unsure of is left for a person to judge. It uses the `device-sync` skill and follows the [business guidance](agents.md#business-guidance). Its model, skills and instructions are set on its page in **Agents**; see [Models, skills and instructions](agents.md#models-skills-and-instructions).

**When it runs**: after every complete sync from MDM (the **After an MDM sync** trigger, which covers the nightly sync at 01:30 and clicking **Sync now**); for the switches, see [Automatic triggers](agents.md#automatic-triggers). It does not run when a sync stops part way. You can also start it by hand at any time: when a tab of the MDM review has no follow-up card yet, click **MDM difference follow-up** next to the tab's description; when there is a card, click **Run again** on it. A run you start by hand sorts things out for you only; if you are an IT Asset Manager, it also sorts out again the shared part for all the IT Asset Managers.

**Where the results appear**: each of the three tabs of the MDM review (Mismatched, Only in MDM, Only on the register) is sorted out separately, split by person:

- **Your devices**: differences on the devices you own.
- **For the asset managers**: records only in MDM and devices with no owner. Each IT Asset Manager gets their own copy.

![A follow-up plan on the MDM review](https://static-docs.nocobase.com/v3/apps/itam/mdm-review-plan.webp)

Each plan is one item in [To decide](inbox.md#to-decide); open it, and the matching tab of the MDM review appears beside it. In the MDM review's list, the rows a plan covers carry a ✨ mark. Hover over it to see "Asset Steward suggests: …" and the reason, and the suggested operation becomes a button on that row.

Steps in a plan that can be carried out directly:

| Difference | Steps |
| --- | --- |
| Only in MDM | Register a new device and assign it to the user in MDM, kept at that person's office location; link it to an existing device; keep it off the register |
| Different user | Transfer or assign it to the user in MDM |
| Status differs | Correct the status, never to lost |
| Only on the register | Mark it as not to be managed |
| Any difference | Keep what the register says and ignore this difference |

Anything that needs checking first, has to be handled in MDM (such as enrolling the device on the platform), or cannot be given a storage place because the user has no office location is listed under **For a person to handle**, each with a reason.

**Handle a plan**:

1. Check each step; click **Show details** to see its parameters, and untick the steps you do not want to carry out.
2. Click **Carry out N steps**, and the ticked steps are carried out as you, with your permissions. Or click **Not now** to set the plan aside.
3. Handle the remaining items as **For a person to handle** describes.

You can also skip the plan and act directly on the rows of the MDM review. Once an item disappears from the list, the matching step in the plan is marked **Settled** and is no longer carried out; when every item is handled, the plan closes itself as **All settled**. A step you unticked earlier can be ticked again and carried out on the same card, as long as its device is still in the list.

A plan expires after one day, and the next sync replaces any plan not yet handled with a new one. The system does not record which differences have "already been seen": every run sorts out all the differences the MDM review currently lists. Those already carried out have left the list, and those set aside appear again.

IT Asset Managers can also see the other owners' follow-ups, collapsed under **Other owners’ follow-ups**. They can only view them; each owner handles their own.

MDM difference follow-up never marks a device as lost, and never changes anything on the MDM platform.
