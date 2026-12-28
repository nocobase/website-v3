---
title: Upgrade tenants
metaDescription: "Upgrade existing tenants to a new version from the version page or a tenant's details, register external backups for tenants you back up yourself, and handle failures, restores and rollbacks."
deprecated: true
---

Existing tenants are not upgraded automatically when a new version is released. The SRE team chooses which tenants to upgrade and when, and the platform upgrades them one by one. Tenants the platform backs up are backed up automatically before their upgrade and restored automatically if the upgrade fails.

> [!NOTE]
> Production tenants can upgrade only to versions released to production tenants; versions in testing can be used only for test tenants.

## Start an upgrade

You can start an upgrade from a version's **Tenants** tab (for one or several tenants) or directly from a single tenant's details. Both entries open the same upgrade sheet.

### Upgrade in bulk from a version

1. Open **Apps & versions**, select the target version, and switch to the **Tenants** tab. Tenants are grouped into four views with counts: **Upgradable**, **Cannot upgrade yet** (showing why—such as a stopped or offline instance—and a link to fix it; once fixed, the tenant moves to **Upgradable** automatically), **In use**, and **Self-hosted**. Deleted tenants are not listed.
2. Select the tenants you want to upgrade in **Upgradable** and click **Upgrade selected tenants**.

![The Tenants tab of a version: Upgradable, Cannot upgrade yet and In use views with selection for upgrading.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-upgrade-tenants.png)

### Upgrade a single tenant from its details

Open the tenant's details and click **Upgrade to vX** beside the version in **Overview**, or click **Upgrade** next to a newer version in **Instance & version**. If the tenant cannot upgrade yet, the sheet explains why and what to fix first.

In the upgrade sheet, review the selected tenants, **Before upgrading** checks, and **Update notes**, then click **Start upgrade**. Tenants upgrade one after another while you follow progress—and retry failed ones—directly in the sheet without leaving the page. Closing the sheet does not stop a running upgrade; its progress and results stay in **Upgrade records**.

![The upgrade sheet: selected tenants, pre-upgrade checks, update notes, and Start upgrade.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-upgrade-sheet.png)

> [!NOTE]
> Staged upgrade plans are no longer offered for new upgrades. Any open plan created earlier stays visible on the version page until it is closed.

## Backups before the upgrade

Tenants on remote nodes, or on databases other than SQLite, PostgreSQL and MySQL, cannot currently be backed up by the platform: they are not backed up automatically before an upgrade, and a failed upgrade is not restored automatically. Before upgrading them, back them up yourself and [register an external backup](backups.md#tenants-you-back-up-yourself) in the **Backup & restore** tab of the tenant details.

In the upgrade sheet, **Before upgrading** lists the tenants you back up yourself. For those without an external backup registered since their latest upgrade, you must confirm that you want to upgrade without an external backup before the upgrade can start.

## The upgrade and its results

Each tenant goes through three steps, and the tenant application pauses briefly during the upgrade:

1. **Back up**: save the data and files of the current version.
2. **Upgrade**: deploy the new version, run the database migrations and install the licensed portals in the new version.
3. **Health check**: confirm that the instance is running normally.

You can follow progress in the upgrade sheet or in the **Upgrade records** tab of **Apps & versions**, which shows each upgrade's progress, duration and result for each tenant, along with the full logs and rollback entries.

![Upgrade records: each tenant's result and duration, with the logs and rollback entries.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-upgrade-record.png)

## Failures and rollbacks

- **Upgrade failed**: the platform restores the tenant to its original version and data from the pre-upgrade backup; other tenants are not affected. Tenants you back up yourself are not restored automatically; restore them from your external backup. After fixing the cause, click **Retry** right in the upgrade sheet or in **Upgrade records** (or use **Retry N failed tenants** to retry them together).
- **Restore failed**: check the instance, then click **Retry restore**. It uses the same pre-upgrade backup, so data written after that backup is lost.
- **Roll back after an upgrade**: if the new version turns out to have a problem after a successful upgrade, click **Rollback** in the upgrade records to return to the original version, within 30 days of the upgrade. The platform first backs up the current state automatically; you must enter a reason and confirm that you understand that data written after the upgrade is lost.

## Self-hosted tenants

The platform cannot upgrade self-hosted tenants remotely. In the **Delivery & version** tab of the tenant details, choose the target version and click **Download upgrade package**. Give it to the customer, who backs up and replaces the installation package to upgrade; then record the delivery on the platform.
