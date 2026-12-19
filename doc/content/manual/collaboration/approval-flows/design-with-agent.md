---
title: Create and adjust flows with an Agent
description: Generate and change approvals from a business request with a local Coding Agent or the in-app online Agent, and learn the online Agent's limits, common prompts and how to review the result.
---

The Approvals plugins ship approval Skills: one with the Community plugin and a Pro supplement with the Pro plugin. An Agent follows them to create an approval or change an existing one from the business request you describe, and leaves the result as a definition for you to review. An Agent never enables a version and never acts on approval requests for anyone.

## Why use an Agent

### A complete candidate version from one request

The Agent writes everything a candidate version needs in one pass: the approval request fields, the flow and its handlers, each step's field permissions, the forms, the notification texts and any hooks the request calls for. Parts the request leaves open are filled in from common practice and listed as adjustable in its reply. Handlers come only from your request or your answers: when no role matches, or several people share a name, the Agent asks you first.

### Automatic checks and simulations

Once the files are written, the Agent runs the check and fixes what it reports until no errors remain. With Pro it also simulates submissions with a few typical inputs to confirm that each branch, its handlers and the events it triggers match the request; a simulation only computes the path and creates no approval request.

### Your own words become passing test cases

The Agent turns each rule in your request into a test case titled after the rule itself, such as "Exactly 5000 skips finance". Cases run on a throwaway database with test people and never touch application data. When a case fails, the Agent fixes the same candidate version until every case passes.

### A diff and a report on delivery

The Agent's reply includes the differences its change makes, covering fields, nodes, people, field permissions, notifications, events and data access, together with the check and test results. For a local coding agent the change is the file diff in the repository; with Pro, `approvals diff` also compares with a version in the application. When the diff adds data access, the Agent asks you to review it closely.

### Changes the designer cannot make

Community has no designer: approval definitions are written in the repository, and a local coding agent is the easiest way to do it. In the Pro designer, the following can also only be displayed; hand them to an Agent:

- Complex conditions: branch expressions that combine several fields or use the outcome of an earlier node.
- Writes to other collections: reading or writing business collections when an approval starts, after a node is handled or when it ends, such as reserving budget once it is approved.
- [Custom form pages](form-pages.md) (Pro): a dedicated layout for a step, such as grouped fields or a live hint.

## Two ways to work

| | Local Coding Agent | In-app online Agent |
| --- | --- | --- |
| Where you use it | Claude Code, Codex or a similar coding tool in the application repository | The Agent panel in the header, or the ✦ buttons on the approval pages |
| What it changes | The `approvals/<key>/` directory in the repository | A candidate version in the current environment's database |
| How it is delivered | With a Git commit and pull request, then imported into each environment after a build and deployment | Reviewed and enabled in the same environment |
| Edition | Community and Pro | Pro only |

### Local Coding Agent: delivered with Git

Run `pnpm nocobase skills sync` to copy the approval Skills of the registered plugins into the repository's `.agents/skills/`, and run it again after the plugins are updated. The Agent edits `approvals/<key>/` in the repository, checks and tests it with the local `pnpm nocobase approvals` commands (Pro adds simulation and comparison), and submits it in a pull request with the rest of the code. These commands read and write only local files and the development database, never another environment. After merging, building and deploying, each environment imports the approvals as described in [Versions, publishing and delivery](versions.md#delivering-with-git).

### In-app online Agent: Pro only

The online Agent comes from the [Agents](../../agent/online-agent.md) plugin. With the Pro plugin registered, both approval Skills, Community and Pro, are installed into the Skill library when the application is ready; Community alone gives the online Agent no approval abilities. There are three entry points:

- **✦ Describe it to the Agent** on the Flows tab of **System settings › Approvals**, to create an approval.
- **✦ Agent** in the designer header, which brings along the current approval, version, tab and selected node, to change this approval.
- Buttons such as **Ask the Agent to change it** and **Fix with Agent** in the designer, to start from a specific place.

The online Agent calls the application's command-line interface as you, and its changes are saved to the version open in the designer, which reloads them automatically. The pages do not distinguish changes made by people from changes made by an Agent; the confirmation dialog before enabling lists every change.

