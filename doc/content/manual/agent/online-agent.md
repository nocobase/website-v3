---
title: Online Agents
metaDescription: Understand the difference between Chat Agents and Coding Agents in NocoBase 3, and learn how to connect business modules like Support Tickets to Online Agents with real permission boundaries.
---

Online Agents run inside the application (via the top-bar `✦` side panel or full-screen `/chat`) so business members can collaborate with AI directly in their daily work. For how all three agent layers fit together, see [Overview](overview.md).

## Two types of Online Agents: Chat Agent and Coding Agent

Built-in Online Agents fall into two categories—one backed by **Model services**, the other by **Runtimes**. You can enable either type on its own or run both side by side:

| Dimension | Chat Agent | Coding Agent |
| --- | --- | --- |
| **Connection** | Connects to **Model services** (`System settings › AI › Model services`) | Connects to **Runtimes** (`System settings › AI › Runtimes`, e.g. Antigravity CLI, Claude Code, Codex) |
| **Where it runs** | Directly inside the application process with no separate runtime required | Executed by a coding tool on a registered runtime machine |
| **Best for** | Business Q&A, calling in-app business tools, in-chat confirmation prompts, form draft assistance, and background structured extraction | Multi-step tasks, calling the application CLI, reading/editing workspace files or code, and asynchronous work dispatched from business records |
| **How to enable** | Configure an enabled model service and create a Chat Agent for a chat model | Register a runtime that reports coding tools, then enable the tool and model on the **Agents** page |

Once enabled, both types appear in the same conversation picker. In **System settings › AI › Agents**, administrators control who can chat, choose a team default agent, and select which business actions the agent may invoke. Actions marked `humanOnly` are placed in the hidden human-only section automatically and cannot be granted to any agent.

![Configuring a Coding Agent on shared runtime agent-01 in System settings › AI › Agents with Support tickets view, create, and update triage notes granted while Close ticket stays protected under Hidden human-only actions](/assets/manual/agent/online-agent-config.png)

For full configuration of model services, runtimes, skills, and usage tracking, see [Application foundation › Agents](../foundation/agents/overview.md).

## Connecting business modules with Online Agents

A generic chat box knows little about your records or team policies. Using **Support Tickets** as an example—where support agents (such as `Maya Lin`) see and update only tickets assigned to them, while support leads (such as `Nora Chen`) see all team tickets and hold final closing rights—here are the main ways to have your local agent connect business modules to Online Agents.

### 1. Pass current page context to the Agent (Ask from the page)

When a member is troubleshooting a ticket, they should not have to copy the ticket number, customer name, and symptoms into chat manually. Ask your local agent to wire page context and an **Ask Agent** button into the ticket detail page:

```prompt
Wire page context into the Support Ticket detail page and add an "Ask Agent" button in the header: clicking it opens the right-hand chat panel with the current ticket attached as context and prefills "Review this ticket against our support triage policy, list the top troubleshooting steps, and draft a concise customer reply."
```

Clicking **Ask Agent** opens the side panel alongside the ticket with the current record attached as a context chip. The server resolves that record under **the signed-in user's own permissions**, so page context never widens data access.

![Clicking Ask Agent on ticket TK-2026-0001 opens the side panel with the ticket attached as context and produces a live triage review, SLA check, and customer reply draft](/assets/manual/agent/online-agent-context.png)

### 2. Let Agents query data and act within permissions (with `humanOnly` guardrails)

When you want members to summarize queues, check ticket details, or log troubleshooting notes in plain language, tell the local agent which actions may be opened and which must remain manual:

```prompt
Allow Online Agents to list and read visible support tickets, create tickets, and update triage status and resolution notes; mark "Close ticket" as humanOnly so closing always requires manual confirmation in the UI and can never be executed by an Agent.
```

Both Online Agent types enforce the same authorization rules through their respective channels:

- **Chat Agent**: calls application services through server-registered business tools and business scopes.
- **Coding Agent**: runs commands exposed through the [Application CLI](app-cli.md) (such as `nocobase-app support-tickets list/get/update`).

Regardless of channel, the backend enforces **the same roles and row-level record scopes**: when support agent `Maya Lin` asks for her urgent and high-priority tickets, the Agent returns only her three assigned tickets and never exposes colleague `Liam Park`'s tickets. When asked to close `TK-2026-0005`, the Agent refuses because `close` is `humanOnly` and requires a Support Lead in the UI.

