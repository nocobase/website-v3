---
title: FAQ
description: Common questions from applicants, handlers and approval administrators, and what to do.
---

## Applicants and handlers

### An approval is missing from Start an approval

The approval is not enabled yet, or the current user is not in the allowed starter scope. Contact an approval administrator.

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

### Why did someone else handle a request assigned to another user?

A delegation may have been set up, or an administrator may have transferred this step or handed over pending tasks. The request's activity log shows the exact action.

### A company print template is missing

The request may not be in a status allowed by the template, or the current user is outside the permitted print scope. Ask an approval administrator to check the [print settings](designer.md#basic-information) in the designer.

## Approval administrators

### Approvals does not appear in System settings

Your role needs both the Approvals page and at least one view permission. See [Permissions](manage.md#permissions).

### There is no New approval button in Community

In Community, a [local Agent](design-with-agent.md#local-orchestration-and-review) creates and changes approvals in the application repository. To do it inside the application, [install Pro](quickstart.md#install-pro-optional).

### Departments and superiors are missing when I choose handlers

These options come with Pro and also need the departments plugin. See [Handler rules](designer.md#handler-rules).

### A table is missing when importing fields

Ask a developer to register the table, and confirm the current user has read permission on it. System tables such as users and files cannot be imported.

### Why can't I change this version?

It has had a request, so the change has to go into a new version. See [Version states](versions.md#version-states).

### I deployed or imported a new version. Why do new requests still follow the old one?

After a new version reaches the environment, a person still has to switch to it. Three actions each do one thing:

- **Deploying code / importing an approval package**: only creates a candidate version and does not affect the version in use. Importing a package needs Pro.
- **Use this version**: a person switches the version in effect, and requests started from then on follow it.
- **Enable the approval**: lets people start requests. It does not switch versions.

Review the candidate version and click **Use this version**. See [Switch and roll back](versions.md#switch-and-roll-back).

### How do I check which business data a version reads or writes before using it?

The Pro confirmation dialog lists data access that was added or removed. If something is shown as an asterisk, ask a developer exactly which data it covers.

### After a handover, the original person still receives new approvals

A [task handover](manage.md#task-handover) moves only existing tasks. Adjust the person's roles, and if a flow names them directly, [replace them](designer.md#replace-a-person) as well.
