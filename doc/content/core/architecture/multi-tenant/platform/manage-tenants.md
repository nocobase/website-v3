---
title: Manage tenants
metaDescription: In the tenant details on the platform, edit basic information, adjust portal licenses and renew with a recorded basis, view resources and usage, manage tenant administrators, troubleshoot, and suspend or delete tenants.
deprecated: true
---

After provisioning, day-to-day maintenance happens in the tenant details. Click a tenant's name in **Tenants** to open them.

## The tenant list

**Tenants** has two tabs, **Production tenants** and **Test tenants**; test tenants are not counted in the production statistics. You can filter the list by status and search by name. Deleted tenants are in the **Recycle bin** at the top right.

With the **Expiring in 30 days** filter, the list adds two columns to help plan renewals:

- **Active users (7-day)**: the latest reported number of people who signed in during the last seven days, and how it changed against earlier weeks, so you can see whether the customer still uses the system.
- **Last contact**: the latest renewal reminder that was delivered.

When the platform assistant is configured, select tenants and click **Write renewal reminders** to have the assistant draft a reminder for each tenant, then check the recipients and send.

## Tenant details at a glance

![The tenant details overview: basic information, license summary and instance status.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-tenant-overview.png)

The common actions are at the top right of the details: **Enter tenant (read-only)**, **Renew**, **Suspend tenant**, and **New test tenant** under **More**. In **Overview**, **License summary** lists **Tenant administrator** and **Initial administrator** separately, and **Instance** shows an **Upgrade to vX** entry beside the version when a newer release is available. The tabs below manage:

| Tab | Used for |
| --- | --- |
| Overview | Basic information, license summary, instance status, and resources and usage (platform-hosted) |
| Tenant administrators | Who can sign in with a platform account and administer this tenant |
| License & portals | The current license, portal licenses, user limits and renewal |
| Sign-in | Whether the tenant application accepts platform accounts |
| Instance & version | Instance status, current version and upgrade entry; shown as **Delivery & version** for self-hosted tenants |
| Backup & restore | Backup policy, backup list, back up now, restore and external backup registration |
| Activity log | Every change made to this tenant |

For resources created by the platform, check **Overview → Instance** for the database service, allocation, database name, schema (if allocated per schema) and restricted login. The card also shows what you keep when you delete the tenant.

## Edit basic information

When a customer changes its name or contact, click **Edit** on the basic information card in the **Overview** tab to change the customer name, short name, tags, contact, phone and note. The customer name must not duplicate another tenant's. The instance, address and license are not affected; the application cannot be changed after provisioning. Tenants still being provisioned cannot be edited.

## View resources and usage

A platform-hosted tenant has a **Resources and usage** card in the **Overview** tab, visible to everyone who can view the tenant. It shows the database size, file storage and seven-day active users over the last 30 or 90 days, with their growth in that period. Seven-day active users are the internal users who signed in during the last seven days. Tenants on the same node share one application service, so CPU and memory are only measured per node; people with access to the Operations monitor can click **View in operations monitor** to see the node.

For a tenant running on a remote node, the platform still records seven-day active users and external PostgreSQL or MySQL databases that the platform can reach; file storage and SQLite databases on remote nodes are not measured by the platform yet and are marked accordingly on the card.

A self-hosted tenant has no such card, because the platform collects nothing from it. The seven-day active users it reports itself appear in the **License & portals** tab, next to its last synchronization.

## License & portals

### Adjust portals

In the **License & portals** tab, click **Adjust portals**:

