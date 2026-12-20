---
title: Manage approval requests
description: View all approval requests, terminate requests, handle requests waiting for a handler and failed external sync, hand over a person's to-dos, set notification texts, turn on auditing and configure config.yml; learn the management capabilities of Community and Pro.
---

Approval management is in **System settings › Approval management** (`/settings/approvals`), with these tabs:

| Tab | URL | Contents | Permission needed |
| --- | --- | --- | --- |
| Flows | `/settings/approvals/flows` | All approvals and their versions, and each approval's enable switch | View approval flows |
| Items | `/settings/approvals/items` | All approval requests | View all approvals |
| Tools (Pro) | `/settings/approvals/tools` | Handover by person | View all approvals and handover by person |

When opened, people with "View approval flows" land on the "Flows" tab, and others land on the request list; people with neither do not see this setting.

The actions on this page need the following permissions, checked in the "Approval management" row on the "System settings" tab of **System settings › Roles and permissions**:

| Permission | What it allows |
| --- | --- |
| View all approvals (`view` on `approvalFlows.documents`) | View all requests and their details, with every field used shown read-only |
| Manage approvals (`manage`) | Terminate requests; with Pro, also transfer (as administrator), assign handlers, retry external sync, and remind without the rate limit |
| Handover by person (`handover`, Pro) | Hand over by person; also needs "View all approvals" |

