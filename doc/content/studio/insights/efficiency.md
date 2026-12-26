---
title: Delivery efficiency
metaDescription: Track completed tasks, Agent runtime, human wait time, rework rate, and queue wait times by project, runtime, or person to pinpoint delivery bottlenecks.
---

The Delivery efficiency dashboard measures end-to-end delivery time from task start to acceptance and separates actual Agent execution time from human waiting time—making it easy to spot queue congestion, high rework rates, or review backlogs.

![Compare daily completed tasks alongside Agent runtime, human wait time, and total cycle time](https://static-docs.nocobase.com/studio-en-dashboard-20261220-f68d2cc9d2.webp)

## Filter the scope

Open **Insights › Delivery efficiency** from the sidebar and combine time ranges with filters:

- **Time range**: Choose **Today**, **Last 7 days**, **Last 30 days**, or **Last 90 days**. Top summary cards automatically compare against the preceding period of equal length.
- **Dimensions**: Filter by **Project**, **Runtime**, or **Person** to zoom in on a single product area, execution machine, or team member.

## Core efficiency metrics

### Top overview cards

| Metric | Definition and calculation |
| --- | --- |
| Tasks completed (with Agent share) | Number of tasks completed during the period that remain **Done** (each task counts once on its most recent completion); Agent share is the percentage completed by Agents |
| Median Agent time | Median active Agent execution time per completed task; queue wait and canceled runs are excluded, and overlapping parallel runs count once. The same card also displays **Median waiting for people** (cumulative time spent in **Blocked** and **In Review**) and **Median cycle time** (time from first entering **In Progress** to completion; tasks completed without starting are excluded) |
| Avg. runs per task | Average lifetime execution count for tasks completed by Agents in the period (excluding canceled runs), with **Lead Agent runs** broken out separately |
| Run success rate (with rework rate) | Among runs queued in the period, successful runs divided by successful plus failed runs. **Rework rate** is the share of Agent-completed tasks in the period that ever moved from **In Review** back to **In Progress** or reopened after completion (moving from **In Review** to **Blocked** does not count as rework) |

### Trends and breakdown table

- **Tasks and time**: Bars show daily completed task counts; lines track median Agent time, human wait time, and total cycle time.
- **Runs per task**: Bars show daily tasks completed by Agents; the line tracks daily median runs per task (whereas the top summary card shows the average).
- **Queue wait**: Measures how long runs wait between entering the queue and starting execution. P50 means half of all runs start within that time; P90 means 90% start within that time.
- **Breakdown table**: Switch between **By project**, **By runtime**, and **By period** below the charts. **Runs** in the breakdown counts every run queued in the period, including Lead Agent runs and runs on still-unfinished tasks.

## Diagnose delivery bottlenecks

Use these patterns to pinpoint what is slowing delivery down:

- **Cycle time rises while Agent time stays flat**: Check whether **Median waiting for people** climbed. If so, inspect task activity to find unanswered blocking questions or deliveries sitting in **In Review**.
- **Queue wait times climb**: Switch the breakdown to **By runtime** to locate saturated machines, then inspect waiting reasons in the [Agent queue](../use/my-tasks.md#agent-queue). Check whether a runner is out of concurrency slots or has paused claiming new work due to [overload protection](../configure/runtimes.md).
- **Agent time and rework rate rise together**: Compare send-back feedback against run transcripts in [Follow progress](../use/follow-progress.md) to identify recurring failure points, then tighten requirement acceptance criteria or capture team conventions in project [Skills](../project/skills.md).
