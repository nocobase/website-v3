---
title: Usage
metaDescription: Track estimated costs, token consumption, and cache hit rates, analyze per-task spend and user breakdowns, and configure model pricing across 22 coding tools.
---

The Usage dashboard aggregates estimated spend, token consumption, and prompt cache performance across all Agent runs—helping teams audit engineering investment by project, runtime, model, and person, spot high-cost tasks, and optimize usage.

![Compare average and median task costs grouped by completion date](https://static-docs.nocobase.com/studio-en-usage-20261220-5fe0d0c787.webp)

## Overview metrics

Open **Insights › Usage** from the sidebar. Studio aggregates calendar days in your local time zone and lets you combine filters for **Date range**, **Project**, **Runtime**, **Agent**, and **Person** (who triggered the run).

Four summary cards appear at the top:

- **Estimated total cost**: Total estimated spend across the selected scope, paired with total run count.
- **Avg. cost per task**: Mean and median cost across completed tasks.
- **Input + output tokens**: Total input and output tokens alongside the per-task average.
- **Cache reads**: Total cached tokens read, per-task average, and **cache hit rate**.

The trend chart below switches between **Cost per task**, **Daily cost**, and **Daily tokens**.

## Cost per task analysis

Under **Cost and usage per task**, switch to **Average / median per task** to compare cost, token consumption, and run counts by **Period**, **Runtime**, **Project**, or **Person**.

Studio groups tasks by **completion date**, counting only tasks that finished within the selected range, remain **Done**, and had at least one Agent run. A task's entire lifetime usage—from creation to completion—is attributed to its completion day.

For example, suppose a task spends $3 on November 29 and $2 on December 2, then finishes on December 3. December's per-task view records $5 on December 3, while December's **Totals** view counts only the $2 actually incurred in December.

- If a task ran across multiple runtimes or was triggered by multiple people, Studio attributes it to the runtime or person with the most runs (breaking ties by most recent run).
- Runs without usage reports still count toward run totals. If an entire task has no reported usage, Studio omits its cost and excludes it from token averages.

## Usage breakdown

1. Switch to the **Totals** tab, which groups spend, tokens, and run counts by **Model** by default.
2. Change the grouping to **Woken by** and expand any member to inspect the run count, duration, and estimated cost for each task they triggered during the period.
3. Open a task's **Runs** tab to check actual per-model consumption run by run.

![Expand a member under Woken by to inspect per-task usage and cost for the period](https://static-docs.nocobase.com/studio-en-usage-detail-20261220-7d665c58fd.webp)

**Cache reads** and **hit rate** reflect how effectively prompt caching is being reused. Keeping a high cache hit rate during multi-turn revisions or long-context tasks significantly lowers per-task cost.

Non-task model calls—such as Knowledge Base indexing—are listed separately under **Other model usage** so they do not skew task metrics.

## Configure model pricing

Members with model pricing permission can click **Set prices** to maintain unit prices for models across all **22 supported coding tools**:

- Enter input, output, cache-read, and cache-write prices per million tokens, or apply rules in bulk using pattern matching.
- Click **Save** to recalculate estimated costs using the updated prices.
- For flat-rate or monthly subscription coding tools, mark them as **Flat-rate / subscription (non-billable)**.

Models without configured pricing display `—` for cost. Figures on this page are internal estimates for team comparison; always refer to your model provider's invoice for actual billing.
