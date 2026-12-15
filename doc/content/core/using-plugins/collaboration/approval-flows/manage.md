---
title: Manage approval requests
description: View every approval request, terminate requests, handle requests that need a handler, hand over a person's tasks, reconcile notifications, turn on auditing and configure config.yml.
---

Approval management is under **System settings › Approvals** (`/settings/approvals`) and has two tabs: Approvals lists every approval request, and Flows lists every approval and its versions. It opens according to your permissions: people who can view all approval requests land on Approvals, everyone else on Flows.

The actions on this page need the approval request permissions, granted under **System settings › Roles & permissions**:

| Permission | What it allows |
| --- | --- |
| `view` on `approvalFlows.documents` | View every approval request and its details, with every field used shown read-only |
| `manage` on `approvalFlows.documents` | Transfer (administrator), assign handlers, terminate, retry external sync, and remind without the frequency limit |
| `handover` on `approvalFlows.documents` | Hand over a person's tasks; also requires `view` |

`manage` and `handover` can be granted only to people, never to Agents.

## The approval request list

The Approvals tab (`/settings/approvals/list`) has status tabs for In progress, Returned, Finished and All. Filter by approval and version, search by number, title or applicant, and sort by longest waiting, latest submitted or latest finished. Filters and the page number are kept when you return from the details.

Each row shows the request title, its approval, the applicant, the status, the current step and its handlers, how long it has waited, and the version. Click a row to open the approval details, where an administrator can use **Transfer (administrator)**, **Assign** and **Terminate** in the header.

## Terminate

Click **Terminate** in the approval details and enter a reason, which is required. The request ends at once with the status Terminated. The reason is recorded in the request's activity and the audit record, and the applicant is notified. Only requests in progress or returned for changes can be terminated.

## Requests that need a handler

When a step finds no handler, for example because a role has no members, the request goes to an administrator to assign one, as the approval's settings specify, and waits at that step. The number of these requests appears on the Approvals tab; use `/settings/approvals/list?status=unassigned` or the filter on the tab to see only them.

Open the request and click **Assign** to choose a person, and the request continues. To keep it from happening again, add people to that step in the designer or add members to the role.

## Hand over a person's tasks

When someone leaves or changes jobs, click **Hand over** in the top right of the Approvals tab to move their open tasks to another person:

1. Choose the person handing over (people who are disabled can be chosen) and the person taking over (only active people, and not the same person). Optionally check only some approvals; with none checked, all are included.
2. Once both are chosen, a preview appears: the number of open tasks, how many are main tasks and how many are signer tasks, and the requests, approvals, nodes and task types in this batch.
3. Review it and confirm. A message says how many tasks were handed to the new person.

Keep in mind:

- **Copies do not move with a handover** and stay with the person handing over. Tasks without a handler and finished tasks do not move either.
- Later steps pick their handlers by role when a request reaches them, so adjust the roles of the person handing over as well.
- When the person taking over already has the same kind of task at the same step, the preview lists the conflicting requests and tasks and the confirm button is unavailable. Choose another person, or remove those approvals and preview again.
- **More than 200 tasks are handed over in batches**: each confirmation moves the oldest 200, the dialog stays open and previews the rest, and you confirm again until nothing is left. Each batch makes other writes wait, so schedule large handovers outside business hours.
- If someone handles one of the requests after the preview, the confirmation cancels the whole batch and says the requests have changed. Preview again before confirming.

## Reconcile notifications

Approval notifications are delivered person by person after an action on a request completes. Nothing persistent resends them between the approval and the notification platform, so a process that exits midway can miss some. When the business requires reliable delivery:

1. Receive each enabled channel once with a test account and check the language, visible fields, deduplication and the request link. The default email channel sends only the title and body and does not turn in-app links into email links.
2. From each round's tasks and events, list who should have been notified. People with the event turned off, without an available channel, or disabled or deleted are not included.
3. Find each person's record in the notification log. For built-in events, the per-person key is `approvalFlows:<run>:<event>:<fact>:user:<user>`. When a record exists, check the delivery status of each channel and retry failed deliveries in the notification platform.
4. Mark entries without a record as unconfirmed and hand them to an authorized maintainer. Do not resend with a different key, and do not run the approval again to send a notification. While a request is in progress, you can send a reminder within your permissions.

## Auditing

Auditing is off by default, and administrator actions are then recorded only in each request's activity. After you configure an audit destination in `config.yml` and restart the application, the following actions are written to the audit log under the `approvalFlows` resource: terminating (with the reason), assigning handlers, handing over tasks (the people handing over and taking over and the count; previews are not recorded), retrying external sync, enabling and rolling back versions, creating, changing, copying and deleting versions, deleting approvals, changing settings, adding people to a version and importing approval packages.

```yaml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl # the actual file name carries the date, such as logs/audit.2026-12-14.000000.jsonl
```

- **Professional edition**: audit records are written only to files, and the application has no page for them. Read the JSON Lines files in the configured directory, one record per line. Only one application instance may write to a directory, so give each instance its own path.
- **Enterprise edition**: register the [Audit logs](../../application-support/audit-logs.md) plugin and add a `driver: database` destination under `audit.transports`. Then filter and export the records by action, resource and actor under **System settings › Audit logs**.

## config.yml configuration

The application-wide approval settings are in the `approvals` section of `config.yml`. Restart the application after changing them:

```yaml
approvals:
  editable: false # whether the designer and Agents may change definitions; true by default in development
  import:
    enabled: true # import from the approvals directory at startup
    activate: auto # in import-only mode, auto selects a delivery that passes the checks and manual waits for review
  agent: true # whether Agents may create approvals and change candidate versions
  # env:
  #   file: prod # read people from env.prod.json
```

Environment variables such as `APPROVALS_IMPORT_ACTIVATE` take precedence over `config.yml`. An `APPROVALS_*` variable that is set but empty stops the application from starting; remove it or give it a value. See [Reference](reference.md#configuration-and-environment-variables) for every setting, its environment variable and how to register the section.
