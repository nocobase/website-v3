---
title: Overview
description: Learn what approvals are for and how they run, how Community and Pro differ, how to get started, and what to read for your role.
---

NocoBase 3 includes built-in enterprise approvals. Each approval has its own form and can work with business data. Requests are routed by organization structure and business conditions, and the server enforces the field permissions of every step. Flows are versioned, so releasing a new version does not disrupt requests in progress.

Configuring multi-branch conditions, role permissions and data links node by node is slow and error-prone. NocoBase 3 pairs approvals with Agent orchestration: describe business rules in plain language, and an Agent generates the form, flow, field permissions and automated tests for an administrator to review and enable.

![The approval designer, with the current version, a flow that branches by amount, and the settings for approvers and the approval method](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261231.webp)

## When to use approvals

Leave, expenses, purchases, contracts and seal use can all go through an approval. It is a good fit when any of these is true:

- One or more people confirm in steps, and their comments and times must be kept.
- The rules depend on conditions, such as adding a finance review above a certain amount.
- Each step sees or changes different content, such as only finance being able to change the amount.
- The result should update business data, such as deducting a budget once a purchase is approved.

If one person only marks a record as confirmed, a status field on the business table is enough.

## How approvals work

- **One engine, two workflows**: Community and Pro share the same approval engine and approval package format. Community uses a local Agent in the application repository with Git delivery; Pro adds the browser flow designer, online Agent, and enterprise collaboration features on top of the same core.
- **Agent orchestration**: describe business requirements in plain language, and a local or online Agent designs the form, flow, handlers and field permissions, then runs checks and tests before handing the result over for review.
- **Versions do not change once used**: after a version has had a request, it can no longer be edited, and changes go into a new version. Requests already started finish under their original rules.
- **Events and business data**: request data is stored separately, so no business table is needed first. When needed, events read or write business data on submission, approval, cancellation and at other moments. Community supports authoring and running basic events on local business tables and synchronous server functions via a local Agent, and includes a read-only Events view in Flow design; Pro adds online Agent authoring, external database write-back and asynchronous external sync.
- **People make the decisions**: an Agent can create, change and test approvals. Enabling an approval, using a new version, and approving or rejecting a request are always done by a person.

For approval package structure, data and permission guarantees, and CLI boundaries, see [Develop › Definition](../../../develop/app/approvals/definition.md).

## Community and Pro

The default application template includes Community approvals. Pro builds on it with the visual designer, online Agent and advanced collaboration features. Both editions share the same approval engine and data format, so upgrading is smooth and keeps existing approvals and requests intact.

| Capability | Community | Added by Pro |
| --- | --- | --- |
| Building | Local Agent | Designer, online Agent |
| Flow nodes | Start, approve, handle, branch, CC | Parallel approval, subflow |
| Testing | Local checks and tests | Simulation, online test runs |
| Handlers | Roles, people, applicant; departments and superiors with the departments plugin (direct superiors need the Enterprise edition) | People from form fields, visual handler picker |
| Several approvers | Any one, everyone, in order | By ratio or count, merged repeats |
| Vacant handler | The action fails | Pass to administrator, auto-approve |
| Handling | Approve, reject, return, comment | Transfer, add signer, remind, delegate |
| Events | Author and run basic events, read-only Events view | Online Agent authoring, external DB write-back, async sync |
| Output | View online | Print, Word templates, CSV |
| Versions | History, copy (for people), switch, delete | Compare, import, export |
| Administration | View all, terminate | Reassign, assign, subflow issue recovery, hand over tasks |
| Notifications | Application defaults (follows enabled channels) | Overrides by flow and node |

## Getting started

1. **Describe what you need**: tell the Agent who starts a request, who approves it and on what conditions, and let it [create the approval](quickstart.md).
2. **Adjust the flow**: keep [asking the Agent for changes](agent.md), or change it directly in the Pro [designer](config.md).
3. **Review and enable**: check the flow, handlers and test results, then [enable the approval](config.md#version-control).
4. **Start and handle requests**: applicants and handlers work in the [approval center](center.md).

## Reading by role

| Role | Suggested reading |
| --- | --- |
| New to approvals | [Quick start](quickstart.md) |
| Flow designers | [Working with Agents](agent.md), [Approval configuration](config.md), [Node types](nodes.md) |
| Approvers and applicants | [Approval center](center.md) |
| Approval administrators | [Approval management](manage.md), [FAQ](faq.md) |
| Application and plugin developers | [Develop › Definition](../../../develop/app/approvals/definition.md), [Extension development](../../../develop/app/approvals/extensions.md) |
