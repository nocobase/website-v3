---
type: "release"
product: "studio"
tag: "v1.0.0-beta.96"
channel: "beta"
version: "1.0.0-beta.96"
title: "NocoBase Studio · v1.0.0-beta.96"
date: "2026-12-01"
publishedAt: "2026-12-01T06:41:18Z"
---

### 🎉 New Features

- **[Quality]** {{edition:enterprise}} Security reports check advisories published by dependency repositories and include high and critical findings in the dependency repair task.

### 🚀 Improvements

- **[Notifications]** Android notifications show the NocoBase mark instead of the browser's icon, and installed app icons on Android and iPhone keep a margin around the mark.
- **[Runtimes]** Runtime details now show each quota window's usage and reset time, the last report time, the usage ceiling and the concurrency limit without hovering, and clicking a quota number in the list jumps to that tool.
- **[Files]** Close an image preview by tapping anywhere on the image, switch images with the mouse wheel and zoom with Ctrl+wheel; the close button is easier to tap on phones.
- **[Quality]** {{edition:enterprise}}
  - The code quality card now shows the total number of code quality problems with what changed since the previous test and each kind, and the cleanup task covers every problem.
  - User experience defects show the page name, explain the violated rules, and include measurements, annotated screenshots, and suggested fixes.
- **[Skills]** Built-in skills now require visual checks against prototypes and keep Simple tasks in one implementation session by default.
- **[Issues]** Show a task's current spec in its Runs tab instead of at the top of the task.

### 🐛 Bug Fixes

- **[Quality]** {{edition:enterprise}}
  - Collect NocoBase 3 page inventories and continue quality tests after repairing a bundled script.
  - See when a built-in quality Skill has stopped following updates and restore it to the deployed version.
  - Completed security checks are saved when active scanning is unavailable, and reports show why the active scan was left uncovered.
- **[Agents]**
  - Live Spec tracks decisions posted through conversation agents and follows newer task requirements while keeping original prototypes and attachments authoritative.
  - Resumed task runs preserve the system prompt cache while receiving the latest task changes.
