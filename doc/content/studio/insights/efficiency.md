---
title: Delivery efficiency
description: Compare throughput, cycle time, and Agent runs by project, runtime, or person.
---

Open **Insights › Delivery efficiency**. Select today or the last 7, 30, or 90 days. Filter by project, runtime, or person to investigate a change in delivery time.

![Compare completed issues and cycle time over time](https://static-docs.nocobase.com/studio-en-dashboard-20261218-4446e3f81f.webp)

## Read the metrics

| Metric | Calculation |
| --- | --- |
| Issues completed | Issues completed in the selected period. If an issue was completed several times, only the last completion counts. |
| Median cycle time | Median time from first entering In progress to completion, excluding issues completed without a start. |
| Runs per issue | All runs on issues completed by Agents, including runs before the period, divided by the number of those issues. |
| Run success rate | Successful runs divided by successful and failed runs queued in the period. Canceled and unfinished runs are excluded. |
| Agent share | Share of completed issues in the period that had an Agent as executor. |
| Rework rate | Agent issues sent back from review or reopened after completion in the period, divided by Agent issues completed in that period. |

## Investigate a slowdown

Suppose median cycle time increased by a day. Switch to **Queue wait** and compare runtimes. If only one runtime slowed down, expand a task in the [Agent queue](../use/my-tasks.md#agent-queue) to find the reason and check [runtime concurrency](../configure/runtimes.md).

If queue times held steady, check **Runs per issue** and the rework rate. Open issues sent back several times and compare the feedback with their [run history](../use/follow-progress.md) to find repeated steps.
