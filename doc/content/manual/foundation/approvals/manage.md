---
title: Approval management
description: For approval administrators. See the progress of every approval and request, deal with stuck requests, terminate requests, and hand over to-dos when someone leaves or changes jobs.
---

Approval management is for approval administrators. It shows every approval and request in the application, so you can:

- see which step a request is at and how long it has waited;
- deal with requests that are stuck because no handler was found or a sync failed;
- terminate requests that should not go on;
- hand over to-dos when someone leaves or changes jobs.

Open it in **System settings › Approvals**. If you only handle your own approvals, the [approval center](participate.md) is all you need.

## Permissions you need

On the System settings tab of **System settings › Roles & permissions**, let the role enter the Approvals page, then select the permissions it needs. Select at least one of "View approval flows" and "View all approvals"; with only the page, or only permissions, approval management cannot be opened.

| What you want to do | Permission needed |
| --- | --- |
| View approvals and versions | View approval flows |
| Change flows, use versions, enable approvals | View approval flows, Manage approval flows |
| Choose this environment's handlers for a version that has not had a request | View approval flows, Configure approval participants |
| Delete an unused version, or an approval with no requests | View approval flows, Delete approval flows |
| View all requests | View all approvals |
| Terminate, transfer, assign handlers, retry a sync | View all approvals, Manage approvals |
| Hand over to-dos (Pro) | View all approvals, Hand over tasks |

Changing the handlers of the current version also needs "Manage approval flows".

"Manage approval flows" is equivalent to system administrator permission. Grant it only to system administrators.

## See progress

Open the Items tab to view requests by status. You can also filter by approval, or search by number, title or applicant. Sort by Waiting longest to see the slowest ones first.

![The Items tab of approval management, listing all requests by status with their current step](/assets/manual/foundation/approvals/admin-items.png)

Click a row to open the request and see its details and the comments at each step.

## Deal with stuck requests

### The handler is unavailable

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Open the request, click **Transfer (administrator)** and choose who takes over.

### No handler was found

- **Pro**: the request waits at that step and appears under Needs an assignee. Open it and click **Assign**.
- **Community**: submitting or handling fails with a message. Add a handler, then try again.

Then add members to the role, or change the step's handler, so it does not happen again.

### An external sync failed

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

When an approval result must be sent to an external system and still fails after several attempts, the request's activity shows "External sync failed". The approval itself is not affected. Have the person who maintains the external system restore it, then click **Retry external sync** in the request and confirm that the activity shows "External sync complete".

If you have the "Manage approvals" permission but do not see this button, the message is allowed to be lost and needs no action.

## Terminate a request

Open a request that is in progress or waiting to be revised, click **More actions › Terminate** and enter a reason. The request ends immediately, the applicant is notified, and the reason stays in the activity.

## Hand over to-dos

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

When someone leaves or changes jobs, pass their unhandled to-dos to someone else:

1. Open **Task handover** on the Tools tab.
2. Choose the person handing over and the person taking over. To hand over only some approvals, check them.
3. Review the to-dos in the preview and confirm.
4. More than 200 to-dos are handed over in batches. Keep confirming until none remain.

Keep in mind:

- Only unhandled to-dos move. Copies stay with the original person.
- Later approvals still find people by role, so adjust the roles of the person handing over as well.
- If the person taking over already has a to-do in the same step, the handover cannot go ahead. Choose someone else, or leave out that approval.
- If a request was handled after the preview, preview again before confirming.
