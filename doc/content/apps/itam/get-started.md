---
title: Get started
description: "Get started with NocoITAM: try the online demo, install it with Docker or from the source code, then set it up for your IT team."
---

To look around without installing anything, open the [online demo](https://solutions.nocobase.com/itam/). It signs you in to a demo account; the data is fictional and cannot be changed. To run NocoITAM yourself, install it as below. NocoITAM is an open-source NocoBase 3 application, and its code is on [GitHub](https://github.com/nocobase/NocoITAM).

## Install

### Install with Docker

This is the recommended way, both to try NocoITAM and to use it for real. On a computer or server with Docker installed (Linux, macOS, or Windows in WSL), one command runs NocoITAM with PostgreSQL:

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh
```

To try it out, add the demo data instead: a fictional company of about forty people with its devices, stock, entitlements, purchase orders, repairs, audits and disposals, and demo Intune and Jamf platforms; see [Demo data](demo-data.md). The demo data cannot be removed, so do not use that installation for real work.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh -s -- --sample-data
```

For the other options, reaching it from other computers, upgrading and removing it, see [Deploy with Docker](docker.md).

### Run from the source code

Run NocoITAM from its source code when you want to change the code. You need Node.js 24 or later and pnpm 11 (run `corepack enable`); data is stored in an SQLite file by default.

**Hand it to a coding agent**: open Claude Code, Codex, Cursor or another coding agent in the folder where NocoITAM will live, and tell it:

```text
Install NocoITAM from https://github.com/nocobase/NocoITAM, set the default language to English, start it with demo data, and follow its AGENTS.md and README.
```

It clones the code, installs the dependencies, generates the configuration, and starts NocoITAM with demo data.

**Install it by hand**: run these commands in a terminal, one after another:

```bash
git clone https://github.com/nocobase/NocoITAM.git
cd NocoITAM
pnpm install
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set i18n.defaultLocale=en-US
APP_SAMPLE_DATA=true pnpm dev
```

`i18n.defaultLocale=en-US` sets the default language to English: the starting categories, locations, departments, business guidance and demo data are written in English, with US dollars and US Eastern time. It only takes effect when the database is created on the first start. `APP_SAMPLE_DATA=true` adds the demo data on the first start; leave it out to start on a new database without demo data.

To deploy it to a server from the source code, or to run it on PostgreSQL or MySQL, see [Deploy from the source code](deploy-from-source.md).

## Sign in

- **Docker**: open the address the installer shows at the end, normally `http://127.0.0.1:13000/`, and sign in with the account and password it shows: `admin` and a generated password.
- **Source code**: the coding agent tells you the address; if you installed by hand, it is on the terminal line that starts with `Local:`, normally `http://127.0.0.1:13000/main/`. Sign in with the username `nocobase` and the password `admin123`.

If port 13000 is taken, another port is used. With the demo data, you can also sign in as one of the IT team's demo accounts to see the system as each role sees it; see [Demo data](demo-data.md).

## Set up AI models

Asset Steward and the background Agents need a model service; nothing else does. A new installation has none, so first add a model service with its key in **System settings › AI › Model services**, such as DeepSeek, OpenAI, Claude, Gemini or Qwen.

Asset Steward, the background Agents and the AI helpers across the app use the system's default chat model, until you choose another model for one of them on its page in **Agent team › Agents**. Web search needs a model that can search, such as DeepSeek, OpenAI, Claude, Gemini or Qwen on the provider's official address; see [Models, skills and instructions](agents.md#models-skills-and-instructions).

## Before using it for real

A system for real use runs on a server with a new database and no demo data. What you configured on your own computer does not move with it, so do the following in the system on the server.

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
