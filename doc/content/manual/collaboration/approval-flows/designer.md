---
title: Adjust flows in the designer
minimumEdition: professional
description: Adjust basic information, approval request fields, nodes, handlers, field permissions and notifications in the approval designer, and learn about the code view and the changes to hand to an Agent.
---

The designer comes with the Pro plugin. With Community alone, clicking an approval on the Flows tab of **System settings › Approvals** opens a read-only version page: you can view the basic information, form fields, flow, notifications and this approval's requests; with publish permission you can enable another version, delete a version that was never used and is not current from the version history, or delete an approval that has no requests. Community approval definitions are changed in the application repository; see [Create and adjust flows with an Agent](design-with-agent.md).

In Pro, the designer is on the Flows tab of **System settings › Approvals**: click an approval to open it, or click **New approval**, enter a name, a link name (the approval's key) and a category, and the designer opens. You can edit in the designer on a computer and view it on a phone.

The designer's tabs are **Basic information**, **Form fields**, **Flow design** and **Notifications**; with View all approvals, an **Approvals** tab also lists every request of this approval. The designer's address includes the version number, such as `/settings/approvals/flows/leave/2/flow`, so you can share a link that opens the same version.

The designer always edits the version named in its address, and the header switches between versions. A frozen version is read-only; click **Copy as new version** first, see [Versions, publishing and delivery](versions.md#concepts). Changes are saved to the selected version automatically and do not affect new approval requests until that version is enabled.

## Basic information

- **Name, icon and category**: edit them at the top of the page; they are saved with the version.
- **Start entry**: write the start description and preview how it appears under Start an approval in the Todo center. Who can start lists the roles, named people and the actual number of people who can start it.
- **Request display**: set the request title template and the summary fields, and preview them per step as they appear in todo lists and notifications. A field hidden at a step is left out of that step's summary.
- **More actions**: open the version history, export the approval package and view test results. With delete permission you can delete the whole approval; an approval that has approval requests cannot be deleted.

## Approval request fields

The approval request fields are maintained on the designer's **Form fields** tab, starting from one of two points:

- **An empty model**: start blank, click **Add field**, choose a field type and fill in its name, help text, placeholder, unit and options. These texts can differ per language.
- **Fields copied from a business collection**: click **Import fields from a business table** and follow the three steps to choose the collection, choose the fields and finish. Only field definitions are copied. Approval requests are still stored in the approval's own tables, and you can add, change or remove fields freely after the import.

A business collection is available only when a developer has registered it on the application server (the approval's own tables and system collections such as users and files are excluded), and the person importing has read data permission on it, for all records or with a record scope. Grant that read permission in the application's data permissions; approval management cannot grant it. When a collection is missing from the list, check these two conditions, or ask a developer to register it.

Use a subtable field for detail rows: each row can be entered as new data, or selected from existing business records with a snapshot of the chosen columns. People and attachment fields can hold one value or several. The start form preview on the Form fields tab is the same component as the start node's Interface, so you can try filling it in.

## Nodes

The **Flow design** tab has four views: Diagram, Node list, Events and Code. In the diagram, click **＋** between nodes or inside a branch to add a node:

| Node | Purpose | Main settings |
| --- | --- | --- |
| Approval | Approve, reject or return | Approval mode: any one, all (optionally in order), by ratio or by count; whether a comment is required to approve or reject; whether reject, return (to the applicant, the previous handling node or any visited node), transfer and add signer (signers continue onward, or come back to me) are allowed |
| Handling | Fill in fields and continue | Any one or everyone completes; whether a note is required to complete; whether return, transfer and add signer are allowed |
| Condition branch | Take different paths by condition | Branches are evaluated by priority from left to right, and the last one is the default; each branch's condition is made of a field, an operator and a value, with "all match" or "any match" for several conditions |
| CC | Notify people when the flow reaches this point; they only need to know | Copy to roles or named people, and whether the applicant also gets a copy |

The start node sets who can start the approval, whether drafts are allowed, and the rules for the whole approval: when withdrawal is allowed, whether duplicate approvals are merged, whether a step with no handler goes to an administrator or is approved automatically, and whether a step whose handler is the applicant is handled normally or approved automatically.

Click a node to open its settings, with the Settings, Fields and Interface tabs. Deleting a node also deletes its field permissions and interface code; approval requests in flight are not affected.

## Handlers

Approval and handling nodes are handled by a role or by named people:

- **By role**: when a request reaches the node, whoever holds the role at that moment handles it. A role with no members is marked, and the "no handler found" rule applies when the request arrives.
- **Named people**: choose people in the node settings, and reorder them for sequential approval. Named people are saved in this environment's people configuration and are not exported with the approval package, so test and production environments each choose their own.

Pro can also pick handlers from a user field in the form, for example an approver the applicant chooses in the form.

The designer has no option for the applicant's direct manager. An approval package that assigns the manager (`manager`) fails the check with `FEATURE_UNAVAILABLE` on that handler's `type`; use a role (such as Department manager) or named people instead.

Changing the handling method or role needs design permission; changing named people needs configure permission. The **Node list** view shows each node's handling method and handlers, and can filter the nodes that still lack people so you can fill them one by one.

## Field permissions

Each node's **Fields** tab sets whether the people at that step see each field as hidden, read-only, editable or required. Start and resubmission each have their own column; resubmission reuses the start form but has separate field permissions.

New fields are editable at start and resubmission and read-only at other steps by default; new nodes are read-only by default. Field permissions apply per node, so everyone at one node sees the same fields.

## Notifications

The **Notifications** tab configures the notifications for the whole approval: the channels for each event, and its title and body. Approval, handling and CC nodes can override them in their own settings. Anything left unset uses the application defaults under **System settings › Notifications › Notification kinds**. While editing a text, use the variable picker to insert variables such as the request title, node name or comment, and preview the result with sample data. See [Reference](reference.md#notification-events) for the events.

## Checks and simulation

- When the header shows **N to resolve before enabling**, open it to go to each problem and fix it. For items marked as requiring the Agent, click **Fix with Agent**.
- **Simulate** works out the path a request would take on the selected version, each step's handlers and the events it triggers, without saving anything. After changing branches or handlers, simulate a few typical inputs.
- When the approval has tests, see the latest results under **More actions › Test results**, and click **Run tests** after a change.

## Code view

The **Code** view of Flow design shows every file in the approval package: `approval.json`, `model.json`, `flow.json`, `permissions.json`, the people configuration, `steps/`, `hooks/`, `lib/`, `locales/` and others, marking the files that differ from the enabled version.

- The source is read-only, with search, folding, inline diffs and problem locations.
- With `flow.json` open, the settings panel of the node under the cursor appears beside it and can be edited directly.
- The people configuration file is read-only and shows the named people of each step in this environment.
- For a step that still uses the generated interface, click **Customize the interface with the Agent** to have an Agent write a [custom form page](form-pages.md).

## What the designer covers and what goes to an Agent

| Do it in the designer | Hand it to an Agent |
| --- | --- |
| Change the name, icon, category, start description, title and summary | Create a whole approval from a request, or make large changes to it |
| Add, change and remove fields; import fields from a business collection | Complex conditions that combine fields or use an earlier node's outcome (the designer shows the expression read-only) |
| Add and remove nodes; change approval modes and available actions | Hooks: validation, calculation, and reading or writing business collections when an approval starts, after a node is handled or when it ends |
| Choose handlers and set field permissions | [Custom form pages](form-pages.md): grouped fields, columns, live hints |
| Set notification channels and texts | Fixing code problems (items the designer marks as requiring the Agent) |

See [Create and adjust flows with an Agent](design-with-agent.md) for how to hand work to an Agent.
