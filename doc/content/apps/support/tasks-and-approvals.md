---
title: Tasks and external issues
description: Hand the work a ticket needs from colleagues to tasks, and let tasks follow issues on GitHub, Linear, Jira and NocoBase Studio.
---

A ticket often needs work from people who are not on it, such as asking engineering to confirm a bug. Record that work as a **task** and link it to the ticket. For decisions that need a supervisor, such as a refund, use [approvals](approvals.md).

## Tasks

A task's number starts with T-. It has a title, a description, an owner, a due time and linked tickets, and its status is **Not done** or **Done**. You can comment on a task and @mention colleagues.

- **Create**: create a task in **Tasks** in the ticket's right pane, and it is linked to the ticket automatically. You can also create one in **Tasks** in the sidebar and link tickets to it. A task can be linked to several tickets.
- **Link existing task**: choose **Link existing task** in the ticket's **Tasks**.
- **Follow an external issue**: choose **From an integration** to link or create an item on GitHub, Linear, Jira or NocoBase Studio; see [Follow external issues](#follow-external-issues) below.

**Tasks** in the sidebar has three views: **My tasks**, **Not done** and **Done**. You are notified when a task is assigned to you and when someone @mentions you in a task.

When a task is done, a line is added to the timeline of each linked ticket, and the ticket's owner is notified (**Task on your ticket completed**). In the ticket list, tickets with an unfinished linked task carry a mark, and the next step in the [ticket summary](summary-and-drafts.md#ticket-summary) also reminds you to follow it up.

By default, support agents can create tasks and work on tasks they own or created; supervisors can work on and delete every task.

![The task list, showing my tasks with their due times and linked tickets](https://static-docs.nocobase.com/v3/apps/support/tasks.webp)

## Follow external issues

A bug a customer reports often has to be fixed by engineering on GitHub, Linear, Jira or NocoBase Studio. A task can **follow** an item on these platforms: when the item is closed, the task is completed automatically and the ticket's owner is notified, so they know they can reply to the customer.

### Connect a platform

Connect platforms in the **Tasks** group of **System settings › Connections**:

| Platform | What it can follow | What you fill in |
| --- | --- | --- |
| **GitHub** | Issues and pull requests | An access token |
| **Linear** | Issues | An API key |
| **Jira** | Work items | The site address, account email and API token |
| **NocoBase Studio** | Issues | The server address (with the application path) and an API key |

GitHub, Linear and Jira can be set up with a webhook, so changes on the platform sync over at once. You can also go without it: the system reads on a schedule, at most once every five minutes for each item. NocoBase Studio uses only scheduled reads.

A GitHub connection can also set the **Repositories the agent may read**, which [ticket investigation](investigation.md) uses to look up issues, pull requests, releases and code; see [Ticket investigation](investigation.md#github).

### Create or link an item

In **Tasks** in the ticket's right pane, choose **From an integration**:

- **Link an existing item**: paste the link of an issue or pull request. On GitHub the option is **Link an issue or pull request**.
- **New issue**: choose the platform and the repository, team or project, fill in a title and description, and optionally choose an assignee on the platform and attach files (GitHub does not support attachments). You choose the repository or project each time; there is no default.

The system creates a task that follows the item and links it to the current ticket. An item can be followed by only one task; when several tickets report the same bug, link that one task to all of them. The [ticket assistant](ticket-assistant.md) can also draft an issue for you, which you check before clicking create.

### What the platform decides

- **The platform decides**: the task's title, description and status. When the item is closed on the platform, the task is completed automatically; when it is reopened, the task reopens too. These fields cannot be changed in NocoSupport.
- **Stays in NocoSupport**: the task's owner, due time and linked tickets.

An external task has no page of its own; opening it shows a dialog with the content and a link to the platform. Discussion happens on the platform. New comments on the platform are written as internal notes on the linked tickets that are not done.

When the task is done, a line is added to the timeline of each linked ticket and the ticket's owner is notified, as with an ordinary task.

### When sync goes wrong

- **The item can no longer be read** (it was deleted, or the token lost access): the task's row shows a warning, and the task's owner is notified once (**Task lost its issue**). The system keeps trying to read it.
- **The connection itself fails** (the token expired, a rate limit was hit, or the platform is unavailable): the error shows on the connection page, the tasks stay as they are, and syncing resumes by itself once it recovers.

Disconnecting deletes the token and the webhook secret. Tasks that were following items keep the content last read, and syncing continues when you reconnect with the same connection.

### What is sent out

Only what you choose to send is sent: creating an issue sends the task's title and description and the files you attach. Ticket content is not sent to these platforms, and NocoSupport does not write comments on them. When ticket investigation reads GitHub, it sends only the search terms the model picks from the ticket, and only to the repositories you allow it to read.

## When a ticket is waiting on a task

NocoSupport has no separate "waiting on internal" status: the ticket stays Open, and the mark in the list and the next step in the summary remind you what it is waiting for. The timeline entry and the notification tell you when you can carry on.
