---
title: Upgrade tenants
metaDescription: "Upgrade existing tenants to a new version: test with test tenants first, upgrade production tenants at once or in batches, register external backups for tenants the platform does not back up, and handle approvals, failures, restores and rollbacks."
---

Existing tenants are not upgraded automatically when a new version is released. The SRE team chooses which tenants to upgrade and when, and the platform upgrades them one by one. Tenants the platform backs up are backed up automatically before their upgrade and restored automatically if the upgrade fails.

> [!NOTE]
> Production tenants can upgrade only to versions released to production tenants; versions in testing can be used only for test tenants.

## Start an upgrade

1. Open **Apps & versions**, select the new version and switch to the **Tenants** tab. It lists the tenants that can upgrade, and the tenants that cannot upgrade yet with the reason, such as an offline instance or an expired license.
2. Select the tenants to upgrade and click **Upgrade selected tenants**.
3. Choose how to upgrade and confirm.

![The Tenants tab of a version: the tenants that can upgrade and their version changes.](/assets/core/multi-tenant/platform-upgrade-tenants.png)

## Choose how to upgrade

| Option | What happens | When to use it |
| --- | --- | --- |
| All at once | All selected tenants start together | Few tenants, or a version with small changes |
| In batches | Three batches by default: test tenants, first production tenants, other production tenants. You can move each tenant to another batch or set it to **Not now** | Many tenants, or when you want to check the version on a few tenants first |

With **In batches**, clicking **Review plan** starts only batch 1. When a batch has finished and you have checked it, click **Start batch N** for the next one. For each batch you can click **Write notice** to tell its tenant administrators about the upgrade time and the changes in advance.

![Upgrading in batches: choose each tenant's batch, then review the plan.](/assets/core/multi-tenant/platform-upgrade-batches.png)

## Backups before the upgrade

Tenants on remote nodes, or on databases other than SQLite, PostgreSQL and MySQL, are not backed up by the platform: they are not backed up automatically before an upgrade, and a failed upgrade is not restored automatically. Before upgrading them, back them up yourself and [register an external backup](backups.md#tenants-the-platform-does-not-back-up) in the **Backup & restore** tab of the tenant details.

When you start an upgrade, the confirmation dialog lists the tenants the platform does not back up. For those without an external backup registered since their latest upgrade, you must confirm that you want to upgrade without an external backup before the upgrade can start.

## The upgrade and its results

Each tenant goes through three steps, and the tenant application pauses briefly during the upgrade:

1. **Back up**: save the data and files of the current version.
2. **Upgrade**: deploy the new version, run the database migrations and install the licensed portals in the new version.
3. **Health check**: confirm that the instance is running normally.

The **Upgrade records** tab of the version details shows each upgrade's progress, duration and result for each tenant, along with the logs. If the tenant's node requires approval, the status shows **Waiting for Deployment approval**, and the upgrade continues once another person with permission to approve deployment operations approves it in the **Pending approvals** tab of the **Operations monitor**; see [Approve deployment operations](nodes.md#approve-deployment-operations).

![Upgrade records: each tenant's result and duration, with the logs and rollback entries.](/assets/core/multi-tenant/platform-upgrade-record.png)

## Failures and rollbacks

- **Upgrade failed**: the platform restores the tenant to its original version and data from the pre-upgrade backup; other tenants are not affected. Tenants the platform does not back up are not restored automatically; restore them from your external backup. After fixing the cause, click **Retry**, or use **Retry N failed tenants** to retry them together.
- **Restore failed**: check the instance, then click **Retry restore**. It uses the same pre-upgrade backup, so data written after that backup is lost.
- **Roll back after an upgrade**: if the new version turns out to have a problem after a successful upgrade, click **Rollback** in the upgrade records to return to the original version, within 30 days of the upgrade. The platform first backs up the current state automatically; you must enter a reason and confirm that you understand that data written after the upgrade is lost.

## Self-hosted tenants

The platform cannot upgrade self-hosted tenants remotely. In the **Delivery & version** tab of the tenant details, choose the target version and click **Download upgrade package**. Give it to the customer, who backs up and replaces the installation package to upgrade; then record the delivery on the platform.
