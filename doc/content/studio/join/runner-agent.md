---
title: My Sessions
metaDescription: Discuss business topics with a Runner Agent in Studio, create and track linked tasks from one thread, inspect execution steps and skills, and share read-only snapshots.
---

**My Sessions** lets you chat directly inside the Studio web interface with a Coding Agent (Runner Agent) running on a connected runtime. Beyond scoping a single request, the most common workflow is to **dedicate one session to a business topic and track all related tasks from there**: explore the codebase together, nail down rules or build an HTML prototype, spin out multiple structured tasks in one step, and stay in the same thread to check overall progress, unblock decisions, and verify outcomes.

Before you start, your team needs at least one online [runtime](../configure/runtimes.md) and an enabled [Agent](../configure/agents.md).

## Start a session

1. Open **My Sessions** from the left sidebar, click the new session button (`+`), and choose an Agent.
2. When your discussion involves a specific codebase, **select the target project below the composer before sending your first message** (the project is locked once the first message is sent; start a new session to discuss a different project).
3. Enter your request or question and send. You can attach text, images, or files; messages sent while the Agent is still responding are queued automatically.

![Start a new conversation in My Sessions by selecting an Agent and project](https://static-docs.nocobase.com/v3/studio/sessions-start-en-20261225.webp)

```prompt
Walk me through how supplier scoring is currently calculated in this project. Explain the existing rules first without modifying any code.
```

Clicking **Ask Agent** in the top-right corner of any project or task page opens a session preloaded with that page's context.

## Switch Agents or runtimes

You can adjust execution resources mid-session while keeping your full conversation history and linked tasks:

- **Choose a runtime**: Click the runtime name beside the composer, select another online machine, and confirm. If you have unpushed local changes on the previous machine, ask the Agent to push the branch before switching.
- **Switch Agents**: Wait for the current turn and any queued messages to finish, then switch to another model or coding tool.
- **Original runtime offline**: By default, the session waits for the original machine to come back online, or you can click **Switch runtime** to move immediately to another available runner.
- **No Agents available**: Verify that a runtime is online, the coding tool is signed in, and the target Agent is enabled.

## Create tasks from a session

Once you have settled the business rules, acceptance criteria (and any HTML prototype), ask the Runner Agent to turn the discussion into one or more structured tasks:

```prompt
Turn the agreed scoring changes and order approval rules into separate tasks, and leave them unstarted for now.
```

![Discuss requirements with a Runner Agent while the right panel tracks linked tasks and usage](https://static-docs.nocobase.com/v3/studio/sessions-active-en-20261225.webp)

- **Review and start**: Check the generated titles, rules, and acceptance criteria, then click **Start** to hand them to the Lead Agent—or keep them in **Backlog** to launch later.
- **Link existing tasks**: Type `#<task-ID>` in a message to pull existing tasks into the session (for example, `#PM-308 #PM-302 #PM-303`). You can also jump back to the originating session anytime from a task's properties panel.
- **Sessions vs. formal tasks**: A Runner Agent can inspect and even edit code inside a session (explicitly ask if you want a branch pushed or a PR opened), but formal product changes should be turned into tasks so they go through team boards, cross-model review, and [acceptance and merge](../use/accept.md).
- **Git credentials in sessions**: When a project is selected, the Agent uses **personal Git authorization → team/organization connection** and ignores the runner host's local Git login. Existing credentials on the runner host are used only when no project is selected or when accessing repositories not connected in Studio. See [Git credential order](../configure/git.md#git-credential-order).

## Inspect execution details

Expand the execution summary above any Agent reply (such as "Ran 3 commands") to inspect every command run, tool call detail, and which [Skills](../project/skills.md) the Agent loaded—making it easy to verify adherence to team conventions. The right sidebar continuously summarizes token consumption and estimated cost for the session.

![Expand an Agent's execution steps to inspect commands and linked task progress](https://static-docs.nocobase.com/v3/studio/sessions-process-en-20261225.webp)

## Manage linked tasks

When one business topic spans several tasks, you do not need to bounce between project views and task lists—track everything right inside **My Sessions**:

- **See topic progress at a glance**: The left session list displays each session's linked task count alongside a segmented status bar (each segment reflects one task's state). Use the **Needs me** and **In progress** filters at the top to focus on topics currently waiting on you.
- **Ask for a rollup in chat**: Ask the Runner Agent to summarize all linked tasks in the session—what is done, what is in progress, and what is waiting for your decision or acceptance—along with recommended next steps.
- **Scan and jump from the right sidebar**: The right sidebar lists every task linked to the topic with its live status (**In Review**, **In Progress**, **Done**, and so on). Click any task to view details, or jump directly to the full task page to open a live preview, merge a PR, or inspect run history.

## Share a snapshot

Sessions are private by default and run under your own permissions (tasks created from a session inherit normal project permissions). When you want teammates to review a requirements discussion or troubleshooting summary, click **More (`...`) › Share** in the top-right corner, then choose specific members or copy a share link:

![Share a read-only session snapshot with selected members or copy a link](https://static-docs.nocobase.com/v3/studio/sessions-share-en-20261225.webp)

Recipients get a read-only view of the conversation as of the moment you shared it (excluding any turn still in progress). Later messages are not exposed automatically; share again whenever you want to update the snapshot.

## Archive sessions

Archive inactive sessions with <kbd>E</kbd>, and restore them anytime from **Archived** at the bottom-left. By default, Studio **automatically deletes archived sessions after 30 days**. Save lasting business rules and decisions in tasks, the [Knowledge Base](../project/knowledge-base.md), or [Project Memory](../project/project-memory.md).
