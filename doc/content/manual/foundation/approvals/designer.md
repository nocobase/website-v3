---
title: Adjust flows in the designer
minimumEdition: professional
description: Adjust basic information, request fields, nodes, handlers, field permissions and notifications in the approval designer, and learn about the code view and the changes to leave to an Agent.
---

The designer comes with the Pro plugin. With Community alone, clicking an approval on the "Flows" tab of **System settings › Approvals** opens a read-only view with the same layout: you can view the basic information, form fields, flow, notifications and this approval's requests. With the "Manage approval flows" permission you can enable the approval, activate another version in the version history, delete versions that were never used and are not current, or delete an approval that has no requests. To change a flow in Community, hand it to a local coding agent or edit the approval directory in Git directly; see [Create and adjust flows with an Agent](design-with-agent.md). The screenshots on this page come from the Pro editing interface; the read-only view has the same layout without the entry points for adding, changing and deleting.

The Pro designer is on the "Flows" tab of **System settings › Approvals**: click an approval to open it in the designer, or click **New approval**, fill in the name, link name (the approval's key) and category, and the designer opens too. The designer edits only on desktop; on mobile you can view.

The designer's tabs are **Basic information**, **Form fields**, **Flow design** and **Notifications**; with the "View all approvals" permission there is also an **Items** tab listing all of this approval's requests. The designer's URL includes the version number, for example `/settings/approvals/flows/expense-claim/2/flow`, so you can share it for others to open the same version.

The designer always edits the version given in the URL, and you can switch versions in the header. A frozen version can only be viewed; to change it, first **Copy as new version**. See [Changes after freezing](versions.md#changes-after-freezing). Changes are saved to the selected version automatically and do not affect newly started requests until that version is chosen for use.

## Basic information

- **Name, icon and category**: change them directly at the top of the page; they are saved with the version.
- **Start entry**: fill in the start description and preview how it looks in "Start an approval" in the approval center; "Who can start" lists the roles, specific people and actual head count that can start the approval.
- **Request display**: set the request title template and summary fields, and preview by step how they look in to-do lists and notifications. A field a step cannot see does not appear in that step's summary.
- **More actions**: open the version history, export the approval package and view test results; with delete permission you can delete the whole approval, though an approval with requests cannot be deleted.

## Approval request fields

You maintain the request fields on the designer's **Form fields** tab, starting in one of two ways:

- **Blank model**: start from scratch. Click **Add field**, choose a field type, then fill in the name, description, placeholder, unit and options; these texts can be filled in per language.
- **Copy fields from a business collection**: click **Import fields from a business table** and import in three steps: choose the collection, choose fields, finish. Only field definitions are copied; request data is still stored in the approval's own tables, and you can freely add, change and remove fields after importing.

A business collection can be chosen only when both of these hold: a developer has registered the collection on the application server (the approval's own tables and system tables such as users and files cannot be chosen), and the person importing has read data permission on the collection (a record scope is allowed). Read permission is granted in the application's data permissions, not in approval management. When a collection is missing from the list, check these two conditions one by one, or ask a developer to register it.

Use a subtable field for line items: rows can be filled in with new data, or existing records can be picked from a business collection with a snapshot of the chosen columns saved. User and attachment fields can be single or multiple. The start form preview on the "Form fields" tab is the same component as the start node's "Interface", so you can try filling it in directly.

![The "Form fields" tab: the field list, with a Start form view next to it for the preview](/assets/manual/foundation/approvals/designer-form-fields.webp)

## Nodes

The "Flow design" tab has four views: flowchart, node list, events and code. In the flowchart, click **＋** between nodes or inside a branch and choose the node to add:

![The flowchart on the "Flow design" tab: manager review and a finance review branch by amount, with the start node's settings on the right](/assets/manual/foundation/approvals/designer-flow.webp)

| Node | Purpose | Main settings |
| --- | --- | --- |
| Approval | Approve, reject or return | Approval method: any-one, unanimous (optionally in sequence), by ratio, by count; whether a comment is required to approve or reject; whether rejecting, returning (to the applicant, the previous handling node or any visited node), transferring and adding signers (the added signer handles it and the flow moves on, or it comes back to me) are allowed |
| Handling | Fill in fields and continue | Completed by any one person or by everyone; whether a note is required on completion; whether returning, transferring and adding signers are allowed |
| Condition branch | Take different paths by condition | Branches are evaluated by priority from left to right, and the last one is the default branch; each branch's condition is made of a field, an operator and a value, with "All conditions" or "Any condition" for multiple conditions |
| CC | Notify people when the flow reaches this point; they only need to be informed | Copy to roles or specific people, and whether to copy the applicant too |

On the start node you set who can start, whether drafts are allowed, and the rules for the whole approval: when withdrawing is allowed, whether approval deduplication is on, whether a step without handlers goes to an administrator or is approved automatically, and whether a handler who is also the applicant handles it normally or it is approved automatically.

Click a node to open its settings, with five tabs: "Settings", "Fields", "Interface", "Notifications" and "Events". Deleting a node also deletes its field permissions and interface code; requests in progress are not affected.

## Handlers

Handlers of approval and handling nodes can be chosen by role, as specific people, or by department and superior:

- **By role**: whoever holds the role when the request reaches this node handles it. A role with no members is flagged, and when the time comes the "no handler" rule applies.
- **Specific people**: choose people in the node settings; for sequential review you can adjust the order. They are saved in this environment's people settings and are not exported with the approval package, so test and production environments must each choose them.
- **By department or superior**: the departments plugin, enabled by the default application template, provides four options. Click **Add condition** to choose one. The "reference person" in the options is the applicant:

  | Option | Who handles it |
  | --- | --- |
  | Department members | Members of the chosen departments, optionally including sub-departments |
  | Department leaders | Heads of the chosen departments, without looking further up |
  | Reference person's primary department leaders | Heads of the applicant's primary department, including the applicant if they are one |
  | Reference person's superiors | Goes up level by level from the applicant's primary department and takes only the level you set; when that level does not exist, the "no handler" rule applies |

  Keep versions that choose people by department or superior in the designer: once they are in the application repository, the offline check and the build report errors. See [Choose people by department or superior](../../../core/using-plugins/approvals/files.md#choose-people-by-department-or-superior).

Pro can also choose handlers from a user field in the form (for example, an "Approver" the applicant picks in the form).

Changing the review mode and roles needs the "Manage approval flows" permission, and changing specific people needs the "Configure approval participants" permission. The "Node list" view lists each node's review mode and handlers, and can filter for nodes missing people so you can fill them one by one.

![Settings of the manager review node: handlers, review mode and available actions](/assets/manual/foundation/approvals/designer-assignee.webp)

Under "Allowed actions" on an approve node's "Settings" tab, switch on each action the people at this step can use: Allow rejecting, Allow returning (to the applicant, the previous handling node or any node passed; several can be checked), Allow transferring, Allow delegation and Adding signers (then continue, or then back to me). When the application has a plugin with [custom approval actions](../../../core/using-plugins/approvals/actions.md), those actions appear here as switches too, such as "Request info" in the expense claim example.

!["Allowed actions" on the finance review node, with the custom action Request info and Adding signers switched on](/assets/manual/foundation/approvals/designer-actions.webp)

## Field permissions

Each node's "Fields" tab sets whether the people in this step see each field as hidden, read-only, editable or required. Starting and resubmitting after a return each have their own column; resubmitting reuses the start form, but its field permissions are set separately.

New fields are editable by default when starting and resubmitting, and read-only in other steps; new nodes default to read-only. Field permissions are set per node, and everyone in the same node sees the same fields.

![The "Fields" tab of the finance review node, where each field can be hidden, read-only, editable or required](/assets/manual/foundation/approvals/designer-permissions.webp)

## Notifications

The "Notifications" tab sets notifications for the whole approval: which channels each type of event goes to, and the title and body. Approval, handling and CC nodes can also override them in their node settings. Anything left unset uses the application's default texts in **System settings › Notifications › Notification templates**. When editing a text, use "Insert variable" to insert variables such as the request title, node name and comment, and preview it with sample data below. For the event types, see [Hooks and notification events](../../../core/using-plugins/approvals/hooks.md#notification-events).

![The "Notifications" tab, listing recipients, channels and text source by event](/assets/manual/foundation/approvals/designer-notifications.webp)

## Checks and simulated submissions

- When the header shows **N to resolve before enabling**, open it and go to each problem's location to fix it. For items marked "Requires Agent to fix", click **Fix with Agent**.
- **Simulate** computes, for the selected version, the path a request would take, each step's handlers and the triggered events, without saving any data. After adjusting a condition branch or handlers, simulate once with each of a few sets of typical data.
- When the approval has bundled tests, view the latest results in **More actions › Test results**; after changing anything, click **Run tests** to run them again.

## Code view

The "Code" view of "Flow design" shows every file of the approval package: `approval.json`, `model.json`, `flow.json`, `permissions.json`, people settings, `steps/`, `hooks/`, `lib/`, `locales/` and so on, with files changed relative to the current version marked.

- Source is read-only; you can search, fold, view inline diffs and go to problems.
- When `flow.json` is open, the settings panel of the node under the cursor appears beside it, where you can make changes directly.
- People settings files are read-only and show this environment's specific people for each step.
- For a step still using the default interface, you can click **Customize the interface with the Agent** to have an Agent write a [custom form page](../../../core/using-plugins/approvals/form-pages.md).

## What the interface does and what to leave to an Agent

| Do it directly in the designer | Leave it to an Agent |
| --- | --- |
| Change the name, icon, category, start description, title and summary | Create a whole approval or change it substantially from requirements in one go |
| Add, change and remove fields, import fields from a business collection | Complex conditions that combine several fields or refer to earlier nodes' results (the designer shows the expression read-only) |
| Add and remove nodes, adjust review modes and available actions | Hooks: validation, computation, and reading and writing business collections when the approval starts, after a step is handled and when it ends |
| Choose handlers, set field permissions | [Custom form pages](../../../core/using-plugins/approvals/form-pages.md): field groups, columns, live hints |
| Set notification channels and texts | Fix code problems (items the designer marks "Requires Agent to fix") |
| | [Custom approval actions](../../../core/using-plugins/approvals/actions.md): registered by plugin code and turned on for a node |

For how to hand changes to an Agent, see [Create and adjust flows with an Agent](design-with-agent.md).
