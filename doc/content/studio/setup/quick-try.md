---
title: Quick local trial
metaDescription: Start a local NocoBase Studio Community Edition environment on your computer in minutes using a coding agent or a single command, then run your first task.
---

Spin up a local NocoBase Studio Community Edition trial on your own machine in a few minutes—no server or domain required. For a production setup on dedicated servers, see [Production deployment](install.md).

## Install and start

Before you begin, make sure Docker (with Compose v2) is running on your machine, **Node.js 24+**, **Git**, and **curl** are installed, and at least one coding agent (Claude Code, Codex, OpenCode, or Pi) is signed in. On Windows, run the setup inside WSL.

### Install with a coding agent (recommended)

Open your local coding agent and send this prompt to check prerequisites, run the installer, and verify that Studio starts cleanly:

```prompt
Read https://docs.nocobase.com/studio/setup/quick-try/, check Docker, Node.js 24, Git, and signed-in coding agents on my machine, run the one-command installer, confirm Studio starts cleanly, and return the sign-in URL, administrator email, and initial password.
```

### Install from the terminal

Or run the one-command installer directly in your terminal:

```bash
curl -fsSL https://get.nocobase.com/studio | sh
```

<span id="install-options"></span>

Common installer options:

| Option | Effect |
| --- | --- |
| `--lang <locale>` | Sets the installer and Studio default language: `en-US` (default), `zh-CN`, `zh-TW`, `ja-JP`, `ko-KR`, `es-ES`, `fr-FR`, `de-DE`, `pt-BR`, `ru-RU`, `id-ID`, or `vi-VN` |
| `--mirror <registry>` | Pulls container images from a mirror registry instead of Docker Hub (for example `registry.cn-shanghai.aliyuncs.com`) |
| `--npm-registry <url>` | Sets the npm registry used to initialize the first project (for example `https://registry.npmmirror.com/`) |
| `--dry-run` | Previews actions without modifying your system |
| `--uninstall` | Removes containers, the runner, and `nb-studio` while keeping data in `~/.nocobase-studio/` |
| `--purge` | Used with `--uninstall` to delete `~/.nocobase-studio/` completely |

## Sign in and try your first task

On the first run, the installer generates a random administrator password. Save the URL, administrator email, and initial password printed in your terminal (or returned by your coding agent).

1. Open the printed URL in your browser (default `http://localhost:13000/main/`—**keep the trailing `/main/`**).
2. Sign in with the administrator email and initial password.

![Sign in to Studio with the initial administrator account](https://static-docs.nocobase.com/studio-en-login-20261111-normal-2x.webp)

3. Once signed in, Studio opens the initial session showing the Agent's plan for **My first project** and a suggested task card with a **Start** button. Your local trial is ready.
4. Click **Start** to watch the Lead Agent coordinate implementation, automated checks, an independent review, and delivery for acceptance.

> [!TIP] Change the initial password after signing in
> Click your avatar in the top-right corner and go to **Account settings › Account and security** to update your password. Changing your Studio password does not change the local Gitea password.

## What the installer sets up

The script creates a self-contained local trial under `~/.nocobase-studio/`:

- **Studio and database**: Studio Community Edition and PostgreSQL running via Docker Compose.
- **Local Git server (Gitea)**: Hosts repositories for your trial projects, initialized with the same administrator email and initial password as Studio.
- **Local runtime**: Registers your computer as a personal [runtime](../configure/runtimes.md) and installs both `nocobase-runner` and the `nb-studio` CLI. Keep concurrency at **2** or below on a laptop to avoid exhausting memory—see [Hardware and capacity planning](hardware.md).
- **Sample project and initial session**: Pre-creates **My first project** with a NocoBase application and an initial session containing a ready-to-run task.

## Configuration, upgrades, and uninstall

| File in `~/.nocobase-studio/` | Purpose | Apply changes with |
| --- | --- | --- |
| `config/config.yml` | Core Studio settings (database, mailers, file storage, and more) | `docker compose -f ~/.nocobase-studio/compose.yml restart studio` |
| `.env` | Image references, ports, default locale, initial admin, `SECRETS_KEYS`, and `POSTGRES_PASSWORD` | `docker compose -f ~/.nocobase-studio/compose.yml up -d` |

Re-running the installer preserves your edits. Matching variables in `.env` take precedence over `config.yml`. Back up `SECRETS_KEYS` carefully—without it, Studio cannot decrypt stored credentials.

<span id="upgrade-stop-uninstall"></span>

To upgrade, run the one-command installer again. It preserves your configuration and backs up `data/` to `backups/` before switching images.

```bash
# Stop and restart
docker compose -f ~/.nocobase-studio/compose.yml down
docker compose -f ~/.nocobase-studio/compose.yml up -d

# Uninstall while keeping data (add --purge to remove data too)
curl -fsSL https://get.nocobase.com/studio | sh -s -- --uninstall
```

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Installer stops with missing dependencies | Install the tools listed in the terminal output and re-run the script. |
| Runtime reports no signed-in coding tools | Sign in to your coding tool in the terminal first. For Claude Code, move any `ANTHROPIC_*` variables from your shell profile into `env` inside `~/.claude/settings.json`, then click **Recheck** under **Agent Management › Runtimes**. |
| Image pull times out | Check Docker proxy settings or network access, or pass `--mirror` to use a mirror registry. |
| Container keeps restarting | Run `docker compose -f ~/.nocobase-studio/compose.yml logs --tail=100 studio` to inspect configuration errors or port conflicts. |
| Sign-in page will not load | Confirm the URL includes `/main/` and port `13000` is not in use by another process. |

Once you have tried your first task, explore [My Sessions](../join/runner-agent.md) and [Raise a request](../use/raise-a-request.md). When you are ready to deploy to production, continue to [Production deployment](install.md).
