---
title: Approval management
description: Set approval management permissions, view all requests, deal with stuck requests, terminate requests, hand over tasks, and set the application's default approval notifications.
---

In **System settings › Approvals**, approval administrators see every approval and request in the application and deal with the ones that are stuck. If you only handle your own approvals, the [approval center](center.md) is all you need.

## Permissions

On the System settings tab of **System settings › Roles & permissions**, let the role enter the Approvals page, then select its permissions. At least one of "View approval flows" and "View all approvals" is required to open approval management.

| What you want to do | Permission needed |
| --- | --- |
| View approvals and versions | View approval flows |
| Change flows, use versions, enable approvals | View approval flows, Manage approval flows |
| Choose this environment's handlers | View approval flows, Configure approval participants |
| Delete versions or approvals | View approval flows, Delete approval flows |
| View all requests | View all approvals |
| Deal with stuck requests, terminate | View all approvals, Manage approvals |
| Hand over tasks (Pro) | View all approvals, Hand over tasks |

- Changing the handlers of the current version also needs "Manage approval flows".
- "Manage approval flows" is equivalent to system administrator permission. Grant it only to system administrators.

## View all requests

Open the Items tab to view requests by status. You can filter by approval, or search by number, title or applicant. Sort by Waiting longest to see the slowest ones first.

Click a row to open the request and see its details and the comments at each step.

![The Items tab of approval management, listing all requests by status with their current step](https://static-docs.nocobase.com/v3/manual/foundation/approvals/admin-items-20261225.webp)

## Deal with stuck requests

### Reassign as an administrator

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

When a handler is unavailable, open the request, click **Reassign** in the header, and choose the task and the new handler.

- **Separate from handler transfer**: the dialog and activity record it as an administrator reassignment; if no one has acted on the request yet, reassigning does not block the applicant from withdrawing.
- **Follows the people range**: only people allowed by the approval's or step's people range can be chosen; if the recipient already has an open task at the same step, the dialog warns that each task must be handled separately.

### Assign a handler

The two editions behave differently when a handler is vacant:

- **Pro**: by default, the request waits at that step and appears under Needs an assignee. Open it and click **Assign**.
- **Community**: submitting or handling fails with a message. Add a handler, then try again.

Then add members to the role, or change the step's handler, so it does not happen again.

### Retry an external sync

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

When an approval result is sent to an external system and still fails after several attempts, the activity shows "External sync failed". The approval result is not affected.

Have the person who maintains the external system restore it, then click **Retry external sync** in the request and confirm that the activity shows "External sync complete". If the button is missing, the message is allowed to be lost and needs no action.

## Terminate a request

Open a request that is in progress or waiting to be revised, click **More actions › Terminate** and enter a reason. The request ends immediately, the applicant is notified, and the reason stays in the activity.

## Task handover

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

When someone leaves or changes jobs, pass their unhandled tasks to someone else:

1. Open **Task handover** on the Tools tab.
2. Choose the person handing over and the person taking over. To hand over only some approvals, check them.
3. Review the tasks in the preview and confirm.
4. Each batch moves up to 200 tasks. If some remain, keep confirming until all are done.

![Task handover: after you choose who hands over and who takes over, the tasks to move and any active delegation warning are previewed](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-delegate-20261225.webp)

Keep in mind:

- Only unhandled tasks move. Copies stay with the original person.
- If the person handing over has an active delegation, the page tells you. It is not moved with the tasks and does not end automatically, so deal with it separately.
- Later approvals still find people by role, so adjust the roles of the person handing over as well.
- If the recipient is outside a step's people range or already has a task in the same step, the preview lists those tasks separately as skipped with the reason, while the eligible tasks can still be handed over.

## Default notifications

Community and Pro both use the application's default notifications, which you change in **System settings › Notifications › Notification templates**. There are eight built-in kinds:

| Notification | Who receives it |
| --- | --- |
| New task | Handlers |
| Copy | Copied people |
| Approved | Applicant |
| Rejected | Applicant |
| Returned for changes | Applicant |
| Terminated | Applicant |
| Missing assignee (Pro) | Administrators |
| Reminder (Pro) | Handlers |

- **Channels**: in-app messages, email and web push by default. Copies do not send email by default.
- **Language**: each recipient gets their preferred language, and each language's text is saved separately.
- **Field permissions**: fields a recipient cannot see at that step do not appear in the notification.
- **What a change affects**: requests in progress also use the new text. **Restore built-in text** brings back the original.

Pro can [set notifications separately for a flow or node](designer.md#notification-overrides).

## Related documentation

- Override notification templates and channels per flow or node: [Flow designer](designer.md)
- Configure email, in-app, web push, and enterprise IM notification channels: [Notifications](../notifications.md)
- Assign approval administration and designer permissions to roles: [Roles and permissions](../roles-and-permissions.md)
- Troubleshoot missing menus, handoff behavior, and version activation: [FAQ](faq.md)
