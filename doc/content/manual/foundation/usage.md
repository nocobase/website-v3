---
title: Usage and pricing
metaDescription: "Track team-wide AI consumption across Chat Agents, Coding Agents, and knowledge/background model calls in NocoBase 3: multi-dimensional analytics, CSV/JSON exports, dynamic multi-currency pricing, and flat-rate subscription rules."
---

**Usage and pricing** is the unified AI consumption ledger for your team. Whether usage comes from **Chat Agents** backed by [Model services](models.md), **Coding Agents** backed by [Runtimes](runtimes.md), or background knowledge indexing and inference, every run's turns, tokens, cache hit rate, duration, and estimated cost are recorded automatically for cost control and financial reconciliation.

- **Team ledger**: **System settings › AI › Usage** (`/main/settings/usage`, with **Usage** and **Prices** tabs)
- **Personal usage**: Regular members do not need admin permissions—they can view their own 30-day usage directly under **Personal settings › Agent** (`/main/me/agent`).

![System settings › AI › Usage dashboard showing date and multi-dimensional filters, estimated cost and cache hit rate KPIs, daily trend chart, and per-agent breakdown](https://static-docs.nocobase.com/v3/manual/foundation/agents/usage-dashboard.webp)

## Multi-dimensional analytics and exports

On the **Usage** tab, administrators can slice team consumption from both operational and financial angles:

- **Flexible timeframes and 8 grouping dimensions**: Defaults to the last 30 days (up to 366 days custom), filterable by **agent type, specific agent, caller, and business group**, and grouped by **Agent, Caller, Group, Subject, Date, Model, Source, or Agent type**.
- **Shareable URLs and exports**: Active filters sync to the page URL for bookmarking or sharing with finance, and reports export cleanly to **CSV** or **JSON**.
- **Separate "Other model use" table**: Non-agent calls—such as knowledge base embeddings, reranking, and background business inference—appear in their own section below the main summary so indexing never muddies agent chat costs.

## Dynamic pricing and subscription plans

Switch to the **Prices** tab to maintain per-million-token rates for input, output, and cached tokens:

- **Live historical recalculation**: Supports major currencies (`USD`, `CNY`, `EUR`, `GBP`, `JPY`, `KRW`, `HKD`, `SGD`). Costs are calculated on read rather than frozen at write time—updating a price immediately recalculates reports across all date ranges.
- **Scoped by source + model**: The same model ID is priced independently per provider or coding tool, preventing cross-talk. Deleting an old model service still retains its historical usage and pricing rules for auditing.
- **Coding Agent subscription `$0` toggle and wildcards**: For flat-rate coding subscriptions (such as Claude Code or Codex seats), toggle **Subscription (no cost)** on that tool to report `$0` while keeping full run and token telemetry. Coding tools also support exact model IDs and `*` wildcards (for example, `claude-sonnet-4*`).

## Permissions and privacy

- **Decoupled from provider keys**: **Usage** has its own view and pricing-management permissions, so finance or department leads can inspect costs without access to [Model services](models.md) or API keys.
- **Metrics without leaking private chats**: The team dashboard aggregates usage and costs without exposing other members' private conversation titles or message bodies.
- **Human-only edits (`humanOnly`)**: Changing pricing rules or subscription toggles requires an interactive browser session and cannot be performed through API keys.

## Related documentation

- Understand the online assistants being metered: [Business agents](business-agents.md)
- Manage model providers behind Chat Agents and Knowledge base: [Model services](models.md)
- Manage Coding Agent runtimes and per-tool quota auto-pause: [Runtimes](runtimes.md)
- Learn what triggers background embedding and rerank calls: [Knowledge base](knowledge.md)
