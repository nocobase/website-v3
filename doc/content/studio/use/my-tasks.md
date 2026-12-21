---
title: My issues
description: Find tasks you own, execute, or follow, with decisions and acceptance requests first.
---

**My issues** brings together tasks you own, execute, or follow. Questions, deliveries, and execution problems that need your decision appear under **Waiting for you**.

![Choose a task from the grouped list and handle it in the detail pane](https://static-docs.nocobase.com/studio-en-my-issues-20261111-normal-2x.webp)

## Groups

| Group | Content |
| --- | --- |
| Following | Followed tasks and new activity from others |
| Waiting for you | Decisions you need to make, with older requests first |
| In progress | Work moving forward |
| Waiting for others | Tasks awaiting another owner's answer or acceptance |
| Backlog | Work that has not started |
| Done | Tasks completed in the last seven days, collapsed by default |

Each task appears once. Canceled tasks are hidden by default; use a status filter to find them. The sidebar badge counts tasks and task plans that need your attention. It is not a total of all your tasks.

## Handle waiting work

Filter by your role to see tasks where you are the requester or the owner. Requesters can confirm requirements, answer questions, and accept delivery under **Waiting for you** or [Requester decisions in the inbox](inbox.md). The owner starts the task and merges the code after acceptance. See [Workflow](multi-role-workflow.md#requester).

| Prompt | Action |
| --- | --- |
| Needs your acceptance | [Read the report and accept](accept.md) |
| Needs your reply | [Answer the blocking question](answer.md#answer-a-blocking-question) |
| Run failed | Inspect the cause and decide whether to retry |
| Plan awaiting confirmation | Check the draft and confirm or revise it |
| Ownership handoff | Accept or decline responsibility |

After an action, the task stays in place until you select another. Use the offered undo action or move to the next waiting item.

## Views

- **Split**: list and details side by side. Drag the divider to resize them.
- **Table**: view subtasks as a task tree.
- **Board**: group by status and drag cards to change status.
- **Agent queue**: see running and waiting work by Agent.

For example, a parent issue may still be in **Backlog** when a subtask starts. **Split** lists the subtask under **In progress** with a link to its parent. You can also find the subtask by filtering by development owner or requester. **Table** expands the issue tree to show the active subtask.

Studio remembers your view.

<span id="agent-queue"></span>

## Check the Agent queue

Switch to **Agent queue** in **My issues** to see each Agent’s running, queued, waiting, and idle tasks. For work across the team, use the same view in **Issues**. You see only tasks you can access.

![See running, queued, and waiting work by Agent](https://static-docs.nocobase.com/studio-en-agent-queue-20261111-normal-2x.webp)

Expand a queued task to see why it is waiting. If runs often wait for a free slot, ask an administrator to check [runtime capacity and concurrency](../configure/runtimes.md). If an Agent rarely receives work, check its [capabilities and available models](../configure/agents.md).

## Follow a task

Select the star in the task header to follow it, even if you are not its owner. You can follow up to 100 tasks.

## Keyboard shortcuts

Outside an input field:

| Key | Action |
| --- | --- |
| <kbd>J</kbd> / <kbd>K</kbd> or arrow keys | Next / previous task |
| <kbd>S</kbd> | Follow / unfollow |
| <kbd>Enter</kbd> | Open task details |
| <kbd>/</kbd> | Search |
| <kbd>Esc</kbd> | Return to the list |
