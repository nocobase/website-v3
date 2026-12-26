---
title: My Tasks
metaDescription: Triage tasks by who is waiting in My Tasks, switch across four views including the Agent queue, and stay on top of updates through the Inbox and Following.
---

**My Tasks** gathers every task you own, execute, or follow into one place and groups them by who is currently holding the ball—helping you focus immediately on decisions, replies, and acceptances while keeping visibility into the Agent team's queue and active work.

![Grouped task list on the left with inline handling in the detail pane on the right](https://static-docs.nocobase.com/studio-en-my-issues-20261111-normal-2x.webp)

## Task groups

Tasks are automatically grouped by their current stage and who they are waiting on:

| Group | What appears here |
| --- | --- |
| Following | Tasks you follow, along with new activity from teammates |
| Waiting for you | Items needing your decision, oldest first |
| In progress | Tasks actively moving forward with Agents or team members |
| Waiting for others | Tasks waiting for another owner to reply or accept |
| Backlog | Tasks that have not started yet |
| Done | Tasks completed in the last seven days (collapsed by default) |

Each task appears in only one group. Canceled tasks are hidden by default and can be found with the status filter. The badge number in the sidebar counts tasks and task plans currently needing your attention—not your total task count.

**Waiting for you** brings together everything blocked on you, with clear prompts for each action:

| Prompt | Next step |
| --- | --- |
| Needs your acceptance | [Review the delivery report and merge](accept.md) |
| Needs your reply | [Answer the blocking question](follow-progress.md#answer-blocking-questions) |
| Run failed | [Inspect the failure cause and decide whether to retry](follow-progress.md#run-failures) |
| Plan awaiting confirmation | Check the draft plan and approve or request revisions |
| Ownership handoff | Accept or decline the handoff |

After you handle an item, it stays in place briefly so you can undo or move straight to the next item. In Professional and Enterprise editions with multi-role workflows, filter by **My role** to view tasks where you are the Requester or Development Owner. See [Multi-role workflow](multi-role-workflow.md#requester).

<span id="agent-queue"></span>
<span id="views"></span>

## Switch views

Both **My Tasks** and **Development › Tasks** offer four views, and Studio remembers your last selection:

- **Split**: List and details side by side—ideal for working through your queue one item at a time. When a parent task is still in **Backlog** while a subtask has started, **Split** surfaces that active subtask directly under **In progress** with a link to its parent.
- **Table**: Expands parent and child tasks as a tree alongside key properties—ideal for auditing structure and progress in bulk.
- **Board**: Organizes cards by status column; drag cards to update status.
- **Agent queue**: Groups running, queued, waiting-for-reply, and unstarted tasks by Execution Agent.

![View running, queued, and waiting tasks organized by Agent](https://static-docs.nocobase.com/studio-en-agent-queue-20261111-normal-2x.webp)

Expand any queued task in **Agent queue** to see why it is waiting. To see work across other team members, open **Development › Tasks** and switch to **Agent queue** (only tasks you have permission to access are shown). If tasks frequently wait for free slots, ask an administrator to check [Runtimes](../configure/runtimes.md) capacity and concurrency limits; if a specific Agent rarely gets picked, review its capability description and enabled state in [Agents](../configure/agents.md).

## Filter tasks

Narrow down tasks quickly using the search bar and filters for project, status, priority, label, and **My role**. Filtering by Requester or Development Owner also matches qualifying subtasks directly.

When your cursor is outside a text input, use keyboard shortcuts to move faster:

| Shortcut | Action |
| --- | --- |
| <kbd>J</kbd> / <kbd>K</kbd> or arrow keys | Move to next / previous task |
| <kbd>S</kbd> | Follow or unfollow the selected task |
| <kbd>/</kbd> | Focus search |
| <kbd>C</kbd> | Create a new task |

## Inbox

Click the inbox icon in the top-right corner to review teammate comments, mentions, assignments, and system notifications in one place. Each of the three main entry points has a distinct focus:

| Entry point | What belongs here |
| --- | --- |
| My Tasks | Acceptances, blocking questions, run failures, and ownership handoffs |
| My Sessions | Agent replies, session questions, and permission prompts |
| Inbox | Teammate comments, mentions, assignments, system notifications, and decisions awaiting you |

![Read notifications and open related tasks from the Inbox](https://static-docs.nocobase.com/studio-en-inbox-20261111-normal-2x.webp)

The Inbox provides three views:

- **All**: Every message alongside decisions awaiting you.
- **Decisions**: Items waiting for your action. Requesters can switch **All types** to **Requester decisions** to [confirm requirements, answer questions, and accept deliveries](multi-role-workflow.md#requester) in one place.
- **Notifications**: Informational updates and system messages.

You can also navigate the Inbox with <kbd>J</kbd> / <kbd>K</kbd>. Marking a message read or deleting it only affects your own inbox—it does not complete the underlying task.

## Follow tasks

Click the star icon in the top-right corner of any task you can view (or press <kbd>S</kbd>) to add it to your **Following** group (up to 100 tasks). This lets you track progress at the top of **My Tasks** even when you are not the owner.

To receive notifications on new comments or status changes, toggle notification subscriptions in the task's properties. Configure personal alert channels (sound, desktop notifications, and mobile push) under **Account settings › Notifications** (see [Members and roles](../admin/members-and-roles.md)); for server-side browser push setup and troubleshooting, see [Notifications](../admin/notifications.md).
