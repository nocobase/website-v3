---
title: Business agents
metaDescription: "Use and compose built-in business agents across NocoBase 3: embed AI into buttons, forms, background schedules/events, or custom persona widgets beyond the default chat drawer, with parallel Model services and Runtimes foundations and strict permission guardrails."
---

**Business agents** are composable AI building blocks built directly into your NocoBase 3 app—no separate chat frontend or custom auth layer required. You can weave them into any screen, button, form, or background workflow to query live data, pre-review approvals, draft customer replies, translate content on click, or run multi-step troubleshooting.

Three properties set them apart from standalone chat tools: they **understand live business context**, they **never exceed the active user's permissions** (respecting every role and row scope), and **sensitive actions pause for human confirmation** before executing (while critical decisions remain strictly human-only).

- **Default entry**: Click the top-right chat icon (or press `⌘J` / `Ctrl+J`) from any page to slide open the side panel; expand to `/main/chat` for **My chats**; manage personal defaults under **Personal settings › Agent** (`/main/me/agent`).
- **Admin management**: **System settings › AI › Agents** (`/main/settings/agents`).

## Ways to embed business agents

The top-right side panel is only the **default out-of-the-box entry**, not the only way to use business agents. When building features with your Coding Agent, you can embed business agents into any workflow or UI form factor:

| Form factor | Needs a chat drawer? | Concrete examples |
| --- | --- | --- |
| **One-click business actions** | **No** | An inline **"Draft reply"** below a customer email (pulling live orders and inventory into a draft waiting for sign-off), a **"Translate"** button on product or ticket fields, **"Extract clauses"** on a contract, or **AI form drafting** (populates the local draft only; humans submit) |
| **Headless background automation** | **No** | An 8 a.m. scheduled daily briefing pushed via notifications; silent pre-review when an order enters approval, writing risk notes straight into the record; async deep investigations dispatched to a Coding Agent runtime |
| **Custom widgets & personas** | **Up to you** | A floating **brand-mascot assistant** in the corner, a **pinned review card** embedded inside an approval page, or a **single-line executive Q&A bar** atop a dashboard—because UI components are editable project source (see [UI component library](ui-components.md)), any interaction style is fair game |
| **Default side panel & full-screen chat** | **Out of the box** | Click the top-right icon (`⌘J` / `Ctrl+J`) or **Ask Agent** on any screen to attach the active record automatically, with file attachments, isolated web search, inline confirmation cards, and read-only snapshot sharing |

### Example 1: Embedded directly into a business screen (no chat drawer)

In Team Mail, when a customer asks about delivery dates, the Sales Agent checks orders and warehouse schedules and writes a reply draft directly under the email, marked **Waiting for you**—the rep never opens a chat sidebar and simply reviews and sends:

