---
title: Get started
description: "Get started with NocoCRM: try the online demo, learn it with demo data on your own computer, or deploy it to a server for real use."
---

There are three ways to start with NocoCRM:

- **Try the online demo**: open the [online demo](https://solutions.nocobase.com/crm/). It signs you in to a demo account, with nothing to install. The data is fictional and cannot be changed.
- **Learn it with demo data**: run NocoCRM with demo data on your own computer. You can do anything you like in it, and the Agents really run.
- **Use it for real**: deploy it to a server, fill in your company's information and customer data, and use it with your team.

NocoCRM is an open-source NocoBase 3 application. Its code is on [GitHub](https://github.com/nocobase/NocoCRM).

## Learn it with demo data

### Get the code and start it

You need Node.js 24 or later and pnpm 11 (run `corepack enable`). Data is stored in an SQLite file by default; PostgreSQL and MySQL are also supported. Use either of these ways:

**Hand it to a coding agent**

This is the easiest way. Open Claude Code, Codex, Cursor or another coding agent in the folder where NocoCRM will live, and tell it:

```text
Install NocoCRM from https://github.com/nocobase/NocoCRM, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

It clones the code, installs the dependencies, generates the configuration, and starts NocoCRM with demo data.

**Install it by hand**

Run these commands in a terminal, one after another:

```bash
git clone https://github.com/nocobase/NocoCRM.git
cd NocoCRM
pnpm install
pnpm nocobase config init --dialect sqlite
APP_DEFAULT_LOCALE=en-US APP_SAMPLE_DATA=true pnpm dev
```

`APP_DEFAULT_LOCALE=en-US` sets the system's default language to English, and `APP_SAMPLE_DATA=true` adds the demo data on the first start.

### Sign in

When it has started, the coding agent tells you the address. If you installed by hand, the address is on the terminal line that starts with `Local:`. By default it is `http://127.0.0.1:13000/main/`; if port 13000 is taken, another port is used. Open the address in a browser and sign in with the username `nocobase` and the password `admin123`.

The demo data is a fictional sales team, with the currency, time zone, business guidance and the accounts of four demo salespeople already set up. Sign in as one of them to look around; see [Demo data](demo-data.md). The demo data cannot be removed, so do not enter real data in this system.

### Set up AI models

NocoCRM's AI features need a model service. A new installation has none, so first add one in **System settings › AI › Model services**.

![The Model services page with a DeepSeek service](/assets/apps/crm/models.png)

Then open **AI › Agents**, and in **Settings** on each Agent's page choose the model it uses. If you choose none, it uses the first model in the model services.

## Use it for real

### Deploy to a server

A system for real use runs on a server with a new database and no demo data (do not set `APP_SAMPLE_DATA`). What you configured locally does not move with the deployment, so do all the configuration below in the system on the server.

Deploy NocoCRM as you would any other NocoBase application; see [Choose a deployment method](../../core/deployment/choose-a-deployment-method.md). The recommended way is [Deploy with PM2 (app-installer)](../../core/tutorials/deploy-with-app-installer.md); behind Nginx or another proxy, see [Configure a reverse proxy](../../core/deployment/reverse-proxy.md). To run on PostgreSQL or MySQL, set it up before you build; see [Use PostgreSQL or MySQL](#use-postgresql-or-mysql). You can also hand this to a coding agent. Before going live, set these in the application's `config.yml` or through the matching environment variables:

- **Initial administrator** (`users.initialAdmin`, or `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`): the account you sign in with the first time. Replace the example password.
- **Encryption keys** (`secrets.keys`, or `SECRETS_KEYS`): NocoCRM uses them to encrypt the credentials it stores, such as model keys, mailbox tokens and WhatsApp tokens. Set them before going live, and keep them unchanged when you upgrade.

### Use PostgreSQL or MySQL

NocoCRM stores its data in SQLite by default and also runs on PostgreSQL and MySQL (MariaDB uses the MySQL driver). Choose the database before the first start: changing it later does not move the data, and the new database starts empty.

1. Create an empty database and an account that can create tables in it. For MySQL, use the `utf8mb4` character set.
2. In the NocoCRM folder, generate the configuration for that database:

   ```bash
   pnpm nocobase config init --dialect postgres   # or mysql
   ```

   NocoCRM installs the PostgreSQL and MySQL drivers for development and tests only, so a build carries SQLite alone; this command also moves the selected driver into the dependencies a build carries. If `config.yml` already exists, `--force` replaces it, together with its encryption keys, so do this before you store any keys.
3. Fill in the connection in `config.yml` as in [Create an app with a different database](../../core/developing-apps/database-configuration.md#postgresql), then check it with `pnpm nocobase config check`. On a server, the environment variables `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` and `DB_PASSWORD` override `config.yml`.
4. Start NocoCRM, or build and deploy it. The first start creates the tables.

### Sign in and set up AI models

Sign in as the initial administrator, then add a model service and choose a model for each Agent as in [Set up AI models](#set-up-ai-models).

### Describe your business

1. In **System settings › General**, set the currency, the business time zone and the AI working language, and adjust the reminder days if you need to; see [Settings](settings.md#general).
2. On the **AI › Agents** page, open **Business guidance** at the top right and describe your company: what you sell, which editions and prices you have, and who your target customers are. The Agents never quote a customer a price that is not written here; see [Business guidance](agents.md#business-guidance).

### Add members

In **System settings › Users**, create or invite members and give them the **Salesperson** or **Sales manager** role; see [Roles and permissions](roles-and-permissions.md#add-members-and-assign-roles).

### Connect mailboxes

Each member connects their own mailbox in **Communication › Mail**. Once connected, the emails exchanged with customers appear on the records they concern, and the Agents read them when they follow up; see [Mail](mail.md).

### Import data

To bring in your existing customers, [import CSV files](import-and-export.md) of leads, companies, contacts and opportunities.

Once members start creating leads and recording their work, suggestions from [Lead follow-up](lead-follow-up.md) and [Opportunity follow-up](opportunity-follow-up.md) begin to appear in the [Inbox](inbox.md).
