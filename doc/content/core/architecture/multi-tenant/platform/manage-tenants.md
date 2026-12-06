---
title: Manage tenants
metaDescription: In the tenant details on the platform, edit basic information, adjust portal licenses, renew, manage tenant administrators, back up and restore, troubleshoot, and suspend or delete tenants.
---

After provisioning, day-to-day maintenance happens in the tenant details. Click a tenant's name in **Tenants** to open them.

## Tenant details at a glance

![The tenant details overview: basic information, license summary and instance status.](/assets/core/multi-tenant/platform-tenant-overview.png)

The common actions are at the top right of the details: **Enter tenant (read-only)**, **Renew** and **Suspend tenant**. The tabs below manage:

| Tab | Used for |
| --- | --- |
| Overview | Basic information, license summary and instance status |
| Tenant administrators | Who can sign in with a platform account and administer this tenant |
| License & portals | The current license, portal licenses, user limits and renewal |
| Sign-in | Whether the tenant application accepts platform accounts |
| Instance & version | Instance status and current version; shown as **Delivery & version** for self-hosted tenants |
| Backup & restore | Backup list, back up now and restore |
| Activity log | Every change made to this tenant |

## Edit basic information

When a customer changes its name or contact, click **Edit** on the basic information card in the **Overview** tab to change the customer name, short name, tags, contact, phone and note. The customer name must not duplicate another tenant's. The instance, address and license are not affected; the application cannot be changed after provisioning. Tenants still being provisioned cannot be edited.

## License & portals

### Adjust portals

In the **License & portals** tab, click **Adjust portals**:

- **Select** a portal to license it to the tenant. The tenant application installs it automatically after synchronizing, and employees can then be given access.
- **Clear** a portal to withdraw access. The portal is not uninstalled and its data is kept; select it again to restore access.

![Adjust portals: select the portals to license, review the changes, then issue.](/assets/core/multi-tenant/platform-tenant-adjust-portals.png)

Confirm, then click **Issue and deliver**. Only portals in the tenant's current version can be selected; if a new portal is in a later version, [upgrade the tenant](upgrade.md) first.

Portal licenses decide only which portals the tenant can use. Which employees can open a portal, and whether they can only view or also change data, is decided by the tenant administrators with roles in the tenant application; see [Three kinds of permissions](../overview.md#three-kinds-of-permissions).

### Edit user limits

In the **License & portals** tab, click **Edit user limits** to change the internal and external user limits. Leave a limit empty for no limit, or enter 0 to stop new users from being added. Once a limit is reached, tenant administrators cannot add more users of that type; existing users are not affected.

### Renew

Click **Renew** at the top right of the details or in the **License & portals** tab, choose the new expiry date (or use a shortcut such as **+1 year**), then click **Renew and issue license**.

![The renew dialog: choose the new expiry date.](/assets/core/multi-tenant/platform-tenant-renew.png)

An expired tenant can still sign in but becomes read-only: employees can view data but not add or change it, and portals and data are kept. Renewing restores normal use.

### When changes take effect

After you change portals, the expiry date, user limits or tenant administrators in the tenant details, a platform-hosted tenant usually picks up the change within 30 seconds, without restarting the instance.

To check, open the **License & portals** tab and compare the revision numbers (such as r3) after **Issued** and **applied**. When they match, the tenant is using the latest license; if they keep differing, first check that the instance is running.

![The tenant's License & portals tab: the current license at the top and portal licenses below.](/assets/core/multi-tenant/platform-tenant-license.png)

If an instance temporarily cannot reach the platform, the tenant keeps working with its last license for up to one hour. Instances that have not synchronized for more than 7 days appear in the **Operations monitor**.

Self-hosted tenants do not synchronize automatically. After each change, download the new license file and give it to the customer to import in the tenant application.

## Tenant administrators

In the **Tenant administrators** tab, choose the person from the platform accounts, click **Add administrator**, then click **Save administrators**.

![The Tenant administrators tab.](/assets/core/multi-tenant/platform-tenant-admins.png)

- A new administrator automatically gets the administrator role in the tenant application the first time they sign in to it with their platform account.
- After an administrator is removed, the platform withdraws that account's administrator role and ends its platform sign-in within about 30 seconds. Other roles the customer gave this account in the tenant application are not affected.
- The **Tenant application** column shows whether each person has signed in to the tenant application yet.

Each tenant keeps at least one administrator. The customer's ordinary employees are not added here; tenant administrators create them in **Organization and users** in the tenant application.

## Backup & restore

Platform-hosted tenants are backed up automatically every day at 03:00 (UTC) and backups are kept for 30 days; a backup is also taken before every upgrade and restore. A backup contains the database and uploaded files. The **Backup & restore** tab of the tenant details lists all backups, and you can click **Back up now** at any time.

Platform backups support only SQLite, PostgreSQL and MySQL. Tenants on other databases are not backed up automatically, are not backed up before upgrades, and cannot be rolled back with a platform backup when an upgrade fails; back them up yourself on the database service.

![The Backup & restore tab: backup policy, backup list and recent operations.](/assets/core/multi-tenant/platform-tenant-backup.png)

To return a tenant to an earlier point in time, click **Restore** next to a backup in the list:

- The version, database and uploaded files all return to their state at the time of the backup, and anything created or changed after the backup is lost. You must confirm that you understand the data loss before continuing.
- The platform first backs up the current state automatically, so a mistaken restore can itself be restored.
- The tenant application is paused during the restore, and users see a maintenance page.

Self-hosted tenants are backed up by the customer; the platform does not keep their backups.

## Troubleshooting and test copies

### Read-only troubleshooting

When a customer reports a problem, platform staff can click **Enter tenant (read-only)** at the top right of the details, enter a reason, a note and a duration, and look at the problem in the tenant application as a read-only user. Entering and leaving are logged, and tenant administrators can see the note.

Customers decide in their tenant application whether troubleshooting is allowed: never, only with a temporary grant from their organization, or always. Self-hosted and suspended tenants cannot be entered.

### Test copies

To test a new version or investigate a problem without affecting the customer, click **Create test copy**. A copy can start with empty data or test data, has a fixed validity period after which it is deleted automatically, and can be extended by 7 days. Copies are isolated from the outside and do not send text messages, emails or notifications.

This feature requires a platform administrator to turn on `testCopies.enabled` in the configuration. Test copies can currently be created only for tenants that use SQLite.

## Suspend and delete tenants

- **Suspend tenant**: suspends the license so employees cannot sign in; the instance and data are kept. Click **Resume tenant** at any time to restore it.
- **Delete tenant**: only suspended tenants can be deleted. After you type the tenant name to confirm, it moves to the **Recycle bin**, where it can be restored until it is cleaned up; a restored tenant is suspended.
