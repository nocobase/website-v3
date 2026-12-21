---
title: Overview
metaDescription: "Understand multi-portal, multi-app, and multi-tenancy, and how business entry points, independent apps, and tenant apps fit together."
minimumEdition: enterprise
---

Multi-portal, multi-app, and multi-tenancy address business entry points, application boundaries, and customer isolation. They can be combined as needed: organize multiple business areas within one app as portals, split apps when data, configuration, and versions need independent management, and create an independent app for each tenant when delivering a system to multiple customers.

## Multi-portal: one app, multiple business entry points

An app can offer portals for reagent, equipment, and asset management. Each portal provides an entry point to its business area, shares the app's authentication and runtime, and upgrades with the app.

::figure architecture-style+architecture-portals | One app provides several business entry points.

A portal is an entry point within an app, not an independent app or a tenant isolation boundary. Permissions still control access to business data. An app can use multiple database connections; portals do not have to store all their data in one database. Multi-portal is an Enterprise capability, with portal management and the portal generator provided by the multi-portal plugin.

Learn how to enable, manage, and grant access to portals in [Multi-portal](multi-portal.md).

## Multi-app: independent operation, unified access

Customer, order, and warehouse management can run as separate apps. Each app manages its own data, configuration, and version, and upgrades on its own schedule.

::figure architecture-apps | The platform app and business apps are independent apps connected through centralized authentication.

The platform itself is also an app. Once centralized authentication is integrated, users with a valid platform session can switch between apps they are authorized to access without signing in again. A shared sign-in does not grant access to every app or automatically connect their business data; cross-app business collaboration requires appropriate APIs.

Independent apps do not require separate servers. Choose a deployment approach according to resource and isolation needs. Learn how to host child apps, connect external systems, and configure single sign-on in [Multi-app](multi-app.md).

## Multi-tenancy: an independent app for each tenant

NocoBase implements multi-tenancy with multiple apps: each customer or organization gets an independent app with its own data, configuration, and upgrade schedule. Each tenant app can also contain portals for sales, inventory, and finance management.

::figure architecture-tenancy | Each tenant uses an independent app; users enter authorized tenant apps through the platform app.

When tenants share the same business needs, you can provision them from the same release package; when needs differ, you can deliver different applications. Apps created from the same release remain independent instances that can be licensed and upgraded separately. Learn about the multi-tenant platform console, delivery models, and daily operations in [Multi-tenancy](multi-tenant.md).
