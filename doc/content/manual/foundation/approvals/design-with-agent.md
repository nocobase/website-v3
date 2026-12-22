---
title: Create and adjust flows with an Agent
description: Generate and change approvals from your requirements with a local coding agent or the in-app online Agent, and learn the online Agent's limits, common prompts and how to review the results.
---

The Approvals plugins come with approval Skills: the Community plugin brings one, and the Pro plugin adds a Pro supplement. An Agent reads these Skills and creates a new approval or changes an existing one from the business requirements you describe. The result is a candidate version waiting for your review. An Agent never uses a version or enables an approval, and never handles approval requests for anyone.

A local coding agent works with both Community and Pro; the in-app online Agent is available only with Pro.

## What an Agent does for you

From one request, an Agent writes everything a candidate version needs: request fields, the flow and handlers, field permissions for each step, forms and notification texts (the Pro Skill also writes any hooks required). Whatever your requirements leave out, it fills in by common practice and lists as adjustable items in its reply. Handlers come only from your requirements or your answers: when no matching role exists, or several people share a name, the Agent asks you first. The Agent also:

- **Checks and tests**: it runs the checks (check) and fixes the reported errors until there are none, and turns each of your rules into a test case titled with the rule itself, such as "An amount of exactly 5,000 skips finance". Test cases run with test people in an isolated temporary database and never touch application data. With Pro it also simulates submissions (simulate) with a few sets of typical data to confirm branches, handlers and triggered events; simulations only compute the path and create no requests.
- **Keeps changing until everything passes**: a local coding agent edits the approval directory in the repository and checks and tests again; the online Agent changes the same candidate version instead of creating a new one each time.
- **Delivers a diff and a report**: changes to fields, nodes, people, field permissions, notifications, events and data access, plus the check and test results. A local coding agent's changes are the file diff in the repository; with Pro you can also compare with the online version using `approvals diff`. When new data access appears, the Agent asks you to review it closely.
- **Makes changes the interface cannot**: Community has no designer, so approval definitions are written in the repository. In the Pro designer, complex conditions (combining fields or using earlier nodes' results), writing back to other collections, [custom form pages](../../../core/using-plugins/approvals/form-pages.md) and turning on [custom approval actions](../../../core/using-plugins/approvals/actions.md) are view-only as well and need an Agent.

## Two ways to use an Agent

| | Local coding agent | In-app online Agent |
| --- | --- | --- |
| Where you use it | Coding tools such as Claude Code or Codex, in the application repository | The Agent panel in the header, or the ✦ button on approval pages |
| What it changes | The `approvals/<key>/` directory in the repository | A candidate version in the current environment's database |
| How it is delivered | With Git commits and pull requests; after building and deploying, each environment imports it as a candidate | Reviewed as a candidate in this environment, and a person chooses to use it |
| Edition | Community and Pro | Pro only |

### Local coding agent: deliver with Git

Run `pnpm nocobase skills sync` to sync the approval Skills of the registered plugins into the application repository's `.agents/skills/`, and run it again after the plugins are updated. The Agent edits `approvals/<key>/` in the repository, checks and tests with the local `pnpm nocobase approvals` commands (with Pro, also simulating and comparing), and then opens a pull request together with your other code. These commands only read and write local files and the development database; they never change other environments. After merging, building and deploying, each environment imports the change following the rules in [Deliver with Git](versions.md#deliver-with-git).

### Use the online Agent in the application

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

The online Agent comes from the [Agents](../../agent/online-agent.md) plugin. When the Pro plugin is registered, the application installs both the Community and Pro approval Skills into the Skill library once it is ready; with Community alone, the online Agent has no approval capabilities. An administrator first adds a model service and enables a chat model under **System settings › AI › Model services**; without one, the application reports that the Agent could not start a conversation. There are three entry points:

- The "Flows" tab of **System settings › Approvals**: **✦ Describe it to the Agent**, for creating a new approval.
- **✦ Ask Agent** in the designer header: carries the current approval, version, tab and selected node, for changing this approval.
- Buttons in the designer such as "Ask the Agent to change it" and "Fix with Agent": start a change from a specific place.

The online Agent calls the application's command line interface as you, and saves its changes to the version open in the designer, which loads them automatically. The interface does not distinguish whether a change came from a person or an Agent; the confirmation dialog before enabling lists every change.

## Online Agent permissions and limits

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

| Limit | Details |
| --- | --- |
| Runtime | Each command runs for at most 10 seconds; the file system totals 7 MiB, with only `/tmp` writable; binary files such as images cannot be uploaded or downloaded. |
| What it cannot do | It cannot use a version, enable or disable an approval, import an approval package, delete an approval or version, or handle approval requests. When needed, the Agent gives you a designer link so someone with permission can do it. |
| The version in use | The current version of an enabled approval cannot be changed directly. When you click any Agent entry point in the designer, you are first asked to choose: copy it as a new version and change that, switch to another version, or disable the approval first. If you choose to copy, the Agent continues on the new version. When the request starts elsewhere, the Agent asks you first and never copies without your answer. Switching versions does not affect requests in progress; while the approval is disabled, no new requests can be started. |
| Frozen versions | Once a version has had a real request, it is frozen; you can only copy it and change the copy. |
| Permissions | The Agent's permissions are the intersection of the permissions of the person in the conversation and the approval actions granted to this Agent. Changing definitions needs "Manage approval flows", and adjusting people needs "Configure approval participants"; using a version, enabling an approval, deleting and managing requests can only be done by a person. With `approvals.agent: false`, the Agent cannot write. |

"Manage approval flows" is equivalent to system administrator permission: the holder, or an Agent acting for them, can write hooks, and hooks run inside the approval transaction with system-level database permissions, so they can read and write any table other than the approval's own tables. Grant it only to system administrators, and check new data access in the diff before using a version.

## Scenarios and prompts

The prompts below use the same purchase approval and go in order. Unless marked Pro, they work with a local coding agent and with the Pro online Agent; for the online Agent, open this approval in the designer first.

### Create a purchase approval

```prompt
Create a purchase approval: the applicant fills in the items, department, supplier, amount in RMB and reason for the purchase, and can attach quotes. The department manager approves first, then the purchasing team handles it and can add internal notes. Once approved, send a copy to finance.
```

### Add an amount branch

```prompt
For purchases over 50,000 RMB, add a CFO review after the department manager approves. Keep purchases of 50,000 RMB or less as they are.
```

The Agent uses tests (and, with Pro, simulations) to confirm the route when the amount is just below, exactly at and above 50,000.

### Adjust field permissions

```prompt
When the purchasing team handles the request, they can change the amount and supplier. The department manager can only view them and should not see the internal notes.
```

Field permissions are set per node, and everyone in the same node sees the same fields. When different people in one step need to see different fields, the Agent suggests splitting it into two nodes and asks you to confirm the order.

### Add a hook that writes back to a business collection

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

```prompt
When a purchase is approved, add the amount to the requesting department's used budget for this month. Don't touch the budget when it's rejected or withdrawn.
```

Writing hooks needs the Pro Skill; Community runs hooks delivered with the repository, but the Community Skill does not write them. The Agent first checks which business collections and fields in the application it can write to. When a required collection is missing, it finishes the rest of the approval and states in its reply which collections and fields a developer needs to prepare. For the online Agent, writing back to business collections needs the "Manage approval flows" permission.

### Troubleshoot and maintain versions

After delivery, an Agent can also find out why a version is blocked, fill in people and summarize changes:

```prompt
Why can't the latest version of the purchase approval be used yet? List what needs to be filled in.
```

```prompt
The CFO review has no one assigned. Use the test account fiona locally for now.
```

```prompt
Compare the purchase approval's candidate version with the current version and list the changes, especially new data access.
```

People can only be changed on versions that are not frozen. A local coding agent changes the people file in the repository, which goes into Git, so put only test accounts there. Production people are assigned in that environment by someone with the "Configure approval participants" permission. See [Environments and people](versions.md#environments-and-people).

With Pro, when an approval was changed in production, merge that definition into the repository before you change it locally. Ask the release owner to open that version in production, export it as a ZIP with **More actions › Export package**, and give the file to the Agent:

```prompt
This is the package exported from the current production version of the purchase approval. Merge it into the purchase approval in the repository and show me the diff, then make the reason for the purchase required.
```

Once you have reviewed the diff and continued from there, the next delivery does not undo the production changes. An exported package leaves out that environment's specific people. `approvals pull` reads the database your local application is connected to, so it cannot fetch production changes; see [Sync local files with the application](versions.md#sync-local-files-with-the-application).

## Review the Agent's results

A local coding agent delivers changes in the repository:

1. **Review the diff**: in the pull request, check the scope of the changes to `approvals/<key>/`, especially new data access and hook code.
2. **Review the checks and tests**: in the application repository, run `pnpm nocobase approvals check approvals/<key>` and `pnpm nocobase approvals test approvals/<key>`. Both should pass.
3. **A person chooses to use it after deployment**: after merging and deploying, the application imports it as a candidate, and someone with the "Manage approval flows" permission reviews and uses it in the version history. See [A person chooses to use every delivery](versions.md#a-person-chooses-to-use-every-delivery).

The online Agent (Pro) delivers a candidate version in this environment:

1. **Review the candidate version**: open the designer link the Agent gives you, confirm the version number matches the one in the Agent's reply, and review the fields, flow, handlers and field permissions. Steps missing people are flagged and must be filled before the version can be used.
2. **Review the test report**: in the designer, open **More actions › Test results** to see this version's latest results; after changing anything, click **Run tests** to run them again.
3. **Review the diff**: compare the scope of the changes against the diff in the Agent's reply, especially new data access and hook code.
4. **A person chooses to use it**: someone with permission clicks **Use this version**, reviews the change summary in the confirmation dialog and confirms. See [A person chooses to use every delivery](versions.md#a-person-chooses-to-use-every-delivery).
