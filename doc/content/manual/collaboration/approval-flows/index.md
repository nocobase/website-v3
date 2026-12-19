---
title: Approvals overview
description: Learn how the Approvals plugin models approval requests, how it splits into Community and Pro, what it offers for design, routing and management, when to use it, how to get started and what to read for your role.
---

The Approvals plugin lets people in your application start, handle and follow approvals along a flow you design, such as leave, expense claims, purchases and seal use.

Each approval has its own approval request model: the fields to fill in and how each one is validated are part of the approval's definition, and approval requests are stored in the plugin's own tables. You do not need a business collection in the application first. When an approval has to work with business data, for example deducting annual leave once a leave request is approved, hooks in the approval read and write the business collections explicitly.

## Community and Pro

Approvals comes in two plugin packages that share the same definitions, approval requests and tables:

- **Community** (`@nocobase/app-plugin-approvals`): the core, with the Todo center, approval request management, versions and delivery from the application repository. Approval definitions are written in the repository and imported when the application starts.
- **Pro** (`@nocobase/app-plugin-approvals-pro`): a commercial extension registered together with the Community plugin. Both packages come from the NocoBase commercial package registry. Applications created from the Professional or Enterprise template preinstall both, and you register them to enable them.

| Capability | Community | Pro |
| --- | --- | --- |
| Building approvals | Write approval directories in the application repository, or have a local coding agent write them from a request; check, test and build | Adds the designer, online editing, simulated submissions, online tests, the in-app online Agent and commands that sync local files with the application |
| Flow and handlers | Approval, handling, condition branch and CC nodes; any-one, unanimous and sequential review; handlers by role or named people; return to the applicant, the previous step or any visited step | Adds voting by ratio or count, approval deduplication, handlers from a form's user field or an environment scope, and sending a step without handlers to an administrator or approving it automatically |
| Starting and handling | Submit, drafts, withdraw, resubmit; approve, reject, complete, return, comment; mark copies as read | Adds reminders, transfers, added signers, delegation and the Delegated list, plus printing and exporting the approval record |
| Management | View every approval request and terminate requests; view versions, enable a version and delete unused versions | Adds copying and comparing versions, importing and exporting approval packages and the Git delivery history; assigning handlers, administrator transfers and reminders, handover by person and retrying external sync |
| Extensions | Hooks in the main database transaction, application-wide notification texts and custom notification events | Adds hooks that write to other databases, approval-level and node-level notifications, [custom form pages](form-pages.md) and per-environment people files |

## Core features

| Area | What you can do |
| --- | --- |
| Design | Define approval request fields. Build the flow from approval, handling, condition branch and CC nodes. Choose handlers by role or by named people. Set each field to hidden, read-only, editable or required per node. Configure hooks. Community approvals are written in the application repository, which a local coding agent can do for you; Pro also lets you adjust them in the designer, copy fields from a business collection, or ask the online Agent. |
| Routing | Applicants start approvals in the Todo center, save drafts and withdraw, and change and resubmit returned requests. Handlers approve, reject, return, complete and comment. CC recipients view requests and mark them as read. Notifications reach the people involved at each step. Every approval request follows the version it was started on. Pro adds reminders, transfers, added signers and delegation. |
| Management | Each approval has several versions that are reviewed before they are enabled. Definitions are delivered with Git, and Pro can also change them online. Administrators view every approval request, terminate requests and can turn on auditing; Pro also lets them handle requests that found no handler and hand over a person's tasks. |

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

1. **Register the plugin**: register the Approvals plugin in your application (and the Pro plugin for Pro) and check the server, client and CLI registrations. See [Quick start](quickstart.md#register-the-plugin).
2. **Build an approval**: describe it in one sentence to a local coding agent in the application repository, which writes the approval directory. See [Create and adjust flows with an Agent](design-with-agent.md). With Pro you can also create it in approval management under System settings and adjust it in the [designer](designer.md), or ask the online Agent.
3. **Check and test**: run the approval's checks and its tests. With Pro you can also review the problems the designer lists and use simulated submissions to confirm each branch.
4. **Activate and open submissions**: once the approval is imported, someone with publish permission confirms the current version and turns on the approval, after which others can start it. See [Versions, publishing and delivery](versions.md).
5. **Start and handle approvals**: applicants start approvals from the Todo center in the header, and handlers work in Waiting for me. See [Start and handle approvals](participate.md).

## What to read for your role

| Your role | Suggested reading |
| --- | --- |
| New to the Approvals plugin | [Quick start](quickstart.md): register the plugin, generate a leave approval and take one request from submission to approval. |
| Flow designer | [Create and adjust flows with an Agent](design-with-agent.md), [Adjust flows in the designer](designer.md) (Pro), [Approval actions and extensions](actions-and-extensions.md). |
| Application developer or release owner | [Versions, publishing and delivery](versions.md), [Approval actions and extensions](actions-and-extensions.md), [Custom form pages](form-pages.md) (Pro), [Reference](reference.md). |
| Applicant, handler or CC recipient | [Start and handle approvals](participate.md), [FAQ](faq.md). |
| Approval administrator or operator | [Manage approval requests](manage.md), [Deployment and operations](operations.md), [Versions, publishing and delivery](versions.md), [FAQ](faq.md). |