- **Select** a portal to license it to the tenant. The tenant application installs it automatically after synchronizing, and employees can then be given access.
- **Clear** a portal to withdraw access. The portal is not uninstalled and its data is kept; select it again to restore access.
- **Apply a common combination**: choose a [common combination](publish-versions.md#set-up-common-combinations) to replace the portals and user counts with its settings. Before you confirm, the portals to be added and withdrawn are listed.

![Adjust portals: select the portals to license, review the changes, then issue.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-tenant-adjust-portals.png)

Confirm, then click **Issue and deliver**. Only portals in the tenant's current version can be selected; if a new portal is in a later version, [upgrade the tenant](upgrade.md) first.

Portal licenses decide only which portals the tenant can use. Which employees can open a portal, and whether they can only view or also change data, is decided by the tenant administrators with roles in the tenant application; see [Three kinds of permissions](../overview.md#three-kinds-of-permissions).

### Edit user limits

In the **License & portals** tab, click **Edit user limits** to change the internal and external user limits. Leave a limit empty for no limit, or enter 0 to stop new users from being added. Once a limit is reached, tenant administrators cannot add more users of that type; existing users are not affected.

### Renew

Click **Renew** at the top right of the details or in the **License & portals** tab, choose the new expiry date (or use a shortcut such as **+1 year**), then click **Renew and issue license**.

![The renew dialog: choose the new expiry date.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-tenant-renew.png)

An expired tenant can still sign in but becomes read-only: employees can view data but not add or change it, and portals and data are kept. Renewing restores normal use.

### Record the basis for a change

When you adjust portals, edit user limits or renew, the bottom of the dialog has **Basis for this change (optional)**, where you can enter a **contract number** (such as `HT-2026-118`) and a **note** (such as "Trial extended"). You can submit without them.

The basis is recorded in the tenant's **Activity log**. Choose **License changes** there to see only license-related records, or search by contract number, which makes reconciliation and tracing easier.

### When changes take effect

After you change portals, the expiry date, user limits or tenant administrators in the tenant details, a platform-hosted tenant usually picks up the change within 30 seconds, without restarting the instance.

To check, open the **License & portals** tab and compare the revision numbers (such as r3) after **Issued** and **applied**. When they match, the tenant is using the latest license; if they keep differing, first check that the instance is running.

![The tenant's License & portals tab: the current license at the top and portal licenses below.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-tenant-license.png)

If an instance temporarily cannot reach the platform, the tenant keeps working with its last license for up to one hour. After more than 7 days without synchronizing, a **License not synchronized** [alert](alerts.md) is raised.

Self-hosted tenants do not synchronize automatically. After each change, download the new license file and give it to the customer to import in the tenant application.

## Tenant administrators

In the **Tenant administrators** tab, choose the person from the platform accounts, click **Add administrator**, then click **Save administrators**.

![The Tenant administrators tab.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-tenant-admins.png)

- A new administrator automatically gets the administrator role in the tenant application the first time they sign in to it with their platform account.
- After an administrator is removed, the platform withdraws that account's administrator role and ends its platform sign-in within about 30 seconds. Other roles the customer gave this account in the tenant application are not affected.
- The **Tenant application** column shows whether each person has signed in to the tenant application yet.

Each tenant keeps at least one administrator. The customer's ordinary employees are not added here; tenant administrators create them in **Organization and users** in the tenant application.

## Backup & restore

Platform-hosted tenants are backed up automatically every day, and also before every upgrade and restore. In the **Backup & restore** tab you can adjust this tenant's backup policy, back up now and restore. Tenants on remote nodes or on other databases currently need to be backed up by you and register the external backups. See [Backup and recovery](backups.md#tenant-backups) for the details.

## Troubleshooting

### Read-only troubleshooting

When a customer reports a problem, platform staff can click **Enter tenant (read-only)** at the top right of the details, enter a reason, a note and a duration, and look at the problem in the tenant application as a read-only user. Entering and leaving are logged, and tenant administrators can see the note.

Customers decide in their tenant application whether troubleshooting is allowed: never, only with a temporary grant from their organization, or always. Self-hosted and suspended tenants cannot be entered.

### Reproduce problems in a test tenant

To check a new version or reproduce a problem without affecting the customer, click **More → New test tenant** at the top right of the details to provision a test tenant with this tenant's version, portals and user limits; see [Create a test tenant from a production tenant](create-tenants.md#create-a-test-tenant-from-a-production-tenant). The test tenant does not copy the production tenant's data.

Test copies created earlier still appear in the tenant details and can be entered, extended or deleted as before; they are removed automatically when they expire. The platform no longer creates new test copies.

## Suspend and delete tenants

- **Suspend tenant**: suspends the license so employees cannot sign in; the data is kept. For a platform-hosted tenant you can also stop the instance to free the node's resources (a manually stopped instance is distinguished from an unexpected offline outage). Click **Resume tenant** at any time to restore it; when the instance needs to start again and its node is out of memory or at its instance limit, starting is refused and the dialog explains why and how to free room—or lets operators open **Make room** to stop other instances first; see [When a node runs out of resources](nodes.md#when-a-node-runs-out-of-resources).
- **Delete tenant**: only suspended tenants can be deleted. After you type the tenant name to confirm, it moves to the **Recycle bin**, where it can be restored until it is cleaned up; a restored tenant is suspended.

### Review retained databases, schemas and logins in the recycle bin

**The platform never automatically drops external databases, schemas or logins**, even after permanent tenant deletion. For resources [created from a database service](create-tenants.md#create-from-a-database-service), the deletion dialog lists the service, database or schema and login. In **Tenants → Recycle bin**, click **View and copy** in the **External database** column to review the details and reference SQL statements.

Keep these resources while the tenant can still be restored. Removing them could leave the restored tenant unable to access its data.

### Handle databases awaiting cleanup

1. After permanent deletion from the recycle bin, open **System settings → Database services → Databases to clean up**. The list tracks resources the platform created for the tenant and retained. You manage manually connected databases separately.
2. Click **View statements**. Have your database administrator verify which resources were created, who owns them and whether backups are available. Once the resources are no longer needed, the administrator can run the applicable statements. For **Per schema**, remove only that tenant’s schema and login. Keep the shared database.
3. After the administrator finishes, click **Mark cleaned** and confirm. This updates the record only. It does not run the SQL statements.
