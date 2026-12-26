---
title: How the Agent team works
metaDescription: Learn how the Lead Agent and Execution Agents divide work in Studio, including task assignment, cross-model reviews, built-in workflows, parallel isolation, permissions, and automatic recovery.
---

Studio organizes the coding tools your team connects—such as Claude Code, Codex, OpenCode, and Pi—into a coordinated team. The Lead Agent plans and dispatches work, Execution Agents handle design, coding, testing, and review, and people make key decisions and accept deliveries.

## Lead Agent and Execution Agents

| Role | Source | Responsibility |
| --- | --- | --- |
| Lead Agent | Built into Studio, shared across the workspace | Reads progress, assigns each step, and decides what comes next; escalates questions to the owner or submits work for acceptance. Never writes code or merges PRs. |
| Execution Agent | A coding tool installed and signed in on a runtime | Handles design proposals, coding, testing, code review, or CI investigation. Reports results back without changing task status or reassigning work. |

Each **Coding tool · Model** combination represents one Execution Agent. Administrators describe what each Agent excels at—such as architecture design, complex debugging, or code review—under **Good at**.

Administrators pick a primary model for the Lead Agent and can configure a fallback model. If the primary model waits in the queue longer than the configured threshold (120 seconds by default), an idle fallback takes over automatically. If no online runtime supports the primary model, Studio tries the fallback right away.

![Agent list showing model strengths, available runtimes, and the Lead Agent's primary and fallback models](https://static-docs.nocobase.com/studio-en-agents-20261111-normal-2x.webp)

The **Where it runs** column shows which runtimes provide each Agent: shared runtimes serve the whole team, while personal runtimes run only tasks initiated by their owner. See [Runtimes](../configure/runtimes.md). Members can also talk through requirements with Runner Agent in [My Sessions](../join/runner-agent.md) and turn the discussion into a task in one click.

## Task assignment

When a task starts, the Lead Agent dispatches the first step. Whenever an Execution Agent replies, a member leaves a comment, or PR checks update, the Lead Agent reviews the latest state and assigns the next step.

Design, implementation, testing, and troubleshooting go to the Agents best suited for each stage. Every handoff is logged as a comment on the task, recording the assigned Execution Agent, goal, reference materials, completion criteria, and why that Agent was chosen.

![The Lead Agent dispatches a design step with domain references and verification criteria](https://static-docs.nocobase.com/studio-en-req-dispatch-20261111-normal-2x.webp)

Administrators can tune assignment rules or restore defaults anytime under [Configure the Agent team](../configure/agents.md).

## Cross-model code review

Code reviews follow a **cross-model independence rule** by default: Studio prefers a model from a different provider, or—if none is online—a different model from the same provider. A model never reviews code it wrote itself.

When review turns up issues, the Lead Agent sends the feedback back to the implementing Agent to fix. The loop repeats until automated checks and independent review both pass, after which the Lead Agent writes a delivery report for acceptance.

![Codex fixes issues caught by checks while Claude completes an independent code review](https://static-docs.nocobase.com/studio-en-review-thread-20261111-normal-2x.webp)

## Built-in execution workflow

A task's workflow defines its execution stages. Under the default Standard workflow, the Lead Agent coordinates four stages:

| Stage | How it progresses | Built-in skills |
| --- | --- | --- |
| Design | Produces a concise plan when changes span multiple modules, alter data schemas, or touch concurrency or permission boundaries. Small, clear-cut changes skip straight to coding. | `studio-workflow`, `studio-approach` |
| Develop and verify | Implements the agreed plan and runs verification; any scope expansion requires checking with the Lead Agent first. | `studio-development` |
| Check and review | Runs automated checks and an independent review; returns issues to the developer until checks and review both pass. | `studio-development`, `studio-review` |
| Deliver for acceptance | Once the PR satisfies review and required checks, compiles a delivery report and submits it to the task owner. | `studio-workflow`, `studio-comment-style` |

When human judgment is needed, the Lead Agent sets the task to **Blocked** and lists the exact questions. When everything is ready to verify, it sets the task to **In review** with a delivery report. Execution Agents never change task status themselves. Teams can also package review checklists or testing standards as [Skills](../project/skills.md) shared globally, per project, or per repository. To customize stages, see [Workflows](../project/workflows.md).

## Parallel task isolation

Multiple tasks run concurrently across runtimes in complete isolation. Follow-up steps on the same task prefer the original runtime so they reuse its workspace and build cache. If that runtime is at full concurrency, low on memory, or CPU-overloaded, another eligible runtime can take over after a 90-second queue wait. If the original runtime is offline, low on disk, or out of quota, another runtime takes over immediately. See [Scheduling rules](../configure/runtimes.md#runtime-selection).

| Mechanism | Behavior |
| --- | --- |
| Task isolation | Each task gets its own working directory and branch, defaulting to `agent/<task-id>`. |
| In-task concurrency | Only one step modifies code at a time. Read-only steps—such as reviews and CI investigations—run in separate copies alongside active development. |
| Capacity and overload protection | Each runtime defaults to 3 concurrent slots and can be tuned to match hardware and model quotas. When CPU, memory, or disk crosses a threshold, the runtime pauses new claims and resumes automatically once resources recover. Urgent tasks claim slots first. |
| Dependencies | Tasks with unfinished prerequisites or subtasks wait automatically and resume once dependencies clear. |
| Continuous execution | Online runtimes continuously claim queued work without manual supervision. |

![The Agent queue showing active runs, queued items, and tasks waiting on dependencies](https://static-docs.nocobase.com/studio-en-agent-queue-20261111-normal-2x.webp)

## Permission boundaries

Tasks waiting on human action automatically float to the top of **My Tasks**:

| Situation | Task status | What the owner does |
| --- | --- | --- |
| Business rule or trade-off needs confirmation, or access/secrets are missing | Blocked | Answer the question or supply the missing information or access. |
| No suitable Agent is online, or a step still fails after switching Agents | Blocked | Clear the blocker or adjust the assignment. |
| PR has passed automated checks and independent review | In review | Review the delivery report and preview, then merge or request changes. |

Studio enforces three permission boundaries on Agents:

- **Inherited permissions**: Agents act on behalf of the requester and never exceed that person's permissions.
- **Repository guardrails**: Execution Agents can commit, push, and open PRs on task branches, but cannot rewrite pushed history or bypass protected branch rules on your Git host.
- **Human sign-off**: The Lead Agent never marks tasks **Done** or **Canceled** and never merges PRs. Merging code, approving deployments to protected environments, and managing members are always human actions.

See [Members and roles](../admin/members-and-roles.md) for the full permission model.

## Failure recovery

| Situation | Automatic handling |
| --- | --- |
| Failed checks or PR conflicts | The Lead Agent dispatches fixes; if three consecutive commits still fail, it notifies the task owner. |
| Same step fails twice | Studio switches to another eligible Agent and retries; if it fails again, the task is marked **Blocked**. |
| Coding tool hits a rate limit | When a reset time is available, Studio preserves the session and workspace and resumes once quota resets. The owner can also switch Agents or runtimes at any time. |
| Runtime overloaded or offline | Overloaded runtimes pause new claims and resume once resources recover; when a runtime goes offline, work returns to the queue for another eligible runtime. |
| Queued unclaimed for 24 hours | The run fails automatically and notifies the owner to retry, reassign, or cancel. |
| Repeated agent handoffs | Comment-triggered runs default to a limit of 20 per task every 24 hours; once reached, Studio pauses and asks the owner whether to continue. |
