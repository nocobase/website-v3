---
title: Application CLI
metaDescription: Learn how the NocoBase 3 Application CLI (such as nocobase-app) differs from pnpm nocobase, how to onboard external coding agents from the account menu, discover live commands, install bundled skills, and enforce permission boundaries.
---

The Application CLI is a branded command-line tool packaged with each NocoBase 3 application (default binary `nocobase-app`, automatically branded to match your project name). It lets team members and external coding agents—such as Claude Code, Codex, T3 Code, and Antigravity CLI—operate the running application over its HTTP API within the caller's real account, role, and row-level permissions. See [Overview](overview.md) for how the three agent layers fit together.

## Application CLI vs. `pnpm nocobase`

NocoBase 3 provides two distinct CLIs with different responsibilities:

| Dimension | `pnpm nocobase` (Project dev CLI) | `<bin>` Application CLI (e.g. `nocobase-app`) |
| --- | --- | --- |
| **Where it runs** | Inside the application source or built output directory | Any terminal, external coding agent, or CI/automation environment |
| **What it operates on** | Local source code, config, plugins, database migrations, and builds | **The running application** over its HTTP API |
| **Typical tasks** | `dev`, `build`, migrations, authorization checks, packaging the app CLI | Querying/updating business records, inspecting status, driving agent & script workflows |
| **Identity & permissions** | Local filesystem and database access | Signed-in user session, API key, or online agent run token governed by roles and row-level scopes |

Branding is defined in one place—`nocobase.cli` in the application's root `package.json`—covering `bin`, `displayName`, `envPrefix`, device-login `auth.clientId`, and bundled `skills`. When you scaffold a project with `create-app`, it automatically derives a conflict-free binary name and skill slug from the project name so multiple NocoBase applications can coexist on the same machine.

## Connect an external agent from the application (Recommended)

Users and developers do not need to clone the application repository to connect a local coding agent. They can install the branded CLI, sync its bundled skill, and sign in directly from the running application.

### 1. Grant CLI access to a role

In **System settings › Roles & permissions › Business operations**, administrators control which roles can download and set up the application CLI using **`Application CLI` › `Use application CLI`** (permission ID: `agents.cli/use`):

- **System administrator** holds this permission by default;
- Business roles (such as `Support agent` below) do not have it until an administrator enables and saves it;
- Enabling CLI access never widens business permissions—`Support agent` remains restricted to `Own assigned tickets` and still cannot close tickets.

![Enabling Application CLI › Use application CLI for the Support agent role in System settings › Roles & permissions › Business operations while keeping the Own assigned tickets row scope and sensitive action guard](/assets/manual/agent/app-cli-permission.png)

### 2. Open the setup dialog from the account menu

Signed-in users with `Use application CLI` open their top-right account menu and select **`Use <App> in agent`**:

![Opening the top-right account menu and selecting Use NocoBase in agent to launch the branded application CLI setup dialog](/assets/manual/agent/app-cli-menu.png)

> [!TIP] Local development note
> Running `pnpm build` automatically packages the universal CLI (including bundled skills) into `dist/runners/` for runtime distribution (set `NOCOBASE_SKIP_CLI_BUILD=1` to skip). During local `pnpm dev` before a package has been built, administrators opening this dialog see copyable `pnpm nocobase cli build --universal` and `pnpm nocobase cli link` commands directly inside the empty state.

### 3. Paste the prompt into your external agent (`Prompt for agent`)

Opening the dialog automatically mints a short-lived download token (valid for **30 minutes**, up to **3 downloads**, with a **Regenerate token** button). On the default **Prompt for agent** tab, copy the prompt and paste it into Claude Code, Codex, or T3 Code:

![The Prompt for agent tab in the Use NocoBase in agent dialog showing the Node.js 24+ requirement, 30-minute temporary download token notice, and copy-ready 5-step onboarding prompt](/assets/manual/agent/app-cli-dialog-agent.png)

Your external agent completes the five-step setup automatically:

