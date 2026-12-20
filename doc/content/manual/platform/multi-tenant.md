---
title: Multi-tenancy
metaDescription: "Guide to NocoBase Enterprise multi-tenancy for ISVs and delivery teams: understand the app-per-tenant model, platform-hosted and private deployment modes, release publishing and tenant provisioning, safe upgrades with automatic restore, and three-layer permission boundaries."
minimumEdition: enterprise
---

When software vendors (ISVs) or enterprise IT groups deliver the same business application to multiple independent customers or legal entities—requiring isolated data, configurations, and files per customer, flexible module and expiry licensing, and independent upgrade schedules—use the NocoBase **Multi-tenancy** platform.

> [!NOTE]
> Unlike Multi-portal and Multi-app, which you enable inside an Enterprise application, the **multi-tenant platform console** is delivered as a dedicated Enterprise container image paired with a License Key (deployed via Docker Compose). Deploying it gives your operations and delivery teams a dedicated multi-tenant console rather than a single settings screen inside a standard app.

## What is Multi-tenancy

### One app per tenant combined with Multi-portal

NocoBase implements multi-tenancy with an **app-per-tenant** model: you develop and package a single business application (the tenant app), and the platform provisions an independent running instance for each customer (tenant).

- **Complete isolation**: every tenant runs with its own database, configuration, uploaded files, and access URL; customer data never mixes across tenants.
- **Modular licensing**: inside the tenant app, you can combine [Multi-portal](multi-portal.md) to package distinct modules (such as equipment, reagent, and inspection management). When provisioning a customer, simply select the portals they purchased; if a customer adds modules later, update their portal grants from the platform without redeveloping or redeploying code.

### Platform console vs. tenant apps

A multi-tenant deployment consists of one **Platform console** and multiple **Tenant apps**, serving two distinct audiences:

| Dimension | Platform console | Tenant apps |
| --- | --- | --- |
| **Users** | Vendor operations, release, SRE, and support staff | Each customer's tenant administrators and employees |
| **Responsibilities** | Publish versions, provision and renew tenants, license portals and seat limits, run upgrades, monitor and back up | Daily business workflows, enter licensed portals, manage internal employees and business roles |
| **Instances** | One | One independent instance per tenant |

::figure multi-tenant-roles | The platform console manages every tenant centrally; each tenant runs its own app and can use only licensed portals.

The platform console stores only provisioning metadata, license state, and operational telemetry—never tenant business records. Business data stays strictly inside each tenant app's own database and storage.

## Deployment modes and runtime nodes

The platform console deploys via Docker Compose and lets you choose **platform-hosted** or **private deployment** per customer.

::figure multi-tenant-deployment | Platform-hosted tenants run on local or remote nodes and are reached through the platform URL; privately deployed tenants run on the customer's own servers.

### Platform hosting and remote nodes

For **platform-hosted** tenants, the platform deploys and operates each instance, synchronizes portal licenses online, and routes all browser traffic through the platform domain:

- **Local Host**: included with the platform console so you can start provisioning tenants right after deployment, with automatic daily platform backups.
- **Remote nodes**: as tenant counts grow or when you want to place specific customers on dedicated servers, open **Operations › Deployment nodes**, click **Connect remote node**, and run the generated command on a Linux server to install `nocobase-daemon`. Customers still access their apps through the platform URL while the platform proxies traffic to the target node.

### Private customer deployment

When a customer requires all data and services to stay inside their own network or infrastructure, choose **Private deployment** during provisioning. The platform records the tenant and issues an **offline license** without hosting an instance; the customer runs the tenant app on their own server and imports the license file locally.

## Provision and deliver tenants

Delivering a customer tenant on the platform follows three stages:

### Publish tenant app versions and portal catalog

1. Upload your tenant app release package under **Apps & versions** (or push from CI). New uploads start in test status for internal validation.
2. Review registered portals under **Portal catalog**, edit display names and descriptions, and define **bundles** for frequently sold portal combinations.
3. Verify the release on a test tenant before publishing it to production tenants.

### Provision production and test tenants

1. **Create tenant admin accounts**: under **Accounts**, create platform accounts for the customer's administrators (leave platform roles empty—these accounts are only for SSO sign-in to the tenant app).
2. **Run the provisioning wizard**: under **Tenants**, click **New tenant** and select purpose (**Production** or **Test**), deployment mode, release version, target node, isolated database (SQLite for lightweight trials; dedicated PostgreSQL or MySQL databases for production), licensed portals, user seat limits, expiry date, and tenant administrators.
3. **Automated provisioning**: the platform saves grants, deploys the instance, configures SSO, issues the license and installs portals, registers administrators, and verifies health. Once status reaches **Running**, the tenant admin signs in via **Sign in with platform account** and automatically becomes the tenant's administrator.

