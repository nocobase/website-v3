---
title: Get started
description: Install NocoReach, create a project, set up AI models and data sources, connect a local agent, and complete your first task.
---

To look around without installing anything, open the [online demo](https://solutions.nocobase.com/reach/). It signs you in to a demo account, and the data is fictional. To run NocoReach yourself, install it as below. NocoReach is an open-source NocoBase 3 application, and its code is on [GitHub](https://github.com/nocobase/NocoReach).

## Install

### Install with Docker

This is the recommended way, for a trial and for real use alike. On a computer or server with Docker (Linux, macOS, or Windows in WSL), one command runs NocoReach together with PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh
```

To try it out first, use this command instead to include the [demo data](demo-data.md). The first start takes a few minutes while the demo data is generated. The demo data cannot be removed, so do not use a system that has it for real work.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh -s -- --sample-data
```

For the other options, access from other computers, upgrading and removal, see [Deploy with Docker](docker.md).

### Run from the source code

Run NocoReach from its source code when you want to change the code. You need Node.js 24 or later and pnpm 11 (run `corepack enable`). By default the data is kept in a SQLite file.

**Hand it to a coding agent**: open Claude Code, Codex, Cursor or another coding agent in the folder that will hold NocoReach, and tell it:

```text
Install NocoReach from https://github.com/nocobase/NocoReach, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

**Install by hand**: run these commands in a terminal, one after another:

```bash
git clone https://github.com/nocobase/NocoReach.git
cd NocoReach
pnpm install
pnpm nocobase config init --dialect sqlite
APP_DEFAULT_LOCALE=en-US APP_SAMPLE_DATA=true pnpm dev
```

`APP_DEFAULT_LOCALE=en-US` sets the default language to English, and `APP_SAMPLE_DATA=true` adds the demo data on the first start; leave it out to start on a new database without demo data.

To deploy to a server from the source code, or to use PostgreSQL or MySQL, see [Deploy from the source code](deploy-from-source.md).

## Sign in

- **Docker**: open the address the installer shows at the end, usually `http://127.0.0.1:13000/`, and sign in with the account and password it shows: `admin`, and a generated password.
- **Source code**: the address is on the terminal line that starts with `Local:`, usually `http://127.0.0.1:13000/main/`. The username and password are under `users.initialAdmin` in `config.yml`; the default username is `nocobase`.

If port 13000 is taken, another port is used automatically.

## Create a project

A project stands for one website or product, with its own data sources, daily analysis, opportunities and tasks.

1. Click the project name at the top of the page and choose **Add project**.
2. Enter the **Project name** and **Website URL**, and choose the **AI content language**. The daily analysis, opportunities, task documents and project memory are all written in it.
3. Click **Create and connect data**.

![The dialog for adding a project, with its name, website URL and AI content language](https://static-docs.nocobase.com/v3/apps/reach/en/new-project.webp)

## Set up AI models

The daily analysis, editing and suggestions, and the chat panel use cloud models, which you pay the model provider for by usage.

1. Open **AI team › Agent** and click **Connect a model service**.
2. Choose a provider, paste the API key, and save once the test passes.

All three then work right away. To give one of them a different model, click **Settings** next to it; see [Managing agents](agents.md#model-services).

## Connect your first data source

Open **Settings › Data sources**. There are three ways to start:

- **Find data sources on your website**: enter your website address and click **Discover data**. NocoReach reads the home page and its links, lists the docs site, GitHub repository and community forum it finds, and connects them once you confirm.
- **Use an agent on your computer**: click **Copy instructions for your agent** and paste them to Claude Code or Codex on your computer. It lists a connection plan and connects everything once you confirm. You still enter authorizations and tokens yourself in the browser.
- **One at a time**: choose a data source on the page and click **Connect**.

Start with **Website content** and [Google](google.md). The first only needs an address; the second provides traffic and search data, the basis of most of the analysis. For the others, see [Data sources overview](connections.md).

Once the data has synced, click **Update analysis** in **Insights** for your first analysis. After that it runs every day at 09:00.

## Connect a local agent

Tasks such as writing an article or changing the website are carried out by Claude Code or Codex on your computer or server, with the account signed in there.

1. On a computer that stays on and online, install Claude Code or Codex and sign in.
2. Open **AI team › Agent**, click **Add runtime**, and run the command it shows on that computer.
3. Once the runtime is online, enable the local agent and make it the project's default.

For agents to change your website, also connect the **Website source (Git repository)** in **Data sources**; to publish articles to a CMS, connect the **Blog CMS**. See [Publishing targets](publishing-targets.md).

## Complete your first task

1. Open **Opportunities**, choose one, and read its growth potential and evidence.
2. Click **Hand off to agent**. NocoReach creates the task and opens its page, with the brief and evidence already written.
3. Check the brief, the playbook and the pages to change, then click **Start**.
4. When the agent finishes, the task moves to **Needs you** and you are notified. Check the result, then edit it directly, request changes, or approve it.
5. Once approved, the changes are merged and go live, or the article is saved as a draft in your CMS. NocoReach compares the data from before and after on days 7 and 28; see [Results](results.md).
