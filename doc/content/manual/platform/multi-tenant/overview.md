---
title: Overview
metaDescription: "Overview of the NocoBase Enterprise Multi-tenant Platform: one-tenant-one-app isolation combined with multi-portal module licensing, provider vs. tenant roles, three delivery models, operations dashboard, and built-in AI assistant."
minimumEdition: enterprise
---

When an ISV or enterprise IT team needs to deliver the same business application to multiple independent customers or subsidiaries—with isolated data, files, and configuration, flexible module-bundle licensing and expiry control, and per-customer upgrade windows—use the NocoBase **Multi-tenant Platform**.

> [!NOTE] A dedicated, standalone operations platform
> Unlike [Multi-portal](../multi-portal.md) and [Multi-app](../multi-app.md) enabled inside a business app, the **Multi-tenant Platform** is a standalone enterprise control plane (deployed via container image + License Key) built for provider operations, release, SRE, and support teams—not a settings page inside a business app. To compare all three architectures, see the [Platform overview](../overview.md).

![Multi-tenant Platform overview dashboard displaying total tenants, running count, provisioning issues, 30-day expiries, active users, categorized to-dos, 12-week active user chart, and deployment nodes](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-overview.webp)

## One tenant, one app + multi-portal licensing

NocoBase implements multi-tenancy with a **one-tenant-one-app** architecture: the provider maintains a single tenant application product while the platform provisions an isolated runtime instance for every customer.

- **Data and runtime isolation**: Each customer gets its own database (or dedicated PostgreSQL / KingbaseES schema), configuration, file storage, and URL. One customer's traffic spike or upgrade issue never affects another.
- **Sell by module bundle with Multi-portal**: Package modules inside the tenant app using [Multi-portal](../multi-portal.md) (such as Equipment Ops, Spare Parts, Quality Inspection, and Field Service). Check the customer's purchased portals during provisioning; add-on purchases later take effect **within 30 seconds** without redeploying code.

| Sample customer | Licensed portal bundle | What the customer sees after sign-in |
| --- | --- | --- |
| East China Precision | Equipment Ops, Spare Parts, Field Service | Three licensed portal cards on their workbench |
| Hengyuan Logistics | Equipment Ops, Spare Parts | Only two portals; add-ons appear live once licensed |

## Provider console vs. tenant app

| Dimension | Provider platform (one console) | Tenant app (one per customer) |
| --- | --- | --- |
| **Users** | Provider admins, release managers, operations, SREs, and support | Each customer's tenant administrators and staff |
| **Responsibilities** | Publish versions, curate portal bundles, provision & renew tenants, run staged upgrades, monitor nodes/backups, and perform audited read-only troubleshooting | Daily business workflows, accessing licensed portals, and managing the customer's own users and roles |
| **Data ownership** | Stores tenant inventory, license state, accounts, and telemetry—**never stores customer business data** | Stores the customer's complete business database and uploaded files |

::figure multi-tenant-roles | The platform manages all tenants centrally; each tenant runs its own app instance with only licensed portals enabled.

## Three delivery models

Mix and match **platform-hosted** and **customer self-hosted** delivery across customers in the same console:

::figure multi-tenant-deployment | Platform-hosted tenants run on local or remote nodes behind the platform address; self-hosted tenants run on the customer's own server.

- **Platform-hosted · Local node**: Built into the platform container so you can provision tenants immediately with automated daily backups and automatic rollback on failed upgrades.
- **Platform-hosted · Remote nodes**: Attach additional Linux servers as tenant count grows or when specific customers require dedicated hardware—customers still visit the unified platform domain, with the same automated backup support (synced back to platform storage by default) and cross-node migration.
- **Customer self-hosted (private deployment)**: For customers requiring everything on-premises, register the tenant in the platform and export signed **offline license** and environment files; renewals and add-on portals only require issuing an updated license file.

## Three permission boundaries

- **Tenant administrators** (set on the platform): Who can sign into that tenant via platform SSO as its administrator (**leave the platform role empty**—platform roles only control provider console access).
- **Portals & quotas** (set on the platform): Which portals, internal/external user caps, and expiry date the customer purchased.
- **In-tenant business permissions** (set inside the tenant app): Which staff member can open which portal and access which records—entirely controlled by the customer. For example, enabling Equipment Ops for Company A grants the module; Company A's admin decides which employees can edit versus read only.

## Built-in AI assistant

Once a model service is configured, the top-bar **Assistant** and inline AI tools help diagnose failed tenant provisions or upgrades, draft release notes, assess upgrade impact across versions, and draft renewal reminders or customer upgrade notices—automatically masking sensitive data while requiring human confirmation for risky actions.

## Guide map

Multi-tenant is an Enterprise solution—[contact the NocoBase team](https://www.nocobase.com/contact/) for the platform container image and License Key. Follow the 7 guides in rollout order:

1. **[Deployment & initial setup](deploy.md)**: Capacity planning, installation, initial setup (License, white-label branding, timezone), health probes, and platform upgrades.
2. **[Develop tenant apps](tenant-app.md)**: Enabling multi-tenant app capabilities, splitting sellable modules with Multi-portal, development & migration rules, and pre-release packaging checks.
3. **[Releases & upgrades](releases.md)**: Uploading versions, curating the portal catalog and common bundles, testing → released promotion, batch upgrades, automatic restore, and 30-day rollback.
4. **[Tenant management](tenants.md)**: Four-step provisioning (live, test with outbound isolation, and private offline delivery), 30-second live license updates, read-only expiry protection, audited troubleshooting, and trash recovery.
5. **[Deployment nodes](nodes.md)**: Local and remote deployment node management, maintenance mode, instance operations, and onboarding or maintaining remote nodes.
6. **[Backups & alerts](backups-and-alerts.md)**: Two-layer backup and external backup registration, plus root-cause grouped alerts and silences.
7. **[Security & permissions](security-and-permissions.md)**: Login & security policies, and the 5 preset provider roles with tenant-scope isolation.
