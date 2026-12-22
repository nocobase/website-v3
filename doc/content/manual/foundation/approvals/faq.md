---
title: FAQ
description: Common questions from applicants, handlers and approval administrators about using approvals, and how to resolve them.
---

## Applicants and handlers

### An approval is missing from "Start an approval"

Only enabled approvals you can start are listed. You cannot see an approval that is not yet enabled, or one whose applicants do not include you; contact an approval administrator.

### The network dropped while I was submitting. Should I start again?

No. First click **Check status**: if a number is found, the request was submitted; only after confirming it was not submitted, click **Retry original submission**. This avoids submitting two requests for the same thing. See [Start and save drafts](participate.md#start-and-save-drafts).

### Why is a copied request still unread after I opened it?

Opening a request does not change a copy's read status; click **Mark as read** on the card or in the details.

### Where do I make changes after a request is returned?

Open it from "Started by me" in the approval center. Its status is "Returned"; make changes according to the return comment and click **Resubmit**.

### The remind button is unavailable

Reminders come with Pro; with Community alone, there is no such button. With Pro, a request can be reminded only once an hour, and a finished request cannot be reminded.

### Why did someone else handle a request I had not looked at yet?

An administrator may have transferred the task to someone else, or done a task handover. A handover moves only to-dos and added-signer tasks in progress; copies do not move with it. See [Changes after a handover](participate.md#changes-after-a-handover).

## Approval administrators

### "Approvals" does not appear in System settings

On the "System settings" tab of **System settings › Roles & permissions**, check at least one of "View approval flows" or "View all approvals" in the role's "Approvals" row. See [Permissions](../../../core/using-plugins/approvals/cli.md#permissions).

### How do I have the applicant's department head or superior approve?

When the application has the departments plugin enabled (the default application template enables it), click **Add condition** under a node's approvers in the designer and choose "Reference person's primary department leaders" or "Reference person's superiors". The reference person is the applicant. The applicant needs a primary department, and the departments involved need a head. See [Handlers](designer.md#handlers). If you do not see these options, check that the departments plugin is enabled.

Approvals delivered from the application repository cannot use this yet: `check --offline`, `approvals test` and `pnpm build` report `FEATURE_UNAVAILABLE`. Use a role (such as "Department manager") or specific people instead. See [Choose people by department or superior](../../../core/using-plugins/approvals/files.md#choose-people-by-department-or-superior).

### A collection is missing when importing fields

Importing fields from a business collection comes with the Pro designer. A developer must first register the collection on the application server, and the person importing needs read data permission on it (a record scope is allowed). The approval's own tables and system tables such as users and files cannot be imported. See [Approval request fields](designer.md#approval-request-fields).

### How do I check which data hooks will access when enabling?

Review the added and removed connections, tables and operations in the enable confirmation dialog. Tables whose names are decided dynamically show as an asterisk; review the hook code, and verify the actual writes from the audit records. See [Hooks](../../../core/using-plugins/approvals/hooks.md).

### A task handover has thousands of to-dos

You do not need to split by approval first. Each confirmation moves the earliest 200; the dialog previews the rest automatically, and you confirm again until no more remain. See [Task handover](manage.md#task-handover).

### After a handover, the original person's copies are still there

A task handover moves only to-dos and added-signer tasks in progress; copies do not move with it, and the preview notes this too.

### I delivered a new version. Why do new requests still follow the old one?

Every delivery only creates or reuses a candidate version and never takes effect automatically. Choose **Use this version** in the candidate's row menu in the version history, or in the header of its version page. Requests already started continue on their original version. See [A person chooses to use every delivery](versions.md#a-person-chooses-to-use-every-delivery).

### A deleted candidate version did not come back after a restart

The same delivery is processed only once, and deleting a candidate created by a delivery discards that delivery. To get it back, deliver a definition with different content or people; with Pro you can also import the approval package explicitly.

### Using an earlier version asks me to restore it to the repository and rebuild

The version has hooks, but the application has no build record that matches it; Community shows this message. Put that version's source back in `approvals/<key>/` in the repository, rebuild and deploy, then use the version. See [Rolling back and deleting](versions.md#rolling-back-and-deleting).

### What happens to requests in progress after an approval is disabled?

Disabling only closes the entry for starting new requests; requests in progress continue on their original version until they finish.

### Where do I find the approval audit records?

Auditing is off by default. After you configure a target in `audit.transports` in `config.yml` and restart the application, Community and Pro read the JSON Lines files in the configured directory; Enterprise registers the Audit logs plugin, adds a database target, and views them in **System settings › Audit logs**. See [Audit](operations.md#audit).

## Configuration and deployment

### There is no "New approval" button in Community

Community does not offer creating or changing approvals in the interface. Write the approval in `approvals/<key>/` in the application repository (a local coding agent can do it), and once checks and tests pass, restart or deploy the application; it is imported at startup, and you then choose to use it in the version history. The designer and online Agent come with Pro. See [Create and adjust flows with an Agent](design-with-agent.md).

### The check reports `FEATURE_UNAVAILABLE`

The approval package uses a file, field or option that the currently registered plugins do not provide, such as `env.prod.json`, `notifications.json`, `steps/`, voting or transfer settings in Community. Check the spelling at the reported file, line and column, and JSON pointer; if you really need it, register the Pro plugin, otherwise remove these settings together with their keys, even if the value is `false`. In Community, an approval package with such errors is not imported.

### `config check` says `approvals` is not a known section, and `config set approvals.…` reports `UNKNOWN_KEY`

The application has not registered the approvals configuration section. Without registration, the Approvals plugin still reads this section, but the configuration commands do not recognize it. Run `pnpm nocobase plugin register approvals` again (`approvals approvals-pro` for Pro) to add `server/config/approvals.ts` and its registration; both commands then validate the approvals configuration. See [Configuration and environment variables](../../../core/using-plugins/approvals/cli.md#configuration-and-environment-variables).

### The startup log says `editable` or `import.activate` no longer takes effect

These settings have been removed, as have `draft` and `activateOnSave`. Online changes and Git delivery coexist in every environment, and permissions decide who can change things online; every delivery creates a candidate that a person chooses to use. Just remove these settings. `import.only` is deprecated and no longer limits imports.

### Changing `approvals.ui.packages` in `config.yml` has no effect

When the deployment sets the environment variable `APPROVALS_UI_PACKAGES`, it replaces the whole list in `config.yml`, so change the environment variable. The same goes for other `APPROVALS_*` variables: environment variables take precedence.

### Startup reports `APPROVALS_… is set but empty`

The deployment defines this environment variable without a value. An empty variable neither keeps the `config.yml` value nor falls back to the default. Remove the variable to use the `config.yml` setting, or give it a value.
