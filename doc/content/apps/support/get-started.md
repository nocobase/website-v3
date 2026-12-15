---
title: "Get started"
description: "Get started with NocoSupport: try the online demo, install it with Docker or from the source code, then set it up for your support team."
---

To look around without installing anything, open the [online demo](https://solutions.nocobase.com/support/). It signs you in to a demo account; the data is fictional and cannot be changed. To run NocoSupport yourself, install it as below. NocoSupport is an open-source NocoBase 3 application, and its code is on [GitHub](https://github.com/nocobase/NocoSupport).

## Install

### Install with Docker

This is the recommended way, both to try NocoSupport and to use it for real. On a computer or server with Docker installed (Linux, macOS, or Windows in WSL), one command runs NocoSupport with PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

To try it out, add the demo data instead: the support team of a fictional software vendor with its customers, tickets from every channel, tasks, approvals and knowledge base articles; see [Demo data](demo-data.md). The demo data cannot be removed, so do not use that installation for real work.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh -s -- --sample-data
```

The default language is English, and so is the demo data. Add `--lang zh-CN` for Simplified Chinese. For the other options, reaching it from other computers, upgrading and removing it, see [Deploy with Docker](docker.md).

### Run from the source code

Run NocoSupport from its source code when you want to change the code. You need Node.js 24 or later and pnpm 11 (run `corepack enable`); data is stored in an SQLite file by default.

**Hand it to a coding agent**: open Claude Code, Codex, Cursor or another coding agent in the folder where NocoSupport will live, and tell it:

```text
Install NocoSupport from https://github.com/nocobase/NocoSupport, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

It clones the code, installs the dependencies, generates the configuration, and starts NocoSupport with demo data.

**Install it by hand**: run these commands in a terminal, one after another:

```bash
git clone https://github.com/nocobase/NocoSupport.git
cd NocoSupport
pnpm install
pnpm nocobase config init --dialect sqlite
APP_SAMPLE_DATA=true pnpm dev
```

`APP_SAMPLE_DATA=true` adds the demo data on the first start; leave it out to start on a new database without demo data. The default language is English, and the demo data is written in English. For Simplified Chinese, run `pnpm nocobase config set i18n.defaultLocale=zh-CN` before you first run `pnpm dev`: the setting takes effect only on the first start, and the demo data is then written in Simplified Chinese.

To deploy it to a server from the source code, or to run it on PostgreSQL or MySQL, see [Deploy from the source code](deploy-from-source.md).

## Sign in

- **Docker**: open the address the installer shows at the end, normally `http://127.0.0.1:13000/`, and sign in with the account and password it shows: `admin` and a generated password.
- **Source code**: the coding agent tells you the address; if you installed by hand, it is on the terminal line that starts with `Local:`, normally `http://127.0.0.1:13000/main/`. Sign in with the username `nocobase` and the password `admin123`.

If port 13000 is taken, another port is used. With the demo data, you can also sign in as a member of the demo support team, or open the customer portal as a customer; see [Demo data](demo-data.md).

## Set up AI models

The Agent needs a model service. Nothing else does.

1. In **System settings › AI › Models**, add a model service and enter its key, for example DeepSeek, OpenAI, Claude, Gemini or Qwen.
2. Open **Agent** in the sidebar, choose a model and save.

The Agent is on by default and starts working as soon as you choose a model. Ticket content is sent to the provider of the chosen model. For what each capability does, see [The Agent page](agents.md).

## Before using it for real

A system for real use runs on a server with a new database and no demo data. What you configured on your own computer does not move with it, so do the following in the system on the server, after [setting up AI models](#set-up-ai-models) there.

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
