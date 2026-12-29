---
title: Upgrade and backup
metaDescription: Back up Studio databases, configuration, encryption keys, and storage files, upgrade the server, runners, and CLI safely, and verify consistent rollbacks.
---

Consistent backups and disciplined upgrades let you adopt new Studio capabilities and security fixes while ensuring tasks, encrypted credentials, and build artifacts remain fully recoverable. Always take a consistent backup before upgrading.

## Backup strategy

A complete backup must cover four components together—none can be omitted:

| Component | Scope | Notes |
| --- | --- | --- |
| Database | PostgreSQL dump or managed database snapshot | Stores projects, tasks, permissions, run history, and metadata |
| Configuration | `config.yml`, Compose files, and reverse proxy configs | Restores runtime settings and integration entry points |
| Encryption keys | `secrets.keys` and `push.privateKey` from `config.yml` | Losing these keys prevents decrypting stored credentials and invalidates push subscriptions |
| Files and artifacts | Local `storage` directory, or S3 / OSS attachments, skills, and artifacts | Back up business application databases separately using your application backup plan |

Using the Docker Compose and PostgreSQL setup from [Deploy Studio](../setup/install.md) as an example, run a logical database dump from your deployment directory:

```bash
mkdir -p backup
BACKUP_FILE="backup/studio-$(date +%F-%H%M%S).dump"
docker compose exec -T postgres pg_dump -U studio -Fc studio > "$BACKUP_FILE"
printf '%s\n' "$BACKUP_FILE"
```

Replace the database username and database name to match your environment. To keep database records and stored files consistent, pause writes during the backup window or use a storage service that supports consistent snapshots.

## Upgrade Studio

The Compose file uses the `latest` tag by default (see [Deploy Studio](../setup/install.md)), so an upgrade only needs a new pull:

1. Complete a full backup of the database, configuration, encryption keys, and persistent files, and note the current Studio version in case you need to roll back.
2. Check that `services.studio.image` in your Compose file uses the `latest` tag. Use a version tag only when you need a specific version, for example when your commercial license's upgrade period has ended.
3. Pull the new image and recreate the Studio container:

```bash
docker compose pull studio
docker compose up -d studio
docker compose ps
docker compose logs --tail=100 studio
```

Studio runs any required database migrations automatically on startup. Once the container is healthy, verify sign-in, project task lists, attachment downloads, Git connections, and runtime online status.

## Update runners and the CLI

After upgrading the Studio server, both runners and the local CLI pull matching versions directly from your connected Studio instance without needing external registries:

- **Runners (`nocobase-runner`)**: Runners installed via the setup script have automatic updates enabled by default and upgrade between tasks. You can also trigger an update manually on the runner with `nocobase-runner update` (pass `--server` when connected to multiple Studio instances). See the [nocobase-runner CLI reference](../reference/runner.md).
- **Local CLI (`nb-studio`)**: Run `nb-studio update` to upgrade the CLI and automatically refresh registered local coding tool skills. See the [nb-studio CLI reference](../reference/cli.md).

When a runner or CLI version is incompatible with the server, Studio's Runtimes page and CLI terminal output will prompt you to upgrade.

## Rollback and verification

If an upgrade introduces unexpected issues or you need disaster recovery, roll back strictly to a single consistent backup point:

1. Stop the current Studio service and preserve an isolated copy of its current state.
2. Restore `config.yml` (especially the complete `secrets.keys` and `push.privateKey`), stored files, and the database from the same backup timestamp.
3. Start the Studio image version matching that backup point.
4. Verify sign-in, task details, attachment downloads, Git connectivity, and runner heartbeats.

For a PostgreSQL logical dump, restore into an **empty database** (replace the backup path, user, and database name with your own):

```bash
BACKUP_FILE="backup/studio-2026-12-18-093000.dump"
docker compose exec -T postgres pg_restore -U studio -d studio < "$BACKUP_FILE"
```

> [!WARNING] Rollback and migration constraints
> - Never restore directly over a database that already contains data. Clear it or switch to a fresh empty database following your team's recovery procedure to avoid record conflicts.
> - If a newer release ran irreversible schema or data migrations, do not simply revert the image tag. Restore the pre-upgrade database and files first, then start the matching older image.
> - Always preserve the original `secrets.keys` during recovery—otherwise encrypted Git credentials, runtime variables, and push subscriptions cannot be decrypted.
