---
title: App CLI & MCP
metaDescription: Compare NocoBase 3's App CLI and MCP Server, enable and govern MCP access under System settings › AI › MCP, connect external MCP clients, and onboard external agents with Use app CLI.
---

Beyond chatting inside the web UI, members can connect a running NocoBase application directly to local AI tools such as Claude Code, Cursor, Codex, OpenCode, or T3 Code. The foundation provides two complementary channels: **App CLI (`Use app CLI`)** and the **MCP Server (`Use MCP`)**.

## Choosing between App CLI and MCP

Both channels draw from the same application command catalog and enforce identical [Roles & permissions](../roles-and-permissions.md) and row-level data rules. Routes marked `cliRoute(false)` or `humanOnly` are excluded from both. Pick the one that fits your workflow:

| Dimension | App CLI (`Use <App> in agent`) | MCP Server (`Use in MCP client`) |
| --- | --- | --- |
| **Local setup** | Installs a local CLI binary (Node.js 24+, macOS / Linux / Windows WSL) | **Zero local install**—paste the endpoint URL and API key into any MCP client |
| **Authentication** | Browser device sign-in (OS keychain), API keys, or run tokens | **API keys only** (`X-API-Key` or `Bearer`; browser cookies are never accepted) |
| **Files & limits** | File uploads/downloads, `--dry-run`, idempotency keys, `--json`, bundled Skills, self-update | Pure JSON only (no file upload/download); caps page size at 50 and responses at 64 KiB |
| **Admin controls** | Role action `Use application CLI` (`humanOnly`) + route-level `cliRoute` / `humanOnly` | Global toggle (off by default), global **Read-only** mode, module denylist, plus dual `Use MCP` permission |
| **Best suited for** | Terminal scripts, CI pipelines, local coding agents, and workflows involving files | Quick setup in Cursor, Claude Code, Codex, or OpenCode without installing a CLI |

## Enabling and governing MCP access

Open **System settings › AI › MCP** (`/settings/mcp`) to turn MCP access on and control what external clients can reach:

![System settings › AI › MCP access settings showing Enable and Read-only switches, Streamable HTTP endpoint, three meta-tools, and module access toggles with READ/WRITE action chips](/assets/manual/foundation/agents/mcp-settings.webp)

### Toggle, read-only mode, and module scope

- **Enable MCP access**: Off by default (`/api/mcp` returns `404` while disabled). Select allowed modules below before turning it on; saved changes propagate immediately across instances through the configuration store.
- **Read-only operations only**: Hides and blocks all write/state-changing actions so external clients can only query data—ideal for initial rollouts and analytics access.
- **Module access**: Grouped into **Business modules** (expanded by default) and **System & administration modules** (collapsed by default) with search and group select-all. Works as a **denylist**: checked modules are open, unchecked modules are marked `Blocked`, and newly built business modules open automatically. Click **View actions** on any module to inspect individual `READ` and `WRITE` operations.

> [!NOTE] When the configuration store is disabled
> If the deployment disables the runtime config store (`config.store.type: none`), this page is read-only and settings are managed under `agents.mcp` (`enabled`, `readOnly`, `excludedModules`) in `config.yml`.

### Authentication and filtering rules

The `/api/mcp` endpoint speaks stateless **Streamable HTTP** and exposes three meta-tools—`list_modules`, `list_actions`, and `invoke_action`—with layered safeguards:

1. **API key required with dual `Use MCP` permission**: Browser sessions and Agent run tokens cannot call `/api/mcp`. When using a scoped [API key](../api-keys.md), **both the user's role and the key's scope must grant Business operations › MCP clients › Use MCP (`agents.mcpClient/use`)**, along with permission for the target action.
2. **Admin permissions stay separate**: Viewing `/settings/mcp` requires `MCP` View settings; changing settings requires `MCP` Manage settings (`humanOnly`, refused for API keys). Connecting MCP clients requires neither admin grant.
3. **Automatic filtering and output guards**: `cliRoute(false)`, `humanOnly`, file upload/download, and cookie-only routes are never exposed. Page sizes are capped at `50`, responses are truncated at `64 KiB`, and secrets are automatically redacted.

## Connecting from an MCP client

Once MCP access is enabled, members with **Use MCP** see **Use in MCP client** in the top-right account menu (administrators can also open the same dialog via **Setup guide** on `/settings/mcp`):

![Use in MCP client dialog showing the 3-step guide: copy endpoint URL, prepare a scoped API key, and client snippets for Claude Code, Cursor, Codex, OpenCode, and Generic prompt](/assets/manual/foundation/agents/mcp-connect-dialog.webp)

Follow the three steps in the dialog:

1. **Copy the MCP endpoint**: e.g. `https://your-app.example.com/api/mcp`.
2. **Create a scoped API key**: Click **Manage API keys** to create a least-privilege personal key with **Use MCP** and only the business actions the client needs.
3. **Paste client configuration**: Pick the tab for **Claude Code** (CLI + `.mcp.json`), **Cursor** (`.cursor/mcp.json`), **Codex** (CLI + `config.toml`), **OpenCode** (`opencode.json`), or **Generic prompt** (which instructs any AI client to keep the key in an environment variable rather than echoing it).

While MCP is disabled, regular members do not see the menu item; managers opening it see an **Enable MCP access now** button.

## Using App CLI in external agents

Choose App CLI when you need terminal automation, file uploads/downloads, or bundled application Skills synced to local coding agents:

1. **Grant role permission**: Under **System settings › Roles & permissions › Business operations**, grant **Application CLI › Use application CLI** (`agents.cli/use`, human-only) to eligible roles.
2. **Open the setup dialog**: Authorized members open the top-right account menu and select **Use `<App>` in agent**. The server mints a temporary download token valid for **30 minutes** and up to **3 downloads**.
3. **Onboard via agent prompt or manually**:
   - **Prompt for agent**: Copy the 5-step prompt to Claude Code, Codex, or T3 Code to check Node.js 24+, install the CLI, sync bundled Skills, run browser device login, and verify `whoami`.
   - **Manual setup**: Switch between macOS / Linux and Windows (WSL) commands, signing in interactively via browser device flow (saved in the OS keychain) or using API key environment variables in CI.

> [!TIP] Development builds
> `pnpm build` packages the universal App CLI automatically. During initial `pnpm dev` before a build exists, regular users do not see the menu entry; administrators see copyable `pnpm nocobase cli build --universal` and `pnpm nocobase cli link` commands inside the dialog.

For full command usage, row-level verification, `--json` output, and exposing custom `cliRoute` commands or CLI Skills, see [Using Agents › App CLI](../../agent/app-cli.md).

## Related guides

- Full App CLI walkthrough and custom business commands: [App CLI](../../agent/app-cli.md)
- Create least-privilege scoped personal or system keys: [API keys](../api-keys.md)
- Grant Use MCP and Use application CLI role permissions: [Roles & permissions](../roles-and-permissions.md)
- Configure `agents.mcp` and `agents.dist` in `config.yml`: [Configuration](../../operations/configuration.md)
- Developer guide to branding and extending the App CLI: [Develop › CLI client](../../../core/developing-apps/cli-client.md)
