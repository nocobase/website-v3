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

## Investigate a slowdown

Suppose the median cycle time rose by a day. Switch to **Queue wait** and compare runtimes. If waits increased on just one runtime, check its [workload](../configure/workload.md) and concurrency limits.

If queue times held steady, check **Runs per issue** and the rework rate. Open issues sent back several times and compare the feedback with their [run history](../use/follow-progress.md) to find repeated steps.
