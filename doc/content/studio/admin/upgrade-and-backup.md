---
title: Upgrades and backups
description: Back up and restore Studio, then update the server, runners, and CLI.
---

## Back up

Keep the database, configuration, encryption keys, and files together. These examples use Compose and PostgreSQL from the [Deployment guide](../setup/install.md).

| Content | What to preserve |
| --- | --- |
| Database | PostgreSQL dump or managed database backup |
| Configuration | `config.yml`, the Compose file, and any other configuration files in use |
| Keys | `secrets.keys` from `config.yml` and the push private key |
| Files | `storage` and object-storage files, skills, and artifacts |

Run from the deployment directory:

```bash
mkdir -p backup
BACKUP_FILE="backup/studio-$(date +%F-%H%M%S).dump"
docker compose exec -T postgres pg_dump -U studio -Fc studio > "$BACKUP_FILE"
printf '%s\n' "$BACKUP_FILE"
```

Adjust the database user and name to your configuration. Pause writes during backup or use a snapshot method that keeps database and files consistent. Back up business application databases separately.

## Restore

1. Stop Studio and preserve a copy of its current data.
2. Restore configuration, keys, files, and database from the same backup point.
3. Start the image version corresponding to that backup.
4. Check sign-in, project tasks, file downloads, and Git connectivity.

Check the backup timestamp and destination before restoring. Replace the example path with the path printed by the backup command. Use your PostgreSQL user and an empty target database.

```bash
BACKUP_FILE="backup/studio-2026-12-18-093000.dump"
docker compose exec -T postgres pg_restore -U studio -d studio < "$BACKUP_FILE"
```

For a database with existing data, follow your team's replacement procedure rather than adding backup records to it. Preserve the original `secrets.keys` in `config.yml` during recovery.

## Upgrade Studio

For Professional and Enterprise, select **Check for updates** under [Settings › License](../setup/license.md) to verify that your license covers the target version.

1. Back up Studio and select a new image tag for your edition. For CE, use the public registry in [Deploy Studio](../setup/install.md). For Professional or Enterprise, use the registry supplied with your image.
2. Update `services.studio.image` in the Compose file.
3. Pull the image and recreate the Studio container.

```bash
docker compose pull studio
docker compose up -d studio
docker compose ps
docker compose logs --tail=100 studio
```

Migrations run at startup. Check service health, sign-in, tasks, and runtimes.

Before returning to an older image, check database compatibility. If migrations must be rolled back, restore the pre-upgrade database and files, then start the matching old version.

## Update runners and the CLI

Runners can update automatically. You can also run these commands on the machine:

```bash
nocobase-runner update
nb-studio update
```

`nb-studio update` also updates installed skills. The runtime page identifies incompatible versions that need an update.