## Limits of the online Agent

| Limit | Details |
| --- | --- |
| Runtime | Each command may run for at most 10 seconds. The file system holds 7 MiB in total and only `/tmp` is writable. Binary files such as images cannot be uploaded or downloaded. |
| What it cannot do | Activate a version, enable or disable an approval, import an approval package, delete an approval or a version, or act on approval requests. When one of these is needed, the Agent gives you a designer link for someone with permission. |
| Versions in use | It cannot change the current version of an enabled approval directly. Any Agent entry in the designer first asks you to choose: copy it as a new version, switch to another version, or disable the approval first; after you choose to copy, the Agent continues on the new version. Started elsewhere, the Agent asks you and copies nothing until you answer. Switching versions does not interrupt approvals in progress; while the approval is disabled, no new requests can be started. |
| Frozen versions | A version freezes once a real approval request has been submitted on it; only a copy can be changed. |
| Import-only mode | When the environment does not allow online changes to definitions (`approvals.editable: false`), the Agent can only copy a version and adjust the people on the copy. Definition changes go to the application developer for delivery with Git. |
| Permissions | The Agent's permissions are the intersection of the permissions of the person who starts the conversation and the approval actions granted to that Agent. A new Agent may by default view, create, design, write code and configure a candidate version's people; enabling, deleting and managing approval requests stay with people. With `approvals.agent: false` the Agent cannot write. |

Grant the approval permissions the Agent needs to the role of the person starting the conversation under **System settings › Roles & permissions › Business actions › Approvals**: view, create and design; writing hooks and custom pages also needs the code permission, and adjusting people needs the configure permission.

## Scenarios and prompts

### Create a purchase approval

```prompt
Create a purchase approval. The applicant enters the item, department, amount, currency and a business reason, and can attach quotes. The department manager approves it first, then purchasing handles it, and finance gets a copy once it is approved.
```

### Add an amount branch

Tell a local coding agent, or open the approval in the Pro designer and ask in ✦ Agent:

```prompt
For purchases over 50,000, add a CFO approval after the department manager. Leave purchases of 50,000 or less as they are.
```

The Agent uses tests (and simulations with Pro) to confirm the route just below, at and above 50,000.

### Adjust field permissions

```prompt
When purchasing handles a request, they can change the amount and the supplier. The department manager can only view them and should not see the internal note.
```

Field permissions are set per node, so everyone at the same node sees the same fields. When different people at one step need different fields, the Agent suggests splitting it into two nodes and asks you to confirm the order.

### Add a hook that writes to a business collection

```prompt
When a purchase is approved, add the amount to the requesting department's budget used this month. Leave the budget alone when it is rejected or withdrawn.
```

The Agent first looks up which business collections and fields it can write. If a required collection is missing, it completes the rest of the approval and says in its reply which collection and fields a developer needs to provide. Writing to business collections requires the code permission.

## Review the Agent's work

A local coding agent delivers changes in the repository:

1. **Check the diff**: review the changes to `approvals/<key>/` in the pull request, paying particular attention to added data access and hook code.
2. **Run the checks and tests**: in the application repository, `pnpm nocobase approvals check approvals/<key>` and `pnpm nocobase approvals test approvals/<key>` should both pass.
3. **Activate it after release**: once merged and deployed, the approval is imported as described in [Delivering with Git](versions.md#delivering-with-git), and someone with publish permission confirms the version and opens submissions.

The online Agent (Pro) delivers a candidate version in the current environment:

1. **Check the candidate version**: open the designer link from the Agent, confirm the version number matches its reply, and review the fields, flow, handlers and field permissions. Steps that still lack people are marked and must be filled before enabling.
2. **Check the test report**: under **More actions › Test results** in the designer, review this version's latest test results, and click **Run tests** again after any change.
3. **Check the diff**: compare the changes with the diff in the Agent's reply, paying particular attention to added data access and hook code.
4. **Activate it yourself**: someone with publish permission clicks **Enable**, reviews the change summary in the confirmation dialog and enables the version. See [Versions, publishing and delivery](versions.md#activating-a-version-and-opening-submissions).
