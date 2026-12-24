---
title: About NocoITAM
description: NocoITAM is an open-source IT asset management system built on NocoBase 3. It manages devices, stock and software entitlements from purchase to disposal, and comes with Agents that help the IT team review purchases, sort out MDM differences and prepare devices for joiners.
---

<figure class="crm-banner itam-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/itam/nocoitam-logo.svg" alt="NocoITAM" width="152" height="22">
<p><span>Agents on it.</span> <span>IT assets <b>in order</b>.</span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/itam/nocoitam-banner.svg" alt="" width="640" height="340">
</figure>

NocoITAM is an **open-source IT asset management system** built on NocoBase 3. It keeps devices, accessories, consumables, components and software entitlements in one register, covering purchasing, receiving, assignment, loans, repairs, audits and disposal, and every record keeps its full history.

## How Agents and people share the work

| The Agents | Your team |
| --- | --- |
| When a purchase order or disposal is sent for approval, check whether stock or idle devices could cover it, compare past prices and similar requests, and give a recommendation with a drafted comment | Approve or reject |
| After the nightly sync from Intune and Jamf, turn the devices that disagree with the register into plans, and send them to the device's owner or the asset managers | Tick the steps to carry out, or set the plan aside |
| Organise pasted or uploaded purchase requests, quotes and delivery notes into a purchase order or a receiving form | Check it, then save or receive |
| Choose devices from stock for a joiner, with the reasons | Reserve, assign, or pick another one |
| Diagnose repair and disposal requests, weigh repairing against replacing from the vendor's quote, and read repair reports and recycling certificates | Decide whether to keep repairing or dispose, and carry out the disposal |
| Fill in specifications and support details from the web when you create a model or software product | Check them and save |
| Answer questions and propose changes in a conversation | Confirm the plan on its card |

The background Agents' suggestions wait for you in [To decide](inbox.md#to-decide) and on the records they concern, and nothing changes until a person decides. What the Agents know about your company comes from the [business guidance](agents.md#business-guidance) your administrator writes.

## What NocoITAM covers

- **Asset register**: [devices](devices.md), managed one by one; [accessories, consumables and components](stock.md), managed by quantity; and [software and entitlements](entitlements.md), including perpetual licences and subscriptions.
- **Operations**: [purchasing](purchases.md) with approvals, [repairs](repairs.md), [audits](audits.md) and [disposals](disposals.md).
- **People**: the assets in each employee's name, equipping joiners and recovering assets from leavers; see [People, joiners and leavers](people.md).
- **Workbench and reports**: the risks that need attention, the team's to-dos and ten reports; see [Workbench and reports](workbench-and-reports.md).
- **Reference data**: categories, models, software products, manufacturers, vendors, locations, departments and people; see [Reference data](master-data.md).
- **AI and Agents**: the [Agents](agents.md), [chatting with Asset Steward](assistant.md), the [Approval assistant](approval-review.md), [MDM difference follow-up](mdm-follow-up.md) and [Onboarding suggestions](onboarding-suggestions.md) working in the background, and [AI organise](form-capture.md), which reads documents into forms.
- **Device management platforms**: connect Microsoft Intune and Jamf Pro and match their devices with the register by serial number; see [Connect Intune and Jamf](device-sync.md).
- **Administration**: [roles and permissions](roles-and-permissions.md), [business settings](settings.md), [import and export](import-and-export.md) and [demo data](demo-data.md).

Press ⌘K (Ctrl+K on Windows) on any page to search every record.

NocoITAM runs on your own server and uses the AI model you choose. It is a NocoBase application, so you can change it like any other NocoBase application, in [Studio](../../studio/index.md) or with a coding agent; see [Development overview](development.md).

## Try it online

The [online demo](https://solutions.nocobase.com/itam/) runs NocoITAM with demo data. It signs you in automatically, the data is read-only, and it is reset every day.

To deploy your own NocoITAM, see [Get started](get-started.md).
