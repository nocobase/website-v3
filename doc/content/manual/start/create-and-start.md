---
title: Create and start an app
metaDescription: Create a NocoBase 3 application with a Coding Agent or the CLI, initialize configuration, and sign in locally.
---

## Before you begin

- Node.js 24+, pnpm 11.11+, and Git installed; if you want an Agent to create the app for you, have at least one local Coding Agent installed and signed in (see [Prepare environment and Agent](prepare-environment.md)).
- On Windows, install and open WSL (Ubuntu) first. **Run every command and Coding Agent session below inside WSL** rather than mixing native Windows and WSL environments.

The steps below start with the default Community template and SQLite, so no separate database server is required. To use PostgreSQL, MySQL, or another database, see [Create an app with a different database](../../core/developing-apps/database-configuration.md). To use the Professional or Enterprise template, [configure the commercial package registry](../../core/developing-apps/overview.md#configure-the-commercial-package-registry) first.

## Create and start

Choose either option below, then continue to [First sign-in and check](#first-sign-in-and-check).

### Use a Coding Agent (recommended)

1. **Install the app-creation Skill** (first time only)

   Run the command below in your terminal and select your Coding Agent when prompted:

   ```bash
   npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
   ```

   If your Coding Agent is already open, restart it so the new Skill takes effect.

2. **Send the prompt to create and start the app**

   Open your Coding Agent in the directory where you keep projects and send:

   ```prompt
   Create a NocoBase 3 app in the my-app directory using SQLite.
   When it is running, tell me the URL and login account.
   ```

   The Agent checks your environment, creates the project, initializes configuration, starts the app, and returns the URL and default login credentials.

### Use the CLI

1. **Create the project and install dependencies**

   In the directory where you keep projects, run:

   ```bash
   PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
   ```

   NocoBase 3 is currently in beta. `PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` applies to this command only and lets pnpm install newly published versions. Add `--template pro` or `--template enterprise` to use the Professional or Enterprise template.

2. **Initialize configuration and start**

   ```bash
   cd my-app
   pnpm nocobase config init --dialect sqlite
   pnpm nocobase config check
   pnpm dev
   ```

   - `config init`: generates local `config.yml` and application keys.
   - `config check`: validates configuration the same way startup does and prints fixes if anything is wrong.
   - `pnpm dev`: starts the development server and prints the `Local:` URL (keep this terminal running; closing it stops the app).

## First sign-in and check

Open the application URL in your browser (for example `http://127.0.0.1:13000/main/`, **keeping the trailing `/main/` path**) and sign in as the default administrator: username `nocobase`, password `admin123`.

![Default application home page after first sign-in](/assets/manual/start/home.webp)

Two reminders after signing in:

- Change the default administrator password in personal settings before sharing the app with a team or exposing it to users.
- `config.yml` holds database settings and `secrets.keys` application keys; it is ignored by Git and should be kept safe. For the full directory layout, see [Project structure](../../core/developing-apps/project-structure.md).

**Done when**: you can sign in as the default administrator and see the application home page and left navigation menu.

## Next steps

- Tour the default interface and built-in capabilities: [Understand the app interface](app-interface.md)
- Start building your first business feature in plain language: [Build apps with a local Agent](../agent/local-agent.md)
