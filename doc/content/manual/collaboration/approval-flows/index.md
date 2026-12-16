---
title: Approvals overview
description: Learn how the Approvals plugin models approval requests, what it offers for design, routing and management, when to use it, how to get started and what to read for your role.
---

The Approvals plugin (`@nocobase/app-plugin-approval-flows`) lets people in your application start, handle and follow approvals along a flow you design, such as leave, expense claims, purchases and seal use. Professional and higher editions preinstall the plugin; register it in your application to use it.

Each approval has its own approval request model: the fields to fill in and how each one is validated are part of the approval's definition, and approval requests are stored in the plugin's own tables. You do not need a business collection in the application first. When an approval has to work with business data, for example deducting annual leave once a leave request is approved, hooks in the approval read and write the business collections explicitly.

## Core features

| Area | What you can do |
| --- | --- |
| Design | Define approval request fields, or copy them from an existing business collection. Build the flow from approval, handling, condition branch and CC nodes. Choose handlers by role or by named people. Set each field to hidden, read-only, editable or required per node. Configure notification texts, custom form pages and hooks. Generate it from a request with an Agent, or adjust it in the designer. |
| Routing | Applicants start approvals in the Todo center, save drafts, withdraw and send reminders, and change and resubmit returned requests. Handlers approve, reject, return, complete, transfer, add signers and comment. CC recipients view requests and mark them as read. Notifications reach the people involved at each step. Every approval request follows the version it was started on. |
| Management | Each approval has several versions that are reviewed before they are enabled, and can be rolled back, compared and exported. Definitions can be delivered with Git or changed online. Administrators view every approval request, handle requests that found no handler, terminate requests, hand over a person's tasks and can turn on auditing. |

## When to use it

Use the Approvals plugin when:

- One or more people sign off in steps, and each step's comment and time must be kept, as in leave, expense claims, purchases, contracts and seal use.
- The rules depend on conditions, for example a finance review above a certain amount, or several people signing jointly or voting by ratio.
- Different steps see or change different fields, for example finance can change the amount while the department manager can only view it.
- An approval, rejection or return must update business data, such as reserving budget or recording consumption.

You do not need it when:

- One person only marks a record as confirmed. A status field and an action on the business collection are enough.
- Nobody makes a decision and the work runs on a schedule or an event. Use [workflows](../../../core/developing-apps/business-workflows.md).
- A process waits for several independent child processes, each with several steps. Use [Lifecycle Coordination](../../../core/using-plugins/collaboration/lifecycle-coordination.md).

## Getting started

1. **Register the plugin**: register the Approvals plugin in your application and check the server, client and CLI registrations. See [Quick start](quickstart.md#register-the-plugin).
2. **Build an approval**: describe it in one sentence to an Agent, see [Create and adjust flows with an Agent](design-with-agent.md), or create it in approval management under System settings and adjust it in the [designer](designer.md).
3. **Check and test**: review the problems the designer lists, run the approval's tests and use simulated submissions to confirm each branch.
4. **Activate and open submissions**: someone with publish permission reviews and enables the candidate version and turns on the approval, after which others can start it. See [Versions, publishing and delivery](versions.md).
5. **Start and handle approvals**: applicants start approvals from the Todo center in the header, and handlers work in Waiting for me. See [Start and handle approvals](participate.md).

## What to read for your role

| Your role | Suggested reading |
| --- | --- |
| New to the Approvals plugin | [Quick start](quickstart.md): register the plugin, generate a leave approval and take one request from submission to approval. |
| Flow designer | [Create and adjust flows with an Agent](design-with-agent.md), [Adjust flows in the designer](designer.md), [Approval actions and extensions](actions-and-extensions.md). |
| Application developer or release owner | [Versions, publishing and delivery](versions.md), [Approval actions and extensions](actions-and-extensions.md), [Custom form pages](form-pages.md), [Reference](reference.md). |
| Applicant, handler or CC recipient | [Start and handle approvals](participate.md), [FAQ](faq.md). |
| Approval administrator or operator | [Manage approval requests](manage.md), [Deployment and operations](operations.md), [Versions, publishing and delivery](versions.md), [FAQ](faq.md). |