1. Checks that **Node.js 24 or newer** is installed (inside WSL on Windows);
2. Installs `<bin>` with the short-lived download token (treating the token as a secret and never repeating it in replies);
3. Installs bundled CLI skills via `<bin> skills install`;
4. Runs `<bin> login --server <url>` and hands back the verification link and device code for you to approve in your browser;
5. Verifies connectivity and lists available commands with `<bin> whoami` and `<bin> --help`.

### 4. Manual setup, browser login, and CI authentication

To install manually in your terminal or authenticate in headless/CI pipelines, switch to the **Manual setup** tab (with a toggle for **macOS / Linux** and **Windows (WSL)**):

![The Manual setup tab in the Use NocoBase in agent dialog listing commands for installing the CLI, signing in via browser or CI API key environment variables, installing bundled skills, and verifying the session](/assets/manual/agent/app-cli-dialog-manual.png)

Choose the authentication mode that fits your environment:

- **Interactive browser device login (local terminal & external agents)**: Run `nocobase-app login --server <url>` and approve the device code on the application's `/device` page. The session token is stored in the OS keychain (macOS Keychain, Linux secret-service, or Windows Credential Manager), falling back to a `0600` config file when no keychain is available. Use `--profile <name>` to keep multiple environments side by side.
- **API key environment variables (headless servers & CI)**: Create a least-privilege scoped API key in **Personal settings** or **System settings › API keys** and export it:

  ```bash
  export NOCOBASE_APP_SERVER=https://your-app.example.com
  export NOCOBASE_APP_API_KEY=<your-api-key>
  nocobase-app whoami
  ```

- **Bundled agent skills**: Running `nocobase-app skills install` copies the packaged skill (`nocobase-app-cli` by default) offline into `~/.claude/skills/` and `~/.agents/skills/`—no login or network access required—so external agents automatically know how to inspect sessions, discover live commands, and respect safety boundaries. Check sync status anytime with `nocobase-app skills status`.

## Dynamic command discovery and everyday use (Support tickets)

Business commands are not hardcoded into the CLI binary. After signing in, the CLI fetches `GET /api/cli/manifest`, and the server returns **only the commands permitted for the caller's actual identity and role**.

### 1. Check your session and inspect live docs

```bash
# Inspect active identity, granted actions, and commands withheld due to missing permissions
nocobase-app whoami --json

# Show built-in topics alongside dynamically discovered business commands
nocobase-app --help

# Read live command docs, flags, default table columns, and required permission
nocobase-app docs support-tickets
nocobase-app docs support-tickets list
```

For the Customer Support Tickets module, `nocobase-app docs support-tickets` exposes only the four allowed operations—human-only ticket closure never appears in the CLI command tree:

```text
nocobase-app support-tickets create            Create a support ticket
nocobase-app support-tickets get               Get a support ticket
nocobase-app support-tickets list              List support tickets
nocobase-app support-tickets update            Update support ticket triage notes or status
```

### 2. Same command, real row-level scope per role

In our Support Tickets workspace, administrators can view all team tickets while support agent `Maya Lin` (`support-agent`) is scoped to `Own assigned tickets`:

```bash
# Signed in as Super Admin: sees all 5 tickets
nocobase-app support-tickets list
```

```text
TICKETNO      SUBJECT                                           CUSTOMERNAME         PRIORITY  STATUS       ASSIGNEENAME
TK-2026-0005  Custom role cannot preview uploaded invoice PDFs  Contoso Retail       high      resolved     Maya Lin
TK-2026-0004  Bulk import job exceeds memory limit on 50k rows  Stark Manufacturing  urgent    in_progress  Liam Park
TK-2026-0003  CSV export truncates Japanese customer names      Globex Logistics     medium    open         Liam Park
TK-2026-0002  SSO SAML login redirects to blank callback page   Northwind Health     high      in_progress  Maya Lin
TK-2026-0001  Webhook delivery retries stall after 502 timeout  Acme Corp            urgent    open         Maya Lin
```

```bash
# Signed in as Maya Lin (support-agent): returns only her 3 assigned tickets
nocobase-app support-tickets list
```

