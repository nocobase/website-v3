---
title: Online Agent integration
metaDescription: Integrate your NocoBase 3 business domain with @nocobase/app-plugin-agents by provisioning Chat Agents with addChatAgents and chatRoles, registering server tools and scopes on agentsToken, passing authorized page and form-draft context, enforcing runToken and x-agent-read-opt-out boundaries, and shipping business Skills.
---

`@nocobase/app-plugin-agents` embeds an Online Agent inside your application (the header `✦` side panel and `/chat/:conversationId`) supporting both in-process **Chat Agents** and runner-backed **Coding Agents**. The plugin owns conversation storage, model routing, execution control, and streaming transport; your application owns its business tools, page context resolvers, Skills, and permission boundaries.

For end-user collaboration patterns, see [Online Agent](../../../manual/foundation/business-agents.md). For administrator setup in **System settings › AI** and plugin registration, see [Agents](../../../manual/foundation/business-agents.md) and [Agents and knowledge base](../capabilities/agents-and-knowledge.md).

## Provision Chat Agents and restrict access

The chat panel answers online chats only through enabled **Chat Agents** (one per model service and chat model). Configuring a model service without adding Chat Agents leaves users with `400 NO_CHAT_AGENT` when starting a conversation.

When your application creates or updates model services through scripts, seeds, or API calls:

- Pass `addChatAgents: true` to `POST /api/agents/services` or `PATCH /api/agents/services/:serviceName` to automatically create a Chat Agent for each newly offered chat model.
- Or create Chat Agents explicitly with `POST /api/agents/chatAgents` (requires `agents.agents/manage`):

```json
{
  "modelService": "billing-models",
  "agents": [
    {
      "model": "gpt-4.1",
      "description": "Order and billing assistant",
      "chatRoles": ["support-agent", "support-lead"],
      "enabled": true
    }
  ]
}
```

Use `chatRoles` to control which roles may chat with a specific agent (list selectable roles from `GET /api/agents/chatRoles`):

- Leaving `chatRoles` empty opens the agent to all signed-in members.
- Setting `chatRoles` restricts chat creation, sending, queuing, switching, and defaults to callers holding one of those roles; everyone else receives `403` (including agent managers; only an unrestricted root identity bypasses `chatRoles`).
- Clients start a conversation with a specific Chat Agent by passing its ID from `GET /api/agents/chatAgents` to `POST /api/agents/conversations` (`{ "agentId": "chat-<hash>" }`), or in server code via `onlineAgent.realtime(actor, { agentId })`.

## Register business scopes and SDK tools via `agentsToken`

Resolve the shared `agentsToken` from `@nocobase/app-plugin-agents/server/tokens` once inside a server `ServiceProvider.boot()` and configure `onlineAgent.configurator`. Never construct a second `OnlineAgentService` per route or user: the shared instance coordinates busy occupancy, cancellation, and finalization across all views.

```ts
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import type {
  OnlineAgentService,
  OnlineAgentToolContext,
} from '@nocobase/app-plugin-agents/server/online-agent';
import type { ServiceResolver, ServiceToken } from '@nocobase/service-provider';
import { z } from 'zod';

type InvoiceService = {
  read(
    id: string,
    actor: OnlineAgentToolContext,
  ): Promise<{ id: string; total: number }>;
};

export function configureInvoiceAgent(
  resolver: ServiceResolver,
  invoiceToken: ServiceToken<InvoiceService>,
): OnlineAgentService {
  const online = resolver.resolve(agentsToken).onlineAgent;

  online.configurator.registerTool('read_invoice', {
    version: '1',
    definition: (services) => ({
      inputSchema: z.object({ id: z.string() }),
      execute: ({ id }, { context }) =>
        services.resolve(invoiceToken).read(id, context),
    }),
  });

  online.configurator.registerOnlineAgentScope('invoices', {
    agentId: 'online',
    tool: ['read_invoice'],
    maxSteps: 15,
    systemPromptTemplate: {
      variableSchema: z.object({ invoiceId: z.string() }),
      template: (ctx) =>
        `${ctx.systemPrompt}\nInvoice context: ${JSON.stringify(ctx.variable)}`,
    },
  });

  return online;
}
```

Follow these server-side contracts when authoring tools and scopes:

