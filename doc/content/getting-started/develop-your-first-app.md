---
title: Build your first app with Core
metaDescription: "Create and start a NocoBase app, using customer management as an example to build features with a Coding Agent, check permissions, and keep iterating."
deprecated: true
---

Create and start a NocoBase application, then use a Coding Agent to build business features in plain language. The steps below use customer management as an example to walk through describing requirements, checking role-based permissions, and iterating—you can replace it with your own business scenario at any time.

## Prepare the environment

- Node.js 24 or later, and pnpm 11 (see [Prepare the development environment](../manual/start/create-and-start.md)).
- At least one local Coding Agent installed and signed in, such as Claude Code, Codex, or Cursor.

> [!WARNING] Windows users must use WSL
> NocoBase 3 does not support installing or developing directly in Windows PowerShell or cmd. First install and open WSL (Ubuntu) by following [Prepare the development environment](../manual/start/create-and-start.md). **Every step below—installing Node.js and pnpm, installing the Skill, running commands, and opening your Coding Agent (for Cursor, connect to WSL first)—must be done inside WSL.** Do not mix native Windows and WSL environments.

The steps below use SQLite, which requires no separate database server. To use another database, see [Create an app with a different database](../core/developing-apps/database-configuration.md).

## Create and start the application

Choose either option below to create and start the app, then continue to [Sign in](#sign-in).

### Option 1: Create with a Coding Agent (recommended)

1. **Install the app-creation Skill** (first time only)

   Run the command below in your terminal and select your Coding Agent when prompted (on Windows, run this in your WSL terminal):

   ```bash
   npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
   ```

   If your Coding Agent is already open, **restart** it after installation so the new Skill takes effect.

2. **Open your Coding Agent and send the prompt**

   Open your Coding Agent (such as Claude Code, Codex, or Cursor) in the folder where you keep projects, and send:

   ```prompt
   Create a NocoBase 3 app in the my-app directory using SQLite.
   When it is running, tell me the URL and login account.
   ```

   The Coding Agent checks your environment, creates `my-app`, generates the configuration, and starts the app, then returns the URL and initial login credentials.

### Option 2: Run the commands manually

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

   - `config init`: generates `config.yml` (not committed to Git) and application keys using SQLite, with no separate database setup.
   - `config check`: validates the configuration the same way startup does and prints fixes if anything is wrong.
   - `pnpm dev`: starts the development server and prints the `Local:` URL. Keep this terminal running; closing it stops the app.

## Sign in

Open the application URL in your browser (for example `http://127.0.0.1:13000/main/`) and sign in as the default administrator: username `nocobase`, password `admin123`.

- **Option 1**: use the URL returned by your Coding Agent.
- **Option 2**: use the `Local:` URL printed in your terminal.

Keep the application path at the end of the URL (such as `/main/`). After signing in, the home page lists built-in capabilities and example prompts:

![Home page of a newly created application before any business features are added.](https://static-docs.nocobase.com/v3/core/tutorials/getting-started/home.png)

## Describe your first business requirement

Open your Coding Agent in the new `my-app` directory and start a new session so it loads the project's `AGENTS.md` and development Skills. If you started the app manually in Option 2, keep the `pnpm dev` terminal running and open a separate terminal in `my-app` to launch your Coding Agent.

Describe your own business requirement in plain language (for example, asset tracking, order approvals, ticketing, or customer management). Using customer management as an example, send this requirement to your Coding Agent:

```prompt
Build customer management. Customers have a name, contact details, notes, assigned sales rep, next follow-up date, and status (lead, in progress, or won).
Users can create, view, edit, and delete customers, search by name, and filter by status.
Sales managers manage all customers; sales reps can only view customers assigned to them and update their status; read-only users can view all customers without modifying them.
```

Describe only the business rules: what to record, which actions are needed, and who can do what. The Coding Agent uses the project's Skills to handle users, permissions, localization, tests, and reporting.

Before writing code, the Coding Agent presents a design covering the page structure, key interactions, and open questions. Answer those questions and confirm to begin development.

## Check features and permissions

When development finishes, the Coding Agent runs tests, checks each item in a browser with screenshots, and hands you a report covering what was built and anything left unverified. If login is needed during verification, it asks you to sign in.

Following the customer management example above, open the application URL and **Customers** appears in the sidebar. You can create customers, assign sales reps and follow-up dates, update statuses, search, and filter:

![Customer list in the example app, with status, assigned sales rep, next follow-up date, and pagination.](https://static-docs.nocobase.com/v3/core/tutorials/crm/customer-list-en.png)

The Coding Agent also enables user and permission management. Using the example's sales rep role, verify permission boundaries:

1. Go to **System settings → Users**, add a user, and assign the sales rep role under **Permission sets** (`Sales rep` in the example app).
2. Create a customer and assign this user as the sales rep.
3. Sign in with this account. The customer list should show only customers assigned to this user; the user can update status but cannot edit details or delete records.

Then verify the remaining roles (for example, sales managers should manage all customers, while read-only users can view all customers without creating, editing, or deleting). Complete any unverified items from the report before adding more features.

## Refine and continue developing

If something does not match expectations or you want a different behavior, tell the Coding Agent what you did, what you saw, and what you expected, for example:

```prompt
When I sign in with an account that only has the sales rep role, I can still see customers assigned to others.
Sales reps should only see customers assigned to them.
```

You can request UI changes directly as well, such as "Clicking a customer name should open the detail view first before editing."

Next, keep adding features incrementally in the same Coding Agent session at the application root. Continuing with the customer management example, add follow-up records:

```prompt
Add follow-up records to customers. After each contact, a sales rep records the date, method (phone, visit, or email), and notes.
Show follow-up records in the customer details, newest first.
Sales reps can only add follow-ups for their own customers. Sales managers can view all records. Read-only users can only view them.
Existing customers don't need historical follow-up records added.
```

Confirm the design first, then verify across each role. For larger real-world requirements, split them into independently usable modules—for example, follow-ups, opportunities, quotes, and sales reports in a CRM—and verify each part before moving on.

Ask the Coding Agent to save lasting conventions, for example: "Use the company's time zone for all dates from now on, and save this in the project conventions." These rules are stored in `.agents/rules/` and indexed by `AGENTS.md` for future sessions.

See the [CRM example source](https://github.com/nocobase/docs-examples-v3/tree/8ad953049469ab6b1e703be2a1b07f80f28ed592/apps/crm) and its [README](https://github.com/nocobase/docs-examples-v3/blob/8ad953049469ab6b1e703be2a1b07f80f28ed592/apps/crm/README.MD). Consult [Project structure](../core/developing-apps/project-structure.md) to locate code, continue to [Install and use Studio](collaborate-with-studio.md) to try the team workbench, or browse the [Learning path](learning-path.md).
