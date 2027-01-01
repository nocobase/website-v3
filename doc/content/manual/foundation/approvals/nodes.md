---
title: Node types
description: "Approval node types in NocoBase 3: start, approve, handle, branch, parallel approval, CC, and subflow, covering handler rules, voting modes, allowed actions, and field permissions."
---

An approval flow is composed of typed nodes. In the Pro designer, click **+** between steps on the canvas to add nodes, or ask a local/online Agent to configure them in `flow.json`.

## Start

The Start node controls how a request enters the flow and global behavior for the approval:

- **Initiators and drafts**: allow everyone or specific roles/people to submit, and configure whether applicants can save drafts.
- **Withdrawal rules**: decide whether applicants can withdraw a running request (by default only before anyone acts; transfers and added signers count as actions).
- **Deduplication (Pro+)**: merge repeated approval steps when the same person appears consecutively or multiple times.
- **Vacant handlers and applicant-as-handler**: define what happens when no handler matches (**When no handler is found**: fail, route to administrator to assign, or auto-approve) and when the resolved handler is the applicant themselves. Approvals created in the Pro designer write `"onEmpty": "admin"` by default; older versions that omit `onEmpty` keep failing with `NO_ASSIGNEE` even after upgrading to Pro rather than switching implicitly.

## Approve

### Handler rules

On an approval or handling node, click **Add people**. You can combine several options.

| Group | Option | Who handles it |
| --- | --- | --- |
| Related to the applicant | Superiors | Direct superior, or N levels up |
| Related to the applicant | Department leaders | Own department, or N levels up |
| Related to the applicant | Department members | Own department, or N levels up |
| Specific people | Users with a role | Whoever holds the role then |
| Specific people | Specific users | Chosen people, this environment only |
| Specific people | Leaders or members of specific departments | People in the chosen departments, this environment only |
| From the form | User field | Whoever the applicant picks |

