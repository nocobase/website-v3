---
title: Record lifecycles
metaDescription: Declare record state machines, transition guards, conditional branching, time triggers, parallel child flows, and version isolation in NocoBase.
---

**Record lifecycles** manage how business records—such as orders, purchase requests, tickets, and contracts—move through stages and coordinate across teams. Every state, allowed transition, guard condition, and time trigger is declared in application code so the UI, scheduled jobs, business agents, and APIs enforce the same rules and record every step.

## Core capabilities

NocoBase ships a single-record lifecycle engine in the open-source foundation, plus parallel child-process coordination starting in Professional:

![Sales order detail drawer showing record lifecycle transition history from Draft through In approval and Approved to Shipped, with actor, timestamp, and note at every step](https://static-docs.nocobase.com/v3/manual/foundation/lifecycle-order-detail-v2.webp)

| Capability | What it provides |
| --- | --- |
| **State machine & concurrency guards** | Declare stages, valid transitions, and pre-checks (who can act and what fields are required). Concurrent actions on the same record allow only one valid transition |
| **Branching & after-commit effects** | Route records by fields such as amount or category; fire notifications or external syncs only after state commits, with automatic retries |
| **Time triggers** | Declare overdue rules right inside the lifecycle definition (for example, remind sales 7 days after shipment and escalate to finance at 30 days) with no separate cron script |
| **Versioned definitions & history** | Updating a definition never disrupts records already in flight—they finish on the version they started with, and every transition is logged |
| **Parallel child flows (Pro+)** | Split complex stages into independent child lifecycles (legal review, finance check, fulfillment), settle the parent by policy (all, any, or threshold), and handle collaborative cancellation and crash recovery |

## Boundaries with approvals and schedules

- **Record lifecycles**: Full state machine and parallel child flows from record creation to completion.
- **Approvals**: Human review steps on a record (sequential, unanimous, any-one, delegation, CC); an approval can serve as one stage inside a lifecycle.
- **Scheduled jobs**: Recurring batch maintenance or sync jobs (such as daily reconciliation); see [Scheduled jobs](schedules.md).

## Ask your Coding Agent to add a record lifecycle

Lifecycles do not use a fixed admin screen—your coding agent declares them in code via Skills and renders status indicators, available actions, and transition history directly on your business detail page:

```prompt
Add a lifecycle for Sales Orders:
- Stages: Draft, Pending approval, Approved, Shipped, Paid, Completed, plus cancellation before shipping.
- Orders over $100,000 require approval first. If unpaid 7 days after shipment, remind the sales rep every weekday at 9 a.m.; at 30 days, reassign to the finance manager.
- Show the current stage, allowed actions, and full transition history on the order detail page.
```

For cross-department parallel child flows (Pro+), describe the parallel branches and settlement rule:

```prompt
When a purchase order is submitted, launch parallel Legal review and Finance review child flows that can each request revisions and resubmit independently.
Advance the purchase order once both succeed; if either fails or the order is withdrawn, cancel the remaining branch and show the execution graph and branch progress on the detail page.
```

## Related docs

- Recurring background jobs and queues: [Scheduled jobs](schedules.md)
- Multi-channel alerts on transitions: [Notifications](notifications.md)
- Developer references: [Develop › Business workflows](../../core/developing-apps/lifecycle.md) · [Lifecycle coordination](../../core/using-plugins/collaboration/lifecycle-coordination.md)
