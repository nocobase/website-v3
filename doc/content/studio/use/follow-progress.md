---
title: Follow progress
metaDescription: Understand task states, inspect task details, run history, and active specs, add requirements via comments, and handle blockers, run failures, and handoffs.
---

Once a task is running, its detail page shows which Agent is working on which runtime, what the Lead Agent plans next, and where your input is needed. You can clarify rules, answer blocking questions, or step in when a run fails. When delivery is ready, move on to [Accept and merge](accept.md).

## Task states

Studio uses six fixed task states that projects cannot add, remove, or rename:

<div class="states" aria-label="Backlog to In Progress, round-trip between In Progress and In Review, then Done"><span class="st-pill"><span class="si backlog"></span>Backlog</span><span class="arrow">→</span><span class="st-pill"><span class="si progress"></span>In Progress</span><span class="arrow">⇄</span><span class="st-pill"><span class="si review"></span>In Review</span><span class="arrow">→</span><span class="st-pill"><span class="si done"></span>Done</span></div>
<div class="states" aria-label="Round-trip between In Progress and Blocked; unfinished tasks can be Canceled"><span class="st-pill"><span class="si progress"></span>In Progress</span><span class="arrow">⇄</span><span class="st-pill"><span class="si blocked"></span>Blocked</span><span class="arrow">·</span><span>Unfinished task</span><span class="arrow">→</span><span class="st-pill"><span class="si cancel"></span>Canceled</span></div>

| State | Meaning |
| --- | --- |
| Backlog | Not started yet; does not run automatically |
| In Progress | The Agent team is actively working on the task |
| Blocked | Waiting for information, a business decision, or an external condition |
| In Review | Delivery submitted and awaiting acceptance by the owner |
| Done | Accepted, or all linked PRs merged |
| Canceled | No longer moving forward |

Members with task edit permission can change states manually. The Lead Agent only transitions tasks among **In Progress**, **Blocked**, and **In Review**, and Execution Agents never change task states. A **Backlog** task must be explicitly started before the Lead Agent picks it up—mentioning an Agent with `@` in a comment does not bypass starting the task. After a task is **Done** or **Canceled**, the owner can still [reopen it](accept.md#reopen) via a comment.

## Task details

![The task summary shows who is working right now and what happens next](https://static-docs.nocobase.com/v3/studio/task-detail-en-20261225.webp)

| Section | What it shows |
| --- | --- |
| Now | Live execution status: active Agent, runtime, or current waiting reason |
| Next | The next step scheduled by the Lead Agent |
| Needs you | Questions, confirmations, run failures, or acceptance requests with action buttons |
| Delivery report | Scope of changes, verification results, and acceptance criteria |
| Properties | Owner, executor, priority, labels, workflow, and dates |

**Description** records task requirements, **Code & previews** groups linked PRs, check results, and preview links, and **Activity** displays conversations by default (switch to **All** to view full system events). If the task has subtasks, you can track each subtask's status directly on the detail page. For project-wide progress, see [Manage projects](../project/settings.md#project-overview).

## Run history

Open the **Runs** tab to inspect every Agent execution—status, duration, transcript—along with token usage and estimated cost summarized by model at the top:

![Inspect each run's Agent, status, duration, and execution transcript](https://static-docs.nocobase.com/v3/studio/task-runs-en-20261225.webp)

When requirements evolve during discussion, the Lead Agent consolidates the latest confirmed rules into **Current spec**, which you can review in **Runs** and verify against during acceptance.

| Action | Purpose |
| --- | --- |
| View transcript | Read the detailed execution steps and output |
| View full prompt | Inspect the exact context sent to the Agent |
| Stop | Request that the active run stop (existing code edits are not automatically reverted) |
| Retry | Launch a new run automatically linked from the previous record |

When automatic retries occur, open the run record to see the duration, outcome, and failure reason of each attempt; total duration covers all attempts. For team-wide spending and model consumption, see [Usage](../project/usage.md).

## Comments and notes

- **Comment**: Add requirements, reply to questions, or `@` a specific Agent. Comments wake the mentioned Agent and task executor.
- **Note**: Leave internal team context without waking any Agent.
- **Reply**: Continue a threaded discussion under a specific comment to preserve context.
- **Ask Agent**: Clicking **Ask Agent** in the top-right opens a private session preloaded with the current task context—handy for investigating a blocker or change impact on your own. Post conclusions back as a task comment when you want the team to see them.

```prompt
After a supplier is suspended, existing orders must remain viewable and allow receiving goods. Only block creating new orders. Please adjust accordingly.
```

Requirement changes affect downstream planning and implementation. If you only want to discuss options without modifying code yet, state that clearly in your comment.

## Answer blocking questions

When an Agent needs a business ruling or an external dependency, the task appears under **My Tasks › Waiting for you** with a **Needs you** card listing the exact question:

1. Read the **Needs you** card; click **View latest Lead Agent note** if you want more background.
2. Click **Reply** and provide your business decision or missing context in the thread.
3. Once sent, the Lead Agent automatically resumes development based on your answer.

![A blocked task clearly lists the business question awaiting the owner's reply](https://static-docs.nocobase.com/studio-en-req-blocked-20261111-normal-2x.webp)

```prompt
All orders from tier C suppliers require purchasing manager approval regardless of amount. Other suppliers continue to follow the amount threshold.
```

If you are unsure which option to choose, ask the Agent to lay out alternatives and their trade-offs first.

> [!WARNING] Never paste secrets or credentials into comments
> When a task needs API keys, database passwords, or other sensitive values, provide them through project **Agent run variables** or environment configuration—never in comments or notes. See [Manage projects](../project/settings.md).

<span id="run-failures"></span>

## Handle run failures

**Run failures**: Open **Runs** to inspect the specific failure cause (such as a transient network error, exhausted model quota, or an offline runtime). After automatic retries are exhausted, the decision card at the top offers actions to retry, reassign, or stop retrying. Restore any external dependency or runtime before retrying; when possible, the Lead Agent also tries reassigning the failed step to another suitable Agent.

**Comment-triggered run cap**: By default, each task allows up to 20 Agent comment-triggered runs per 24 hours (administrators can adjust this in [Agents](../configure/agents.md)). Once the cap is reached, Studio pauses automatic triggers and notifies the owner. Check whether the Agent is stuck in a loop retrying the same fix; when you are ready to proceed, continue from the task page or post a fresh, concrete instruction.

## Handoffs and stopping runs

**Ownership handoff**: When ownership is handed off to you, Agent execution pauses automatically until you respond:

- **Accept**: Become the current owner and continue answering questions or handling acceptance.
- **Decline**: Return the task to the previous owner (if that account is disabled, you retain ownership and the task remains paused).

**Personal runtime requests**: When another teammate triggers work on your task that requires your personal runtime, Studio prompts you for confirmation first. The run enters your machine only if you accept; declining cancels execution. See [Runtimes](../configure/runtimes.md) for personal runtime visibility and scope.

**Stop an active run**: Clicking **Stop** in **Runs** interrupts the active execution. Review completed work and any partial edits first, then post a comment telling the Agent how to proceed next.
