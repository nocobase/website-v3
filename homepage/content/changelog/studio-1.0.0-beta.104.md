---
type: "release"
product: "studio"
tag: "v1.0.0-beta.104"
channel: "beta"
version: "1.0.0-beta.104"
title: "NocoBase Studio · v1.0.0-beta.104"
date: "2026-12-30"
publishedAt: "2026-12-30T07:36:09Z"
---

### 🎉 New Features

- **[Runtimes]** Show whether each runtime has the command-line tools of the connected Git platforms, and warn on Git connection and repository cards when no online runtime has one ready.
- **[Releases]**
  - Releases now belong to a project's package instead of one App: CI can publish archives and images without an App and deploy any version by name, deleting an App keeps its versions, and the new Artifacts page uploads versions, creates and upgrades test instances, and downloads or safely deletes versions.
  - Create a release issue from the staging deployment guide in one click, and a Studio Agent builds, uploads and deploys the version to staging.

### 🚀 Improvements

- **[My sessions]**
  - Open a task's full page from its detail beside a conversation in My sessions, with a button in the top row and an item in the "…" menu.
  - Show which skills an agent read in the process of its replies.
  - Click folded long text to expand it, with only the Collapse button folding it again, and see the latest agent reply in full when you open a conversation.
- **[Runtimes]** A runtime's System resources tab shows the current load per core, the same measure its CPU threshold uses.
- **[Quality]** {{edition:enterprise}} Show at a glance on quality report cards what is good, what needs fixing and whether it improved, list the modules a security test reviewed, and give every follow-up task a priority with its reason.
- **[Releases]** Releases and hosted environments use the same words for instances and artifacts, show matching instance counts, and keep an instance opened from an environment under Hosted environments.

### 🐛 Bug Fixes

- **[My sessions]**
  - On a phone, Back from a task or file preview opened in My sessions now returns to the conversation one step at a time instead of leaving for the session list.
  - Conversation agents now confirm task creation and agree on how to split large requests across modules.
  - My sessions now restores missing final replies after a run finishes and clears the “Not answered” label on handled messages.
- **[Quality]** {{edition:enterprise}}
  - Align the "Last seen / First found" column of quality follow-ups, show both tests in the same format, and show a test once when it is both.
  - Fixed an issue that could prevent scheduled quality tests from starting even when enabled in project settings.
- **[Runtimes]**
  - Queued messages and tasks now say when a runtime paused new work for high CPU, low memory or low disk, instead of calling it full.
  - Clear old quota records on a runtime to resume a tool paused at its quota threshold, without changing the threshold.
  - The Runner now continues cleaning expired workspaces when it cannot delete a directory.
  - Compatible runners now compress execution reports by default, which may prevent web application firewalls from inspecting their contents.
- **[Issues]** Fixed long text expanding or collapsing when you click it to read, select or copy; only the Expand/Collapse button toggles it now.
- **[Releases]** Open pull requests now keep the two latest preview versions per package and automatically remove older unused builds.
- **[Reports]** Reports accessed with a project-restricted API key now show tasks, runs and costs only for authorized projects.
- **[Agents]** Fixed duplicate PR conflict assignments during development and premature timeouts for steps waiting on earlier work.
- **[Git]** GitLab authorization and token refresh now stop on redirects to protect your credentials.
