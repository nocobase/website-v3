---
title: Get started
description: "Get started with NocoCRM: try the online demo, install it with Docker or from the source code, then set it up for your team."
---

To look around without installing anything, open the [online demo](https://solutions.nocobase.com/crm/). It signs you in to a demo account; the data is fictional and cannot be changed. To run NocoCRM yourself, install it as below. NocoCRM is an open-source NocoBase 3 application, and its code is on [GitHub](https://github.com/nocobase/NocoCRM).

## Install

### Install with Docker

This is the recommended way, both to try NocoCRM and to use it for real. On a computer or server with Docker installed (Linux, macOS, or Windows in WSL), one command runs NocoCRM with PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoCRM/main/scripts/get-nococrm/install.sh | sh
```

To try it out, add the demo data instead: a fictional sales team with its customers, opportunities, tasks and approvals; see [Demo data](demo-data.md). The demo data cannot be removed, so do not use that installation for real work.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoCRM/main/scripts/get-nococrm/install.sh | sh -s -- --sample-data
```

For the other options, reaching it from other computers, upgrading and removing it, see [Deploy with Docker](docker.md).

### Run from the source code

Run NocoCRM from its source code when you want to change the code. You need Node.js 24 or later and pnpm 11 (run `corepack enable`); data is stored in an SQLite file by default.

**Hand it to a coding agent**: open Claude Code, Codex, Cursor or another coding agent in the folder where NocoCRM will live, and tell it:

```text
Install NocoCRM from https://github.com/nocobase/NocoCRM, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

It clones the code, installs the dependencies, generates the configuration, and starts NocoCRM with demo data.

**Install it by hand**: run these commands in a terminal, one after another:

```bash
git clone https://github.com/nocobase/NocoCRM.git
cd NocoCRM
pnpm install
pnpm nocobase config init --dialect sqlite
APP_DEFAULT_LOCALE=en-US APP_SAMPLE_DATA=true pnpm dev
```

`APP_DEFAULT_LOCALE=en-US` sets the default language to English, and `APP_SAMPLE_DATA=true` adds the demo data on the first start; leave it out to start on a new database without demo data.

To deploy it to a server from the source code, or to run it on PostgreSQL or MySQL, see [Deploy from the source code](deploy-from-source.md).

## Sign in

- **Docker**: open the address the installer shows at the end, normally `http://127.0.0.1:13000/`, and sign in with the account and password it shows: `admin` and a generated password.
- **Source code**: the coding agent tells you the address; if you installed by hand, it is on the terminal line that starts with `Local:`, normally `http://127.0.0.1:13000/main/`. Sign in with the username `nocobase` and the password `admin123`.

If port 13000 is taken, another port is used. With the demo data, you can also sign in as one of the four demo salespeople; see [Demo data](demo-data.md).

## Set up AI models

NocoCRM's AI features need a model service. A new installation has none, so first add one in **System settings › AI › Model services**.

![The Model services page with a DeepSeek service](https://static-docs.nocobase.com/v3/apps/crm/models.webp)

Then open **AI › Agents**:

- In the **Sales Expert**'s **Settings**, choose the **Available models**. At least one is needed, or no one can start a conversation.
- A background Agent with no model chosen uses the first model in the model services. To use another, choose it in **Settings** on that Agent's page.

## Before using it for real

A system for real use runs on a server with a new database and no demo data. What you configured on your own computer does not move with it, so do the following in the system on the server.

### Describe your business

1. In **System settings › Business settings**, set the currency, the business time zone and the AI working language, and adjust the days behind reminders and stalled records if you need to; see [Business settings](settings.md).
2. In **System settings › AI › Business guidance**, describe your company: what you sell, which editions and prices you have, and who your target customers are. The Agents never quote a customer a price that is not written here; see [Business guidance](agents.md#business-guidance).
3. To record customer details NocoCRM has no field for, add [custom fields](custom-fields.md).

### Add members

In **System settings › Users**, create or invite members and give them the **Salesperson** or **Sales manager** role. Sales managers decide the approvals, so you need at least one; see [Roles and permissions](roles-and-permissions.md#add-members-and-assign-roles).

### Connect mailboxes

Each member connects their own mailbox in **Communication › Mailboxes**. Once connected, the emails exchanged with customers appear on the records they concern, and the Agents read them when they follow up; see [Mail](mail.md).

### Import data

To bring in your existing customers, [import CSV files](import-and-export.md) of leads, companies, contacts and opportunities.

Once members start creating leads and recording their work, suggestions from [Lead follow-up](lead-follow-up.md) and [Opportunity follow-up](opportunity-follow-up.md) begin to appear in [To decide](inbox.md).