- When a department has no head, **When nobody leads it** decides whether to **Look further up** or **Treat as vacant**. If the applicant leads the department, the head of the department above handles the request.
- Choosing by department or superior needs the departments plugin and a primary department for the applicant. **Direct superiors first** also needs the direct superiors feature of the Enterprise edition. In Community, a [local Agent](agent.md#configure-approvals-with-a-local-agent) sets these rules in the approval package; with Pro you can also pick them in the designer.
- **Per-environment people**: **Specific users** and departments chosen by name in the designer are stored for the current environment only and omitted from exported `flow.json`. Someone with "Configure approval participants" can replace any step's default people in the current environment; the step shows **Modified in this environment** and provides **Restore default**.
- Click **Preview users** and pick a person under Preview as if started by to see who would handle that person's request and how they were found.

![Settings of the manager review node: the open Add people menu with its three groups of options, next to Preview users](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-assignee-20261225.webp)

> [!NOTE]
> With the departments plugin enabled, relative department and superior rules (such as the applicant's department leader or direct superior) pass offline checks and repository builds. Departments picked by specific ID differ across environments and should be configured per environment; see [Environment isolation for flows and handlers](../../../develop/app/approvals/definition.md#environment-isolation-for-flows-and-handlers).

### Approval methods

When several people approve together, choose what counts as approved:

| Method | What counts as approved |
| --- | --- |
| Any one | One person approves |
| Everyone | All approve, optionally in order |
| By ratio or by count | Your ratio or number is reached |

### Allowed actions and people range

Set, one by one, whether this step can reject, return, transfer, delegate and add signers, and whether a comment is required. If the application has [custom approval actions](../../../develop/app/approvals/extensions.md#custom-approval-actions), turn them on here too.

Click **Set people** to limit who can receive transfers, be added as a signer, or take over tasks through administrator reassignment and handover. You can set a default range for the whole approval on the start node (including **Exclude the applicant**) and override it on individual steps; "Specific users" in a range is stored separately per environment.

![Allowed actions on the finance review node: reject, return, custom actions, transferring with people range, delegation and adding signers](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-actions-20261225.webp)

### Field permissions

On a node's Fields tab, set each field to hidden, read-only, editable or required.

- Starting and revising after a return are set separately.
- New fields are editable when starting and revising, and read-only in other steps. Set confidential fields to hidden in the steps that should not see them.
- Everyone in the same step sees the same fields. Split it into two steps when people need to see different content.

![The Fields tab of the finance review node, where each field can be hidden, read-only, editable or required](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-permissions-20261225.webp)

## Handle

A Handle node is for completing business tasks or filling in additional form fields rather than voting to approve or reject.

- Uses the same handler resolution rules and field permissions as Approve nodes.
- Handlers fill in editable fields and click **Complete** (comment optional by default) to move the request to the next step; returning can also be enabled if needed.

## Branch

A Branch node evaluates conditions from left to right and routes the request down the first matching branch:

- Conditions can reference form fields (`values.<field>`), applicant attributes, or outcomes and values of earlier steps (including parallel approval branch counts and subflow output fields; multi-select values support set operators `contains any` / `contains all` / `contains none of`).
- Always keep a fallback **Else / Default** branch at the end so requests that match no explicit condition still have a defined path.

## Parallel approval

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

A **Parallel approval** (`parallel`) node asks multiple departments or roles to review the same request simultaneously and merges their decisions into one combined result (for example, parallel Legal, Finance, and Security reviews on a vendor contract). For several people answering the same review step, use a single Approve node with `Everyone` or ratio/count voting; for a separate form with its own flow, use a [Subflow](#subflow).

![Parallel approval node in the flow designer: Legal, Finance, and conditional Security branches on the canvas, with join settings on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-parallel-20261231.webp)

- **Branches**: requires at least two branches, each containing one Approve node with its own handlers, approval method, allowed actions, field permissions, events, and notifications. Nesting handle, CC, condition, subflow, or further parallel nodes inside a branch is not allowed.
- **Participation conditions**: each branch can declare an optional `when` condition evaluated once upon entering the step. Unlike a Branch node, a condition that cannot be evaluated (such as comparing an empty field) **includes** the branch and notes it in Activity so a missing value never silently skips a review. If no branch participates, the step is skipped and the flow continues.
- **Join rule and short-circuiting**:
  - **All branches** (`all`, default): every participating branch must approve; the first rejection settles the step as not approved.
  - **Any branch** (`any`): the first branch approval passes the step; it fails only when every participating branch rejects.
  - **End once the result is certain** (`shortCircuit`, enabled by default): closes remaining branch tasks as soon as the outcome is decided; turn it off to wait for every participating branch.
- **When branches do not approve**: choose whether to **reject** the request, **return** it to the applicant, or **continue** with outcome `rejected` so downstream branches can react. All rejected branches, reviewers, and comments are combined in Progress, Activity, and notifications.
- **Returns and multi-branch tasks**: returning from any branch immediately returns the request to the applicant or a step before the parallel node (never to another branch). If the same person appears in multiple branches, each branch creates a separate task that is never deduplicated.
- **Downstream results**: later condition branches and subflows can read the parallel outcome (`approved`, `skipped`, or `rejected`), approved/rejected/total branch counts, and individual branch outcomes.

## CC

A CC node notifies stakeholders for visibility without blocking the approval flow:

- Recipients can be roles, specific people or the applicant. With the departments plugin, they can also be department members, department heads and superiors.
- CC steps only support **hidden** or **read-only** field permissions—confidential fields set to hidden are excluded from both the page and notification content.
- Recipients read the request under **Copied to me** and click **Mark as read**.

## Subflow

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

A **Subflow** (`subflow`) node starts another approval within the same application, waits for it to finish, and then continues, returns, or ends the parent request (for example, starting a Petty cash request during an Overseas trip approval, or starting a Seal use approval during a contract flow).

![Subflow node in the flow designer: configuring the target approval, applicant, start mode, and input field mappings](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-subflow-20261231.webp)

- **Target approval**: pick any approval in the same application that has a usable current version; disabled approvals can still be started by a subflow step. Referenced approvals cannot be deleted, and disabling or switching their version warns about the parent approvals that depend on them.
- **Applicant and start mode**:
  - **Applicant**: defaults to the parent's applicant, or resolves from a user field, role, department, or per-environment specific user; must resolve to exactly one active user or the step enters the administrator [Subflow issues](manage.md#handle-subflow-issues) queue.
  - **Submit automatically** (`auto`, default): submits the mapped input directly; if the data fails validation, it creates a draft for the subflow's applicant instead.
  - **The subflow's applicant completes and submits it** (`manual`): notifies the subflow's applicant and creates a draft marked **To submit** under **Started by me › Drafts** (required when the child has unmappable required fields such as subtables).
- **Input and output field mapping**: map fields between the parent and child approvals (subtables cannot be mapped). Selected output fields can write back to parent fields or stay as step results for later conditions and subflows. Note that **everyone who can view the parent request sees the returned step results**, even without access to the child request—avoid exposing confidential fields.
- **Lifecycle and failure policies**:
  - Returning the child for revision keeps the parent waiting on the same child document; withdrawing or ending the parent ends its open child as well.
  - **If rejected** (`onRejected`): reject the parent, return it to its applicant, or continue with outcome `rejected`.
  - **If canceled, terminated, or draft discarded** (`onCancelled`): cancel the parent or return it to its applicant.
- **Simulation**: when simulating a flow with a subflow step in the designer, specify how the subflow ends and what results it returns to preview downstream branches.

To register custom waiting flow nodes for external systems via an extension plugin, see [Develop › Extension development](../../../develop/app/approvals/extensions.md#custom-flow-nodes).
