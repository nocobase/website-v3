---
title: Delivery efficiency
description: Compare throughput, cycle time, and Agent runs by project, runtime, or person.
---

Open **Insights › Delivery efficiency** and select today or the last 7, 30, or 90 days. Filter by project, runtime, or person to compare results with the preceding period of the same length.

![Daily completions alongside Agent time, time waiting for people, and total cycle time](https://static-docs.nocobase.com/studio-en-dashboard-20261220-f68d2cc9d2.webp)

## Read the metrics

| Metric | Calculation |
| --- | --- |
| Issues completed | Issues completed in the period that are still done. Only the last completion counts. The Agent share is the percentage of these issues completed by Agents. |
| Median agent time | The median time Agents spent running on each completed issue. Overlapping runs count once. Queue time and canceled runs are excluded. |
| Median waiting for people | The median time each issue spent in **Blocked** and **In review** combined between start and completion. |
| Median cycle time | The median time from first entering **In progress** to completion. Issues completed without starting are excluded. |
| Worker runs per issue | Average number of execution Agent runs over the lifetime of each issue completed by Agents in the period. Canceled runs are excluded. Lead Agent runs appear separately. |
| Run success rate | Successful runs divided by successful plus failed runs, among runs queued in the period. |
| Rework rate | The share of issues completed by Agents in the period that ever went from **In review** back to **In progress** or reopened after completion. Moving from **In review** to **Blocked** does not count. |

## Read the trends

- **Issues and time** plots daily completions as bars and median Agent time, waiting for people, and cycle time as lines.
- **Runs per issue** plots daily median worker runs per issue alongside the number of issues completed by Agents. The card at the top shows the average.
- **Queue wait** tracks the time from entering the queue to starting work. Half of the runs started within the P50 wait and 90% within the P90 wait.

Group the breakdown by project, runtime, or period. **Runs queued** counts all runs queued during the period, including Lead Agent runs and runs on unfinished issues.

## Investigate a slowdown

If cycle time increases while Agent time stays steady, check whether issues spent longer waiting for people. Open the activity on affected issues to find unanswered questions and pending reviews.

If queue waits increase, compare runtimes in the breakdown and check the [Agent queue](../use/my-tasks.md#agent-queue). Look for runners with no free slots or [resource alerts](../configure/runtimes.md#set-resource-thresholds) that pause new work.

If Agent time and rework both increase, compare review feedback with the [run history](../use/follow-progress.md) to find steps that needed several attempts.
