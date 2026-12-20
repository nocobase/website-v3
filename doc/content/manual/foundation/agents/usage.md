---
title: Usage & prices
metaDescription: Track Chat Agent, Coding Agent, and background model token usage and estimated costs under System settings › AI › Usage, export CSV/JSON reports, and configure dynamic model prices or unbilled tool subscriptions.
---

Open **System settings › AI › Usage** (`/settings/usage`) to monitor token consumption, working duration, and estimated spend across **Chat Agent conversations**, **Coding Agent runs**, and background application model calls. Users with **Usage** View permission see both the **Usage** and **Prices** tabs.

## Viewing usage and exporting reports

![System settings › AI › Usage dashboard showing date and dimension filters, KPI cards with estimated cost and cache hit rate, daily cost bar chart, agent breakdown table, and Other model use](/assets/manual/foundation/agents/usage-dashboard.webp)

### Filters, grouping, and daily trends

- **Date range and refresh**: Defaults to the **last 30 days**, with presets for 7 days, 30 days, this month, last month, 90 days, or a custom range up to **366 days**. Data refreshes on demand via the top-right **Refresh** button rather than streaming continuously.
- **Multi-dimensional filtering and grouping**: Filter by **Agent type** (`Chat Agent` / `Coding Agent`), **Agent** (including deleted agents with history), **Woken by**, and optional business group, then group across **8 dimensions**: **Agent**, **Woken by**, **Group**, **Subject**, **Day**, **Model**, **Source** (model service or coding tool), or **Agent type**. Filter parameters stay synced in the URL for sharing.
- **KPI cards and trend chart**: Four summary cards track **Estimated cost** (with priced-run coverage), **Runs and turns** (with total working time), **Tokens** (with cache hit rate), and **Other model use**. The daily bar chart switches between **Cost** and **Tokens**, stacked by top contributors when grouped by agent or model.
- **Breakdown table and export**: View runs, duration, input, output, cache read, cache write, and estimated cost per row with a totals footer, and click **Export** to download **CSV** or **JSON**.

### Other model use

Below the main breakdown, **Other model use** tracks model calls outside agent runs—such as [Knowledge](../knowledge.md) embeddings, reranking, and utility text generation via the model gateway—with its own daily trend and table so background indexing costs stay separate from chat spend.

## Configuring prices and cost estimates

Switch to the **Prices** tab (`/settings/usage?tab=prices`) to maintain per-million-token prices (`USD`, `CNY`, `EUR`, `GBP`, `JPY`, `KRW`, `HKD`, `SGD`):

![Prices tab under System settings › AI › Usage showing per-model-service Input, Output, and Cache rates alongside unpriced model prompts](/assets/manual/foundation/agents/usage-prices.webp)

> [!IMPORTANT] Costs are recalculated dynamically
> Costs are never frozen in the database—every report computes them on read from the current price table. Updating a price immediately recalculates historical and current views. Prices are strictly scoped per **(source, model)** and never bleed across different services or coding tools.

### Model service pricing

- Lists every configured [Model service](models.md) in collapsible cards (including turned-off or deleted services so past usage can still be priced).
- Matches model IDs exactly: **Chat** models take **Input / 1M**, **Output / 1M**, **Cache read / 1M**, and **Cache write / 1M** (cache fields default to input on first entry); **Embedding** and **Rerank** models only need **Input / 1M**.
- Any unpriced model appearing in the Usage tab displays an inline **Set prices** shortcut.

### Coding tool pricing and unbilled subscriptions

The lower section covers all coding tools used by Coding Agents:

- **Subscription (not billed)**: Turn this on for seat-based tools (such as a flat-rate Claude Code subscription) to count their runs as `$0` while still recording full token and duration metrics.
- **Wildcard price rules**: Inspect models reported in runs and price exact IDs or case-insensitive `*` globs (for example `gpt-5.4*` or `claude-sonnet-4*`). Exact IDs win first, followed by the most specific literal pattern (automatically stripping `provider/` prefixes and `[...]` suffixes).

## Permissions and visibility boundaries

- **Team-wide visibility with privacy**: Users with **Usage** View permission see totals across all members and the Prices tab, while other members' private conversation titles remain unnamed.
- **Human-only price edits**: Editing prices or toggling subscriptions requires **Usage** Manage permission (`humanOnly`—refused for API keys).
- **Personal usage**: Any signed-in member can view their own 30-day runs, tokens, and estimated cost by agent under **Personal settings › Agent** (`/me/agent`) without admin permissions.

## Related guides

- Connect chat, embedding, and reranking providers: [Model services](models.md)
- Monitor runtime utilization and quota ceilings: [Runtimes](runtimes.md)
- Check personal 30-day usage and preferences: [My conversations & side panel](chat.md)
