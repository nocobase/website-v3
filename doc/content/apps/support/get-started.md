---
title: "Get started"
description: "Get started with NocoSupport: try the online demo, learn it with demo data on your own computer, or deploy it to a server for real use."
---

There are three ways to start with NocoSupport:

- **Try the online demo**: open the [online demo](https://solutions.nocobase.com/support/). It signs you in to a demo account, with nothing to install. The data is fictional and cannot be changed.
- **Learn it with demo data**: run NocoSupport with demo data on your own computer. You can do anything you like in it, and the Agent really runs.
- **Use it for real**: deploy it to a server, connect your mailboxes and chat channels, and use it with your support team.

NocoSupport is an open-source NocoBase 3 application. Its code is on [GitHub](https://github.com/nocobase/NocoSupport).

## Learn it with demo data

### Get the code and start it

You need Node.js 24 or later and pnpm 11 (run `corepack enable`). Data is stored in an SQLite file by default; PostgreSQL and MySQL are also supported. Use either of these ways:

**Hand it to a coding agent**

This is the easiest way. Open Claude Code, Codex, Cursor or another coding agent in the folder where NocoSupport will live, and tell it:

```text
Install NocoSupport from https://github.com/nocobase/NocoSupport, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

It clones the code, installs the dependencies, generates the configuration, and starts NocoSupport with demo data.

**Install it by hand**

Run these commands in a terminal, one after another:

```bash
git clone https://github.com/nocobase/NocoSupport.git
cd NocoSupport
pnpm install
pnpm nocobase config init --dialect sqlite
APP_SAMPLE_DATA=true pnpm dev
```

The default language is English, and the demo data is written in English. For Simplified Chinese, run `pnpm nocobase config set i18n.defaultLocale=zh-CN` before you first run `pnpm dev`: the setting takes effect only on the first start, when the database is created, and the demo data is then written in Simplified Chinese. `APP_SAMPLE_DATA=true` adds the demo data on the first start.

### Sign in

When it has started, the coding agent tells you the address. If you installed by hand, the address is on the terminal line that starts with `Local:`, usually `http://127.0.0.1:13000/main/`. Open the address in a browser and sign in with the username `nocobase` and the password `admin123`.

The demo data is the support team of a fictional software vendor: 15 customer companies with their contacts and services, nearly a hundred tickets from every channel, tasks, approvals and knowledge base articles, and demo connections to each chat platform, so you can try those channels without connecting a real platform. It also includes demo accounts for the support team and portal accounts for customers. Sign in as one of them to see what each role sees; see [Demo data](demo-data.md). The demo data cannot be removed, so do not enter real data in this system.

### Set up AI models

The Agent needs a model service. Nothing else does.

1. In **System settings › AI › Models**, add a model service and enter its key, for example DeepSeek, OpenAI, Claude, Gemini or Qwen.
2. Open **Agent** in the sidebar, choose a model and save.

The Agent is on by default and starts working as soon as you choose a model. Ticket content is sent to the provider of the chosen model. For what each capability does, see [The Agent page](agents.md).

## Use it for real

### Deploy to a server

A system for real use runs on a server with a new database and no demo data (do not set `APP_SAMPLE_DATA`). What you configured locally does not move with the deployment, so do all the configuration below in the system on the server.

Deploy NocoSupport as you would any other NocoBase application; see [Choose a deployment method](../../core/deployment/choose-a-deployment-method.md). The recommended way is [Deploy with PM2 (app-installer)](../../core/tutorials/deploy-with-app-installer.md); behind Nginx or another proxy, see [Configure a reverse proxy](../../core/deployment/reverse-proxy.md). To run on PostgreSQL or MySQL, set it up before you build; see [Use PostgreSQL or MySQL](#use-postgresql-or-mysql). You can also hand this to a coding agent. Before the first start, set these in the application's `config.yml` or through the matching environment variables:

- **Default language** (`i18n.defaultLocale`, or `APP_DEFAULT_LOCALE`): the language new members see first. It is English unless you set it, for example to `zh-CN` for Simplified Chinese.
- **Initial administrator** (`users.initialAdmin`, or `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`): the account you sign in with the first time. Replace the example password.
- **Encryption keys** (`secrets.keys`, or `SECRETS_KEYS`): NocoSupport uses them to encrypt the model keys, mailbox passwords and platform connection credentials it stores. Set them before going live, back them up safely, and keep them unchanged when you upgrade. If they are lost, these credentials must be entered again.
- **Public address** (`app.publicOrigin`, or `APP_PUBLIC_ORIGIN`): the system's address as others reach it, without a path. Without it, saving in the browser is refused; links to help center articles in replies and the callback addresses of each platform also depend on it.

Password recovery in the customer portal, notification emails and similar features need a mail service that can send, configured under `mail.providers` in `config.yml`.

### Use PostgreSQL or MySQL

NocoSupport stores its data in SQLite by default and also runs on PostgreSQL and MySQL (MariaDB uses the MySQL driver). Choose the database before the first start: changing it later does not move the data, and the new database starts empty.

1. Create an empty database and an account that can create tables in it. For MySQL, use the `utf8mb4` character set.
2. In the NocoSupport folder, generate the configuration for that database:

   ```bash
   pnpm nocobase config init --dialect postgres   # or mysql
   ```

   If `config.yml` already exists, `--force` replaces it, together with its encryption keys, so do this before you store any keys.
3. Fill in the connection in `config.yml` as in [Create an app with a different database](../../core/developing-apps/database-configuration.md#postgresql), then check it with `pnpm nocobase config check`. On a server, the environment variables `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` and `DB_PASSWORD` override `config.yml`.
4. Start NocoSupport, or build and deploy it. The first start creates the tables.

### Sign in and set up AI models

Sign in as the initial administrator, then add a model service as in [Set up AI models](#set-up-ai-models) and choose a model on the Agent page.

### Set up services and rules

1. In **System settings › Business configuration › Service catalog**, set the working hours and the targets for each priority to match the services you sell, and choose a default service; see [Services and SLA](services-and-sla.md).
2. Create the tags you use often in **Tags**, and set who new tickets go to in **Assignment rules**; see [Business configuration](settings.md).
3. In **System settings › Workflows & automation › Workflow management**, adjust the reopening period, the reminder and automatic closing for tickets waiting on the customer, and the approvers as needed; see [Workflows](workflows.md).
4. In **Agent** in the sidebar, write the **Background**: your company, products and editions, service policies and so on. The Agent refers to it when it works for your team; see [The Agent page](agents.md#basics).

### Add members

NocoSupport has no self-registration. In **System settings › Users**, create accounts for your support team or send invitations, and give each person the **Agent** or **Supervisor** role; see [Roles and permissions](roles-and-permissions.md).

### Enter your customers

Create companies and contacts in **Customers** in the sidebar, and record the services each company bought and their terms on the company's **Services** tab; see [Companies and contacts](customers.md). To let customers submit and follow tickets online, turn on **Portal sign-in** for the contact; see [Customer portal](customer-portal.md).

### Connect channels

In **System settings › Business configuration › Connections**, connect your support mailbox, the web form, each chat platform and the API; see [Channels and group binding](channels.md). A group or chat on a chat platform must be bound to a company before its messages become that company's tickets.

### Prepare the knowledge base

Write help articles in **Knowledge** in the sidebar, or read in the product documentation you already have under **External documents**; see [Knowledge base](knowledge.md). Both reply drafts and automatic replies depend on this content.
