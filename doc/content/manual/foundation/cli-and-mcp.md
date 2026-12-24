---
title: CLI and MCP
metaDescription: "Connect running NocoBase 3 apps safely to Claude Code, Cursor, Codex, OpenCode, and CI scripts: compare App CLI vs. MCP Server, configure MCP toggles, read-only mode, and module access, and install the dynamic App CLI."
---

Beyond the in-app [Business agents](business-agents.md), teams can connect a running NocoBase 3 application directly to local AI clients (Claude Code, Cursor, Codex, OpenCode) and terminal automation. Two complementary channels are built in: **MCP Server** for zero-install client access and **App CLI** for terminal scripting, file transfers, and bundled app skills. Both enforce the caller's exact [roles and permissions](roles-and-permissions.md) and row-level scopes, and never expose actions marked `humanOnly` or restricted from external calls.

- **MCP administration**: **System settings › AI › MCP** (`/main/settings/mcp`)
- **Member setup**: Open the top-right account menu and pick **Use in MCP client** or **Use `<App>` in agent**

## Choosing between MCP and App CLI

| Dimension | MCP Server (`Use in MCP client`) | App CLI (`Use <App> in agent`) |
| --- | --- | --- |
| **Local install** | **Zero install**—paste the endpoint URL and API key into your MCP client | Install the app's CLI locally (Node.js 24+, macOS / Linux / Windows WSL) |
| **Authentication** | **API keys only** (`X-API-Key` or `Bearer`) | Browser device login (OS keychain), API key, or runtime token |
| **Capabilities** | Pure JSON read/write (no file upload/download), max 50 rows/page, `64 KiB` response cap | File upload/download, `--json` envelope output, `--dry-run`, idempotency keys, bundled Skill, self-update |
| **Admin controls** | Master switch (off by default), **global read-only mode**, module blocklist + dual "Use MCP" role & key check | Role permission "Use application CLI" + route-level `cliRoute` / `humanOnly` |
| **Best fit** | Fast data lookup and light actions from Cursor, Claude Code, or Codex | Terminal batch jobs, CI pipelines, deep local agent workflows, and attachment handling |

> [!TIP] App CLI vs. `pnpm nocobase`
> `pnpm nocobase` is the **project development CLI** run inside your source repo (`dev`, `build`, migrations, config checks). The `<bin>` **App CLI** (default `nocobase-app`, automatically branded per app) is distributed to members and external agents to call the **running application** over HTTP.

## Enabling and controlling MCP access

Configure the global switch, read-only protection, and module allowlist under **System settings › AI › MCP**:

![System settings › AI › MCP access page with callouts for master switch and read-only mode, MCP endpoint and setup guide, and module access with action previews](https://static-docs.nocobase.com/v3/manual/foundation/ai-mcp.webp)

1. **Master switch & read-only mode**: Off by default (`/main/api/mcp` returns `404` while disabled)—pick your allowed modules first, then enable. Turning on **Read-only operations only** blocks all write actions server-side, ideal for analytics or initial rollout.
2. **MCP endpoint & setup guide**: Exposes three dynamic meta-tools (`list_modules`, `list_actions`, `invoke_action`) over stateless Streamable HTTP. Click **Setup guide** (or open from the account menu) to copy the endpoint and ready-made snippets for **Claude Code, Cursor, Codex, OpenCode**, or a universal agent prompt.
3. **Module access & actions**: Grouped into business and system modules using an exclusion model (new business modules are open unless unchecked); click **View actions** on any module to audit individual `READ` and `WRITE` actions.

*(If runtime config storage is disabled via `config.store.type: none`, the page becomes read-only—configure `agents.mcp` in `config.yml` and restart.)*

### Dual-check MCP authentication

- Browser cookies and online agent tokens cannot call `/main/api/mcp`; requests must use an [API key](api-keys.md).
- For scoped keys, **both the owning role and the key's own scope must grant "MCP client › Use MCP"** alongside the target business action—never hand out an unrestricted key when a scoped key will do.

## Installing and using the App CLI

### 1. Grant access and onboard an external agent

1. Under **System settings › Roles and permissions › Business operations**, grant **Application CLI › Use application CLI** to the target roles (enabled for admins, off for other roles by default).
2. Authorized members open the account menu › **Use `<App>` in agent**, which issues a short-lived download token (**30 minutes, max 3 downloads**, human browser session only).
3. Copy **Prompt for agent** into Claude Code, Codex, or Cursor to automatically check Node.js 24+, install `<bin>`, run `<bin> skills install` to register the bundled app Skill, trigger `/device` browser sign-in, and verify `whoami`. For headless CI jobs, switch to **Manual setup** and authenticate with a scoped API key:

```bash
export NOCOBASE_APP_SERVER=https://your-app.example.com
export NOCOBASE_APP_API_KEY=<your-api-key>
nocobase-app whoami --json
```

*(Production builds `pnpm build` bundle the universal CLI automatically; during local `pnpm dev`, admins see a prompt to run `pnpm nocobase cli build --universal` if not yet built.)*

### 2. Dynamic command discovery and everyday use

The App CLI discovers commands dynamically from the running server for the signed-in account:

```bash
# Inspect current identity and granted actions
nocobase-app whoami --json

# Discover business command groups and per-command docs
nocobase-app --help
nocobase-app docs orders

# Query business records (filtered by caller's row-level scope, structured JSON)
nocobase-app orders list --json

# Switch environments or self-update CLI and bundled Skill after a release
nocobase-app profile list
nocobase-app update
```

- **Identical permission enforcement**: Running `list` as an admin vs. a specialist returns the exact same row scope they see in the browser; `humanOnly` and externally restricted actions never appear in the command tree and are rejected server-side.
- **Script-friendly primitives**: `--json` returns a consistent envelope with standard exit codes (`0` ok, `1` runtime/server error, `2` usage error); idempotent write commands support `--operation-key <key>` and `--dry-run`.

## Ask your Coding Agent to expose business commands

```prompt
Expose list, get, create, and update-notes operations for sales orders to the App CLI and MCP clients so the team can look up and log notes from their terminal or local AI tools.
Keep "Approve", "Reject", and "Cancel order" strictly human-only in the browser and never expose them via CLI or MCP.
```

## Related documentation

- Create least-privilege personal or system keys: [API keys](api-keys.md)
- Grant "Use MCP" and "Use application CLI" permissions: [Roles and permissions](roles-and-permissions.md)
- Collaborate with built-in agents inside the browser: [Business agents](business-agents.md)
- Configure `agents.mcp` in `config.yml`: [Application configuration](../operations/configuration.md)
- Developer guide for customizing the App CLI: [Develop › Application CLI client](../../core/developing-apps/cli-client.md)
