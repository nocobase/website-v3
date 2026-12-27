---
title: Raise a request
metaDescription: Create Studio tasks through an Agent conversation or manual form, with clear business rules, HTML prototypes, acceptance criteria, and task dependencies.
---

Give Studio clear business goals, rules, and acceptance criteria, and the Lead Agent handles dispatching development and verification to the right Execution Agents. When a request is still taking shape, refine it in a conversation first; when the scope is already settled, fill in the form and launch right away.

## Create from a conversation

Use an Agent conversation when requirements still need discussion or edge cases need to be worked out:

1. Click **New task** in **My Tasks**, the task list, or a project—or press <kbd>C</kbd> from any list view.
2. Describe the business problem you want to solve and attach screenshots or reference files as needed.
3. Answer the Agent's clarifying questions, then review the structured title, requirements, and acceptance criteria it produces.
4. Click **Start** to hand the task to the Agent team, or choose **Not now** to leave it in **Backlog**.

![Create a task through an Agent conversation](https://static-docs.nocobase.com/studio-en-new-task-20261111-normal-2x.webp)

```prompt
Show each supplier's score and tier in the supplier list. Buyers should be able to filter by tier, and suspended suppliers must not be allowed to receive new orders.
```

If you have already hammered out the plan in a standalone session, you can turn that discussion directly into tasks—see [My Sessions](../join/runner-agent.md).

## Create manually

When the scope is already crisp, switch to **Fill in manually** inside the new-task dialog:

1. Enter a title and description, and confirm the target project and owner.
2. Choose **Start now** or **Later**.
3. Click **Create and start** or **Create**.

![Fill in a task's title, requirements, and start option directly](https://static-docs.nocobase.com/studio-en-manual-task-20261111-normal-2x.webp)

In Professional and Enterprise editions, if a business stakeholder confirms requirements and accepts delivery while a developer starts execution and merges code, assign the Requester and Development Owner separately when creating the task. See [Multi-role workflow](multi-role-workflow.md#requester).

## Write clear requirements

You do not need to prescribe the technical implementation—focus on unambiguous business facts and boundaries:

| Element | Example |
| --- | --- |
| Goal | Buyers need a quick way to spot high-risk suppliers |
| Business rule | All tier C supplier orders require approval, regardless of amount |
| Acceptance scenario | Placing a small order with a tier C supplier triggers approval |
| Scope | Applies only to new orders; historical orders are not re-triggered for approval |
| References | Follow the Supplier Scoring Sheet in the Knowledge Base, or attach an approved HTML prototype |

**Prototype UI changes in HTML first**: Layouts, column order, and form interactions are hard to get right from text alone. Ask an Agent in [My Sessions](../join/runner-agent.md) to generate a single-file HTML prototype, iterate on it using Studio's **Page preview** (see [Knowledge Base](../project/knowledge-base.md)), and attach the approved prototype to the task to cut down on rework. When multiple approaches are viable, ask the Agent to outline options and their trade-offs before starting implementation.

## Subtasks and dependencies

Once a task starts, the Lead Agent automatically plans design, coding, review, and verification—you do not need to manually break down every technical step. Split work into subtasks only when parts of a larger initiative need independent acceptance or phased delivery:

- Add subtasks manually on the task page, or ask an Agent to draft a subtask breakdown from the parent task.
- Phased subtasks automatically wait for earlier phases to complete.
- Set **Predecessors** in task properties so a task waits until its dependencies are completed or canceled before starting.

Priority influences queue pickup order. To track execution or intervene after a task starts, see [Follow progress](follow-progress.md).