```text
TICKETNO      SUBJECT                                           CUSTOMERNAME      PRIORITY  STATUS       ASSIGNEENAME
TK-2026-0005  Custom role cannot preview uploaded invoice PDFs  Contoso Retail    high      resolved     Maya Lin
TK-2026-0002  SSO SAML login redirects to blank callback page   Northwind Health  high      in_progress  Maya Lin
TK-2026-0001  Webhook delivery retries stall after 502 timeout  Acme Corp         urgent    open         Maya Lin
```

### 3. Structured `--json` envelopes, safe writes, and self-update

For scripts and agents, pass `--json` to receive the uniform `cli-envelope` payload (`schemaVersion`, `ok`, `command`, `status`, `result` or `error`, `warnings`) paired with standard exit codes (`0` success, `1` runtime/server error, `2` usage error):

```bash
nocobase-app support-tickets get TK-2026-0001 --json
```

```json
{
  "schemaVersion": 1,
  "ok": true,
  "command": "support-tickets get",
  "status": "success",
  "result": {
    "data": {
      "ticketNo": "TK-2026-0001",
      "subject": "Webhook delivery retries stall after 502 timeout",
      "customerName": "Acme Corp",
      "priority": "urgent",
      "status": "open",
      "assigneeName": "Maya Lin"
    }
  },
  "warnings": []
}
```

Other everyday helpers include:

- **Idempotent writes and dry runs**: Routes marked idempotent accept `--operation-key <key>` and `--dry-run`; commands requiring confirmation accept `-y / --yes` for scripted runs.
- **Multi-environment profiles**: Manage dev, staging, and production logins with `nocobase-app profile list`, `nocobase-app profile use <name>`, or `--profile <name>`.
- **Self-update**: After deploying a new application release, run `nocobase-app update` to pull the updated CLI from the signed-in server and automatically refresh installed skills.

## Extend business commands and customize the bundled skill with a local agent

When you build new modules with a local coding agent, specify which routes belong in the CLI, which stay human-only, and document team workflows in the bundled CLI skill:

### 1. Expose business APIs as CLI commands

```prompt
Add cliRoute metadata to the support tickets list, detail, create, and update endpoints so they appear as `support-tickets list/get/create/update` with sensible default table columns. Keep the ticket close endpoint humanOnly and explicitly mark it `cliRoute(false)` so it never appears in the application CLI.
```

### 2. Tailor the bundled CLI skill

`ai/skills/<bin>-cli/SKILL.md` is packaged inside the application CLI tarball and synced whenever someone runs `<bin> skills install` or `<bin> update`:

```prompt
Update the "Application-specific workflows" section in `ai/skills/nocobase-app-cli/SKILL.md` to document our `support-tickets` list/get/update commands and the rule that closing a ticket is human-only in the UI, then rebuild the CLI package with `pnpm nocobase cli build --universal`.
```

## Permissions and security boundaries

- **Unified authorization model**: Every CLI command goes through the same authentication, role permissions, row-level data scopes, and validation as the Web UI and Online Agents.
- **Hard `humanOnly` and `cliRoute(false)` guardrails**: Human-only or excluded routes are omitted from `/api/cli/manifest` and rejected by the server if called via CLI or API key.
- **Human-only short-lived download tokens**: Download tokens expire after 30 minutes or 3 downloads and can only be minted by a signed-in human session—never by an API key or agent run token.
- **Credential isolation**: Interactive logins use the OS keychain; CI uses scoped least-privilege API keys; online Coding Agents receive ephemeral run tokens injected for the duration of a single run and deleted immediately afterward.

## Next steps

- Dissect Support Tickets to see how Agents write only business logic while reusing the foundation: [Reuse built-in capabilities with Agents](built-in-capabilities.md)
- Collaborate with AI directly inside the running application: [Online Agent](online-agent.md)
- Build new tables, pages, and APIs in the source workspace: [Build apps with a local agent](local-agent.md)
- Manage role actions and row-level scopes: [Roles and permissions](../foundation/roles-and-permissions.md)
- Issue least-privilege keys for CI and external scripts: [API keys](../foundation/api-keys.md)
