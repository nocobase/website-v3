---
type: "release"
product: "studio"
tag: "v1.0.0-beta.97"
channel: "beta"
version: "1.0.0-beta.97"
title: "NocoBase Studio · v1.0.0-beta.97"
date: "2026-12-03"
publishedAt: "2026-12-03T11:29:40Z"
---

### 🎉 New Features

- **[Issues]** When an issue in review has a pull request with conflicts or failed checks, its owner can send it back with one click so the agent resolves the conflicts or fixes the checks.

### 🐛 Bug Fixes

- **[Dashboard]** Show the dashboard's headline figures two per row on phones.
- **[Releases]** On phones, the Pending release tab shows one card per task so identifiers and titles are no longer broken into narrow columns.
- **[Usage]**
  - On phones, the Usage page keeps the date range, filters and grouping on one row, with the project, agent and person filters in a sheet that opens from the bottom and the filters set shown as removable chips.
  - On the Usage page, clear all filters in one click, keep row and model names in view when tables scroll sideways on phones, open the prices sheet full width on phones, and see why a price is invalid under its field.
- **[Interface]** On a phone, record pages such as a project or a skill show an arrow in the header that goes back to their parent page.
- **[Quality]** {{edition:enterprise}}
  - New security results accept execution refusals, show them explicitly in Chinese reports, and keep historical dispatch refusals readable.
  - Quality reports now list confirmed won’t-fix findings with the original task and reason, and exclude them from failures.
- **[Skills]** On phones, the skill page keeps its name and Edit visible with the other actions in a More menu, and the skill list's filter tabs scroll sideways.
- **[Issues]**
  - Reloading the page while filling in a new issue manually keeps the manual form and what was entered.
  - On tablet-width screens, the task table hides less important columns so task titles stay readable without horizontal scrolling.
- **[Runtimes]** The runtime details stay open after a refresh, ask before discarding unsaved settings, and show a readable message when saving fails.
- **[Settings]** On phones, the Members, Roles and API keys settings pages show their main action as a plus icon beside the page title.
- **[Agents]** Idle checks wake the Lead Agent once per quiet period and leave failed or cancelled runs for manual recovery.
- **[Git]** Keep PR checks and conflicts visible while suppressing automatic agent wake-ups for paused tasks, drafts, and CI conclusions during active implementation.
