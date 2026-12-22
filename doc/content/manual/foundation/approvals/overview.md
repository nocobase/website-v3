---
title: Approvals overview
description: Learn the approval request model, how capabilities split between Community and Pro, when to use approvals, how to get started and what to read for your role.
---

Approvals let people in your application start, handle and follow approvals along a flow you design, such as leave, expense claims, purchases and seal use.

Each approval has its own request model: the fields to fill in and how each field is validated are written in the approval's own definition, and request data is stored in the approval's own tables. You do not need to create a business collection in the application first. When an approval needs to work with business data (for example, deducting annual leave after a leave request is approved), hooks in the approval read and write the business collections explicitly.

![The approval center's "Waiting for me" list, showing expense claims waiting for the current handler](/assets/manual/foundation/approvals/center-pending.png)

## Community and Pro

The default application template includes Community approvals (`@nocobase/app-plugin-approvals`), ready to use once registered: the approval center, approval request management, version history and delivering approvals from the application repository. Pro (`@nocobase/app-plugin-approvals-pro`) is a commercial extension registered together with the Community plugin. It uses the same approval definitions, requests and tables, and adds the capabilities listed below on top of Community.

| Capability | Community | Pro adds |
| --- | --- | --- |
| Building approvals | Write approval directories in the application repository, which you can hand to a local coding agent; check, test and build | The designer, online editing, simulated submissions, online tests, the in-app online Agent, and the `pull`, `push`, `status` and `diff` sync commands |
| Flow and handlers | Approval, handling, condition branch and CC nodes; any-one, unanimous and sequential review; handlers by role, specific people, the applicant, or departments and superiors ([with limits](../../../core/using-plugins/approvals/files.md#choose-people-by-department-or-superior) when delivered from the repository); automatic approval for the applicant; return to the applicant, the previous step or any visited step | Voting by ratio or count, approval deduplication, choosing handlers from a form's user field or an environment scope; sending a step without handlers to an administrator or approving it automatically |
| Starting and handling | Submit, drafts, withdraw, resubmit; approve, reject, complete, return, comment; mark copies as read | Reminders, transfers, added signers, delegation and the "Delegated approvals" list, plus printing and exporting the approval record |
| Management | View every approval request and terminate requests; view version history, use a version and delete unused versions | Copying versions, comparing with the current version, importing and exporting approval packages, Git deliveries; assigning handlers, administrator transfers and reminders, task handover and retrying external sync |
| Extensions | Importing and running the [hooks](../../../core/using-plugins/approvals/hooks.md) delivered with the application repository (in the main database transaction), [custom approval actions](../../../core/using-plugins/approvals/actions.md), application-wide notification texts and custom notification events | The Skill that lets an Agent write hooks, hooks that write to external databases, approval-level and node-level notifications, [custom form pages](../../../core/using-plugins/approvals/form-pages.md) and per-environment people files |

Both editions let you write approvals with a local coding agent. Community has no designer, so you can only change a flow through an Agent or by editing the approval directory in Git, and then deliver it with the application. The Community Skill has no hook-writing guidance: Community runs delivered hooks, but having an Agent write hooks requires the Pro Skill.

## When to use approvals

Approvals suit work where:

- One or more people sign off in steps, and each step's comment and time must be kept, as in leave, expense claims, purchases, contracts and seal use.
- The rules change with conditions, for example adding a finance review when the amount exceeds a threshold, or having several people sign jointly.
- Different steps can see or change different fields, for example finance can change the amount while the department manager can only view it.
- An approval, rejection or return needs to update business data, such as deducting budget or recording consumption.

You do not need approvals when:

- One person only marks a record as confirmed. A status field and a matching action on the business collection are enough.
- Nobody makes a decision in the process and it only runs on a schedule or an event. Use [workflows](../../../core/developing-apps/business-workflows.md).
- A process waits for several independent child processes, each with several steps. Use [Lifecycle Coordination](../../../core/using-plugins/collaboration/lifecycle-coordination.md).

## Getting started

1. **Register the plugins**: register the Approvals plugin in your application (and the Pro plugin as well for Pro). See [Quick start](quickstart.md#register-the-plugins).
2. **Write an approval**: in the application repository, describe what you need in one sentence and let a local coding agent write the approval directory. See [Create and adjust flows with an Agent](design-with-agent.md). With Pro you can also create it in approval management and adjust it in the [designer](designer.md), or hand it to the online Agent.
3. **Check and test**: run the approval's checks and its bundled test cases. With Pro you can also use simulated submissions in the designer to confirm where each branch goes.
4. **Enable and open submissions**: once the approval is delivered to the application, someone with configuration permission confirms the version and enables the approval, after which others can start it. See [Versions and delivery](versions.md).
5. **Start and handle**: applicants start approvals in the approval center, and handlers work in "Waiting for me". See [Start and handle approvals](participate.md).

## What to read for your role

| Your role | Suggested reading |
| --- | --- |
| New to approvals | [Quick start](quickstart.md): register the plugins, generate an expense claim approval and take a request from submission to approval. |
| Flow designer | [Create and adjust flows with an Agent](design-with-agent.md), [Adjust flows in the designer](designer.md) (Pro). |
| Release owner | [Versions and delivery](versions.md), [Deployment and operations](operations.md). |
| Applicant, handler or CC recipient | [Start and handle approvals](participate.md), [FAQ](faq.md). |
| Approval administrator | [Manage approval requests](manage.md), [Versions and delivery](versions.md), [FAQ](faq.md). |
| Application developer | [Approvals developer reference](../../../core/using-plugins/approvals/index.md): approval directory files, hooks, custom actions, custom form pages and the command line. |
