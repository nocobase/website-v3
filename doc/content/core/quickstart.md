---
title: Quickstart
metaDescription: "Create and start a NocoBase Core application with a Coding Agent or the CLI, and begin local development in minutes."
deprecated: true
---

Create a NocoBase Core application and run it locally with a Coding Agent or the CLI.

## Prepare the environment

- Node.js 24 or later, and pnpm 11 (see [Prepare the development environment](../manual/start/create-and-start.md)).
- To let a Coding Agent create and develop the app, at least one local Coding Agent installed and signed in, such as Claude Code, Codex, or Cursor.

> [!WARNING] Windows users must use WSL
> NocoBase 3 does not support installing or developing directly in Windows PowerShell or cmd. First install and open WSL (Ubuntu) by following [Prepare the development environment](../manual/start/create-and-start.md). **Every step below—installing Node.js and pnpm, installing the Skill, running commands, and opening your Coding Agent (for Cursor, connect to WSL first)—must be done inside WSL.** Do not mix native Windows and WSL environments.

The examples below use SQLite, which requires no separate database server. To use PostgreSQL, MySQL, SQL Server, Oracle, or a commercial database, see [Create an app with a different database](developing-apps/database-configuration.md). To install commercial plugins or database drivers, [configure the commercial package registry](developing-apps/overview.md#configure-the-commercial-package-registry) first.

## Create and start an application

Choose either option below to create and start the app, then continue to [Sign in and start developing](#sign-in-and-start-developing).

### Create with a Coding Agent (recommended)

1. **Install the app-creation Skill** (first time only)

   Run the command below in your terminal and select your Coding Agent when prompted (on Windows, run this in your WSL terminal):

   ```bash
   npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
   ```

   If your Coding Agent is already open, **restart** it after installation so the new Skill takes effect.

2. **Open your Coding Agent and send the prompt**

   Open your Coding Agent in the folder where you keep projects, and send:

   ```prompt
   Create a NocoBase 3 app in the my-app directory using SQLite.
   When it is running, tell me the URL and login account.
   ```

   The Coding Agent checks your environment, creates `my-app`, generates the configuration, and starts the app, then returns the URL and default login credentials.

### Create manually with the CLI

1. **Create the app and install dependencies**

   In the folder where you keep projects, run the command below (on Windows, run this in your WSL terminal) to create `my-app` and install dependencies:

   ```bash
   PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
   ```

   NocoBase 3 is currently in beta. `PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` applies to this command only and lets pnpm install newly published versions.

2. **Initialize configuration and start**

   ```bash
   cd my-app
   pnpm nocobase config init --dialect sqlite
   pnpm nocobase config check
   pnpm dev
   ```

   - `config init`: generates local `config.yml` (not committed to Git) and application keys.
   - `config check`: validates the configuration the same way startup does and prints fixes if anything is wrong.
   - `pnpm dev`: starts the development server and prints the `Local:` URL. Keep this terminal running; closing it stops the app.

## Sign in and start developing

1. **Sign in to the new app**

   Open the application URL in your browser (for example `http://127.0.0.1:13000/main/`, keeping the trailing `/main/` path) and sign in as the default administrator: username `nocobase`, password `admin123`. After signing in, the home page displays built-in capabilities and example prompts.

2. **Develop business features with a Coding Agent**

   Open your Coding Agent in the new `my-app` directory and start a new session so it loads the project's `AGENTS.md` and development Skills (if you started the app manually, keep the `pnpm dev` terminal running and open a separate terminal for your Coding Agent). Then describe your business requirement in plain language, for example:

   ```prompt
   Add a customer management page to this app where users can create, edit, search customers, and filter them by status.
   ```

   The Coding Agent proposes a design for you to confirm, then builds the pages, APIs, data models, permissions, and tests following the project structure and returns a verification report.

## Next steps

- Walk through a full first feature, multi-role permission checks, and iteration: [Build your first app with Core](../getting-started/develop-your-first-app.md)
- Learn how an app is organized and how to develop code directly: [Application development overview](developing-apps/overview.md) and [Project structure](developing-apps/project-structure.md)
- Explore 30+ ready-made building blocks: [Built-in capabilities & plugins](using-plugins/overview.md)
- Prepare for release and self-hosting: [Choose a deployment method](deployment/choose-a-deployment-method.md)
