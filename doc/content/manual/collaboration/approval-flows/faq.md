---
title: FAQ
description: Common questions from applicants, handlers and approval administrators, and what to do about them.
---

## Applicants and handlers

### An approval is missing from Start an approval

The list shows only enabled approvals you can start. You do not see an approval when it is not enabled, when you are not among its initiators, or when it has never had a version enabled. Ask an approval administrator.

### The network dropped while I submitted. Should I start again?

No. Click **Check status** first: if it finds a request number, your submission went through. Only after confirming that nothing was submitted, click **Retry original submission**, so one matter never ends up as two requests. See [Starting and drafts](participate.md#starting-and-drafts).

### Why is a copied request still unread after I opened it?

Opening a request does not change the read status of a copy. Click **Mark as read** on the card or in the details.

### Where do I change a returned request?

Open it under Started by me in the Todo center. Its status is Returned; change it as the return comment asks and click **Resubmit**.

### The Remind button is unavailable

Reminders are a Pro feature; with Community alone there is no Remind button. In Pro, a request can be reminded once an hour, and a finished request cannot be reminded.

### Why did someone else handle a request I had not looked at yet?

An administrator may have transferred the task or handed over your tasks. A handover moves only open tasks and signer tasks; copies do not move. See [After a handover](participate.md#after-a-handover).

## Approval administrators

### Approvals does not appear in System settings

Under **System settings › Roles & permissions**, on the System settings tab, check View approval flows or View all approvals, or both, in the Approval management row of the role. See [Permissions](reference.md#permissions).

### The applicant's direct manager cannot be chosen as a handler

Approvals does not offer choosing the manager. An approval package that assigns the manager (`manager`) fails the check with `FEATURE_UNAVAILABLE` on the handler's `type`. Use a role (such as Department manager) or named people instead; with Pro, the applicant can also choose the approver in a user field of the form.

### A business collection is missing when importing fields

Importing fields from a business collection is part of the Pro designer. A developer must first register the collection on the application's server, and the person importing needs read data permission on it (a record scope is fine). The approval plugin's own collections and system collections such as users and files cannot be imported. See [Approval request fields](designer.md#approval-request-fields).

### How do I check what data hooks access before enabling?

Review the connections, collections and operations added and removed in the enable confirmation dialog. Collections whose names are decided at run time show as an asterisk; review the hook code and confirm the actual writes in the audit log. See [Hooks](actions-and-extensions.md#hooks).

### A handover has thousands of tasks

There is no need to split it by approval first. Each confirmation moves the oldest 200, the dialog previews the rest, and you confirm again until nothing is left. See [Hand over a person's tasks](manage.md#hand-over-a-persons-tasks-pro).

### After a handover, the previous person still has their copies

A handover moves only open tasks and signer tasks, and copies do not move. The preview says so too.

### What happens to requests in progress when an approval is disabled?

Disabling only closes new submissions. Requests in progress continue on their version until they finish.

### Where can I see approval audit records?

Auditing is off by default. After you configure a destination under `audit.transports` in `config.yml` and restart the application, the Community and Professional editions write JSON Lines files to the configured directory; with the Enterprise edition's Audit logs plugin and a database destination, the records appear under **System settings › Audit logs**. See [Auditing](manage.md#auditing).

## Configuration and deployment

### Community has no New approval button

Community does not create or change approvals in the interface. Write the approval in `approvals/<key>/` in the application repository (a local coding agent can do it), and once the checks and tests pass, restart or deploy the application to import it at startup. The designer and the online Agent come with Pro. See [Create and adjust flows with an Agent](design-with-agent.md).

### The check reports `FEATURE_UNAVAILABLE`

The approval package uses a file, field or option the registered plugins do not provide, such as `env.prod.json`, `notifications.json`, `steps/`, voting or transfer settings in Community. Check the spelling at the reported file, line, column and JSON Pointer. If you need the feature, register the Pro plugin; otherwise remove the setting together with its key, even if its value is `false`. In Community, an approval package with such errors is not imported.

### `config check` says `approvals` is not a known section, and `config set approvals.…` reports `UNKNOWN_KEY`

The application has not registered the approvals section in `server/config/index.ts`. Without it the approval plugin still reads the section, but the configuration commands do not know it; once it is registered, both commands check the approvals settings. See [Configuration and environment variables](reference.md#configuration-and-environment-variables).

### A change to `approvals.ui.packages` in `config.yml` has no effect

When the deployment sets the environment variable `APPROVALS_UI_PACKAGES`, it replaces the whole list in `config.yml`, so change the variable. The same goes for the other `APPROVALS_*` variables: environment variables take precedence.

### Startup fails with `APPROVALS_… is set but empty`

The deployment defines this environment variable without a value. An empty variable neither keeps the value from `config.yml` nor falls back to the default. Remove the variable to use `config.yml`, or give it a value.
