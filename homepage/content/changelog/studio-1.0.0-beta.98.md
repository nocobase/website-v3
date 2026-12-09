---
type: "release"
product: "studio"
tag: "v1.0.0-beta.98"
channel: "beta"
version: "1.0.0-beta.98"
title: "NocoBase Studio · v1.0.0-beta.98"
date: "2026-12-09"
publishedAt: "2026-12-09T12:50:36Z"
---

### 🚀 Improvements

- **[Quality]** {{edition:enterprise}}
  - Prepare quality and performance test data at isolated app startup with `APP_TEST_DATA`.
  - Security tests now use dependency auditing, secret scanning, source review and ZAP passive scanning.
- **[Runtimes]** Runtimes show models a run found unavailable, with the failed run and its error, and let their owners restore them; Agents and the agent picker say which runtimes are held back and why.
- **[Previews]** Require Agent-built previews to match the plugins and sample data verified locally and to be checked after signing in.

### 🐛 Bug Fixes

- **[Quality]** {{edition:enterprise}} Security tests hand the active scan requirement directly to the executing agent, and security cards and reports keep completed checks and show the recorded reason when an active scan did not run.
- **[Builds]** Agent runs can create and update pull request previews when multiple projects share a Git repository.
