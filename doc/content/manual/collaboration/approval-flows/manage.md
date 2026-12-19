---
title: Manage approval requests
description: View every approval request, terminate requests, handle requests that need a handler and failed external syncs, hand over a person's tasks, set notification texts, turn on auditing and configure config.yml, and see what Community and Pro each offer.
---

Approval management is under **System settings › Approvals** (`/settings/approvals`) and has these tabs:

| Tab | Address | Contents | Permission needed |
| --- | --- | --- | --- |
| Flows | `/settings/approvals/flows` | Every approval and its versions, with each approval's enable switch | View approval flows |
| Items | `/settings/approvals/items` | Every approval request | View all approvals |
| Tools (Pro) | `/settings/approvals/tools` | Handover by person | View all approvals and Hand over tasks |

People with View approval flows land on Flows, others on the approval request list; people with neither permission do not see the item.

The actions on this page need the permissions below, checked in the Approval management row on the System settings tab of **System settings › Roles & permissions**:

| Permission | What it allows |
| --- | --- |
| View all approvals (`view` on `approvalFlows.documents`) | View every approval request and its details, with every field used shown read-only |
| Manage approvals (`manage`) | Terminate requests; with Pro also transfer (administrator), assign handlers, retry external sync, and remind without the frequency limit |
| Hand over tasks (`handover`, Pro) | Hand over a person's tasks; also requires View all approvals |

