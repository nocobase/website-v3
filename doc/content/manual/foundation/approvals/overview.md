---
title: Overview
description: Learn what approvals are for and how they run, how Community and Pro differ, how to get started, and what to read for your role.
---

NocoBase 3 includes built-in enterprise **approvals**. Each approval has its own form and can work with business data. Requests are routed by organization structure and business conditions, and the server enforces the field permissions of every step. Flows are versioned, so after you release a new version, requests in progress still finish under their original one.

Approvals are designed for working with Agents, and **Agent orchestration** is the main way to use them: describe your business rules in plain language, let an Agent build, check and test the flow, then review and enable it yourself.

![The approval designer, with the current version, a flow that branches by discount, and the settings for approvers and the approval method](https://static-docs.nocobase.com/v3/manual/foundation/approvals-designer.webp)

## When to use approvals

Leave, expenses, purchases, contracts and seal use can all go through an approval. It is a good fit when any of these is true:

- One or more people confirm in steps, and their comments and times must be kept.
- The rules depend on conditions, such as adding a finance review above a certain amount.
- Each step sees or changes different content, such as only finance being able to change the amount.
- The result should update business data, such as deducting a budget once a purchase is approved.

If one person only marks a record as confirmed, a status field on the business table is enough.

## How approvals work

- **Agent orchestration**: you only describe the business need in plain language. A local or online Agent designs the form, flow, handlers and permissions, and checks and tests them before handing the result to you.
- **Versions do not change once used**: after a version has had a request, it can no longer be edited, and changes go into a new version. Requests already started finish under their original rules.
- **Business data can be linked**: request data is stored separately, so no business table is needed first. When needed, hooks read or write business data on submission, approval, cancellation and at other moments. Writing hooks and syncing with external systems need Pro; Community only runs hooks that are delivered with the code repository and work on local business tables.
- **People make the decisions**: an Agent can create, change and test approvals. Enabling an approval, using a new version, and approving or rejecting a request are always done by a person.

## Community and Pro

The default application template includes Community approvals, and Pro extends them. Both editions use the same approval engine and data format, so the upgrade is smooth and keeps your existing approvals and requests.

| Capability | Community | Added by Pro |
| --- | --- | --- |
| Building | Local Agent | Designer, online Agent |
| Testing | Local checks and tests | Simulation, online test runs |
| Handlers | Roles, people, applicant | Departments, superiors, form fields |
| Several approvers | Any one, everyone, in order | By ratio or count, merged repeats |
| Vacant handler | The action fails | Pass to administrator, auto-approve |
| Handling | Approve, reject, return, comment | Transfer, add signer, remind, delegate |
| Business data | Runs delivered local-table hooks | Write hooks, sync external systems |
| Output | View online | Print, Word templates, CSV |
| Versions | History, switch, delete | Copy, compare, import, export |
| Administration | View all, terminate | Transfer, assign, hand over tasks |
| Notifications | Application defaults | Overrides by flow and node |

## Getting started

1. **Describe what you need**: tell the Agent who starts a request, who approves it and on what conditions, and let it [create the approval](quickstart.md).
2. **Adjust the flow**: keep [asking the Agent for changes](design-with-agent.md), or change it directly in the Pro [designer](designer.md).
3. **Review and enable**: check the flow, handlers and test results, then [enable the approval](versions.md#enable-an-approval).
4. **Start and handle requests**: applicants and handlers work in the [approval center](center.md).

## Reading by role

| Role | Suggested reading |
| --- | --- |
| New to approvals | [Quick start](quickstart.md) |
| Applicants and handlers | [Approval center](center.md), [FAQ](faq.md) |
| Flow designers | [Design with an Agent](design-with-agent.md), [Flow designer](designer.md), [Versions and releases](versions.md) |
| Approval administrators | [Approval management](manage.md), [FAQ](faq.md) |
| Application developers | [Approvals developer reference](../../../core/using-plugins/approvals/index.md) |
