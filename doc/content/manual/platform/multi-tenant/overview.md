---
title: Overview
metaDescription: "Overview of the NocoBase Enterprise Multi-tenant Platform: one-tenant-one-app isolation combined with multi-portal module licensing, provider vs. tenant roles, three delivery models, operations dashboard, and built-in AI assistant."
minimumEdition: enterprise
---

When an ISV or enterprise IT team needs to deliver the same business application to multiple independent customers or subsidiaries—with physical data isolation, flexible module-bundle licensing and expiry control, and per-customer upgrade windows—use the NocoBase **Multi-tenant Platform**.

> [!NOTE] A dedicated, out-of-the-box operations platform
> Unlike Multi-portal and Multi-app enabled inside a business app, the **Multi-tenant Platform** is a standalone enterprise control plane (deployed via container image + License Key) built for provider operations, release, SRE, and support teams.

![Multi-tenant Platform overview dashboard displaying total tenants, running count, provisioning issues, 30-day expiries, active users, categorized to-dos, 12-week active user chart, and deployment nodes](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-overview.webp)

## One tenant, one app + multi-portal licensing

NocoBase implements multi-tenancy with a **one-tenant-one-app** architecture: the provider maintains a single tenant application product while the platform provisions an isolated runtime instance for every customer.

- **Physical isolation**: Each customer gets its own database, configuration, file storage, and URL. One customer's traffic spike or upgrade issue never affects another.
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

- **Platform-hosted · Local node**: The built-in node lets you provision tenants as soon as the platform is deployed.
- **Platform-hosted · Remote nodes**: Attach additional Linux servers as tenant count grows or when specific customers require dedicated hardware—customers still visit the unified platform domain.
- **Customer self-hosted (private deployment)**: For customers requiring everything on-premises, register the tenant in the platform and export signed **offline license** and environment files; renewals and add-on portals only require issuing an updated license file.

[Tenant backups](operations.md) follow the same rules on local and remote nodes. The platform backs up hosted tenants using SQLite, PostgreSQL, KingbaseES, or MySQL daily by default. Back up other databases yourself.

## Three permission boundaries & built-in AI assistant

- **Three clear boundaries**:
  1. **Tenant administrators** (set on the platform): Who can sign into that tenant via platform SSO as its administrator;
  2. **Portals & quotas** (set on the platform): Which portals, internal/external user caps, and expiry date the customer purchased;
  3. **In-tenant business permissions** (set inside the tenant app): Which staff member can open which portal and access which records—entirely controlled by the customer.
- **Built-in platform AI assistant**: Once a model service is configured, the top-bar **Assistant** and inline AI tools help diagnose failed tenant provisions or upgrades, draft release notes, assess upgrade impact across versions, and draft customer upgrade notices—automatically masking sensitive data while requiring human confirmation for risky actions.

## Guide map

Multi-tenant is an Enterprise solution—[contact the NocoBase team](https://www.nocobase.com/contact/) for the platform container image and License Key. Follow the guides in rollout order:

1. **[Deployment, configuration & team access](setup-and-security.md)**: Capacity planning, initial setup (License, white-label branding, timezone), login & security policies, and the 5 preset provider roles with tenant-scope isolation.
2. **[Apps, portals & version releases](apps-and-releases.md)**: Uploading versions, curating the portal catalog and common bundles, testing → released promotion, batch upgrades, automatic restore, and 30-day rollback.
3. **[Tenant management](tenants.md)**: Four-step provisioning (live, test with outbound isolation, and private offline delivery), 30-second live license updates, read-only expiry protection, audited troubleshooting, and trash recovery.
4. **[Nodes, monitoring & backups](operations.md)**: Local and remote deployment nodes, approval queues, two-layer backup and external backup registration, root-cause grouped alerts and silences, health probes, and platform upgrades.
