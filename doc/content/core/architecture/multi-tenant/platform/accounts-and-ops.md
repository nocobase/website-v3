---
title: Accounts, permissions and operations
metaDescription: Manage the provider team's accounts and roles on the platform, limit which tenants each person can manage, and follow the platform's state through the operations monitor, logs and platform overview.
---

The platform is used by the provider's own team: create accounts for the members, give them roles that match their jobs, and follow the platform's state through the operations monitor, the platform overview and the logs. Customers' employee accounts are not managed here; tenant administrators create them in the tenant application.

## Platform accounts

Open **Accounts**, click **New account**, enter the name, username, email, phone number and initial password, and choose platform roles. For many people at once, **Import** a CSV file.

Accounts without a platform role cannot enter the platform. Customer accounts that only sign in to tenant applications as tenant administrators do not need a platform role; the **Administered tenants** column of the list shows which tenants each one is responsible for.

![The account list: the provider's super administrator and a tenant administrator responsible only for Northwind Research Lab.](/assets/core/multi-tenant/platform-accounts.png)

Row actions on an account include edit, unlock, reset password, reset two-step verification, disable and enable. When someone leaves the team, disable their account to stop them from signing in.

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

The **Operations monitor** collects the runtime problems that need attention:

- **Deployment nodes**: the state of each runtime node.
- **Instances**: the state of every tenant instance, where you can view logs, restart and recover.
- **Alerts**: problems such as offline instances, failed upgrades and licenses that have not synchronized for a long time. Click **Mark handled** after dealing with one.

![The Instances tab of the operations monitor: each tenant instance's node, version, status and last heartbeat.](/assets/core/multi-tenant/platform-ops-instances.png)

In **Alert settings** you can choose who receives alerts and set the thresholds of each type. Alerts are delivered as in-app messages.

## Platform overview and logs

- **Platform overview**: a daily briefing and to-dos, such as failed provisioning, offline instances and tenants about to expire, plus shortcuts to create tenants and run batch upgrades.
- **Logs**: sign-in and operation logs, kept for 180 days. You can filter by describing the record you want in a sentence, and export the results.

![Platform overview: today's briefing, to-dos and shortcuts.](/assets/core/multi-tenant/platform-dashboard.png)

## Platform settings

The platform settings in **System settings** include:

| Setting | Used for |
| --- | --- |
| Basic information | Platform brand and support contact |
| Login and security | Sign-in methods and security policies for platform accounts |
| Notifications | Notification channels, rules, templates and delivery records |
| Backup | Daily backups of the platform's own data |
| AI and models | The models the platform assistant uses, and their usage |
| API keys | Keys the tenant application's CI uses to push version packages; see [Publish versions](publish-versions.md#push-from-ci) |
| License | The platform's commercial license |

Lower-level deployment settings such as build artifacts, application instances, runtime nodes and deployment records are under **More settings** in system settings. Day-to-day provisioning and upgrades do not need them: an instance created directly on the instances page has no tenant, license or administrator attached.
