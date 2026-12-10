---
title: Connect Intune and Jamf
description: Connect Microsoft Intune and Jamf Pro to NocoITAM to sync the device list every night, link it to the register by serial number, and handle the disagreements on the MDM review.
---

NocoITAM can connect to device management platforms (MDM): Microsoft Intune and Jamf Pro. Once connected, it reads the platform's device list every night, links each device to the register by serial number, and lists where the two disagree. The sync is read-only: it changes neither the register nor MDM.

## Connect a platform

Open **System settings › Asset management settings › MDM**, and under **MDM sync** click **Connect** next to the platform.

| Platform | Prepare on the platform first | Fill in |
| --- | --- | --- |
| Intune | Register an application in Entra ID, grant it the Microsoft Graph application permission `DeviceManagementManagedDevices.Read.All` with admin consent, then create a client secret | **Directory (tenant) ID**, **Client ID**, **Client secret** |
| Jamf Pro | In Jamf Pro under "Settings › System › API roles and clients", create a role with only the Read Computers and Read Mobile Devices privileges, then create an API client with it (needs Jamf Pro 10.49 or later) | **Jamf Pro address**, **Client ID**, **Client secret** |

**Test connection** signs in and reads the first page of devices without saving anything; when it succeeds, it shows how many devices it read. Once everything is right, click **Save**.

- The client secret is stored encrypted and not shown again; when you edit the connection, leave it empty to keep the saved secret. Encryption needs `secrets.keys` set in the server's `config.yml`; without it, the page cannot save secrets.
- A connection can also be written under `deviceSync.intune` and `deviceSync.jamf` in `config.yml`, or provided with the environment variables `INTUNE_TENANT_ID`, `INTUNE_CLIENT_ID`, `INTUNE_CLIENT_SECRET`, `JAMF_URL`, `JAMF_CLIENT_ID` and `JAMF_CLIENT_SECRET`. The configuration file then decides, and the page is read-only.
- **Disconnect** deletes the saved connection and secret. Device records already synced are kept, and the platform is no longer synced.

Seeing the sync status and clicking **Sync now** need the asset management settings permission, which IT Asset Managers and IT Support both have by default.

> [!NOTE]
> The Intune connection has been verified against a real tenant. The Jamf Pro connection is built on Jamf's published API and has not yet been verified in a real environment.

When [demo data](demo-data.md) has been added and no real platform is connected, Intune and Jamf show as **Demo data** connections: **Sync now** replays the demo records without connecting to a real platform. Click **Connect** to replace it with a real connection.

## Sync and matching

The sync runs automatically every day at 01:30, and you can also click **Sync now** on the MDM settings page. Its runs also appear under **Device sync** in **System settings › Schedules**. **Latest sync** shows the result and the counts: how many devices were read, added and linked, and how many are **No longer reported**.

| Result | Meaning |
| --- | --- |
| **Succeeded** | Every device was read |
| **Stopped part way** | An error occurred midway; this time no device is counted as no longer reported, so that one network failure cannot make every device "disappear" |
| **Failed** | For example, the sign-in was refused (check the address, tenant ID, client ID and secret), a permission is missing, or the platform could not be reached (it is tried again tonight) |

Matching rules:

- **By serial number**: case and leading or trailing spaces are ignored; placeholder serials such as "To be filled by O.E.M." or all zeros are not matched. Devices are not matched by device name or MAC address.
- When exactly one device on the register has the serial number, it is linked automatically; when several do, it is marked **Serial on several devices** for a person to choose.
- Once linked, the link follows the device ID on the platform, so it holds even if the serial number later changes. Links you make by hand, and devices you **Unlink**, are kept that way by later syncs.
- The primary user in MDM is matched to a person on the register by email, only when exactly one person has that email.
- Devices MDM marks as personal (bring your own device) are left out of every check while **Ignore personal devices** is on.

Once a platform is connected, MDM information shows in these places:

- The **Management platform** group on the **device page**: the model, system, primary user, compliance, encryption and last sync time the platform reports, and a link that opens the device in the Intune or Jamf console. Differences are flagged here, with buttons to open the transfer, assign and other operations.
- The **device list**: the **Last sync** column, the **Sync status** filter (On a platform, Unmanaged, Silent), and the **MDM review** button with a count at the top of the list.
- **Leavers**: devices still online with a leaver as their primary user are listed at the top of their **In their name** tab, and flagged on the offboarding card on To-dos as well. See [People](people.md).

## MDM review

The **MDM review** page lists where the register and MDM disagree. Open it from the **MDM review** button at the top of the device list, or from **See all** in the MDM review section of To-dos. Viewing it needs permission to view devices.

| Tab | What it lists | How to handle it |
| --- | --- | --- |
| **Mismatched** | Devices on both sides that disagree: **Silent** (a device in use has not synced for too long), **Other user** (the MDM primary user is not the user on the register), **Status differs** (not in use on the register, yet recently online in MDM) | Open the device's transfer, assign, restore to In stock or mark-lost operation; or choose **Ignore** in the ⋮ menu to keep what the register says |
| **Only in MDM** | Devices in MDM that are not on the register | **Register**, **Link to a device** or **Keep off the register** |
| **Only on the register** | Devices in use on the register, in a managed category, that no MDM reports | Enrol it in MDM, or mark it **Not to be managed** and give a reason |

- **Register** opens the new device form with the model, storage location and user filled in from MDM and the serial number locked; once saved, it is linked straight away.
- Records you have handled are never lost: **Ignored**, **Kept off the register**, **Not to be managed**, **Settled** (linked by hand, or registered in the last 30 days) and **Long silent** records are listed below each tab, and **Restore** puts one up for review again. An ignored difference is listed again if what MDM reports changes; a device marked not to be managed loses the mark as soon as it appears in MDM.
- The buttons on each row depend on your device permissions: linking, unlinking, ignoring and marking as not to be managed need permission to edit devices; registering and keeping off the register need permission to create devices.

The thresholds the tabs use to judge differences are under **Review rules** on the MDM settings page:

| Setting | Default | What it does |
| --- | --- | --- |
| **Days without contact before a device in use is silent** | 30 | Beyond this many days, the device is flagged **Silent** |
| **Days within which contact contradicts an off-duty status** | 7 | A device in stock, in repair or disposed of that has been online within this many days is flagged **Status differs** |
| **Managed categories** | Laptop, Desktop, Mobile phone | Devices in use in these categories (and their subcategories) should appear in MDM |
| **Ignore personal devices** | On | Devices MDM marks as personal are left out of the review |

The differences on the MDM review can be handed to [MDM difference follow-up](mdm-follow-up.md), which turns them into a plan for handling them.
