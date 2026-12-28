---
title: Deploy with Docker
description: Install NocoSupport with its Docker installer, choose its address and port, find its files, and upgrade or remove it.
---

The Docker installer runs NocoSupport with PostgreSQL 16 on Linux, macOS, or Windows in WSL. It needs Docker with Docker Compose v2.

## Install command and options

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

Options go after `sh -s --`, for example `| sh -s -- --origin https://support.example.com`:

| Option | What it does |
| --- | --- |
| `--origin <url>` | The address people open NocoSupport at, such as `https://support.example.com`. By default `http://127.0.0.1:<port>`. Links to help center articles in replies and each platform's callback address use it. |
| `--port <port>` | The port on the server. By default 13000, or the next free port when 13000 is taken. |
| `--host <address>` | The address the port is published on. By default `127.0.0.1`, so only the server itself can reach it; `0.0.0.0` opens it to the network. |
| `--lang zh-CN` | Simplified Chinese for the installer's output and NocoSupport's default language. English by default. |
| `--sample-data` | Add the [demo data](demo-data.md) on the first start, to try NocoSupport out, in the default language. Not for real use. |
| `--version <version>` | Run this release instead of the latest, such as `1.0.0-beta.96`. |
| `--dry-run` | Show what would be done without changing anything. |

When it finishes, the installer shows the address, the administrator account (`admin`, or `admin@example.com`) and a generated password. The password is also kept in `~/.nocosupport/.env`; change it after you sign in. The installer also generates the database password and the encryption keys, so nothing else needs setting before going live. Password recovery in the customer portal, notification emails and similar features also need a mail service that can send, configured under `mail.providers` in `config/config.yml`.

## Reach it from other computers

By default only the server itself can open NocoSupport. For your team and your customers to reach it, put a reverse proxy such as Nginx in front of the port and give your domain in `--origin`; see [Configure reverse proxy and HTTPS](../../manual/operations/deployment/reverse-proxy.md). Without a proxy, use `--host 0.0.0.0 --origin http://<server address>:<port>`.

## Files and data

Everything is in `~/.nocosupport`:

- `compose.yml`: the two containers, rewritten each time the installer runs.
- `.env`: the installer's settings and the generated passwords. To change a setting, run the installer again with its option.
- `config/config.yml`: NocoSupport's configuration, including the encryption keys. It is written once and then yours to change; after a change, run `docker compose -f ~/.nocosupport/compose.yml restart nocosupport`.
- `data/`: the database and the uploaded files.
- `backups/`: copies of `data/` taken before a new version starts, the latest three.

Keep `.env` and `config/config.yml` together with `data/`: the database password and the encryption keys are in them. If the encryption keys are lost, the model keys, mailbox passwords and platform credentials stored in NocoSupport must be entered again.

## Common commands

```bash
docker compose -f ~/.nocosupport/compose.yml logs -f nocosupport   # follow the logs
docker compose -f ~/.nocosupport/compose.yml down                  # stop
docker compose -f ~/.nocosupport/compose.yml up -d                 # start again
```

## Upgrade

Run the same install command again:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

It pulls the latest version, backs up `~/.nocosupport/data/` to `~/.nocosupport/backups/`, and starts the new version, which updates the database as it starts. Your settings, configuration and data stay, and so do the options given the first time.

To move to a particular version instead, add `--version`, such as `| sh -s -- --version 1.0.0-beta.96`. The installation then stays on that version until you run the installer with another `--version`; `--version latest` follows the latest versions again.

If you have changed NocoSupport's code, upgrade as described in [Upgrading](upgrading.md) instead.

## Remove

Run the install command with `--uninstall`. It removes the containers and keeps `~/.nocosupport`; add `--purge` to delete the data and the settings too.