**Test tenants** are built for release verification and customer troubleshooting: they are excluded from production counts, can run pre-release versions, enable **outbound isolation** by default (blocking real emails, SMS, external callbacks, and scheduled reminders), and support automatic cleanup on expiry.

### Deliver privately deployed tenants and offline licenses

After creating a private-deployment tenant, open its **Delivery & versions** tab to download the **license file** and **tenant config file** (`nocobase-tenant.env`), and hand them to the customer alongside the application package. Once the customer starts the app and imports the license file under **System settings › Version & license**, the tenant activates. Renewals and portal add-ons follow the same offline re-issuance flow.

## Daily operations and upgrades

### Adjust portal grants, seat limits, and renewals

Open any tenant's detail view under **Tenants** to adjust entitlements without redeploying:

- **Adjust portals**: check additional portals under **License & portals** and issue the update—hosted tenants install and enable them automatically. Unchecking revokes access without deleting business data so re-enabling restores everything cleanly.
- **Renewals and expiry protection**: extend expiry dates or raise user caps. When a license expires, the tenant switches to read-only mode (data stays viewable and preserved) rather than deleting data.
- **Usage and audited troubleshooting**: monitor 7-day active users, database growth, and file storage trends on the Overview tab; use the audited **Inspect tenant** entry when assisting customers.

### Upgrade tenants with automatic restore on failure

Publishing a new release never upgrades existing tenants automatically; operators control timing and scope:

- Select eligible tenants from a version's **Tenants** tab for **sequential batch upgrades**, or upgrade a single tenant from its detail page.
- Each hosted tenant upgrade runs **automatic backup → deploy new release & database migrations → health check**. If an upgrade fails, the platform restores the pre-upgrade backup automatically without affecting other tenants. Even after a successful upgrade, operators can roll back from **Upgrade history** within 30 days.
- For privately deployed tenants, download the target upgrade package from **Delivery & versions** for the customer to back up and apply locally.

### Backups, monitoring, and alerts

- **Backup and restore**: the platform automatically backs up local-node SQLite, PostgreSQL, and MySQL tenants daily according to the platform time zone (30-day retention by default) and supports on-demand backup and restore. For remote nodes or other databases, maintain external backups and record them on the platform before upgrading.
- **Monitoring and alerts**: track node CPU, memory, disk forecasts, and instance health under **Operations**, configure alerts for capacity thresholds, offline instances, failed provisioning, and expiring licenses, and connect external monitoring to `/api/healthz` and `/api/platformHealth`.

## Three permission boundaries

Multi-tenancy cleanly separates vendor controls from customer administration across three layers:

| Layer | Question answered | Where configured |
| --- | --- | --- |
| **Tenant administrators** | Who can sign in with a platform account and administer a specific tenant | Platform console, tenant detail **Tenant administrators** |
| **Portal and seat licensing** | Which portals the customer bought, seat limits, and expiry date | Platform console, tenant detail **License & portals** |
| **Tenant business permissions** | Which portals, pages, and data each employee inside the customer organization can access | Tenant app, **System settings › Roles & permissions** |

The vendor decides what the customer purchased; who inside the customer organization can view or edit data is managed solely by the tenant administrator inside their own app.

## Availability and further reading

Multi-tenancy is an Enterprise solution. To obtain the platform console container image and License Key, [contact the NocoBase team](https://www.nocobase.com/contact/).

For complete deployment and operations runbooks, see the Core guides:

- Deploy the platform console and add remote nodes: [Core › Deploy the platform](../../core/architecture/multi-tenant/platform/run.md), [Core › Manage nodes and instances](../../core/architecture/multi-tenant/platform/nodes.md), [Core › Connect remote nodes](../../core/architecture/multi-tenant/platform/remote-nodes.md)
- Publish releases, provision, manage, and upgrade tenants: [Core › Publish versions](../../core/architecture/multi-tenant/platform/publish-versions.md), [Core › Create tenants](../../core/architecture/multi-tenant/platform/create-tenants.md), [Core › Manage tenants](../../core/architecture/multi-tenant/platform/manage-tenants.md), [Core › Upgrade tenants](../../core/architecture/multi-tenant/platform/upgrade.md)
- Backups, alerts, and platform team roles: [Core › Backups and restore](../../core/architecture/multi-tenant/platform/backups.md), [Core › Alerts and notifications](../../core/architecture/multi-tenant/platform/alerts.md), [Core › Platform accounts and settings](../../core/architecture/multi-tenant/platform/accounts-and-ops.md)
