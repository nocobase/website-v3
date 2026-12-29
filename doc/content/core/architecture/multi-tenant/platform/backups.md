---
title: Backup and recovery
metaDescription: See which data the platform backs up automatically, set the platform time zone and the platform's own daily backups, adjust tenant backup policies and restores, and register external backups for tenants you currently back up yourself.
deprecated: true
---

The platform has two kinds of backups: **platform backups** keep the platform's own data, such as tenant records, licenses, accounts and settings; **tenant backups** keep each hosted tenant's database and uploaded files. They are set up separately and do not contain each other.

## Which tenants the platform backs up

| Tenant | How it is backed up |
| --- | --- |
| Hosted tenants on the local node using SQLite, PostgreSQL or MySQL | Backed up by the platform automatically: once a day, before every upgrade and restore, and restored automatically when an upgrade fails |
| Hosted tenants on remote nodes, or using other databases | Currently backed up by you, with an external backup registered before each upgrade; see [Tenants you back up yourself](#tenants-you-back-up-yourself) |
| Self-hosted tenants | Backed up by the customer on their own server |

## Confirm the platform time zone

Every daily backup time is entered, shown and run in the **platform time zone**. View and change it under **Time zone** in **System settings → Basic information**, for example `Asia/Shanghai`.

The platform time zone is first taken from the server. When the server uses UTC, the settings page asks you to confirm it; if the platform is mainly used elsewhere, change it to the local zone, otherwise a 03:00 backup runs at 03:00 UTC. After the time zone changes, backups run at the same clock time in the new zone; 03:00 stays 03:00 in the new zone.

## Platform backups

Platform backups are set up in **System settings → Backup**. They back up the platform's database and files, but not version packages or the data of tenant applications.

![Platform backup settings: the daily backup time, retention and storage location, with recent backups below.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-settings-backup.png)

1. Operations lists the storage locations allowed for backups in `platformBackup.disks` in the platform's `config.yml` (names of private disks under `drive.disks`). Until then, the settings page offers no storage location.
2. Turn on **Back up the platform every day**, choose the backup time, the retention (1 to 365 days) and the storage location, then save. Choose a time early in the morning, outside working hours.
3. Click **Back up now** when needed.

**Recent backups** lists each backup's time, contents, size and result, and successful backups can be downloaded. When there has been no successful platform backup for more than 2 days, an [alert](alerts.md#alert-types-and-default-thresholds) is raised.

A platform backup is restored with the platform stopped: follow the steps under **Restore with the CLI while the platform is stopped** on the page to stop the platform, verify and restore the downloaded backup file, check the result, then start the platform again.

## Tenant backups

### Backup policy

By default, hosted tenants are backed up automatically every day at 03:00 (platform time zone) and backups are kept for 30 days; a backup is also taken before every upgrade and restore. A backup contains the database and uploaded files.

When a tenant needs a different time or retention, click **Adjust policy** in the **Backup & restore** tab of its details and change the backup time and retention (1 to 365 days). This only affects that tenant; after shortening the retention, backups that are now too old are cleaned up immediately. You can later choose to use the platform policy again.

![The Backup & restore tab: backup policy, backup list and recent operations.](https://static-docs.nocobase.com/v3/core/multi-tenant/platform-tenant-backup.png)

### Back up now and restore

The same tab lists all backups, and you can click **Back up now** at any time. To return a tenant to an earlier point in time, click **Restore** next to a backup in the list:

- The version, database and uploaded files all return to their state at the time of the backup, and anything created or changed after the backup is lost. You must confirm that you understand the data loss before continuing.
- The platform first backs up the current state automatically, so a mistaken restore can itself be restored.
- The tenant application is paused during the restore, and users see a maintenance page.

While an upgrade, backup or restore is running for the tenant, new backups and restores wait until it ends.

### Prepare the backup tools

For tenants on PostgreSQL or MySQL, the deployment node needs the matching command-line tools, otherwise the backup fails:

| Database | Tools needed |
| --- | --- |
| PostgreSQL | `pg_dump`, `pg_restore`, `psql` |
| MySQL | `mysqldump`, `mysql` |

The local node's details in the Operations monitor show which tools it is missing, and the database step of creating a tenant also warns about them.

## Tenants you back up yourself

The platform cannot currently back up tenants that run on remote nodes or use databases other than SQLite, PostgreSQL and MySQL: they have no daily backup, are not backed up before upgrades, and are not restored automatically when an upgrade fails. Such tenants are marked as not backed up by the platform in the **Backup & restore** tab and when creating a tenant.

Back them up your own way on the node or the database service, and **register an external backup** before every upgrade, so the platform and your team know the upgrade has a backup to fall back on:

1. In the **Backup & restore** tab of the tenant details, find **External backups** and click **Register external backup**.
2. Enter the backup time and a description, such as what was backed up and where it is stored, then click **Register**.

The registration is recorded in the tenant's activity log. When nothing has been registered since the latest upgrade, the **Backup & restore** tab says so, and starting an upgrade asks you to confirm continuing without an external backup; see [Upgrade tenants](upgrade.md#backups-before-the-upgrade).

## Self-hosted tenants

Self-hosted tenants run on the customer's own servers and are backed up by the customer; the platform does not keep their backups.