- **Forward `OnlineAgentToolContext` to real services**: Never capture a user at registration time or trust model-supplied user/session IDs. Each `execute` call receives a fresh `context` carrying the authenticated caller, authorization principal, credentials, `signal`, and runtime `sessionId`; forward it so business object, row, and field checks run identically to HTTP routes.
- **Scopes select capabilities, not permissions**: Layer resolution runs in order (`registerOnlineAgentGlobalScope` → named scopes → explicit options). Keep native business tools in explicit `agentId: 'online'` scopes rather than global layers shared with Runner scopes.
- **Return lossless JSON and safe public projections**: Convert `Date` or custom class instances to plain JSON values inside `execute`. Publicly visible tools and `needsApproval` tools must define explicit `public.input` and `public.output` projections so raw internal data never leaks into saved public history.
- **Realtime vs. background execution**:
  - Use `online.realtime(actor, { scope: ['invoices'], context: { variable: { invoiceId } } })` for streaming chats (`send`, `receive`, `history`, `approve`, `resend`, `abort`).
  - Use `online.background(actor)` for silent structured inference: `job.run(messages, draft07Schema)` takes a plain Draft-07 JSON Schema (not Zod), validates the final output strictly on the server without coercion, and exposes `job.get()` and `job.try({ wait })`.

## Pass page, record, and UI draft context safely

### Server-resolved business record context

Bind the active business page to the chat panel with `useAgentContext` and `AskAgentButton` from `@nocobase/app-plugin-agents/client`, or launch a scoped conversation directly with `useChatPanel().openScopedChat` from `@nocobase/app-plugin-agents/client/chat`:

```tsx
import {
  AskAgentButton,
  useAgentContext,
} from '@nocobase/app-plugin-agents/client';

export function OrderHeader({ order }: { order: { id: string; number: string } }) {
  useAgentContext({
    items: [{ kind: 'order', id: order.id, label: order.number }],
  });

  return (
    <AskAgentButton
      prompt="Review this order and list next actions."
      context={{ kind: 'order', id: order.id }}
    />
  );
}
```

On the server, register the matching resolver on `agentsToken`:

- `conversations.contextKinds.register('order', ...)`: resolves submitted `{ kind, id }` items on the server using the signed-in user's real permissions. Page context never expands data access.
- `conversations.links.registerKind({ key: 'order', title, autoLinkFromContext: true, resolve })`: attaches authorized clickable record links to conversation details (paired on the client with `agents.associations.registerKind`).

### Open UI context, custom tool cards, and local form drafts

When an assistant helps fill out a browser form without saving to the database, combine three client primitives from `@nocobase/app-plugin-agents/client/chat` and `@nocobase/app-plugin-agents/client`:

- **Explicit UI snapshots (`useChatUIContextSource` + `useChatSources().selectUI`)**: Sends `PageContext.ui` (`{ version: 1, items }`) strictly as untrusted JSON data subject to `PAGE_UI_CONTEXT_LIMITS`. Never include secrets and never rely on UI snapshots for server authorization.
- **Custom tool cards (`agents.toolRenderers.add` or `AIToolRendererProvider`)**: Renders structured proposal or confirmation cards keyed by exact SDK tool name; for simpler inline steps without a card, register only `label` and `summary`.
- **Browser-only form adapters (`AIFormRegistryProvider` + `useAIForm`)**: `useAIForm` returns a ref callback bound to a form's declared flat fields, synchronous `getRevision`, and `getValues`/`setValues`. Clicking apply writes validated values only into the local browser draft (never auto-submitting or calling business save endpoints), rejecting stale revisions or undeclared fields.

Keep panel customizations layered: start with `agents({ headerAction, panel, chatPath, icon })` options, then `agents.slots` (`composerActions`, `messageActions`, `emptyState`) and `agents.toolRenderers.add`, then `agents.components.replace` or `pnpm nocobase plugin eject agents --list` (see [Overriding plugin source](../capabilities/plugin-eject.md)) instead of copying `agent-chat` into your app.

## Enforce read and write authorization boundaries

Native Online Agent sessions enable an in-memory virtual shell (`bash`, backed by `just-bash` with writable `/tmp`, read-only `/skills`, and no host filesystem or arbitrary network access) and Skill reader (`skill`) by default. When an Online Agent invokes the application's CLI commands, requests travel with an execution credential carried in `x-nocobase-run-token` (`fgo_` prefix for native sandbox execution; `fgr_` prefix for Runner runs) under the `runToken` OpenAPI security scheme.

### Open business read routes with `runToken` and `scopedKeys`

Give the built-in Agent read-only access to business list and detail `GET` routes by enabling `auth.required({ scopedKeys: true })`, preserving your existing permission and `RepositoryPolicy` checks, listing `{ runToken: [] }` alongside your existing `security` schemes, and declaring `cliRoute()`:

```ts
import {
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

router.get(
  '/',
  auth.required({ scopedKeys: true }),
  authorization.middleware(),
  requireOrderRead,
  describeRoute({
    tags: ['Orders'],
    summary: 'List orders',
    operationId: 'listOrders',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    ...cliRoute({ command: 'orders list', action: 'orders/read' }),
    responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
  }),
  listOrdersHandler,
);
```

Because operation-level `security` replaces the document default, always keep `{ cookieAuth: [] }` and `{ apiKeyAuth: [] }` alongside `{ runToken: [] }` when browser users and API keys also call that route.

