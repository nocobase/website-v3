---
title: "Backups, alerts, and platform operations"
metaDescription: Configure platform and tenant backups and recovery, set operations alert thresholds, recipients, and silences, and manage platform accounts, roles, logs, and system settings.
---

Protect platform and tenant data with scheduled backups and recovery workflows, monitor operational health with alert thresholds and silences, and manage provider staff accounts, scoped roles, logs, and platform settings.

## Backup and recovery

The platform has two kinds of backups: **platform backups** keep the platform's own data, such as tenant records, licenses, accounts, and settings; **tenant backups** keep each supported tenant’s database and uploaded files. They are set up separately and do not contain each other.

### Which tenants the platform backs up

| Tenant | How it is backed up |
| --- | --- |
| Hosted tenants using SQLite, PostgreSQL, KingbaseES, or MySQL on local or remote nodes | The platform backs up tenants daily by default and before upgrades and restores. It automatically restores the pre-upgrade backup if an upgrade fails. |
| Hosted tenants using other databases | Back up the tenant yourself and register an external backup before each upgrade. See [Tenants you back up yourself](#tenants-you-back-up-yourself) |
| Self-hosted tenants | Backed up by the customer on their own server |

### Confirm the platform time zone

Every daily backup time is entered, shown, and run in the **platform time zone**. View and change it under **Time zone** in **System settings → Basic information**, for example `Asia/Shanghai`.

The platform time zone is first taken from the server. When the server uses UTC, the settings page asks you to confirm it; if the platform is mainly used elsewhere, change it to the local zone, otherwise a 03:00 backup runs at 03:00 UTC. After the time zone changes, backups run at the same clock time in the new zone; 03:00 stays 03:00 in the new zone.

### Platform backups

Platform backups are set up in **System settings → Backup**. They back up the platform's database and files, but not version packages or the data of tenant applications.

![Platform backup settings: the daily backup time, retention and storage location, with recent backups below.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-settings-backup.png)

1. Operations lists the storage locations allowed for backups in `platformBackup.disks` in the platform's `config.yml` (names of private disks under `drive.disks`). Until then, the settings page offers no storage location.
2. Turn on **Back up the platform every day**, choose the backup time, the retention (1 to 365 days), and the storage location, then save. Choose a time early in the morning, outside working hours.
3. Click **Back up now** when needed.

**Recent backups** lists each backup's time, contents, size, and result, and successful backups can be downloaded. When there has been no successful platform backup for more than 2 days, an [alert](#alert-types-and-default-thresholds) is raised.

A platform backup is restored with the platform stopped: follow the steps under **Restore with the CLI while the platform is stopped** on the page to stop the platform, verify and restore the downloaded backup file, check the result, then start the platform again.

### Tenant backups

**Backup policy**

For supported databases, the platform backs up the tenant’s database and uploaded files daily at 03:00 (platform time zone) by default and keeps backups for 30 days. It also takes a backup before each upgrade and restore.

When a tenant needs a different time or retention, click **Adjust policy** in the **Backup & restore** tab of its details and change the backup time and retention (1 to 365 days). This only affects that tenant; after shortening the retention, backups that are now too old are cleaned up immediately. You can later choose to use the platform policy again.

![The Backup & restore tab: backup policy, backup list and recent operations.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-tenant-backup.png)

**Back up now and restore**

The same tab lists all backups, and you can click **Back up now** at any time. To return a tenant to an earlier point in time, click **Restore** next to a backup in the list:

- The version, database, and uploaded files all return to their state at the time of the backup, and anything created or changed after the backup is lost. You must confirm that you understand the data loss before continuing.
- The platform first backs up the current state automatically, so a mistaken restore can itself be restored.
- The tenant application is paused during the restore, and users see a maintenance page.

While an upgrade, backup, or restore is running for the tenant, new backups and restores wait until it ends.

**Prepare the backup tools**

Install the following tools on the local or remote node running the tenant. Missing tools can cause backups or restores to fail. SQLite needs no additional tools.

| Database | Tools needed |
| --- | --- |
| PostgreSQL | `pg_dump`, `pg_restore`, `psql` |
| KingbaseES | `sys_dump`, `sys_restore`, `ksql` |
| MySQL | `mysqldump`, `mysql` |

Check the **Platform backup** column under **Operations monitor → Deployment nodes** for PostgreSQL and MySQL tools. Verify the KingbaseES tools separately on the node.

### Tenants you back up yourself

For hosted tenants using databases other than SQLite, PostgreSQL, KingbaseES, and MySQL, the platform skips daily and pre-upgrade backups and cannot restore the tenant automatically after a failed upgrade. The creation wizard and the **Backup & restore** tab indicate when you need to make your own backups.

Back them up your own way on the node or the database service, and **register an external backup** before every upgrade, so the platform and your team know the upgrade has a backup to fall back on:

1. In the **Backup & restore** tab of the tenant details, find **External backups** and click **Register external backup**.
2. Enter the backup time and a description, such as what was backed up and where it is stored, then click **Register**.

The registration is recorded in the tenant's activity log. When nothing has been registered since the latest upgrade, the **Backup & restore** tab says so, and starting an upgrade asks you to confirm continuing without an external backup; see [Backups before the upgrade](tenant-lifecycle.md#backups-before-the-upgrade).

Self-hosted tenants run on the customer's own servers and are backed up by the customer; the platform does not keep their backups.

## Alerts and notifications

Every minute the platform checks instances, nodes, resources, licenses, and backups. When a threshold is reached, it raises an alert and notifies the people you choose. Alerts are viewed and handled in the **Alerts** tab of the **Operations monitor**, where recipients and thresholds are also set.

### View and handle alerts

![The Alerts tab: today's summary and the alert list on the left, alert settings and silences on the right.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-ops-alerts.png)

**Today** at the top left summarizes the day's alerts and groups those with the same cause into one event, for example "Today's 6 alerts are actually 1 event": when a node is unavailable, the offline alerts of its instances are grouped under the node alert instead of notifying once per instance.

The list below can be filtered by level, type, and status:

- When the condition clears, the alert recovers automatically and shows when.
- When you have dealt with a problem, click **Mark handled**.
- When a critical alert stays unhandled for a long time, the owner can be notified again; see [Choose who receives alerts](#choose-who-receives-alerts).

### Alert types and default thresholds

| Group | Alert | Default condition |
| --- | --- | --- |
| Tenants and instances | Instance offline | Lasts more than 5 minutes |
| Tenants and instances | Upgrade failed | Notifies immediately after the failure; can be delayed by a number of minutes |
| Tenants and instances | License not synchronized | Not synchronized for more than 7 days |
| Deployment nodes | Management connection lost | A remote node's management connection is lost while its applications are still reachable |
| Deployment nodes | Node unavailable / no reachable entry | The application service fails, or its entries cannot be reached for 3 minutes; states how many tenants are affected. When data has not been updated for more than 2 minutes, the state shows as unknown |
| Deployment nodes | CPU | Above 85% for 5 minutes is a warning; above 95% is critical |
| Deployment nodes | Memory | Above 90% for 5 minutes is a warning; above 95% is critical |
| Deployment nodes | Disk | Above 85% used, or expected to fill within 14 days, is a warning; above 95% is critical |
| Storage and backup | Tenant database | A hosted tenant's database exceeds 20 GB; can be turned off |
| Storage and backup | Platform storage | Less than 15% free, or expected to fill within 14 days, is a warning; less than 5% is critical |
| Storage and backup | Platform backup interrupted | A running platform backup makes no progress for 30 minutes and is marked as failed automatically |
| Storage and backup | Platform backup overdue | No successful platform backup for more than 2 days |

### Choose who receives alerts

The card on the right of the **Alerts** tab shows the current alert recipients, escalation, and thresholds. Click **Edit** on the card to open the alert settings:

![Alert settings: recipients, notifying again when unhandled, alert rules and silences.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-alert-settings.png)

- **Alert recipients**: choose the platform users who receive alerts. New alerts arrive as in-app messages; when an email rule is configured in notifications, an email is sent as well. Without recipients, alerts are only recorded in the list.
- **Notify again when unhandled**: when turned on, a critical alert that nobody handles within the set time (30 minutes by default) is sent to the chosen owner.
- **Alert rules**: change the numeric thresholds directly; grey text describes fixed rules. Click **Restore defaults** to start over.

Changing the alert settings needs the alert settings permission of the Operations monitor, which the preset **SRE** role includes.

### Silence alerts

While silenced, alerts are still raised and recorded and marked **Silenced**; only the notifications stop.

- **Silence automatically during maintenance**: when a node enters maintenance (see [Node maintenance and settings](platform-and-nodes.md#node-maintenance-and-settings)), alerts for the node and its tenants are silenced. On by default; turn it off under silences in the alert settings.
- **Temporary silence**: under **Active silences** on the right of the **Alerts** tab, click **New silence**, choose the scope (the whole platform, a node, or a tenant) and the duration (1, 4, or 24 hours). It ends automatically, or you can end it early.

### Notification content and alert check failures

- **Change the notification content**: the in-app and email content of alerts is edited in the **Operations alert** template under **System settings → Notifications**. When a new alert is raised, the platform uses this template to notify the recipients in the alert settings.
- **When the alert check stops**: if the alert check itself has not run for more than 5 minutes, the platform overview and the Operations monitor show a red notice to administrators: alerts may not be working, so check the platform process. Also probe the platform with external monitoring; see [Connect external monitoring](platform-and-nodes.md#connect-external-monitoring).

## Platform accounts, roles and settings

The platform is used by the provider's own team: create accounts for the members, give them roles that match their jobs, and follow the platform's state through the platform overview and the logs. Nodes and instances are covered in [Manage deployment nodes and instances](platform-and-nodes.md#manage-deployment-nodes-and-instances). Customers' employee accounts are not managed here; tenant administrators create them in the tenant application.

### Platform accounts

Open **Accounts** and click **New account**. The form has three groups:

| Group | Fields |
| --- | --- |
| Basic information | Name (only displayed; cannot be used to sign in), phone number |
| Sign-in | Email (can be used to sign in), username (optional, can be used to sign in; without one, the person signs in with the email), initial password, valid until (leave empty for no expiry; temporary accounts stop working when they expire) |
| Access | Platform roles. Without a role, the account cannot enter the platform |

For many people at once, **Import** a CSV file; download the template first.

Accounts without a platform role cannot enter the platform. Customer accounts that only sign in to tenant applications as tenant administrators do not need a platform role; the **Administered tenants** column of the list shows which tenants each one is responsible for.

![The account list: the provider's super administrator and a customer account without a platform role that only acts as a tenant administrator.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-accounts.png)

Click **Edit** on a row to open the account details. Unlock, reset password, reset two-step verification, disable, and enable are in the **⋯** menu at the end of the row, and also at the top right of the account details. When someone leaves the team, disable their account to stop them from signing in to the platform and every tenant.

### Roles and permissions

The platform includes preset roles for common jobs that you can assign directly. You can also click **New role** to start from scratch or copy a preset role and adjust it:

| Preset role | For | What it can do |
| --- | --- | --- |
| Operations | Customer success, sales operations | Provision tenants, renew licenses, and manage customers' tenant administrators |
| Release | Release managers | Upload and publish versions, schedule upgrades |
| SRE | Operations engineers | Deployment nodes, monitoring and alerts, backup and restore |
| Customer support | Support staff | View chosen customers and help them troubleshoot |
| Vendor support | Outside support staff | Temporary, read-only troubleshooting, usually combined with an account expiry date |

A role has two parts:

**1. Menus and operations**: choose which menus the role can open using four common columns (**View**, **Create**, **Edit**, **Delete**) plus an **Other operations** column for menu-specific actions (a blank cell means that menu has no such operation).

**2. Tenants it may operate on**: which tenants the role can see and act on. The three options suit:

| Option | When to use it |
| --- | --- |
| All tenants | People who deal with every customer, such as operations, release, and SRE. Only roles with this scope can create tenants |
| Specific applications | Teams responsible for one application. Tenants created later with that application are included automatically |
| Specific tenants | Support or outside support staff responsible for only a few customers. Search for and select those tenants below |

For example, the support person responsible for Northwind Research Lab gets the **Customer support** role with **Specific tenants** as the scope, and Northwind Research Lab selected.

![The Customer support role: menus and operations at the top, the tenants it may operate on below.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-role-scope.png)

The **Check by person** tab shows the permissions a person ends up with.

A role's tenant range applies to every tenant operation: opening a tenant outside the range shows that the tenant does not exist or you cannot view it. People who are not super administrators can also create, edit, delete, and assign platform roles when granted **Roles & permissions** operations, limited to the permissions and tenant range they hold themselves (they cannot change super-administrator roles or their own roles).

### Platform overview and logs

- **Platform overview**: a daily briefing and to-dos, such as failed provisioning, offline instances, and tenants about to expire, plus shortcuts to create tenants and run batch upgrades.
- **Logs**: sign-in and operation logs, kept for 180 days. You can filter by describing the record you want in a sentence, and export the results.

![Platform overview: today's briefing, to-dos and shortcuts.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-dashboard.png)

### Platform settings

The platform settings in **System settings** include:

| Setting | Used for |
| --- | --- |
| Basic information | Platform brand, support contact, and platform time zone |
| Login and security | Sign-in methods and security policies for platform accounts |
| Notifications | Notification channels, rules, templates, and delivery records, including the operations alert templates |
| Backup | Daily backups of the platform's own data; see [Platform backups](#platform-backups) |
| AI and models | The models the platform assistant uses, and their usage |
| API keys | Keys the tenant application's CI uses to push version packages; see [Push from CI](publish-versions.md#push-from-ci) |
| License | The platform's commercial license |
