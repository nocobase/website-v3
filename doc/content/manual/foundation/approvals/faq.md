---
title: FAQ
description: Common questions from applicants, handlers and approval administrators, and what to do.
---

## Applicants and handlers

### An approval is missing from Start an approval

The approval is not enabled yet, or you are not in the allowed starter scope. Contact an approval administrator.

### A draft says the approval has been updated

The approval now uses a new version. Fill in anything new as prompted; old content listed in the message will not be submitted.

### If a linked business record changes later, do past requests change too?

No. When you submit, the request saves the content of the selected record at that moment, and handlers see this snapshot. Changing the business record afterwards does not change requests already submitted.

### Why can't I withdraw a request?

The approval may not allow it, or someone has already handled the request; transferring and adding a signer also count. Hover over the button to see why. For the rules, see [Withdraw or cancel](center.md#withdraw-or-cancel).

### The remind button is unavailable

Reminders come with Pro. A request can be reminded only once an hour, and not after it has ended.

### It says the request has changed

Someone else handled it first. Refresh and try again; the comment you entered is kept.

### Why did someone else handle a request assigned to me?

You may have set up a delegation, or an administrator may have reassigned this step or handed over your pending tasks. The request's activity log shows the exact action.

### A company print template is missing

The request may not be in a status allowed by the template, or you are outside the permitted print scope. Ask an approval administrator to check the [print settings](config.md#basic-information) in the designer.

## Approval administrators

### Approvals does not appear in System settings

Your role needs both the Approvals page and at least one view permission. See [Permissions](manage.md#permissions).

### There is no New approval button in Community

In Community, a [local Agent](agent.md#configure-approvals-with-a-local-agent) creates and changes approvals in the application repository. To do it inside the application, [install Pro](quickstart.md#install-pro-optional).

### Departments and superiors are missing when I choose handlers

These options appear once the departments plugin is enabled, and the applicant needs a primary department. Direct superiors also need the departments plugin of the Enterprise edition. In Community, a local Agent sets these rules in the approval package; with Pro you can also pick them in the designer. See [Handler rules](nodes.md#approve).

### A table is missing when importing fields

Ask a developer to register the table, and confirm that you have read permission on it. System tables such as users and files cannot be imported.

### Why can't I change this version?

It has had a request, so it is frozen including its people. Click **Copy as new version** in the header and edit the copy (both Community and Pro support copying a used version to adjust people); see [Version states](config.md#version-control). Editing an active, unfrozen version directly also requires the **Publish approval flows** permission.

### I deployed or imported a new version. Why do new requests still follow the old one?

After a new version reaches the environment, a person still has to switch to it. Three actions each do one thing:

- **Deploying code / importing an approval package**: only creates a candidate version and does not affect the version in use. Importing a package needs Pro.
- **Use this version**: a person switches the version in effect, and requests started from then on follow it.
- **Enable the approval**: lets people start requests. It does not switch versions.

Review the candidate version and click **Use this version**. See [Switch and roll back](config.md#version-control).

### How do I check which business data a version reads or writes before using it?

The Pro confirmation dialog lists data access that was added or removed. If something is shown as an asterisk, ask a developer exactly which data it covers.

### After a handover, the original person still receives new approvals

A [task handover](manage.md#task-handover) moves only existing tasks. Adjust the person's roles, and if a flow names them directly, [replace them](config.md#flow-design) as well.

## Configuration and startup troubleshooting

### `config check` says `approvals` is not a known section

The approvals config section has not been registered yet (`config set` also reports `UNKNOWN_KEY`). From the application root, re-run `pnpm nocobase plugin register approvals` (or `pnpm nocobase plugin register approvals approvals-pro` for Pro) to register the config section.

### Changes to `approvals` in `config.yml` have no effect

A matching `APPROVALS_*` environment variable (such as `APPROVALS_UI_PACKAGES` or `APPROVALS_DIR`) is set in the environment and replaces the `config.yml` value completely. Update or unset the environment variable and restart the application.

### Startup fails with `APPROVALS_… is set but empty`

The environment variable is defined with an empty string. Empty values neither keep `config.yml` nor fall back to defaults and prevent the application from starting. Unset the variable or provide a valid value, then restart.

## Common error codes

The table below lists runtime error codes you may encounter during daily use, administration, or deployment. For approval package authoring, hook type, and custom form page compilation error codes, see [Develop › Development and compilation error codes](../../../develop/app/approvals/cli.md#development-and-compilation-error-codes).

| Error code | Meaning and action |
| --- | --- |
| `NOT_INITIATOR` / `NOT_PARTICIPANT` / `APPROVAL_DISABLED` | Outside initiator scope, not a participant or viewer of the request, or the approval is disabled |
| `ACTION_NOT_ALLOWED` / `WITHDRAW_NOT_ALLOWED` / `COMMENT_REQUIRED` / `FIELD_NOT_WRITABLE` | Action disabled on the node, withdrawal rule forbids withdrawal, required comment missing, or read-only/hidden field submitted |
| `URGE_TOO_FREQUENT` / `DOCUMENT_CHANGED` / `APPROVAL_BUSY` | Already reminded within the last hour (Pro), request modified by someone else (refresh and retry), or import/version switch in progress |
| `NO_ASSIGNEE` | No handler found and vacant-handler policy is set to fail; fill the role or handler and retry |
| `ENV_MISSING` / `ENV_UNUSED` | A step lacks assignees in this environment (assign before activating), or the people file still contains unused entries |
| `VERSION_ACTIVE` / `VERSION_FROZEN` | Active version cannot be edited directly by an Agent, and used versions are immutable; copy to a new version first |
| `HOOK_REJECTED` / `HOOK_FAILED` | An approval event validation rejected the action, or a synchronous event/external function failed and rolled back |
| `CODE_NOT_ALLOWED` / `CONFIRMATION_REQUIRED` / `PERMISSION_DENIED` | Missing "Edit approval code" or another required permission, or an online Agent ran a command that needs confirmation |
| `PARALLEL_INVALID` / `SUBFLOW_INVALID` / `NUMBERING_INVALID` | Fewer than two parallel branches, invalid subflow target or field mapping, or invalid document number format |
| `REFERENCE_NOT_FOUND` / `PEOPLE_NOT_PORTABLE` | Referenced department or role is missing in this environment (blocks activation), or `flow.json` names environment-specific user/department IDs (warning) |
| `KEY_EXISTS` | Approval key is already taken; choose another key |