### Opt out sensitive `GET` routes with `'x-agent-read-opt-out'`

If an application-owned `GET` route must remain closed to built-in Agents (including a `hide: true` route), leave `runToken` out of its `security` and record a non-empty reason in `'x-agent-read-opt-out'`:

```ts
describeRoute({
  tags: ['Payroll'],
  summary: 'Get employee salary breakdown',
  operationId: 'getEmployeeSalary',
  'x-agent-read-opt-out':
    'Restricted to interactive HR sessions; never exposed to Agent runs.',
  responses: { 200: dataResponse(SalarySchema), ...apiErrorResponses },
});
```

`'x-agent-read-opt-out'` is a documentation marker checked per endpoint by `pnpm nocobase openapi check` (`findApiRoutesMissingAgentAccess(app)`); it does not change runtime credential admission.

### Keep writes closed by default and guard high-risk actions with `humanOnly`

- **Default write protection**: Leave `{ runToken: [] }` out of create, update, delete, and workflow transition routes by default. Any Agent attempt against a route without `runToken` stops immediately at credential admission with `403 CREDENTIAL_NOT_ACCEPTED`, leaving business data untouched.
- **Explicit `humanOnly` actions**: Mark sensitive actions (such as role assignments, credential updates, or final order/ticket closure) as `humanOnly` in authorization declarations. Neither API keys nor any Agent (Chat or Coding) can hold or invoke a `humanOnly` action.
- **Optional Knowledge reads**: When `@nocobase/app-plugin-knowledge` is enabled, it opts in only `kb search` and `kb read <docId>` for native sandbox execution under the caller's real Knowledge space ACL while keeping write/proposal routes and Runner tokens closed.

See [Auth, permissions, and data scopes](../server/auth-permissions-and-data-scopes.md) and [Application CLI client](app-cli.md).

## Ship business Skills

NocoBase 3 supports two complementary Skill layers following the Agent Skills directory format (`SKILL.md` with YAML frontmatter `name` and `description`, plus optional `scripts/`, `references/`, and `assets/`):

### Bundled application Skills in `ai/skills/`

New applications scaffold `ai/skills/<bin>-cli/SKILL.md` and declare it in `package.json`:

```json
{
  "nocobase": {
    "cli": {
      "bin": "my-app",
      "skills": [
        "ai/skills/my-app-cli",
        "ai/skills/order-triage"
      ]
    }
  }
}
```

Skills listed under `nocobase.cli.skills` are packed into your application's CLI archive (`<bin> skills install`) and automatically delivered alongside every Runner run. Use them for stable domain terminology, command recipes, and mutation guardrails versioned in Git.

### Runtime Skill library (`agSkills`)

Operational playbooks that administrators edit without deploying code live in **System settings › AI › Skills** (`agSkills`, stored on the Drive disk configured by `agents.skills.disk`). They can be attached to `global/default`, registered application scopes, or `workdir` (merged in that order for runs), and bound to native Online Agent scopes on the server:

```ts
const agents = this.app.container.resolve(agentsToken);

agents.onlineAgent.configurator.registerOnlineAgentScope('order-review', async () => {
  const skill = (await agents.skills.list()).find(
    (item) => item.slug === 'order-review-policy',
  );
  if (!skill) {
    throw new Error('Create the order-review-policy Skill before using this scope.');
  }
  return {
    agentId: 'online',
    tool: ['bash', 'skill'],
    skill: [skill.id],
  };
});
```

Inside a native session, the `skill` tool reads the selected Skill body and the virtual shell mounts its read-only files under `/skills/<slug>/`. Note that executable files under `scripts/` cannot launch host processes inside the native sandbox.

## Verify the integration

1. **Run static OpenAPI and agent-access checks**:

   ```bash
   pnpm nocobase openapi check
   ```

   Confirm every application-owned `GET` route either declares `{ runToken: [] }` with `auth.required({ scopedKeys: true })` or explains its exclusion with `'x-agent-read-opt-out'`.

2. **Verify Chat Agent availability and `chatRoles`**: Confirm `GET /api/agents/chatAgents` lists your provisioned Chat Agents (no `NO_CHAT_AGENT`), an authorized role can start a conversation, and a role outside `chatRoles` receives `403`.
3. **Verify cross-role data and write boundaries**: Sign in as two users with different row scopes and confirm that `useAgentContext` and Agent reads expose only each caller's permitted records, writes without `runToken` return `403 CREDENTIAL_NOT_ACCEPTED`, and `humanOnly` actions are refused for all Agents and API keys.
4. **Verify UI draft safety**: If using `AIFormRegistryProvider` and custom proposal cards, confirm applying a proposal populates only the local browser draft without submitting or writing to the database.
