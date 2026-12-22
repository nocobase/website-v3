---
title: Overview
description: Learn what approvals solve, when to use them, what Community and Pro offer, how to get started, and what to read for your role.
---

An approval passes a piece of work to the right people in agreed steps. An employee submits a request, the system finds the handler by your rules, every comment and time is recorded, and the people concerned are notified at the end. Leave, expenses, purchases, contracts and seal use can all work this way.

It solves problems like these:

- Requests are scattered across chats and email, and nobody knows which step they are at or who they are waiting for.
- The rules live in people's heads, such as who approves which amount and who steps in when someone is away.
- Afterwards, nobody can say who approved or rejected something, when and why.

![The approval center's Waiting for me list, with expense claims waiting for the current handler](/assets/manual/foundation/approvals/center-pending.png)

## When to use approvals

Good fits:

- One or more people confirm in steps, and their comments and times must be kept.
- The rules depend on conditions, such as adding a finance review above a certain amount or having several people sign off.
- Each step sees or changes different content. For example, finance can correct the amount while the department manager only views it.
- The result should update business data, such as deducting a budget once a purchase is approved.

Cases that do not need one:

- One person marks a record as confirmed: a status field on the business table is enough.
- Nobody makes a decision along the way, and things simply run on a schedule or an event: use [workflows](../../../core/developing-apps/business-workflows.md).
- One process waits for several independent child processes: use the [lifecycle coordinator](../../../core/using-plugins/collaboration/lifecycle-coordination.md).

## Community and Pro

The default application template already includes Community approvals; enable them to start. Pro builds on them with a designer, an online Agent and more ways to handle requests. To install it, see [Install Pro](quickstart.md#install-pro).

| Capability | Community | Added by Pro |
| --- | --- | --- |
| Building | A local Agent writes and tests approvals in the application repository | Designer, in-app online Agent, simulated submissions |
| Flow | Approval, handling, condition branches, copies; any one, everyone or in sequence | Voting by ratio or count, merging repeated approvals |
| Handlers | Roles, specific people, the applicant | Departments and superiors, people chosen in the form; pass to an administrator or approve automatically when nobody is found |
| Starting and handling | Drafts, withdraw, approve, reject, return, comment, copies | Reminders, transfers, added signers, delegation, [printing](participate.md#print), approval record export (CSV) |
| Administration | View all requests, terminate, version history | Copy and compare versions, import and export, assign handlers, task handover |
| Notifications | Application-wide texts | Separate settings for each approval and each node |

### What makes approvals different

- **Each approval has its own request**: you define its fields and validation, and its data is stored separately, so no business table is needed first.
- **It can work with business data**: when needed, it reads or writes business data on submission, at the end and at other moments, such as deducting annual leave once a request is approved.
- **It runs by version**: changing a flow does not affect requests in progress. They finish under the rules they started with.

## Getting started

1. **Describe what you need**: tell the Agent who starts the request, who approves it and on what conditions. It enables the plugin and creates the approval. See [Quick start](quickstart.md).
2. **Adjust the flow**: keep [asking the Agent for changes](design-with-agent.md), or with Pro, change it directly in the [designer](designer.md).
3. **Review the result**: check that the flow, handlers and test conclusions match what you asked for. See [Review the Agent's work](design-with-agent.md#review-the-agents-work).
4. **Enable the approval**: someone with permission enables it so that others can start it. See [Versions and delivery](versions.md).
5. **Start and handle requests**: applicants start in the approval center, and handlers work from Waiting for me. See [Start and handle approvals](participate.md).

## Reading by role

| Your role | Suggested reading |
| --- | --- |
| New to approvals | [Quick start](quickstart.md) |
| Flow designer | [Create and adjust flows with an Agent](design-with-agent.md), [Adjust flows in the designer](designer.md) (Pro) |
| Release owner | [Versions and delivery](versions.md) |
| Applicants, handlers and copied people | [Start and handle approvals](participate.md), [FAQ](faq.md) |
| Approval administrator | [Approval management](manage.md), [FAQ](faq.md) |
| Application developer | [Approvals developer reference](../../../core/using-plugins/approvals/index.md) |
