---
title: Agents and knowledge base
metaDescription: Integrate @nocobase/app-plugin-agents (Chat Agents, Runners, scopes, tools, MCP Server) and @nocobase/app-plugin-knowledge (spaces, access resolvers, proposals, search).
---

NocoBase 3 delivers AI capabilities and team documentation through two complementary preinstalled optional plugins:

- **`@nocobase/app-plugin-agents`** provides Chat Agents (backed by Model APIs), machine Coding Agents (connected via Runners), business Skills, tool registration, an optional MCP Server (`/api/mcp`), and usage management.
- **`@nocobase/app-plugin-knowledge`** provides scoped document spaces, folders, versioned Markdown articles, file attachments, change proposals with diff review, full-text search, and optional semantic indexing. Basic knowledge management works independently of Agents and semantic models.

For administrator setup in **System settings › AI** and **Knowledge**, see [Agents](../../../manual/foundation/business-agents.md) and [Knowledge base](../../../manual/foundation/knowledge.md).

## Agents integration (`@nocobase/app-plugin-agents`)

### Register and enable the plugin

Enable the preinstalled plugin on Client, Server, and CLI, then apply migrations and seeds:

```bash
pnpm nocobase plugin register agents --dry-run
pnpm nocobase plugin register agents
pnpm nocobase db apply
```

Registering the plugin mounts its built-in UI automatically: the header `✦` entry, side chat panel, conversation page, **System settings › AI** (Agent, Model services, Runtimes, Skills, MCP, Usage), the account menu's **Use in MCP client**, and **Personal settings › Agent**. Do not duplicate these pages or copy `agent-chat` blocks into application code; customize through plugin options, `agentsToken`, UI slots, `routeComponentOverrides`, or `pnpm nocobase plugin eject agents --list` (see [Plugin eject and overrides](plugin-eject.md)).

Configure `secrets.keys` / `SECRETS_KEYS` before storing model service API keys or variables; without a secrets key, credential writes return `503 SECRETS_KEY_MISSING`.

### Chat Agents vs. machine Coding Agents

| Mode | Execution backend | Key integration rules |
| --- | --- | --- |
| Chat Agents (`native`) | Model API (`agentId: 'online'` or specific Chat Agent) | The chat panel answers only through Chat Agents; when provisioning model services by script/API, also create Chat Agents (`POST /api/agents/chatAgents` or `addChatAgents: true`). Restrict access via `chatRoles` |
| Machine Coding Agents (`runner`) | Connected computer or server running Codex, Claude Code, or selected ACP catalog tools | Build served tarballs via `pnpm nocobase cli build --universal` and `pnpm nocobase cli build --runner --universal` (output in `storage/runners/dist`, declared in `server/config/agents.ts` with `cli.name` matching `package.json` `nocobase.cli.bin`) |

