---
title: Multi-role workflow
metaDescription: Split Requester and Development Owner roles in Professional and Enterprise editions to separate requirements confirmation, business acceptance, and code merging.
---

Many teams split responsibilities so business stakeholders define requests and verify outcomes while engineers start development and merge code. In Studio Professional and Enterprise editions, you can assign a **Requester** and a **Development Owner** separately on each task so confirmation, business Q&A, acceptance, and merging each sit with the right person.

::figure multi-role-workflow | The requester confirms requirements and accepts delivery, while the development owner starts execution and completes the merge.

<span id="requester"></span>

## Role responsibilities

In Community Edition, a single task owner handles takeover, starting development, acceptance, and merging. Professional and Enterprise editions add **Confirm requirements** and **Accept delivery** stages on either side of the workflow canvas, separating business sign-off from code delivery:

![Enterprise workflow canvas with separate requirements confirmation, start, delivery acceptance, and merge stages](https://static-docs.nocobase.com/studio-guide-en-roles-20261127-9cb2501adb88.webp)

Consider a purchasing request—block new orders for suspended suppliers while still allowing goods receipt on existing orders—where the purchasing manager is the **Requester** and an engineer is the **Development Owner**:

- **Requester** (defaults to the task creator): Reviews the description and acceptance criteria, answers business questions during development, and accepts or returns the business outcome after delivery.
- **Development Owner**: Takes over the task, starts Agent execution once requirements are confirmed, and reviews PR checks and code review before merging code after business acceptance. If no Development Owner is chosen at creation time, Studio applies the project's [default development owner](../project/workflows.md).

When one person holds both roles, they can start development and merge directly without extra handoff steps.

When two people split the roles, Studio enforces clear permission boundaries:

- The Requester cannot reassign the Development Owner or change the task's development workflow.
- The Development Owner cannot reassign the Requester or bypass business acceptance to merge or complete the task.
- A project lead or member with project management permission can reassign either role when needed.

## Confirm requirements and start development

Both roles share the same live stage bar at the top of the task, showing who needs to take over or start, when Agents are running, and who handles acceptance and merging next:

1. **Development Owner takes over**: Open the assigned task in **My Tasks** and click **Take over** to accept responsibility.
2. **Requester confirms requirements**: Open the task from **Requester decisions** in the [Inbox](my-tasks.md#inbox), verify the description and acceptance criteria, and click **Confirm requirements**. Editing the task description while in **Backlog** requires confirming again.

   ![The requester reviews acceptance criteria and clicks Confirm requirements](https://static-docs.nocobase.com/studio-guide-en-confirm-20261127-348234208ba1.webp)

3. **Development Owner starts development**: Once requirements show as confirmed, click **Start** so the Lead Agent begins execution using the project's [workflow](../project/workflows.md).

   ![With requirements confirmed, the development owner can start execution](https://static-docs.nocobase.com/studio-guide-en-start-20261127-05c759dfe470.webp)

## Answer questions and accept delivery

**Answer business questions during development**: If an Agent hits a rule question mid-run (for example, whether goods can still be received on orders placed before suspension), the task stays **In Progress**. The Requester can reply directly from **Requester decisions**, posting the ruling into task comments so the Agent continues. A Development Owner who knows the rule can also reply on the Requester's behalf inside the task.

**Business acceptance or send back**: Once the task moves to **In Review**, the Requester opens the delivery report and live PR preview from **Requester decisions** and verifies both scenarios using the same suspended supplier—new orders are blocked, while existing orders placed before suspension still allow receiving goods. Click **Accept** if everything matches; click **Send back** and note which step failed (with screenshots if helpful) to return the task to **In Progress** for fixes.

![The requester chooses Accept or Send back while the development owner waits to merge](https://static-docs.nocobase.com/studio-guide-en-accept-20261127-a2c5dc91ed1b.webp)

**Merge and complete**: Until the Requester clicks **Accept**, the stage bar shows the task waiting on business acceptance and the merge/complete actions stay disabled for the Development Owner. After acceptance, the Development Owner verifies checks and code review and completes [Accept and merge](accept.md).

If a new PR is linked after business acceptance, the Requester must accept again. When the Development Owner sends a task back for changes that affect business behavior, check **Require the requester to accept again**.

## Edition availability

| Edition | Role model |
| --- | --- |
| Community | Single task owner handles starting, Q&A, acceptance, and merging |
| Professional / Enterprise | Supports separate Requester and Development Owner roles with stage-gated handoffs |

To configure default workflows, default development owners, and custom workflows, see [Workflows](../project/workflows.md).
