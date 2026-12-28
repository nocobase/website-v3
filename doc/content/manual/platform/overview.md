---
title: Overview
metaDescription: "Compare NocoBase Enterprise Multi-portal, Multi-app, and Multi-tenant architectures: role-based portals inside one app, independent apps with platform SSO, and dedicated-instance multi-tenancy."
minimumEdition: enterprise
---

As an organization grows from a single application to multiple business lines, independent engineering teams, or multi-customer SaaS delivery, NocoBase Enterprise provides three platform-level architectures—**Multi-portal**, **Multi-app**, and **Multi-tenant**—that you can adopt progressively or combine.

## Quick comparison

| Architecture | What it solves | Isolation boundary | Best fit |
| --- | --- | --- | --- |
| **[Multi-portal](multi-portal.md)** | Split **one application** into separate business workspaces with dedicated logos and menus | Shared users, roles, runtime, and release cycle | One system serving inventory, orders, and assets with role-based entry points |
| **[Multi-app](multi-app.md)** | Run **separate applications** with centralized platform accounts, SSO, and hosting | Separate codebases, databases, configs, and release schedules | CRM, warehouse, and finance owned by separate teams with single sign-in across apps |
| **[Multi-tenant](multi-tenant/overview.md)** | Provision a **dedicated application instance per customer** with module licensing and unified ops | Isolated database, files, and URL per customer; independent upgrade windows | ISV / SaaS delivery or multi-subsidiary deployments managed by one provider team |

> [!NOTE] Standalone platform requirement
> Multi-portal and Multi-app are enabled directly inside enterprise applications and do not require installing the Multi-tenant Platform. The Multi-tenant Platform is a standalone operations and delivery console deployed separately to serve multiple independent customers with one product.

## Multi-portal: one app, multiple workspaces

A single application can host multiple portals—such as Inventory, Orders, and Assets. Members enter authorized workspaces from **My portals**, each with its own brand, home page, and sidebar navigation, while continuing to share accounts, notifications, and upgrades.

::figure architecture-style+architecture-portals | Multiple business portals run inside one app, sharing authentication and runtime.

Portals organize business entry points inside one app; they are **not** an application or tenant isolation boundary. Data access remains governed by roles and data scopes (and a single app can still connect to multiple databases if desired).

## Multi-app: independent apps, unified sign-in

When business systems need separate teams, independent databases, and distinct release cadences, split them into independent applications connected to a **Main app** that provides platform accounts, platform SSO, the **My Apps** launcher, centralized hosting, and external app integration.

::figure architecture-apps | The main platform app and business child apps run independently, connected through unified identity.

Unified sign-in only proves who a user is—it never automatically grants business or admin permissions inside child apps, nor does it merge their data.

## Multi-tenant: one dedicated app per customer

NocoBase implements multi-tenancy with a **one-tenant-one-app** model: the provider operates a dedicated **Multi-tenant Platform** console to publish tenant app releases, package portal bundles, provision isolated customer instances (platform-hosted on local/remote nodes or customer self-hosted with offline licenses), and manage staged upgrades, automatic restore, monitoring, and role-scoped support.

::figure architecture-tenancy | Each tenant runs its own isolated app instance with only its licensed portals enabled.

## Common combinations

- **Multi-app + Multi-portal**: The main app hosts multiple independent child apps, and each child app uses Multi-portal internally to separate departmental workspaces.
- **Multi-tenant + Multi-portal**: Build one tenant product whose features are packaged as portals; select a customer's purchased bundle during provisioning and enable add-on modules live later without redeploying code.

## Next steps

- Split multiple business workspaces and branding inside a single application: [Multi-portal](multi-portal.md)
- Run independent applications under one unified account and SSO entry point: [Multi-app](multi-app.md)
- Deliver dedicated instances per customer with package licensing and centralized ops: [Multi-tenant](multi-tenant/overview.md)
