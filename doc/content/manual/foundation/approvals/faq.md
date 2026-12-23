---
title: FAQ
description: Common questions from applicants, handlers and approval administrators, and what to do.
---

## Applicants and handlers

### An approval is missing from Start an approval

It is not enabled yet, or you are not among the people who can start it. Contact an approval administrator.

### The network dropped while I was submitting. Should I start again?

Do not start again, and do not close the page:

1. Click **Check status**. If a number is found, the request was submitted.
2. If it was not submitted, click **Retry original submission**.
3. If you still cannot tell, ask an approval administrator to check.

The same applies when saving a draft; use **Retry original save**.

### A draft says the approval has been updated

The approval now uses a new version. Fill in anything new as prompted; old content listed in the message will not be submitted.

### Where do I make changes after a request is returned or withdrawn?

Open it under To revise in Waiting for me, make your changes and click **Resubmit**. You can also find it in Started by me. If you no longer need it, click **Cancel request**.

### The remind button is unavailable

Reminders come with Pro. A request can be reminded only once an hour, and not after it has ended.

### It says the request has changed

Someone else handled it first. Refresh and try again; the comment you entered is kept.

### Why did someone else handle a request that was mine?

You may have set up a delegation, or an administrator may have transferred this step or handed over your to-dos. The request's activity shows which.

### Why is a copied request still unread after I opened it?

Opening it does not change its read status. Click **Mark as read** when you have read it.

### Our company's template is missing when I print

The request may not be in a status the template is available for, or you may not be among the people who can print it. Ask an approval administrator to check the [print templates](designer.md#print-templates).

## Approval administrators

### Approvals does not appear in System settings

Ask a system administrator to let your role enter the Approvals page and to grant at least one of "View approval flows" and "View all approvals". Both the page and a view permission are needed. See [Permissions you need](manage.md#permissions-you-need).

### There is no New approval button in Community

In Community, a local Agent creates and changes approvals in the application repository; see [Create and adjust flows with an Agent](design-with-agent.md#local-agent). To do it inside the application, [install Pro](quickstart.md#install-pro).

### How do I have the applicant's department head or superior approve?

Under [Handlers](designer.md#handlers) in the Pro designer, choose "Department leaders" or "Superiors". Both start from the applicant's primary department, and you can go several levels up. The applicant needs a primary department; when a department has no head, you can have it look in the one above. If you do not see these options, check that the departments plugin is enabled.

### A table is missing when importing fields

Ask a developer to register the table, and make sure you have permission to read it. System tables such as users and files cannot be imported.

### Why can't I change this version?

It has had a request. In Pro, click **Copy as new version** and change the copy. In Community, have a local Agent change it and release again. See [Versions that have had requests cannot be changed](versions.md#versions-that-have-had-requests-cannot-be-changed).

### I released a new version. Why do new requests still follow the old one?

A release only creates a candidate version. Review it and click **Use this version**, and requests started from then on follow it. Requests already started finish under their original version.

### A deleted candidate version did not come back after a restart

Deleting it means giving up that delivery. To get it back, have the Agent make a change and release again.

### Using an earlier version says it needs to be rebuilt

In Community, an earlier version that reads or writes business data must be rebuilt before you can use it. See [Go back to an earlier version](versions.md#go-back-to-an-earlier-version).

### How do I check which business data a version reads or writes before using it?

The Pro confirmation dialog lists data access that was added or removed. If something is shown as an asterisk, ask a developer exactly which data it covers.

### What happens to requests in progress after an approval is disabled?

They continue to the end. Only new requests are blocked.

### After a handover, the original person's copies are still there

A handover moves only unhandled to-dos, not copies.
