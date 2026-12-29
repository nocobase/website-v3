---
title: Node types
description: "Approval node types in NocoBase 3: start, approve, handle, branch, CC, and subflow, covering handler rules, voting modes, allowed actions, and field permissions."
---

An approval flow is composed of typed nodes. In the Pro designer, click **+** between steps on the canvas to add nodes, or ask a local/online Agent to configure them in `flow.json`.

## Start

The Start node controls how a request enters the flow and global behavior for the approval:

- **Initiators and drafts**: allow everyone or specific roles/people to submit, and configure whether applicants can save drafts.
- **Withdrawal rules**: decide whether applicants can withdraw a running request (by default only before anyone acts; transfers and added signers count as actions).
- **Deduplication (Pro+)**: merge repeated approval steps when the same person appears consecutively or multiple times.
- **Vacant handlers and applicant-as-handler**: define what happens when no handler matches (**When no handler is found**: fail, route to administrator to assign, or auto-approve) and when the resolved handler is the applicant themselves.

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
| Specific people | Leaders or members of specific departments | People in the chosen departments |
| From the form | User field | Whoever the applicant picks |

- When a department has no head, **When nobody leads it** decides whether to **Look further up** or **Treat as vacant**. If the applicant leads the department, the head of the department above handles the request.
- Choosing by department or superior needs the departments plugin and a primary department for the applicant. **Direct superiors first** also needs the direct superiors feature of the Enterprise edition.
- Click **Preview users** and pick a person under Preview as if started by to see who would handle that person's request and how they were found.

![Settings of the manager review node: the open Add people menu with its three groups of options, next to Preview users](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-assignee-20261225.webp)

> [!NOTE]
> Maintain approvals that choose people by department or superior in the target environment's designer. Offline checks and repository builds do not load the departments plugin and department IDs differ across environments, so these rules cannot be built with the application repository; see [Environment isolation for flows and handlers](../../../develop/app/approvals/definition.md#environment-isolation-for-flows-and-handlers).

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

- Conditions can reference form fields (`values.<field>`), applicant attributes, or outcomes of earlier steps.
- Always keep a fallback **Else / Default** branch at the end so requests that match no explicit condition still have a defined path.

## CC

A CC node notifies stakeholders for visibility without blocking the approval flow:

- Recipients can be roles, specific people, the applicant, or organization members/leaders (Pro+ with the department plugin).
- CC steps only support **hidden** or **read-only** field permissions—confidential fields set to hidden are excluded from both the page and notification content.
- Recipients read the request under **Copied to me** and click **Mark as read**.

## Subflow

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

When a step needs to wait on an external compliance check, parallel sub-process, or nested workflow before resuming the main approval, plugins can register a custom node type on the approval engine and resume the step once the sub-process completes. For server and client node registration contracts, see [Develop › Extension development](../../../develop/app/approvals/extensions.md#custom-flow-nodes).
