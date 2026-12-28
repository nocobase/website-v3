---
title: Releases & upgrades
metaDescription: "End-to-end product release loop on the NocoBase Multi-tenant Platform: upload versions manually or via CI, curate the portal catalog and bundles, test before releasing, run staged batch upgrades, automatic restore, 30-day rollback, and private upgrades."
minimumEdition: enterprise
---

Product and release managers run one cohesive delivery loop on the Multi-tenant Platform: **upload a tenant app version → curate its portal catalog and bundles → verify on test tenants → release to production tenants → upgrade existing tenants safely in batches**.

## Upload and manage versions

Build the tenant app archive in its own repository targeting the destination node's OS, CPU architecture, and Node.js version (see [Develop tenant apps](tenant-app.md#build-and-pre-release-checks), bumping the version on every change), then publish it under **Apps & versions**:

- **Manual upload**: Click **Upload version package**, select `dist.tar.gz`, and add release notes—the platform reads the app name, version, and declared portals automatically.
- **Automated CI push**: Create an upload-only key under **System settings › API keys** (scoped to specific apps or all apps with an expiry date), click **Integration guide** to copy the push command for your platform URL into your CI pipeline, and publish builds automatically—re-uploading the exact same version will not create a duplicate.

![Apps & versions page selecting an application at the top, filtering All/Testing/Released/Disabled versions on the left, and reviewing eligible tenants, portals, changelog, and batch upgrade controls on the right](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-versions.webp)

- **Testing → Released safety gate**: Newly uploaded versions start in **Testing**—they can only provision or upgrade **test tenants** and never touch live customers. Once verified, click **Release to production tenants** (optionally using the built-in AI to draft customer-facing release notes) to mark it **Released**.
- **App catalog maintenance**: Edit an app's public display name, icon, and industry category, or disable retired apps without disturbing existing tenants.

## Portal catalog and common bundles

Portals declared in uploaded version packages automatically populate **Portal catalog**, grouped by application:

![Portal catalog grouped by application showing each portal's first-seen version, active tenant count, external-portal filter, and Common combinations tab](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-portals.webp)

- **Customer-facing metadata**: Customize each portal's display name, icon, and description, and see which version introduced it and how many tenants currently use it (tenant admins can also rename portals locally for their own teams).
- **Common combinations (commercial bundles)**: Switch to **Common combinations** to save frequently sold bundles of portals, default internal/external user caps, and default license terms (such as *Starter*, *Growth*, and *Enterprise*). Operations staff can apply a bundle when provisioning or upselling customers; editing or disabling a bundle never affects existing tenants.

## Upgrade tenants

Releasing a version **never** forces automatic upgrades on existing customers—release owners roll out upgrades on their own schedule (production tenants can only upgrade to Released versions):

- **Batch upgrades and staged plans**: Open **Apps & versions**, pick the target version, and view its **Tenants** tab—customers are grouped automatically into **Upgradable, Cannot upgrade yet (with exact reasons and fix links), In use, and Private**. Select tenants, click **Upgrade selected tenants**, review **pre-upgrade checks** (including AI upgrade impact assessment, missing-portal warnings, and external backup confirmations) plus the update notice, and start sequential rollout. For multi-wave rollouts, enable a **Staged upgrade plan** (defaulting to test tenants first, a canary group of live tenants next, and remaining tenants last—customizable per tenant; confirm to run batch 1, then advance each subsequent batch manually or close the plan anytime).
- **Single-tenant upgrades**: Start the same safe upgrade flow from an individual tenant's **Overview** or **Instance & version** tab. Closing the progress drawer never interrupts background execution; full history stays in **Upgrade records**.

![Batch tenant upgrade progress screen displaying succeeded, failed-and-restored, in-progress, and queued tenants with timings plus AI Diagnose, Retry, and Rollback actions](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-upgrade.webp)

### Automatic backup, restore, and 30-day rollback

- **Three steps per tenant**: Hosted tenants on platform-backed databases (SQLite, PostgreSQL, KingbaseES, or MySQL on local or remote nodes) run **automatic backup of database and files → deploy new version and run migrations → health check** sequentially. Only that single tenant pauses briefly; every other customer stays online. (For other external databases such as SQL Server, Oracle, Dameng, or OceanBase, [record an external backup](backups-and-alerts.md#record-external-backups) before upgrading.)
- **Automatic restore on failure + AI diagnosis**: If an upgrade or health check fails on a platform-backed hosted tenant, the platform restores it automatically from its pre-upgrade backup. Click **Diagnose** for an AI summary of the failure logs, fix the root cause, and click **Retry** (or **Retry restore** if the restore step failed).
- **30-day post-upgrade rollback**: If an issue surfaces after a successful upgrade, initiate **Rollback** from **Upgrade records** within 30 days (the platform backs up current state first and asks you to confirm that data written after the upgrade will be overwritten).

## Private deployment upgrades

The platform does not remotely upgrade private deployments. Download the matching upgrade package from the **Private** tab or the tenant's **Delivery & versions** tab, deliver it to the customer to apply after backing up, and click **Record delivery** on the platform once complete.

## Next steps

- Provision customer tenants, adjust licenses online, and manage lifecycles: [Tenant management](tenants.md)
- Check tenant app packaging rules and migration discipline before building: [Develop tenant apps](tenant-app.md)
- Configure pre-upgrade backups and upgrade failure alerts: [Backups & alerts](backups-and-alerts.md)
