---
type: "release"
product: "studio"
tag: "v1.0.0-beta.103"
channel: "beta"
version: "1.0.0-beta.103"
title: "NocoBase Studio · v1.0.0-beta.103"
date: "2026-12-19"
publishedAt: "2026-12-19T10:42:16Z"
---

### 🎉 New Features

- **[Files]** Preview HTML files in tasks, comments, agent conversations and the knowledge base: with a separate preview domain configured, pages run their scripts in an isolated sandbox; otherwise they are shown statically, and their source can be viewed either way.
- **[Reports]** Add an Insights section with Delivery efficiency (issues completed, cycle time, runs per issue and run success by project, runtime and period) and a Usage page that shows the average and median cost per issue, with a new runtime filter.
- **[Runtimes]**
  - Runtime details have a System resources tab showing the machine's current CPU, memory, disk and uptime.
  - Runtimes stop taking new work while their memory or CPU is overloaded and resume once it recovers, with an alert in the runtime list and details and thresholds you can change or turn off per runtime, including the free disk space each runtime keeps.

### 🚀 Improvements

- **[Releases]** Uploading large release archives uses less CPU time and memory in the main server process.
- **[Agents]** Keep all of an issue's runs on one runtime, moving only when it is unavailable or still full after a run has been queued 90 seconds; once a worker moves, later runs stay on the new runtime, and runtimes are chosen by free slots, memory, disk and CPU.
- **[Runtimes]** Runtime details show the disk only under System resources, with the minimum free space mark and low disk warning, and the Workspaces tab opens straight at its filters; the runtime list says low disk once, in the Status column.

### 🐛 Bug Fixes

- **[Interface]** Use the same browser tab icon as the NocoBase website, which now follows light and dark mode.
- **[Git]** Fixed adding repositories and opening merge request and CI links when GitLab advertises an internal address behind a reverse proxy or NAT.
- **[Agents]**
  - Runtimes now show Antigravity quota windows for Gemini and Claude / GPT separately and pause new work only for the group that reaches its limit.
  - Idle runners keep competing for new tasks after unrelated notifications, and scheduling now accounts for each tool’s remaining quota.
- **[Projects]** Editing a project repository now selects the Git connection the repository belongs to.
- **[My issues]** "Show more" in My issues groups now works while the list refreshes in the background, and a failed load can be retried.
- **[Issues]** Active sub-tasks are no longer hidden behind a planned or completed parent in the issue lists: filtered by a person they appear in their own status group, and the table lists the tree under its most active status, opened to them.
- **[Deployment]** A new Studio installation gets its own random administrator password instead of the example admin123, which production now refuses.
- **[Reports]** Insights now separates agent time from waiting for people, counts only worker runs per issue, keeps the rework rate within the issues completed, matches completed issues to project progress, and counts per-issue usage over the whole life of issues completed in the period.