Manage approvals and Hand over tasks can be granted only to people, never to Agents. See [Reference](reference.md#permissions) for the full list.

## The approval request list

The approval request list (`/settings/approvals/items`) has status tabs for In progress, Returned, Finished and All. Filter by approval and version, search by number, title or applicant, and sort by longest waiting, latest submitted or latest finished. Filters and the page number are kept when you return from the details. With View all approvals but not View approval flows, you cannot filter by approval and version.

Each row shows the request title, its approval, the applicant, the status, the current step and its handlers, how long it has waited, and the version. Click a row to open the approval details, where an administrator with Manage approvals can use **Terminate** in the header; Pro adds **Transfer (administrator)** and **Assign**.

## Terminate

Click **Terminate** in the approval details and enter a reason, which is required. The request ends at once with the status Terminated. The reason is recorded in the request's activity and the audit record, and the applicant is notified. Only requests in progress or returned for changes can be terminated.

## Requests that need a handler (Pro)

In Community, when a step finds no handler, for example because a role has no members, the submission or action fails (`NO_ASSIGNEE`) with a message, and someone must assign people to the step first.

Once the Pro plugin is registered, approvals without `settings.onEmpty` send such requests to an administrator to assign a handler, and the request waits at that step; requests already in progress that later reach a step without handlers do the same. To keep the earlier behavior, set `"onEmpty": "fail"` in the version's `flow.json`. With Manage approvals, these requests appear under Needs a handler in the approval request list (`/settings/approvals/items?status=unassigned`).

Open the request and click **Assign** to choose a person, and the request continues. To keep it from happening again, add people to that step in the designer or add members to the role.

## Failed external syncs (Pro)

When a hook's write to another database fails and its automatic retries are used up, the approval details' activity shows External sync failed. After the target database's connection and permissions are restored, an administrator with Manage approvals clicks **Retry** on the original request. For the prerequisites, checking the result and receipt cleanup, see [Writes to other databases](operations.md#writes-to-other-databases-pro).

## Hand over a person's tasks (Pro)

When someone leaves or changes jobs, use **Hand over** on the Tools tab to move their open tasks to another person:

1. Choose the person handing over (people who are disabled can be chosen) and the person taking over (only active people, and not the same person). Optionally check only some approvals; with none checked, all are included.
2. Once both are chosen, a preview appears: the number of open tasks, how many are main tasks and how many are signer tasks, and the requests, approvals, nodes and task types in this batch.
3. Review it and confirm. A message says how many tasks were handed to the new person.

Keep in mind:

- **Copies do not move with a handover** and stay with the person handing over. Tasks without a handler and finished tasks do not move either.
- Later steps pick their handlers by role when a request reaches them, so adjust the roles of the person handing over as well.
- When the person taking over already has the same kind of task at the same step, the preview lists the conflicting requests and tasks and the confirm button is unavailable. Choose another person, or remove those approvals and preview again.
- **More than 200 tasks are handed over in batches**: each confirmation moves the oldest 200, the dialog stays open and previews the rest, and you confirm again until nothing is left. Do the same when one approval has thousands of tasks; there is no need to split them by approval first. Each batch makes other writes wait, so schedule large handovers outside business hours.
- If someone handles one of the requests after the preview, the confirmation cancels the whole batch and says the requests have changed. Preview again before confirming.
- If the page does not respond after you confirm, keep the dialog open and confirm again with the same content. If you cannot tell the result, check the requests' activity and both people's tasks first.

## Notification texts

The approval notification kinds (new task, needs a handler, copy, approved, rejected, returned for changes, terminated by an administrator, plus reminder with Pro) are in the Approvals group under **System settings › Notifications › Notification kinds**. The texts set here are the application-wide defaults:

1. Click a notification to open it, change its title and body per language under Text, and use **Insert variable** to add variables such as the request title, node name or comment. The preview below shows the result with sample data.
2. Click **Save**; notifications sent afterwards use the new text, including those of requests in progress. Restoring the built-in text returns to the default.

- When a text uses a variable this notification does not have, the preview reports unknown variables and the text cannot be saved. Remove it, or use one of the variables listed by Insert variable.
- Each language is saved separately. If the preview still shows another language after you switch, that language has no custom text yet.
- For texts specific to one approval (Pro), use the designer's Notifications tab, where approval, handling and CC nodes can also have their own; see [Notifications](designer.md#notifications).

To check whether notifications were delivered, see [Reconcile notifications](operations.md#reconcile-notifications).

## Auditing

Auditing is off by default, and administrator actions are then recorded only in each request's activity. After you configure an audit destination in `config.yml` and restart the application, the following actions are written to the audit log under the `approvalFlows` resource: terminating (with the reason), enabling and rolling back versions, deleting versions and approvals, changing settings, adding people to a version and importing approval packages. Pro also records assigning handlers, handing over tasks (the people handing over and taking over and the count; previews are not recorded), retrying external sync, and creating, changing and copying versions.

```yaml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl # the actual file name carries the date, such as logs/audit.2026-12-14.000000.jsonl
```

- **Community and Professional editions**: audit records are written only to files, and the application has no page for them. Read the JSON Lines files in the configured directory, one record per line, with an `action` such as `approvalFlows.terminate` or `approvalFlows.handover`. In a handover record, `source` is the person handing over and `targets` holds the person taking over and the number of tasks moved; in a termination record, `targets` holds the request number and the reason. Only one application instance may write to a directory, so give each instance its own path.
- **Enterprise edition**: register the [Audit logs](../../../core/using-plugins/application-support/audit-logs.md) plugin and add a `driver: database` destination under `audit.transports`. Then filter and export the records by action, resource and actor under **System settings › Audit logs**.

## config.yml configuration

The application-wide approval settings are in the `approvals` section of `config.yml`. Restart the application after changing them:

```yaml
approvals:
  import:
    enabled: true # import from the approvals directory at startup
    activate: auto # in import-only mode, auto selects a delivery that passes the checks and manual waits for review
  # Pro settings
  editable: false # whether the designer and Agents may change definitions; true by default in development
  agent: true # whether the online Agent may create approvals and change candidate versions
  # env:
  #   file: prod # read people from env.prod.json
```

Community accepts only the import settings, such as `import` and `dir`; a Pro setting fails with `FEATURE_UNAVAILABLE` and the application does not start. Environment variables such as `APPROVALS_IMPORT_ACTIVATE` take precedence over `config.yml`. An `APPROVALS_*` variable that is set but empty stops the application from starting; remove it or give it a value. See [Reference](reference.md#configuration-and-environment-variables) for every setting, its environment variable and how to register the section.