![Chat beside a business page with a model reply](https://static-docs.nocobase.com/v3/core/agents/chat.png)

![Actual commands and results from the machine Agent](https://static-docs.nocobase.com/v3/core/agents/runner-chat.png)

### Extend Agents on the server (`agentsToken`)

Resolve `agentsToken` from `@nocobase/app-plugin-agents/server/tokens` in a server ServiceProvider's `boot()` to contribute domain subjects (`subjects.register` — keep `context.assemble` database-read-only inside the claim transaction and place external lookups in `prepare(run)`), custom scopes, SDK business tools, CLI commands, and reports.

For example, bind a business Skill imported in the **Skills** library to a dedicated server scope (`release-notes`) so a feature button opens a pre-configured conversation:

```ts
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';

const agents = this.app.container.resolve(agentsToken);

agents.onlineAgent.configurator.registerOnlineAgentScope(
  'release-notes',
  async () => {
    const skill = (await agents.skills.list()).find(
      (item) => item.slug === 'release-notes',
    );
    if (!skill) {
      throw new Error('Create the release-notes Skill before using this scope.');
    }
    return {
      agentId: 'online',
      tool: ['bash', 'skill'],
      skill: [skill.id],
      systemPromptTemplate:
        'Help write release notes from the supplied facts using the release-notes Skill. Never claim an unperformed check succeeded.',
    };
  },
);
```

Start a conversation in that scope via `POST /api/agents/conversations`:

```json
{
  "agentId": "online",
  "title": "Draft release notes",
  "config": { "scope": ["release-notes"] },
  "selectedModel": { "modelService": "deepseek", "model": "deepseek-flash" }
}
```

![Release notes generated after reading the Skill](https://static-docs.nocobase.com/v3/core/agents/skill-chat.png)

A scope selects capabilities; it never bypasses business authorization. Every business tool or CLI command invoked by an Agent executes with the intersection of the invoking user's permissions, any API key scope, and the Agent's allowed actions.

### MCP Server (`/api/mcp`) and attachment limits

- **MCP Server**: Off by default and configured under `agents.mcp`. When enabled, `/api/mcp` exposes the application's CLI commands to external AI clients through `list_modules`, `list_actions`, and `invoke_action`, forwarding the caller's API key. Grant connecting users and scoped keys `agents.mcpClient/use`, and exclude sensitive routes with `cliRoute(false)` or `humanOnly` actions (see [API keys](api-keys.md)).
- **Attachments**: Single-file size follows the destination Drive disk's `drive.disks.<name>.maxFileSizeMb` (default `20` MiB; read on the client via `useFileUploadLimit`). Local DOCX text extraction omits embedded images and does not run OCR.

## Knowledge base integration (`@nocobase/app-plugin-knowledge`)

### Register and bind `KnowledgeAccessResolver`

Register both Client and Server runtimes (`pnpm nocobase plugin register knowledge` or together with Agents: `pnpm nocobase plugin register agents knowledge`) and apply migrations.

Knowledge exposes no spaces until the application binds a `KnowledgeAccessResolver` to `knowledgeAccessToken` (`@nocobase/app-plugin-knowledge/server/tokens`). The resolver enumerates authorized spaces (`scope` and `scopeId`) and maps each caller to space or node permission levels:

| Level | Capability |
| --- | --- |
| `read` | Read permitted folders, Markdown documents, and files |
| `propose` | Submit change proposals for editor review |
| `edit` | Edit documents directly and accept or reject eligible proposals |
| `manage` | Manage space and node-level permissions |

Nodes inherit parent access unless custom permissions are configured. Opening the Knowledge page does not grant access to every space; isolation must be enforced across space listings, document reads, proposals, and search.

### Embed views, versions, and proposals

- **Pages and embedded views**: `knowledge()` registers the ejectable `/knowledge` page (`knowledge`) by default and accepts `path` and `space`. To embed knowledge inside a business workspace instead, pass `knowledge({ routes: false })` and compose `KnowledgePage` or `KnowledgeView` from `@nocobase/app-plugin-knowledge/client/pages`.
- **Optimistic versions and proposals**: Document edits submit an expected version so concurrent changes surface conflicts rather than silently overwriting content. Set `knowledge.proposals: false` to disable change proposals while keeping historical proposal records. Actors acting on behalf of users cannot directly edit or decide proposals.
- **File uploads**: Uploading documents requires [File storage and template printing](files-and-print.md) and Drive. Supported documents extract searchable text and report parsing status; scanned images have no built-in OCR.

### Full-text search and optional semantic indexing

Basic text search covers current Markdown content and extracted document text without needing an AI model. To add semantic indexing:

1. Compose `defineKnowledgeConfig()` from `@nocobase/app-plugin-knowledge/config` in `server/config/`.
2. Configure index instances, an embedding model (Agents can supply an embedding gateway without sharing vector collections), and host Jobs.
3. Grant indexing administrators `settings:kb.indexing` separately from space `manage` rights.

Text search remains available while semantic indexing is disabled or rebuilding.

## Scenarios and Coding Agent prompt

### Example: team knowledge workspace with business-scoped Agent assistant

```text
Register @nocobase/app-plugin-agents and @nocobase/app-plugin-knowledge and run
migrations. Do not copy agent-chat or duplicate built-in AI settings pages.
1. Bind a KnowledgeAccessResolver on knowledgeAccessToken that scopes spaces to
   the signed-in user's team with read, propose, edit, and manage levels.
2. Keep text search active by default without assuming semantic models or OCR.
3. Register a named Online Agent scope on agentsToken that binds an approved
   business Skill and authorized read-only tools, respecting user and Agent
   permission intersections.
Verify anonymous 401 on AI/Knowledge APIs, cross-team space and search isolation,
proposal review with expected-version conflict detection, and account-switch chat
isolation.
```

**Done when**: Authorized members can review team knowledge proposals and chat within the registered Agent scope, while other teams and unauthorized callers are isolated across both pages and APIs.

## Constraints and verification

- **Enforce authorization on every Agent tool, MCP route, and knowledge space**: prompts and Skills never replace code-level permission and data-policy checks.
- **Keep Runner workspaces server-authorized**: Runner is not a filesystem sandbox; never accept arbitrary host directories typed in chat.
- **Verify real runtime state**: check Chat Agent existence (`NO_CHAT_AGENT`), `SECRETS_KEYS` configuration, expected-version conflict handling, parsing-failure reporting, and cross-account session isolation.

Related guides: [Authorization and data access rules](authorization-and-data-rules.md), [API keys](api-keys.md), [File storage and template printing](files-and-print.md), [Managing plugins](plugin-management.md), [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing), and [Testing and checks](../engineering/testing-and-checks.md).
