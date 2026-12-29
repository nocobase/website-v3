---
title: Manage platform accounts and settings
metaDescription: Manage the provider team's accounts and roles on the platform, limit which tenants each person can manage, follow the platform's state through the platform overview and logs, and configure the platform settings.
deprecated: true
---

The platform is used by the provider's own team: create accounts for the members, give them roles that match their jobs, and follow the platform's state through the platform overview and the logs. Nodes, instances and alerts are covered in [Manage deployment nodes and instances](nodes.md). Customers' employee accounts are not managed here; tenant administrators create them in the tenant application.

## Platform accounts

Open **Accounts** and click **New account**. The form has three groups:

| Group | Fields |
| --- | --- |
| Basic information | Name (only displayed; cannot be used to sign in), phone number |
| Sign-in | Email (can be used to sign in), username (optional, can be used to sign in; without one, the person signs in with the email), initial password, valid until (leave empty for no expiry; temporary accounts stop working when they expire) |
| Access | Platform roles. Without a role, the account cannot enter the platform |

For many people at once, **Import** a CSV file; download the template first.

Accounts without a platform role cannot enter the platform. Customer accounts that only sign in to tenant applications as tenant administrators do not need a platform role; the **Administered tenants** column of the list shows which tenants each one is responsible for.

![The account list: the provider's super administrator and a customer account without a platform role that only acts as a tenant administrator.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-accounts.png)

Click **Edit** on a row to open the account details. Unlock, reset password, reset two-step verification, disable and enable are in the **⋯** menu at the end of the row, and also at the top right of the account details. When someone leaves the team, disable their account to stop them from signing in to the platform and every tenant.

## Roles and permissions

The platform includes preset roles for common jobs that you can assign directly. You can also click **New role** to start from scratch or copy a preset role and adjust it:

| Preset role | For | What it can do |
| --- | --- | --- |
| Operations | Customer success, sales operations | Provision tenants, renew licenses and manage customers' tenant administrators |
| Release | Release managers | Upload and publish versions, schedule upgrades |
| SRE | Operations engineers | Deployment nodes, monitoring and alerts, backup and restore |
| Customer support | Support staff | View chosen customers and help them troubleshoot |
| Vendor support | Outside support staff | Temporary, read-only troubleshooting, usually combined with an account expiry date |

A role has two parts:

**① Menus and operations**: choose which menus the role can open using four common columns (**View**, **Create**, **Edit**, **Delete**) plus an **Other operations** column for menu-specific actions (a blank cell means that menu has no such operation).

**② Tenants it may operate on**: which tenants the role can see and act on. The three options suit:

| Option | When to use it |
| --- | --- |
| All tenants | People who deal with every customer, such as operations, release and SRE. Only roles with this scope can create tenants |
| Specific applications | Teams responsible for one application. Tenants created later with that application are included automatically |
| Specific tenants | Support or outside support staff responsible for only a few customers. Search for and select those tenants below |

For example, the support person responsible for Northwind Research Lab gets the **Customer support** role with **Specific tenants** as the scope, and Northwind Research Lab selected.

![The Customer support role: menus and operations at the top, the tenants it may operate on below.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-role-scope.png)

The **Check by person** tab shows the permissions a person ends up with.

A role's tenant range applies to every tenant operation: opening a tenant outside the range shows that the tenant does not exist or you cannot view it. People who are not super administrators can also create, edit, delete and assign platform roles when granted **Roles & permissions** operations, limited to the permissions and tenant range they hold themselves (they cannot change super-administrator roles or their own roles).

## Platform overview and logs

- **Platform overview**: a daily briefing and to-dos, such as failed provisioning, offline instances and tenants about to expire, plus shortcuts to create tenants and run batch upgrades.
- **Logs**: sign-in and operation logs, kept for 180 days. You can filter by describing the record you want in a sentence, and export the results.

![Platform overview: today's briefing, to-dos and shortcuts.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-dashboard.png)

## Platform settings

The platform settings in **System settings** include:

| Setting | Used for |
| --- | --- |
| Basic information | Platform brand, support contact and platform time zone |
| Login and security | Sign-in methods and security policies for platform accounts |
| Notifications | Notification channels, rules, templates and delivery records, including the operations alert templates |
| [Database services](#add-and-manage-database-services) | Manage PostgreSQL and MySQL connections for creating tenant databases or schemas and restricted logins during provisioning |
| Backup | Daily backups of the platform's own data; see [Backup and recovery](backups.md#platform-backups) |
| AI and models | The models the platform assistant uses, and their usage |
| API keys | Keys the tenant application's CI uses to push version packages; see [Publish tenant application versions](publish-versions.md#push-from-ci) |
| License | The platform's commercial license |

### Add and manage database services

With the database services plugin enabled, **Database services** appears immediately before **Backup** in **System settings**. Opening the tab requires **Platform settings → View**. Administrators also need **Change settings** to manage services.

1. Click **Add database service**, enter a unique name and select PostgreSQL or MySQL.
2. Enter the host, port, management account and password. Select **Use SSL** if needed. The platform stores the password encrypted. Neither the interface nor the API returns it in plain text. When editing a service, leave the password blank to keep it if the connection details and account are unchanged.
3. MySQL allocates one database per tenant. For PostgreSQL, check the **Maintenance database** (usually `postgres`) and choose the default allocation. For **Per schema**, enter the name of an existing, dedicated **Shared database**. The management account needs owner privileges on that database.
4. Click **Save**. Once the service shows **Available**, you can [create a database from the service](create-tenants.md#create-from-a-database-service) when provisioning a tenant.

For **Per schema**, ask your database administrator (DBA) to prepare an empty PostgreSQL database exclusively for tenant schemas. When creating the first schema in an empty database, the platform revokes `PUBLIC` privileges on the database and the `public` schema.

Click **Edit** in the list to update a service. To stop offering it to new tenants, choose **Disable** from the row’s **More actions** menu. Existing tenants keep running. You cannot delete the service or change its connection target while a tenant uses it, including a tenant you can still restore from the recycle bin. Deleting a service removes only its configuration from the platform.

### Check the connection and privileges

Saving runs a check automatically. You can also click **Check connection and privileges** in the form. The platform signs in with the management account and checks its privileges to create databases and logins.

| Database | Privileges checked |
| --- | --- |
| PostgreSQL | `CREATEDB` and `CREATEROLE`, plus owner privileges on the shared database if configured |
| MySQL | Global `CREATE`, `CREATE USER` and `GRANT OPTION` |

You can save a service that fails the check. It remains unavailable in the wizard. Use the reason in the list to correct the connection details, credentials or privileges, then click **Check again**. If the service is disabled, click **Enable** first. You can review service changes and checks in **Logs**.

You do not select a deployment node when configuring a service. The check runs from the platform. Verify separately that the tenant application can reach the database from its deployment node.
