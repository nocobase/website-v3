---
type: "release"
product: "studio"
tag: "v1.0.0-beta.99"
channel: "beta"
version: "1.0.0-beta.99"
title: "NocoBase Studio · v1.0.0-beta.99"
date: "2026-12-11"
publishedAt: "2026-12-11T07:10:42Z"
---

### 🎉 New Features

- **[Agents]** Enable Command Code on a runtime to use its models for Studio agents and tasks.

### 🚀 Improvements

- **[Issues]** Delivery reports lead with a conclusion and a table of changes, read cleanly in narrow panels, and can be enlarged; agent replies are shorter and easier to scan.
- **[My sessions]** An agent's thoughts and tool calls now fold into one line in conversations, and ACP agents such as Antigravity CLI show what each call did (commands, files read or edited) instead of a generic tool count.
- **[Skills]** Built-in skills that were edited now show that they differ from the release's built-in version, with a preview and a one-click sync, and later built-in updates apply again to any skill whose content matches the built-in version.

### 🐛 Bug Fixes

- **[Previews]** Uploading a changed archive for the same commit now updates the preview, and uploading again after destroying a preview rebuilds it.
- **[Git]** GitHub pull requests use the latest run for each app's check, so a superseded cancellation no longer blocks a merge.
- **[Agents]** The standard workflow counts independent reviews per pull request, pauses repeated rejections for an owner decision, and limits follow-up reviews to blockers and regressions introduced by the latest changes.
- **[CLI]** Show organization API key read commands only to people and document their sign-in requirement.
- **[My sessions]** My sessions no longer counts a task you have already accepted, now waiting for someone else, as needing you; its badges, "Needs me" filter and task list match My issues.
