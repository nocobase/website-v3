---
title: Usage
description: Compare average and median cost per issue, token usage, and model prices.
---

Open **Insights › Usage** and choose a date range. Studio counts calendar days in your time zone. Filter by project, runtime, Agent, or the person who started the run.

![Average and median costs grouped by issue completion date](https://static-docs.nocobase.com/studio-en-usage-20261220-5fe0d0c787.webp)

## Compare costs per issue

Choose **Average and median per issue** under **Cost and usage per issue**. Compare costs and run counts by period, runtime, project, or person.

Studio groups issues by **completion date**. An issue must have finished in the selected period, still be done, and have at least one Agent run. Its cost includes usage over its entire lifetime.

For example, an issue costs $3 on November 29 and $2 on December 2. It closes on December 3. The December per-issue report counts $5 on December 3. December **Totals** includes only the $2 spent in December.

- If an issue used multiple runners or several people started runs, Studio assigns it to the runner or person with the most runs. The latest run breaks ties.
- Runs without usage reports still count toward run totals. An issue with no reported usage has no cost figure and is excluded from token averages.

## View totals

1. Select **Totals**. Studio groups usage by model by default.
2. Under **Group by**, select **Woken by**. Expand a person’s name to see runs, duration, and estimated cost for each issue they triggered.
3. Open the issue’s **Runs** tab for a breakdown by model.

![Expand a person to see usage and costs by issue for the selected period](https://static-docs.nocobase.com/studio-en-usage-detail-20261220-7d665c58fd.webp)

Calls such as knowledge indexing appear under **Other model usage**.

## Set prices

Members with model pricing permission can open the price settings. Enter input, output, and cache prices per million tokens, or apply pricing rules to multiple models. Select **Save** to recalculate costs at the new prices.

Mark subscription-based coding tools as non-billable subscriptions. Models without prices show **—** for cost. These figures are team estimates; the provider's invoice determines the actual charge.