![Live permission boundary check signed in as support agent Maya Lin: the Online Agent returns only her three assigned tickets, leaks none of her colleague's tickets, and refuses to close TK-2026-0005](/assets/manual/agent/online-agent-role-scope.png)

### 3. Assist form filling with structured proposal cards (AI drafts, humans submit)

Turning a long customer email or error report into a ticket is a common place to let AI populate form fields while keeping submission manual:

```prompt
Connect AI form assistance to the New Support Ticket page: clicking "Draft with AI" opens the side chat panel with the current form draft linked; when a user pastes a customer report, the Chat Agent returns a structured ticket proposal card (subject, customer, priority, description) that can be edited in place, and clicking "Apply to form" fills only the browser form draft without saving automatically.
```

This workflow is powered by a **Chat Agent** with AI form adapters and custom tool renderers:

1. **Generate a structured proposal card**: using the linked form draft context and team triage policy, the Chat Agent renders a structured card with priority reasoning, extracted fields, inline editing, **Dismiss**, and **Apply to form**—without writing to the database:

   ![Clicking Draft with AI on the New ticket page returns a structured Support ticket draft proposal card from the Chat Agent with priority rationale and Apply to form action](/assets/manual/agent/online-agent-form-proposal.png)

2. **Apply to the local draft, then submit manually**: clicking **Apply to form** populates the form fields on the left immediately and marks the draft as unsaved so a human always reviews and clicks **Create ticket** to save:

   ![After clicking Apply to form, all four ticket fields populate immediately as an unsaved local browser draft until the user reviews and clicks Create ticket](/assets/manual/agent/online-agent-form-applied.png)

### 4. Standardize team rules with business Skills

Priority SLAs, triage checklists, and reply rules should not be repeated in every prompt. Maintain them once under **System settings › AI › Skills** (for example `support-triage-policy`) and enable **Global attachment** or bind the skill to your business chat scope:

![Managing the support-triage-policy Skill in System settings › AI › Skills with Global attachment enabled so every triage conversation follows the same SLA and guardrail rules](/assets/manual/agent/online-agent-skill.png)

Every member's triage chat then reads the same up-to-date policy (such as the 30-minute SLA for urgent tickets and the rule against promising unverified release dates). When policy changes, an administrator updates the Skill version directly in the UI without editing code.

### 5. Background structured calls and async record dispatch

Online Agent collaboration also extends beyond the interactive chat panel:

- **Background structured calls (Chat Agent / Model services)**: invoke a model silently inside server workflows (such as ticket creation) with a strict JSON Schema output to classify the issue category, suggest priority, or extract error codes into business fields.
- **Async record dispatch (Coding Agent / Runtimes)**: dispatch complex technical tickets that require reading a repository or analyzing logs to a connected runtime, which runs asynchronously in the background and writes findings back with full status and duration tracking.

## Choosing the right collaboration pattern

| Business need | Recommended pattern | Best Online Agent | Human vs. Agent boundary |
| --- | --- | --- | --- |
| Triage or draft a reply while viewing a record | Page context + Ask Agent button | Chat Agent / Coding Agent | Automatically attaches the current record, resolved under the caller's permissions |
| Query queues, log notes, or create routine records | Business tools / Application CLI + confirmation card | Chat Agent (tools) / Coding Agent (CLI) | Strictly follows roles and row-level scopes; sensitive writes use confirmation or `humanOnly` |
| Turn a customer message into a ticket draft | AI form assistance + structured proposal card | Chat Agent | Updates browser form draft only; a human reviews and submits |
| Enforce team SLAs and reply standards | Attach business Skills | Chat Agent / Coding Agent | Maintained and versioned in **Skills** without code changes |
| Auto-classify or extract fields on ticket creation | Background structured call | Chat Agent (Model services) | Silent server-side JSON output without interrupting the UI |
| Inspect code, analyze logs, or write investigation reports | Async record dispatch | Coding Agent (Runtimes) | Runs asynchronously on a runtime with full logs and usage tracking |

## Verification checklist

1. **Test data boundaries across roles**: ask the same ticket summary question as a support agent (`Maya Lin`) and as a support lead (`Nora Chen`), verifying the returned scope matches each role's row-level list view.
2. **Verify write guardrails**: confirm AI form **Apply** only populates the draft without saving, confirmation-gated tools prompt before running, and `humanOnly` actions (such as closing a ticket) are refused.
3. **Inspect usage tracking**: open **System settings › AI › Usage** to verify runs, duration, and token consumption are recorded by member, agent, and source.

![Viewing real Online Agent runs, duration, and token usage grouped by member in System settings › AI › Usage](/assets/manual/agent/online-agent-usage.png)

## Next steps

- Expose business APIs to runtimes and external automation: [Application CLI](app-cli.md)
- Configure model services, runtimes, skills, and usage: [Agents](../foundation/agents/overview.md)
- Browse more prompt patterns for building and reviewing features: [Common prompts](prompts.md)