"Manage approvals" and "Handover by person" can only be granted to people, not to Agents. For the full permission list, see [Command line and configuration](../../../core/using-plugins/approvals/cli.md#permissions).

## Approval request list

The request list (`/settings/approvals/items`) has tabs by status: "In progress", "Returned", "Finished" and "All". You can filter by approval and version, search by number, title or applicant, and sort by longest waiting, most recently submitted or most recently finished. Filters and the page number are kept when you return from the details. With only "View all approvals" and not "View approval flows", you cannot filter by approval and version.

Each row shows the request title, its approval, the applicant, status, current step and handlers, waiting time and version. Click a row to open the request details. Administrators with the "Manage approvals" permission can **Terminate** from the details header, and run [custom actions](../../../core/using-plugins/approvals/actions.md) that allow administrators; Pro also has **Transfer (administrator)** and **Assign handler**.

![The "Items" tab of approval management, listing all requests by status with their current step](/assets/manual/foundation/approvals/admin-items.png)

## Terminate

Click **Terminate** in the request details; a reason is required. The request ends immediately with the status "Terminated"; the reason is written to the request's activity and the audit record, and the applicant receives a termination notification. Only requests that are in progress or returned can be terminated.

## Requests waiting for a handler

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

In Community, when a step finds no handler (for example, a role with no members), the submission or handling fails outright (`NO_ASSIGNEE`). The person acting sees a message, and the step needs people before anyone can continue.

Once the Pro plugin is registered, approvals without `settings.onEmpty` instead send the step to an administrator to assign, and the request waits at that step; requests in progress that later reach a step without handlers are handled the same way. To keep the previous behavior, set `"onEmpty": "fail"` in the version's `flow.json`. With the "Manage approvals" permission, these requests appear under **Needs a handler** in the Items tab (`/settings/approvals/items?status=unassigned`).

Open the request and click **Assign handler** to choose someone; the request moves on. To keep it from happening again, add people to the step in the designer, or add members to the matching role.

## Failed external sync

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

When a hook fails to write to an external database and the automatic retries are used up, the request's activity shows "External sync failed". After the target database's connection and permissions are restored, an administrator with the "Manage approvals" permission clicks **Retry** on the original request. For the prerequisites of retrying, checking the result and receipt cleanup, see [Cross-database writes](operations.md#cross-database-writes).

## Handover by person

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

When someone leaves or changes jobs, use **Handover by person** on the "Tools" tab to hand their open to-dos to another person:

1. Choose the person handing over (disabled users can be chosen) and the person taking over (only active users, and not the same person). You can check only some approvals; with none checked, all are included.
2. Once both are chosen, a preview appears automatically: how many open to-dos there are, how many are main tasks and how many added-signer tasks, and the requests, approvals, nodes and types in this batch.
3. Review and click Confirm. On success, a message tells you how many to-dos went to the person taking over.

Keep in mind:

- **Copies do not move with a handover**; they stay with the person handing over. Tasks without handlers and finished tasks are not moved either.
- Later steps determine handlers by role when the request reaches them, so also adjust the roles of the person handing over.
- When the person taking over already has a to-do of the same kind in the same step, there is a conflict: the preview lists the conflicting requests and tasks, and the Confirm button is unavailable. Choose a different person, or remove those approvals and preview again.
- **More than 200 to-dos are handed over in batches**: each confirmation moves the earliest 200; the dialog stays open, previews the rest automatically, and you confirm again until none remain. Do the same for a single approval with thousands of to-dos; you do not need to split by approval first. Each batch makes other writes queue, so schedule large handovers outside peak hours where possible.
- If someone handles one of the requests after the preview, the whole batch is canceled on confirmation with a message that the requests have changed; preview again and then confirm.
- If the page does not respond after you confirm, do not close the dialog; confirm again with the same content. If you cannot confirm the result, first check the requests' activity and both people's to-dos.

## Notification texts

The approval notification types (new to-do, waiting for a handler, copy, approved, rejected, returned for changes, terminated by administrator, plus reminder with Pro) are in the "Approvals" group of **System settings › Notifications › Notification types**. What you set here is the application-wide default text:

1. Click a notification type to open its details. Under "Text", change the title and body per language, use **Insert variable** to insert variables such as the request title, node name and comment, and preview with sample data below.
2. Click **Save**. Notifications sent afterwards use the new text, including those for requests in progress. **Restore built-in text** goes back to the default.

- When a text uses a variable this notification type does not have, the preview shows "Template contains unknown variables" and you cannot save; remove it, or replace it with a variable listed in "Insert variable".
- Each language is saved separately. If the preview still shows another language's text after you switch languages, that language has no custom text yet.
- For texts specific to one approval (Pro), set them on the designer's "Notifications" tab; approval, handling and CC nodes can also have their own. See [Notifications](designer.md#notifications).

To check whether notifications were delivered, see [Notification reconciliation](operations.md#notification-reconciliation).

## Audit

Auditing is off by default; while it is off, administrator actions are recorded only in each request's activity. After you configure an audit target in `config.yml` and restart the application, the following actions are written to the audit record with the resource `approvalFlows`: termination (with reason), activating and rolling back versions, deleting versions and approvals, changing settings, adding people to a version, and importing approval packages. Pro also records assigning handlers, handover by person (the person handing over, the person taking over and the count; previews are not recorded), retrying external sync, and creating, changing and copying versions.

```yaml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl # the actual file name includes the date, for example logs/audit.2026-12-14.000000.jsonl
```

- **Community and Pro**: auditing only writes files, and there is no viewing page in the application. Read the JSON Lines files in the configured directory, one record per line, with `action` such as `approvalFlows.terminate` or `approvalFlows.handover`. In a handover record, `source` is the person handing over and `targets` are the person taking over and the number moved; in a termination record, `targets` are the request number and the reason. Only one application instance can write to a directory; with several instances, give each a different path.
- **Enterprise**: register the [Audit logs](../../../core/using-plugins/application-support/audit-logs.md) plugin and add a `driver: database` target to `audit.transports`, then filter and export by action, resource and operator in **System settings › Audit logs**.

## config.yml settings

Application-level approval settings are in the `approvals` section of `config.yml`; restart the application after changing them:

```yaml
approvals:
  import:
    enabled: true # import new versions from the approval directory at startup
  # dir: approvals # the approval directory, relative to the application root
  # The following are Pro settings
  # env:
  #   file: prod # read people from env.prod.json instead of env.json
  # agent: true # whether the online Agent can create approvals and change candidate versions
```

Community recognizes only the import settings; Pro settings cause `FEATURE_UNAVAILABLE`, and the application does not start. Environment variables (such as `APPROVALS_IMPORT` and `APPROVALS_DIR`) take precedence over `config.yml`; an `APPROVALS_*` variable that is set but empty prevents the application from starting, so remove the variable or give it a value. The removed `draft`, `activateOnSave`, `editable` and `import.activate` no longer take effect, and the startup log says so; `import.only` is deprecated and no longer limits imports. For every setting and how to register the configuration section, see [Command line and configuration](../../../core/using-plugins/approvals/cli.md#configuration-and-environment-variables).
