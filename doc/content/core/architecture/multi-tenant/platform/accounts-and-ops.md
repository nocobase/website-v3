---
title: Platform accounts and operations
metaDescription: Manage the provider team's accounts and roles on the platform, limit which tenants each person can manage, and follow the platform's state through the operations monitor, logs and platform overview.
---

The platform is used by the provider's own team: create accounts for the members, give them roles that match their jobs, and follow the platform's state through the operations monitor, the platform overview and the logs. Customers' employee accounts are not managed here; tenant administrators create them in the tenant application.

## Platform accounts

Open **Accounts** and click **New account**. The form has three groups:

| Group | Fields |
| --- | --- |
| Basic information | Name (only displayed; cannot be used to sign in), phone number |
| Sign-in | Email (can be used to sign in), username (optional, can be used to sign in; without one, the person signs in with the email), initial password, valid until (leave empty for no expiry; temporary accounts stop working when they expire) |
| Access | Platform roles. Without a role, the account cannot enter the platform |

For many people at once, **Import** a CSV file; download the template first.

Accounts without a platform role cannot enter the platform. Customer accounts that only sign in to tenant applications as tenant administrators do not need a platform role; the **Administered tenants** column of the list shows which tenants each one is responsible for.

![The account list: the provider's super administrator and a customer account without a platform role that only acts as a tenant administrator.](/assets/core/multi-tenant/platform-accounts.png)

Click **Edit** on a row to open the account details. Unlock, reset password, reset two-step verification, disable and enable are in the **⋯** menu at the end of the row, and also at the top right of the account details. When someone leaves the team, disable their account to stop them from signing in to the platform and every tenant.

## Roles and permissions

The platform includes preset roles for common jobs that you can assign directly. You can also click **New role** to start from scratch or copy a preset role and adjust it:

| Preset role | For | What it can do |
| --- | --- | --- |
| Operations | Customer success, sales operations | Provision tenants, renew licenses and manage customers' tenant administrators |
| Release | Release managers | Upload and publish versions, schedule upgrades |
| SRE | Operations engineers | Deployment nodes, monitoring and alerts, approving deployment operations, backup and restore |
| Customer support | Support staff | View chosen customers and help them troubleshoot |
| Vendor support | Outside support staff | Temporary, read-only troubleshooting, usually combined with an account expiry date |

A role has two parts:

**① Menus and operations**: which menus the role can open, and which operations it can view, create, edit, delete or run in each menu.

**② Tenants it may operate on**: which tenants the role can see and act on. The three options suit:

| Option | When to use it |
| --- | --- |
| All tenants | People who deal with every customer, such as operations, release and SRE. Only roles with this scope can create tenants |
| Specific applications | Teams responsible for one application. Tenants created later with that application are included automatically |
| Specific tenants | Support or outside support staff responsible for only a few customers. Search for and select those tenants below |

For example, the support person responsible for Northwind Research Lab gets the **Customer support** role with **Specific tenants** as the scope, and Northwind Research Lab selected.

![The Customer support role: menus and operations at the top, the tenants it may operate on below.](/assets/core/multi-tenant/platform-role-scope.png)

The **Check by person** tab shows the permissions a person ends up with.

## Operations monitor

The **Operations monitor** shows how things are running and what needs attention:

| Tab | Contents | Details |
| --- | --- | --- |
| Deployment nodes | Each node's state, resources and capacity; entering maintenance, setting the default node and connecting remote nodes | [Deployment nodes and instances](nodes.md), [Connect remote nodes](remote-nodes.md) |
| Instances | The state and storage use of every tenant instance, where you can view logs, restart, start and recover | [Instances](nodes.md#instances) |
| Alerts | Alerts about instances, nodes, resources, licenses and backups, plus alert settings and silences | [Alerts and notifications](alerts.md) |
| Pending approvals | Deployment operations waiting for approval on nodes that require it; shown only when there are some | [Approve deployment operations](nodes.md#approve-deployment-operations) |

A role's tenant range applies to every tenant operation: opening a tenant outside the range shows that the tenant does not exist or you cannot view it.

## Platform overview and logs

- **Platform overview**: a daily briefing and to-dos, such as failed provisioning, offline instances and tenants about to expire, plus shortcuts to create tenants and run batch upgrades.
- **Logs**: sign-in and operation logs, kept for 180 days. You can filter by describing the record you want in a sentence, and export the results.

![Platform overview: today's briefing, to-dos and shortcuts.](/assets/core/multi-tenant/platform-dashboard.png)

## Platform settings

The platform settings in **System settings** include:

| Setting | Used for |
| --- | --- |
| Basic information | Platform brand, support contact and platform time zone |
| Login and security | Sign-in methods and security policies for platform accounts |
| Notifications | Notification channels, rules, templates and delivery records, including the operations alert templates |
| Backup | Daily backups of the platform's own data; see [Backup and recovery](backups.md#platform-backups) |
| AI and models | The models the platform assistant uses, and their usage |
| API keys | Keys the tenant application's CI uses to push version packages; see [Publish versions](publish-versions.md#push-from-ci) |
| License | The platform's commercial license |
