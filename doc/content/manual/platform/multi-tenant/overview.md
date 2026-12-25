---
title: Overview
metaDescription: "Understand the NocoBase Enterprise Multi-tenant Platform: one-tenant-one-app isolation with Multi-portal packaging, platform vs. tenant responsibilities, local/remote/self-hosted delivery, three-layer permissions, built-in AI assistant, and role-based reading paths."
minimumEdition: enterprise
---

When an ISV or enterprise IT team delivers the same business system to multiple independent customers or subsidiaries—and each customer needs isolated data, files, and configuration, flexible module and expiry licensing, and controlled upgrade windows—use the NocoBase **Multi-tenant Platform**.

> [!NOTE] A standalone operations and delivery platform
> Unlike [Multi-portal](../multi-portal.md) and [Multi-app](../multi-app.md)—which are enabled directly inside an enterprise business application—the **Multi-tenant Platform** is a standalone enterprise console for provider operations, release, SRE, and support teams (deployed separately via container image and License Key), not a settings page inside a business app. To compare all three architectures, see the [Platform overview](../overview.md).

![Multi-tenant Platform overview dashboard displaying total tenants, running count, provisioning issues, 30-day expiries, active users, categorized to-dos, 12-week active user chart, and deployment nodes](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-overview.webp)

## One-tenant-one-app and Multi-portal

NocoBase implements multi-tenancy with a **one-tenant-one-app** architecture: your engineering team builds and maintains one tenant application, and the platform provisions an isolated running instance for every customer.

- **Data and runtime isolation**: Each customer has its own database (or dedicated PostgreSQL schema), configuration, file storage, and access URL. Traffic spikes or a failed upgrade on one customer never affect others.
- **Modular packaging with Multi-portal**: Package sellable modules inside the tenant app using [Multi-portal](../multi-portal.md) (such as Equipment Ops, Spare Parts, Quality Inspection, and After-Sales). Select the customer's purchased portals during provisioning; when a customer adds modules later, enable them online in the platform and hosted tenants pick up the change within **30 seconds** without redeploying code.

| Sample customer | Licensed portal bundle | Workspaces visible after sign-in |
| --- | --- | --- |
| East China Precision | Equipment Ops, Spare Parts, After-Sales | 3 authorized portals on the workbench |
| Hengyuan Logistics | Equipment Ops, Spare Parts | 2 portals; add-on modules activate online when enabled |

## Platform vs. tenant responsibilities

| Dimension | Platform (one per provider) | Tenant (one per customer) |
| --- | --- | --- |
| **Users** | Provider admins, release managers, operations, SREs, support | Each customer's tenant admins and staff |
| **Responsibilities** | Publish versions, manage portal bundles, provision and renew tenants, roll out upgrades, monitor nodes and backups, run audited read-only support | Daily business work, accessing licensed portals, managing company users and business roles |
| **Data ownership** | Stores only tenant records, licenses, accounts, and health metrics—**never customer business data** | Owns its own business database and uploaded files |

::figure multi-tenant-roles | The platform manages all tenants centrally; each tenant runs an isolated application instance with access only to its licensed portals.

## Three delivery modes

One Multi-tenant Platform supports both **platform-hosted** and **customer self-hosted** deployments depending on each customer's requirements:

::figure multi-tenant-deployment | Platform-hosted tenants run on local or remote nodes behind the platform domain; self-hosted tenants run on customer servers.

| Delivery mode | Where the instance runs | Access | Backup & upgrade behavior |
| --- | --- | --- | --- |
| **Platform-hosted · Local node** | Default `Local Host` node on the platform server | Unified platform domain | Supports daily automatic backups, pre-upgrade backups, and automatic restore on failure |
| **Platform-hosted · Remote node** | Attached Linux remote servers | Routed through the platform domain | Ideal for scaling capacity or isolating specific customers; not yet backed up automatically—use external backups and register them before upgrades |
| **Customer self-hosted** | Customer's own server or private network | Customer's own domain | Platform issues offline license and config files with the release archive; customer handles backups, license imports, and upgrades |

## Three-layer permission boundary

Platform and tenant permissions stay strictly separated across three layers:

1. **Tenant admins** (configured in the platform): Defines who can sign in to a tenant via platform SSO with admin access. **Do not assign platform roles** to customer tenant admin accounts—platform roles control access to the provider console and have nothing to do with signing in to a tenant app.
2. **Portal and quota licenses** (configured in the platform): Defines which portals a customer can use, internal/external user caps, and the license expiry date.
3. **In-tenant business permissions** (configured inside each tenant): Defines which customer employees can open which portals and view or edit data—fully controlled by the customer's own tenant admins.

For example, enabling Equipment Ops for Company A in the platform grants Company A the module; deciding which engineers at Company A can edit equipment records versus view read-only is handled by Company A's admin inside their tenant.

## Built-in AI assistant

After configuring a model provider under **System settings › AI & models**, the header **Assistant** and inline AI actions assist with daily operations:

- **Failure diagnosis**: Analyze deployment logs for failed provisioning or upgrade runs.
- **Release notes & impact review**: Draft customer-facing release notes when promoting a version and assess upgrade impact before batch rollouts.
- **Customer outreach drafts**: Draft renewal reminders or upgrade notices for upcoming expiries and releases.

Business data sent to models is sanitized automatically, and high-impact actions (retrying provisioning, starting upgrades, sending notices) still require human confirmation.

## Reading by role

The Multi-tenant Platform is an Enterprise offering. [Contact the NocoBase team](https://www.nocobase.com/contact/) for the platform container image and License Key. Jump to the guides for your role:

| Role / task | Recommended reading |
| --- | --- |
| System administrator (deployment & governance) | [Deployment & initial setup](deploy.md), [Security & permissions](security-and-permissions.md) |
| Application developer (building tenant apps) | [Develop tenant apps](tenant-app.md) |
| Product / release manager | [Releases & upgrades](releases.md) |
| Operations / customer support | [Tenant management](tenants.md) |
| SRE / infrastructure operator | [Deployment nodes](nodes.md), [Backups & alerts](backups-and-alerts.md) |
