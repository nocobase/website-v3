---
title: Get started
description: "Get started with NocoITAM: try the online demo, learn it with demo data on your own computer, or deploy it to a server for real use."
---

There are three ways to start with NocoITAM:

- **Try the online demo**: open the [online demo](https://solutions.nocobase.com/itam/). It signs you in to a demo account, with nothing to install. The data is fictional and cannot be changed.
- **Learn it with demo data**: run NocoITAM with demo data on your own computer. You can do anything you like in it, and the Agents really run.
- **Use it for real**: deploy it to a server, enter your company's assets, and use it with your IT team.

NocoITAM is an open-source NocoBase 3 application. Its code is on [GitHub](https://github.com/nocobase/NocoITAM).

## Learn it with demo data

### Get the code and start it

You need Node.js 24 or later and pnpm 11 (run `corepack enable`). Data is stored in an SQLite file by default; PostgreSQL and MySQL are also supported. Use either of these ways:

**Hand it to a coding agent**

This is the easiest way. Open Claude Code, Codex, Cursor or another coding agent in the folder where NocoITAM will live, and tell it:

```text
Install NocoITAM from https://github.com/nocobase/NocoITAM, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

It clones the code, installs the dependencies, generates the configuration, and starts NocoITAM with demo data.

**Install it by hand**

Run these commands in a terminal, one after another:

```bash
git clone https://github.com/nocobase/NocoITAM.git
cd NocoITAM
pnpm install
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set i18n.defaultLocale=en-US
APP_SAMPLE_DATA=true pnpm dev
```

`i18n.defaultLocale=en-US` sets the system's default language to English: the starting categories, locations, departments, business guidance and demo data are written in English, with US dollars as the currency and US Eastern time as the time zone. It only takes effect when the database is created on the first start, so set it before you run `pnpm dev` for the first time. `APP_SAMPLE_DATA=true` adds the demo data on the first start.

### Sign in

When it has started, the coding agent tells you the address. If you installed by hand, the address is on the terminal line that starts with `Local:`, usually `http://127.0.0.1:13000/main/`. Open the address in a browser and sign in with the username `nocobase` and the password `admin123`.

The demo data is a fictional company of about forty people, with devices, stock, entitlements, purchase orders at every stage, repairs, audits and disposals, one leaver and two joiners, and demo Intune and Jamf platforms, so you can try the MDM features without connecting a real platform. It also includes demo accounts for the IT team: sign in as one of them to see the system as each role sees it; see [Demo data](demo-data.md). The demo data cannot be removed, so do not enter real data in this system.

### Set up AI models

Asset Steward and the background Agents need a model service; nothing else does. A new installation has none, so first add a model service with its key in **System settings › AI › Model services**, such as DeepSeek, OpenAI, Claude, Gemini or Qwen.

Asset Steward, the background Agents and the AI helpers across the app use the system's default chat model, until you choose another model for one of them on its page in **Agent team › Agents**. Web search needs a model that can search, such as DeepSeek, OpenAI, Claude, Gemini or Qwen on the provider's official address; see [Models, skills and instructions](agents.md#models-skills-and-instructions).

## Use it for real

### Deploy to a server

A system for real use runs on a server with a new database and no demo data (do not set `APP_SAMPLE_DATA`). What you configured locally does not move with the deployment, so do all the configuration below in the system on the server.

Deploy NocoITAM as you would any other NocoBase application; see [Choose a deployment method](../../core/deployment/choose-a-deployment-method.md). The recommended way is [Deploy with PM2 (app-installer)](../../core/tutorials/deploy-with-app-installer.md); behind Nginx or another proxy, see [Configure a reverse proxy](../../core/deployment/reverse-proxy.md). To run on PostgreSQL or MySQL, set it up before you build; see [Use PostgreSQL or MySQL](#use-postgresql-or-mysql). You can also hand this to a coding agent. Before the first start, set these in the application's `config.yml` or through the matching environment variables:

- **Default language** (`i18n.defaultLocale`, or `APP_DEFAULT_LOCALE`): the language the starting data is written in. It is English unless you set it; set `zh-CN` to have the starting data written in Simplified Chinese.
- **Initial administrator** (`users.initialAdmin`, or `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`): the account you sign in with the first time. Replace the example password.
- **Encryption keys** (`secrets.keys`, or `SECRETS_KEYS`): NocoITAM uses them to encrypt the model keys and MDM credentials it stores. Set them before going live, back them up safely, and keep them unchanged when you upgrade. If they are lost, those credentials have to be entered again.
- **Public address** (`app.publicOrigin`, or `APP_PUBLIC_ORIGIN`): the address the system is reached at, without a path. Without it, saving from the browser is refused.

### Use PostgreSQL or MySQL

NocoITAM stores its data in SQLite by default and also runs on PostgreSQL and MySQL (MariaDB uses the MySQL driver). Choose the database before the first start: changing it later does not move the data, and the new database starts empty.

1. Create an empty database and an account that can create tables in it. For MySQL, use the `utf8mb4` character set.
2. In the NocoITAM folder, generate the configuration for that database:

   ```bash
   pnpm nocobase config init --dialect postgres   # or mysql
   ```

   NocoITAM installs the PostgreSQL and MySQL drivers for development and tests only, so a build carries SQLite alone; this command also moves the selected driver into the dependencies a build carries. If `config.yml` already exists, `--force` replaces it, together with its encryption keys, so do this before you store any keys.
3. Fill in the connection in `config.yml` as in [Create an app with a different database](../../core/developing-apps/database-configuration.md#postgresql), then check it with `pnpm nocobase config check`. On a server, the environment variables `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` and `DB_PASSWORD` override `config.yml`.
4. Start NocoITAM, or build and deploy it. The first start creates the tables.

### Sign in and set up AI models

Sign in as the initial administrator, then add a model service as in [Set up AI models](#set-up-ai-models).

### Describe your business

1. In **System settings › Asset management settings › General**, set the currency, the time zone and the AI working language, and adjust the numbering rules and reminder thresholds if you need to. In **Flows** in the same settings, set who may approve purchase orders and disposals; by default it is the IT Asset Manager. See [Business settings](settings.md).
2. In **Agent team › Agents**, click **Business guidance** and write down your company's rules: its size and offices, the standard kit for each role, replacement cycles, budgets, and what needs approval. Asset Steward and every Agent work by it; see [Business guidance](agents.md#business-guidance).
3. In **Reference data**, complete the categories, models, vendors, locations and departments, and set the onboarding kits for departments and positions; see [Reference data](master-data.md) and [People, joiners and leavers](people.md#onboarding-kits-and-preparing-joiners).

### Add members

NocoITAM has no self-registration. In **System settings › Users**, create accounts or send invitations for the IT team, and give them the **IT Asset Manager** or **IT Support** role; see [Roles and permissions](roles-and-permissions.md). Employees do not need accounts; they are recorded as people in **Reference data › People**.

### Connect device management platforms

If you manage computers and phones with Microsoft Intune or Jamf Pro, connect them in **System settings › Asset management settings › MDM**. Once connected, the system syncs the device list every night and matches it with the register by serial number, and devices that disagree appear in **MDM review**; see [Connect Intune and Jamf](device-sync.md).

### Import data

To bring in your existing register, [import CSV files](import-and-export.md) in each list. Related records are entered by name, so import the reference data first, such as locations, departments, people and models, and then devices, stock and entitlements.

People whose hire date is more than 30 days before they are entered are recorded as existing employees and do not go through onboarding. Once your assets are in, risks such as expiry dates, over-allocation and low stock appear in **Needs attention** on the [To-dos](workbench-and-reports.md) page.
