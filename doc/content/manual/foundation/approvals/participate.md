---
title: Approval center & daily tasks
metaDescription: "Day-to-day guide to NocoBase 3 Approval center: the five workspace views, manual CC read state, all actions, withdraw vs. cancel, transfer/add signer/admin reassignment, Agent pre-review, and print/export."
---

Every signed-in member can open **Approvals** from the main sidebar by default—no extra page permission is required. The workspace automatically scopes every list to the signed-in user so people only see requests they started, need to act on, already handled, or were copied on.

![Approval center Waiting for me view with the dedicated sidebar on the left and pending request cards with summary fields on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals-center-v2.webp)

## Dedicated workspace and five views

Opening **Approvals** switches the sidebar to a focused approval navigation covering all daily tasks:

- **+ Start approval**: Lists all active approvals the current user is allowed to submit, grouped by category. When a flow allows drafts, you can save halfway and resume later.
- **Waiting for me**: Groups pending tasks by approval type with live counts. Each card surfaces the applicant, current step, and key summary fields (such as order amount, discount rate, and customer) so reviewers can prioritize at a glance.
- **Started by me**: Organizes your own requests across **All, In progress, Drafts, and Finished**, highlighting returned or withdrawn requests waiting for revision and resubmission.
- **Handled by me**: History of every request you approved, completed, or transferred, along with its final outcome.
- **Copied to me**: Filter by All, Unread, or Read. **Only the copied recipient manually marks an item read or unread**—simply opening a link to inspect a request never clears the unread badge, and you can toggle read state even after the request finishes.

> [!TIP] Top-bar pending badge
> Alongside the main sidebar badge, you can ask your Coding Agent to enable the optional top-bar approval button, which shows the combined count of your pending tasks and any vacant delegation seats.

## Request detail and all actions

Opening any request brings together the multi-step progress bar, the form fields editable at your step, action controls, and the full activity timeline:

![Approval detail page showing the step progress bar, comment and decision controls on the left, and the Agent pre-review note on the right timeline](https://static-docs.nocobase.com/v3/manual/foundation/approvals-doc.webp)

### Core actions

| Action | Who uses it | Behavior & rules |
| --- | --- | --- |
| **Approve / Reject** | Approval step assignees | Core voting actions (admins can configure per step whether comments are required and whether rejection is allowed). Final outcomes display as **Approved / Rejected** |
| **Complete** | Handle step assignees | For non-voting execution steps such as finance payout, receiving goods, or contract stamping—completing moves the flow forward |
| **Return** | Approval or handle assignees | Requires a reason; routes back to the **applicant**, **previous step**, or **any previously visited step** based on flow settings |
| **Comment** | Participants | Posts a public note on the timeline without changing flow state |
| **Remind** (Pro) | Applicant / Admin | Sends a reminder notification to all current pending assignees |
| **Terminate** | Document administrator | Force-closes an in-progress or pending-revision request (requires a reason and writes an audit log entry) |

### Withdraw vs. Cancel

NocoBase 3 draws a clear line between pulling a request back to edit and ending it for good:

- **Withdraw**: Returns an in-progress request to the applicant's **To revise** state—**the request is not closed**. The applicant can edit fields and resubmit (controlled by flow policy: by default allowed before the first step acts, or configurable to allow anytime before completion or disable entirely). If event hooks reserved leave balance or inventory on submission, withdrawing keeps that hold in place and adjusts it on resubmission.
- **Cancel**: **Permanently ends** the request as **Canceled**. It can no longer be edited or resubmitted, and any reserved balance or stock is released immediately.

### Transfer, add signer, and admin reassignment (Pro)

- **Transfer**: The current assignee hands their main task to a colleague (can be disabled per step). Once transferred, someone has acted on the task, so the applicant can no longer use pre-action withdrawal.
- **Add signer (before / after)**: Temporarily bring in a colleague to review **before** you decide (control returns to you once they finish) or **after** your approval before moving to the next step.
- **Admin reassignment**: A document administrator changes the assignee of an open task directly. Unlike a personal transfer, **admin reassignment does not take away the applicant's pre-action withdrawal window**, and both the timeline and audit log clearly record who reassigned whose task to whom.
- **Candidate restrictions**: When a step restricts eligible candidates, transfers, added signers, admin reassignments, and bulk handovers all enforce that list on the server.

## Pre-review, printing, and export (Pro)

- **Business Agent pre-review**: Paired with [Business Agents](../business-agents.md), an approval assistant can automatically inspect linked orders, customer credit, payment history, or stock levels—or respond when a reviewer asks—and post risk findings as a pre-review note on the timeline (shown above). Regardless of the note, **approving, rejecting, returning, withdrawing, canceling, and transferring always require a human**.
- **Print approval record**: Any submitted request (excluding drafts) can be printed from **More actions** in the top-right corner with all rounds and timeline events included. Use the built-in layout or bind custom Word / PDF templates via [Template printing](../template-print.md), matching templates by request status (for example, pending-revision requests omit a completion timestamp and stay distinct from canceled ones).
- **Export activity log (CSV)**: Export the complete multi-round approval history as CSV from **More actions** for archiving and compliance.
