---
title: Create and start an application
metaDescription: Install Node.js 24+, pnpm, Git, and any coding agent, then create and launch your first NocoBase app locally in minutes.
---

The steps below create a local NocoBase app using the default Community template and SQLite. To use PostgreSQL, MySQL, or another database, simply tell your coding agent; for Professional or Enterprise editions, sign in to the **NocoBase Customer Portal** first to obtain your license credentials.

## Prerequisites

You need **Node.js 24+**, **pnpm 11.11+**, **Git**, and any signed-in **coding agent**. Run all commands in a Unix-like shell.

### Windows (WSL)

NocoBase does not support developing directly in Windows PowerShell or cmd. Install WSL from an administrator PowerShell window, restart when prompted, and open **Ubuntu**. Keep all tools, commands, repositories, and coding agent sessions inside WSL:

```powershell
wsl --install
```

### Node.js, pnpm, and Git

Install Node.js 24 with [nvm](https://github.com/nvm-sh/nvm) or [fnm](https://github.com/Schniz/fnm), then install pnpm:

```bash
nvm install 24
npm install -g pnpm@11.11
```

Install Git (`git --version` on macOS, or `sudo apt install git` on Linux / WSL) and set your author identity:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

### Coding agent

Use any coding agent you already work with—Claude Code, Codex, OpenCode, Cursor, and others. NocoBase does not lock you into a specific tool or model; every agent reads the project's `AGENTS.md` and Skills automatically.

## Create and start

Choose either method below.

### With a coding agent (recommended)

Open your coding agent in an empty directory and send this prompt (optionally install the global creation skill first with `npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g`):

```prompt
Read https://docs.nocobase.com/manual/start/create-and-start/ and create a local NocoBase 3 app in this directory using the default template and SQLite. Start it and share the local URL and initial sign-in credentials.
```

The agent checks your environment, scaffolds the project, initializes configuration, starts the server, and returns the local URL and sign-in details.

### With the CLI

Run these commands in the parent directory for your project:

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app my-app
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

- `PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` applies only to this command: it lets pnpm install the newest release right away instead of waiting out its `minimumReleaseAge` period. Pass `--template pro` or `--template enterprise` for commercial templates.
- `config init` creates `config.yml` and your encryption key (excluded from Git); `config check` validates the setup; `pnpm dev` starts the dev server and prints the local URL.

## First sign-in

Open the printed URL in your browser (default `http://127.0.0.1:13000/main/`—**keep the trailing `/main/`**) and sign in with the initial administrator account:

- Username: `nocobase`
- Password: `admin123`

![Default application home screen after first sign-in](https://static-docs.nocobase.com/v3/manual/start/home-v2.webp)

> [!TIP] Before sharing or deploying
> Change the default administrator password in Personal settings before exposing the app to others, and keep `secrets.keys` in `config.yml` safe.

**Done when**: You sign in successfully and see the home page and left navigation bar.

## Next steps

- Tour the four areas of the application UI: [Application interface](app-interface.md)
- Build your first business feature with a coding agent: [Build your first business feature](first-feature.md)