![Embedded Business Agent inside a Mail thread: Sales Agent drafts a delivery reply using order and stock data and marks it Waiting for you without opening a chat drawer](https://static-docs.nocobase.com/v3/manual/foundation/ai-maildraft.webp)

### Example 2: Side-panel pre-review with inline confirmation

For deeper interactive review, click **Ask Agent** on an order approval page to open the docked side panel. The Approval Agent automatically inspects the order, customer credit, and inventory, and pauses on a **Waiting for your confirmation** card before taking write actions such as creating a restock request:

![Order approval detail page with the side-panel Approval Agent reviewing discount, customer credit, and inventory, and pausing on an inline confirmation card before creating a restock request](https://static-docs.nocobase.com/v3/manual/foundation/ai-panel-context.webp)

Expanding to `/main/chat` preserves unsent drafts, up to 10 attachments, and page context intact. Supported official models offer one-click isolated web search (business data never leaves to search engines), and completed turns can be shared as revocable **read-only snapshots** with signed-in teammates.

![Full-screen My chats workspace with conversation filters on the left and the active conversation stream and model controls on the right](https://static-docs.nocobase.com/v3/manual/foundation/agents/chat-workspace.webp)

## Chat Agent and Coding Agent

NocoBase 3 provides two online agent types—**Chat Agent** and **Coding Agent**—backed by two parallel foundations, **[Model services](models.md)** and **[Runtimes](runtimes.md)**. Enable either one or run both side by side:

| Agent type | Parallel foundation | Where it runs | Best for | Lifecycle |
| --- | --- | --- | --- | --- |
| **Chat Agent** | Chat models from **[Model services](models.md)** (cloud LLMs or on-prem Ollama / vLLM) | App server's built-in isolated sandbox—**no extra machines needed** | Business Q&A, one-click translate/extract/draft actions, permission-scoped queries, AI form drafting, web search, scheduled/event structured reasoning | Editable, disableable, or deletable (history remains read-only) |
| **Coding Agent** | Coding tools from **[Runtimes](runtimes.md)** (Claude Code, Codex, etc. on servers/VMs/laptops) | Connected runtime host machine | Multi-step technical investigations, running the app CLI, reading/editing code and logs, running tests, async dispatch | Editable or disableable (cannot be deleted) |

Both share the same security guardrails, [Skills](skills.md), [Knowledge base](knowledge.md), and [Usage and pricing](usage.md) tracking.

## Setup and configuration

### 1. Connect a foundation

- **Start fast with Chat Agents**: Add a provider under **[Model services](models.md)** and check one or more chat models. Saving automatically creates matching **Chat Agents**, immediately ready for both the default chat panel and custom business buttons or background flows.
- **Enable Coding Agents**: Connect a server, VM, or workstation running signed-in coding tools under **[Runtimes](runtimes.md)**, then click **Add agent** on the Agents page to enable the reported tool and model.

### 2. Configure defaults, audience, and permissions

Manage all Chat Agents and Coding Agents under **System settings › AI › Agents**:

![System settings › AI › Agents page with callouts for team default agent, type and status filters, and the Chat and Coding Agent list](https://static-docs.nocobase.com/v3/manual/foundation/ai-agents.webp)

1. **Team default Agent**: Used for new chats when a member has not set a personal default. Only an enabled agent open to all members can be chosen (when unset, the first available Chat Agent is used).
2. **Type & status filters**: Filter by Chat / Coding type and Enabled / Disabled state. Disabling hides an agent from new chats while keeping history intact and allowing instant re-enable.
3. **Agent settings**: Open any agent to edit two tabs:
   - **Basic settings**: Display name, specialty description (shown in the picker so users pick the right helper), reasoning effort, **Who can chat** (all members or specific roles), plus **Web search** (Chat Agent only) or **Coding tool permission mode** (`Read and plan` / `Edit code` / `Unrestricted`, Coding Agent only).
   - **Action permissions**: Defaults to **Follow current user (business actions only)**, mirroring the caller's business rights while excluding system settings. Switch to **Custom scope** (with built-in read-only presets) to narrow allowed actions further.

### 3. Pair with Skills and Knowledge base

- **Attach business SOPs ([Skills](skills.md))**: Individual agent detail pages **do not have a per-agent skill picker**. Skills attach by **scope**: toggle **Global attachment** in **System settings › AI › Skills** so every new Chat Agent conversation and Coding Agent run receives that skill automatically. To limit a skill to one module, project, or dedicated entry (such as order approval pre-review or a specific action button), leave global attachment off and ask your Coding Agent to bind it to that business scope.
- **Connect team documentation ([Knowledge base](knowledge.md))**: Store policies, handbooks, and PDF/Office files in Knowledge base so agents automatically search and cite authoritative passages within the caller's permissions without editing source docs directly.
- **Personal preferences**: Every signed-in member can open **Personal settings › Agent** (`/main/me/agent`) to choose their personal default agent, reasoning effort, and runtime preference, and inspect their own 30-day usage.

## Security boundaries

Whether an agent runs from the chat drawer, an inline button, a custom assistant widget, or a background workflow, the server enforces three hard boundaries on every run:

1. **Intersection, never escalation**: Effective access is always the intersection of the agent's allowed actions and the active user's own permissions. Anything the caller cannot view or run directly stays unreachable.
2. **Row-level data scopes always apply**: Queries filter through the caller's exact data rules—a regional manager only sees orders in their region, and a support rep only sees assigned tickets.
3. **Human confirmation and `humanOnly` guardrails**: Sensitive tools (such as sending emails, creating restock requests, or mutating key records) pause and wait for the requester's explicit approval. High-risk actions marked `humanOnly` (such as final approval decisions, closing tickets, or changing security settings) are blocked for every agent.

## Ask your Coding Agent to embed business agents

Tell your Coding Agent exactly how and where you want AI to show up—no need to restrict yourself to the default side panel:

```prompt
Add two lightweight AI interactions without opening a chat drawer:
1. On the product and support ticket forms, add a "Translate" button that calls a background Chat Agent to translate the title and description into English and fills the unsaved draft for human review;
2. Below incoming customer emails, have the Sales Agent automatically draft a reply using live order and inventory status, marked "Waiting for you" so the rep reviews and clicks Send manually.
```

```prompt
Add an "Ask Agent" button on the order approval detail page so the Approval Agent automatically loads the current order, customer credit limit, and payment history to pre-review risks and attach notes.
If stock is short, allow it to propose a restock request only after the requester clicks Approve on an inline confirmation card. Final approval or rejection must remain human-only.
```

```prompt
Add a collapsible persona avatar ("Sales Copilot") floating at the bottom-right of the Sales workspace for quick customer follow-up queries; also schedule an Analytics Agent to run silently every morning at 8:00 a.m. and send each branch's daily briefing via in-app notifications to leadership.
```

## Related documentation

- Connect cloud and local LLMs (Chat Agent foundation): [Model services](models.md)
- Connect hosts and coding tools (Coding Agent foundation): [Runtimes](runtimes.md)
- Manage business SOPs and skill attachment scopes: [Skills](skills.md)
- Let agents search and cite team docs within permissions: [Knowledge base](knowledge.md)
- Track team-wide token consumption and dynamic cost estimates: [Usage and pricing](usage.md)
- Customize frontend components and interaction layouts: [UI component library](ui-components.md)
- Expose app APIs to external AI clients: [CLI and MCP](cli-and-mcp.md)
- Developer guide for custom agents, contexts, and tools: [Develop › Agents plugin](../../core/using-plugins/agents-and-knowledge/agents.md)
