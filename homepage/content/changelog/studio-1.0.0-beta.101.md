---
type: "release"
product: "studio"
tag: "v1.0.0-beta.101"
channel: "beta"
version: "1.0.0-beta.101"
title: "NocoBase Studio · v1.0.0-beta.101"
date: "2026-12-15"
publishedAt: "2026-12-15T13:02:05Z"
---

### 🚀 Improvements

- **[Interface]** On phones, the system Back gesture closes the Agent panel, its details and drawers layer by layer instead of leaving the page, also right after opening the app, and the navigation and details can be swiped away.
- **[Releases]** Apps outside protected environments keep their generated first administrator until the app is removed, so preview and staging passwords can no longer be lost; only protected environments still offer "I've saved it", which now asks for confirmation before deleting it.
- **[Previews]** Agents can sign in to their issue’s unprotected preview, retry failed deployments and publish previews from private conversations.
- **[Realtime updates]** Studio opens right after sign-in even on a weak network or when realtime updates are blocked, and a notice below the header explains when pages can't update automatically, with Retry now.
- **[Deployment]** Speed up deployment of large release archives on the built-in application host.

### 🐛 Bug Fixes

- **[Agents]** Exhausted free usage now triggers a quota wait, and after three consecutive rate limit failures the owner can resume work or change the Agent or Runner.
- **[Previews]** Only people can waive previews, and agents must publish a preview of the latest pull request commit before requesting review when an Agent build is required.
- **[Issues]** Approved reviews no longer show as "changes requested" in a task's activity.
