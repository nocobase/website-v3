---
title: Deploy with Docker
description: Install NocoITAM with its Docker installer, choose its address and port, find its files, and upgrade or remove it.
---

The Docker installer runs NocoITAM with PostgreSQL 16 on Linux, macOS, or Windows in WSL. It needs Docker with Docker Compose v2.

## Install command and options

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh
```

Options go after `sh -s --`, for example `| sh -s -- --origin https://itam.example.com`:

| Option | What it does |
| --- | --- |
| `--origin <url>` | The address people open NocoITAM at, such as `https://itam.example.com`. By default `http://127.0.0.1:<port>`. |
| `--port <port>` | The port on the server. By default 13000, or the next free port when 13000 is taken. |
| `--host <address>` | The address the port is published on. By default `127.0.0.1`, so only the server itself can reach it; `0.0.0.0` opens it to the network. |
| `--lang zh-CN` | Simplified Chinese for the installer's output and NocoITAM's default language, so the starting categories, locations, departments and business guidance are written in Chinese, with yuan and Shanghai time. English by default, with US dollars and US Eastern time. |
| `--sample-data` | Add the [demo data](demo-data.md) on the first start, to try NocoITAM out. Not for real use. |
| `--version <version>` | Run this release instead of the latest, such as `1.0.0-beta.61`. |
| `--dry-run` | Show what would be done without changing anything. |

The default language only takes effect when the database is created, on the first installation.

When it finishes, the installer shows the address, the administrator account (`admin`, or `admin@example.com`) and a generated password. The password is also kept in `~/.nocoitam/.env`; change it after you sign in. The installer also generates the database password and the encryption keys, which protect the model keys and MDM credentials NocoITAM stores, so nothing else needs setting before going live.

## Reach it from other computers

By default only the server itself can open NocoITAM. For your team to reach it, put a reverse proxy such as Nginx in front of the port and give your domain in `--origin`; see [Configure reverse proxy and HTTPS](../../manual/operations/deployment/reverse-proxy.md). Without a proxy, use `--host 0.0.0.0 --origin http://<server address>:<port>`.

## Files and data

Everything is in `~/.nocoitam`:

- `compose.yml`: the two containers, rewritten each time the installer runs.
- `.env`: the installer's settings and the generated passwords. To change a setting, run the installer again with its option.
- `config/config.yml`: NocoITAM's configuration, including the encryption keys. It is written once and then yours to change; after a change, run `docker compose -f ~/.nocoitam/compose.yml restart nocoitam`.
- `data/`: the database and the uploaded files.
- `backups/`: copies of `data/` taken before a new version starts, the latest three.

Keep `.env` and `config/config.yml` together with `data/`: the database password and the encryption keys are in them.

## Common commands

```bash
docker compose -f ~/.nocoitam/compose.yml logs -f nocoitam   # follow the logs
docker compose -f ~/.nocoitam/compose.yml down               # stop
docker compose -f ~/.nocoitam/compose.yml up -d              # start again
```

## Upgrade

Run the same install command again:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh
```

It pulls the latest version, backs up `~/.nocoitam/data/` to `~/.nocoitam/backups/`, and starts the new version, which updates the database as it starts. Your settings, configuration and data stay, and so do the options given the first time.

To move to a particular version instead, add `--version`, such as `| sh -s -- --version 1.0.0-beta.61`. The installation then stays on that version until you run the installer with another `--version`; `--version latest` follows the latest versions again.

If you have changed NocoITAM's code, upgrade as described in [Upgrading and merging upstream](upgrading.md) instead.

## Remove

Run the install command with `--uninstall`. It removes the containers and keeps `~/.nocoitam`; add `--purge` to delete the data and the settings too.
