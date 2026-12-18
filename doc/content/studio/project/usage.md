---
title: Usage
description: Compare average and median cost per issue, token usage, and model prices.
---

Open **Insights › Usage** and choose a date range. Studio counts calendar days in your time zone. Filter by project, runtime, Agent, or the person who started the run.

![Average and median cost per issue](https://static-docs.nocobase.com/studio-en-usage-20261218-3f29d2550c.webp)

## Compare costs per issue

Compare average and median costs and runs per issue by period, runtime, project, or person. If the average cost is much higher than the median, check which issues account for the difference.

Each issue counts once per grouping. Studio assigns it to the period of its last usage and to the runtime and person with the most runs. The latest run breaks ties.

## View totals

1. Select **Totals**. Studio groups usage by model by default.
2. Under **Group by**, select **Woken by**. Expand a person’s name to see runs, duration, and estimated cost for each issue they triggered.
3. Open the issue’s **Runs** tab for a breakdown by model.

![Expand a person’s row to compare usage and costs across issues](https://static-docs.nocobase.com/studio-en-usage-detail-20261218-76a9fb95a7.webp)

Calls such as knowledge indexing appear under **Other model usage**.

## Set prices

Members with model pricing permission can open the price settings. Enter input, output, and cache prices per million tokens, or apply pricing rules to multiple models. Select **Save** to recalculate costs at the new prices.

Mark subscription-based coding tools as non-billable subscriptions. Models without prices show **—** for cost. These figures are team estimates; the provider's invoice determines the actual charge.
