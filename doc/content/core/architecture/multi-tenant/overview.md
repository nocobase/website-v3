---
title: Multi-tenancy overview
metaDescription: Learn what the platform and the tenant application each do, how tenants are isolated, and which permissions the service provider and each customer manage.
deprecated: true
---

Multi-tenancy delivers one business application to many customers. The service provider deploys one platform and provisions a separately running tenant application for each customer (tenant). Each tenant's data, configuration and files are isolated from the others, and each tenant can have its own modules, its own expiry date and its own upgrade schedule.

For example, a provider of a laboratory management system provisions two laboratories:

| Customer | Modules provisioned | What the customer sees after signing in |
| --- | --- | --- |
| Northwind Research Lab | Equipment, Reagents, Inspections | Three portal entries on the workbench |
| Contoso Lab | Equipment | Only Equipment on the workbench |

Both laboratories use the same version of the application, but each runs its own copy and their data never mixes. If Contoso Lab later buys Reagents, the provider selects it on the platform; no extra development is needed.

## Platform and tenant application

Multi-tenancy consists of two applications:

| | Platform | Tenant application |
| --- | --- | --- |
| Used by | The provider's operations, release, SRE and customer support staff | Each customer's administrators and employees |
| Used for | Uploading versions, provisioning tenants, licensing portals, renewals, upgrades and troubleshooting | Day-to-day business: opening portals and managing the customer's own people and permissions |
| Copies running | One | One per tenant |

::figure multi-tenant-roles | The platform manages every tenant; each tenant runs its own tenant application and can use only the portals it is licensed for.

The platform stores only each tenant's provisioning information, license and running state, never its business data. Business data stays in each tenant's own application.

## Tenants, instances and portals

- **Tenant**: one customer, together with its tenant administrators, licensed portals, user limits and license expiry date.
- **Instance**: the copy of the tenant application actually running for a tenant, with its own configuration and address. Platform-hosted instances run on the platform's **deployment nodes**, and self-hosted instances on the customer's own servers; see [Where tenants run](#where-tenants-run).
- **Portal**: a business entry in the tenant application, such as Equipment or Reagents. One instance can contain several portals that share the instance's sign-in and data. For how portals are developed, see [Multi-portal](../multi-portal/quickstart.md).

Each tenant’s data is isolated. Tenants can have separate databases or share a PostgreSQL database with a separate schema and restricted login for each tenant. A schema groups tables and other objects within a database. See [Choose a database](platform/create-tenants.md#choose-a-database).

Within one customer, which portals and data an employee can see is decided by roles and permissions in the tenant application.

## Where tenants run

::figure multi-tenant-deployment | Platform-hosted tenants run on the local node or on remote nodes and are all reached through the platform address; self-hosted tenants run on the customer's own server.

- **Local node**: the server the platform runs on includes a local node, `Local Host`, so you can provision tenants as soon as the platform is deployed. The platform backs up its tenants every day.
- **Remote nodes**: when you have more tenants, the local node runs short of resources, or you want to put some customers on a separate server, connect more servers; you can connect several. Click **Connect remote node** on the platform, then run the generated install command on the server to install `nocobase-daemon`, and the node is connected; see [Connect remote nodes](platform/remote-nodes.md#connect-the-node) for the steps. Customers still use the platform address, and the platform forwards requests to the node a tenant runs on; every node's state and resources are shown in the Operations monitor. Tenants on remote nodes currently need to be [backed up by you](platform/backups.md#tenants-you-back-up-yourself).
- **Self-hosted**: the tenant application runs on the customer's own server and is operated by the customer. The platform only delivers the installer and an offline license.

When creating a tenant, you choose its deployment node; the default node is selected, and nodes in maintenance, disconnected or short of resources cannot be chosen. For node states, resources and maintenance, see [Manage deployment nodes and instances](platform/nodes.md); for connecting a node, see [Connect remote nodes](platform/remote-nodes.md).

## Three kinds of permissions

| Permission | Question it answers | Where it is set |
| --- | --- | --- |
| Tenant administrators | Who can sign in to this tenant with a platform account and become its administrator | On the platform, in the tenant's **Tenant administrators** tab |
| Portal licenses | Which portals the tenant can use, how many users it can have and until when | On the platform, in the tenant's **License & portals** tab |
| Business permissions | Which portals an employee of the customer can open and what they can do there | In the tenant application, under **Roles and permissions** |

The provider decides what the customer has bought; the tenant administrators decide who inside the customer can use what.

For example, when the provider licenses Equipment to Company A, Company A can use Equipment, but this does not decide which of its employees can view it and which can change it. Company A's tenant administrators arrange that in the tenant application:

1. Create the employees' accounts in **Organization and users**.
2. Create roles in **System settings → Permission management → Roles and permissions**, for example "Equipment viewer" that can only view Equipment and "Equipment manager" that can also create and edit.
3. Assign the roles to the right employees.

For how to give a role access to portals, pages and actions, see [Portal permissions](../multi-portal/access.md).

## Next steps

Read the pages in the order of the menu:

1. **Prepare the platform**: [deploy the platform](platform/run.md) and check that its nodes are ready in [Manage deployment nodes and instances](platform/nodes.md); when you need more servers, [connect remote nodes](platform/remote-nodes.md).
2. **Deliver tenants**: [publish a version](platform/publish-versions.md) and [provision tenants](platform/create-tenants.md), then [manage](platform/manage-tenants.md) and [upgrade](platform/upgrade.md) them, with [backup and recovery](platform/backups.md) in place.
3. **Run it day to day**: [configure alerts and notifications](platform/alerts.md), and give your team accounts and roles in [Manage platform accounts and settings](platform/accounts-and-ops.md).
