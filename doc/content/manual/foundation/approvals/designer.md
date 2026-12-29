---
title: Flow designer
minimumEdition: professional
description: Set up forms, flow nodes, handlers, field permissions and notifications in the approval designer, check and simulate before going live, and learn what to leave to an Agent.
---

We recommend using an Agent first to build approvals and write complex logic. The flow designer complements it with visual inspection and fast, targeted adjustments:

- **Inspect the full picture at a glance**: verify routing branches, field permission matrices and event hooks directly through the flow diagram and structured views.
- **Make deterministic local tweaks faster**: renaming an approval, swapping a handler, tweaking a single field permission, editing notification copy or uploading a Word print template is often faster and more predictable in the UI than through chat.
- **Preview and dry-run immediately**: preview resolved handlers for any applicant, simulate submission paths and run automated tests before going live.

The flow designer is provided by Pro; see [Install Pro](quickstart.md#install-pro-optional).

On the Flows tab of **System settings › Approvals**, click an approval to open the designer, or click **New approval** to start from scratch. Changes are saved automatically to the version shown in the header. Editing requires a desktop browser; mobile browsers are view-only.

## When you can make changes

| State of the version | Can it be changed? |
| --- | --- |
| Never had a request | Yes |
| In use, no request yet | Yes, from the next request |
| Has had a request | No, copy it first |

Click **Copy as new version** and change the copy. New requests follow it only after a person chooses to [use the version](versions.md#switch-and-roll-back).

## Basic information

- **Name, icon and category**: change them directly at the top of the page.
- **Start entry**: write the start description and choose who can start.
- **Request display**: set the title and summary fields. Fields a step cannot see do not appear in its summary.
- **Print**: add your company's own Word templates (`.docx`), use variables to fill in the approval content, and set when and by whom they can be printed. Templates are saved with the version; without one, the built-in Standard document is used.

![The Basic information tab, with the start entry and request display](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-basic-20261225.webp)

## Form fields

Click **Add field** to create fields one by one, or **Import fields from a business table** to copy them from a business table. Importing copies only the field settings; request data is still stored separately.

For content with several rows, such as purchase items, use a subtable field. Fill it in row by row, or pick existing records from a business table. Preview and try the form in the Start form view beside the list.

![The field list on the Form fields tab, with a Start form view beside it for previewing and trying the form](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-form-fields-20261225.webp)

## Flow canvas

In the flow diagram, click **＋** between steps to add a node, and click a node to open its settings.

![The diagram on the Flow design tab: a manager review and a finance review by amount, with the start node's settings on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261225.webp)

### Node types

| Node | Purpose |
| --- | --- |
| Start | Submit the request |
| Approval | Approve, reject or return |
| Handling | Fill something in and continue |
| Condition branch | Take different steps by condition |
| Copy | Keep people informed |

- Branches are checked from left to right, and the first match is taken. If none matches, the default branch is taken.
- The start node also sets drafts, withdrawal and merging repeated approvals, and what happens when a handler is vacant (**When no assignee is found** in the interface) or is the applicant.

### Handler rules

On an approval or handling node, click **Add people**. You can combine several options.

| Group | Option | Who handles it |
| --- | --- | --- |
| Related to the applicant | Superiors | Direct superior, or N levels up |
| Related to the applicant | Department leaders | Own department, or N levels up |
| Related to the applicant | Department members | Own department, or N levels up |
| Specific people | Users with a role | Whoever holds the role then |
| Specific people | Specific users | Chosen people, this environment only |
| Specific people | Leaders or members of specific departments | People in the chosen departments |
| From the form | User field | Whoever the applicant picks |

- When a department has no head, **When nobody leads it** decides whether to **Look further up** or **Treat as vacant**. If the applicant leads the department, the head of the department above handles the request.
- Choosing by department or superior needs the departments plugin and a primary department for the applicant. **Direct superiors first** also needs the direct superiors feature of the Enterprise edition.
- Click **Preview users** and pick a person under Preview as if started by to see who would handle that person's request and how they were found.

![Settings of the manager review node: the open Add people menu with its three groups of options, next to Preview users](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-assignee-20261225.webp)

> [!NOTE]
> Maintain approvals that choose people by department or superior in the target environment's designer. Offline checks and repository builds do not load the departments plugin and department IDs differ across environments, so these rules cannot be built with the application repository; see [Environment isolation for flows and handlers](reference/files.md#environment-isolation-for-flows-and-handlers).

### Replace a person

When someone changes jobs, click **Replace a person** in the Node list view to swap that user for another in every node that names them.

- Only the version you have open changes. Other versions and other approvals are not affected.
- Only people named directly are replaced. Roles and departments stay as they are.
- Requests in progress stay with their original handlers; use a [task handover](manage.md#task-handover) if needed.

### Approval methods

When several people approve together, choose what counts as approved:

| Method | What counts as approved |
| --- | --- |
| Any one | One person approves |
| Everyone | All approve, optionally in order |
| By ratio or by count | Your ratio or number is reached |

### Allowed actions and people range

Set, one by one, whether this step can reject, return, transfer, delegate and add signers, and whether a comment is required. If the application has [custom approval actions](reference/extensions.md#custom-approval-actions), turn them on here too.

Click **Set people** to limit who can receive transfers, be added as a signer, or take over tasks through administrator reassignment and handover. You can set a default range for the whole approval on the start node (including **Exclude the applicant**) and override it on individual steps; "Specific users" in a range is stored separately per environment.

![Allowed actions on the finance review node: reject, return, custom actions, transferring with people range, delegation and adding signers](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-actions-20261225.webp)

### Field permissions

On a node's Fields tab, set each field to hidden, read-only, editable or required.

- Starting and revising after a return are set separately.
- New fields are editable when starting and revising, and read-only in other steps. Set confidential fields to hidden in the steps that should not see them.
- Everyone in the same step sees the same fields. Split it into two steps when people need to see different content.

![The Fields tab of the finance review node, where each field can be hidden, read-only, editable or required](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-permissions-20261225.webp)

### Custom node pages

For columns, groups or live hints, click **Customize the interface with the Agent** on the node's Interface tab, or ask a local Agent to maintain it. For permissions, previews, and limits, see [Custom form page boundaries and fallback](reference/form-pages.md) (for host setup and developer APIs, see [Custom form page development](reference/form-pages.md)).

If a custom page fails to load, the standard form is used automatically, so handlers can still finish the approval.

## Notification overrides

Without settings of its own, an approval uses the application's [default notifications](manage.md#default-notifications). To change the recipients, channels or texts, override them in one of two places:

- **The whole approval**: the designer's Notifications tab.
- **One step**: the node's Notifications tab, which takes priority over the whole approval.

Use **Insert variable** to insert the request title, step name or comment. The preview below uses sample data. Save each language separately.

![The Notifications tab, listing recipients, channels and text source by event](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notifications-20261225.webp)

## Events and code views

Flow design has two more views for checking an approval. Only the Pro designer has them; Community has just a read-only diagram and node list.

The source in both views is read-only, so leave changes to event hooks and code logic to the online or a local Agent. Only `flow.json` can be adjusted, in the node panel on the right.

- **Events**: lists what the approval does automatically at each moment and which tables it reads or writes. Turn on **Defined only** to hide the moments that are not used. To change something, click **Ask the Agent to change it**; see [Business data hook mechanisms and boundaries](reference/hooks.md) for moments and review checkpoints.
- **Code**: shows every file of the approval, with search and the differences from the current version; see [Approval package layout](reference/files.md) for what each file does. When `flow.json` is open, the matching node's settings appear on the right.

![The Events view, listing automatic actions by moment, with their triggers and the tables they read or write](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-events-20261225.webp)

## Before going live

1. **Resolve the checks**: the header shows how many items still need attention. Open it to go to each one and fix it. For items that need code changes, click **Fix with Agent**.
2. **Simulate**: enter a few typical sets of data to see which steps they go through and who handles them. No request is created.
3. **Run the tests**: open **More actions › Test results** and click **Run tests** to confirm the existing rules still hold.

When everything passes, click **Use this version**; for the full comparison, switching, and rollback steps, see [Verify before going live](versions.md#verify-before-going-live).

![Simulating a submission: after you enter data, the steps and handlers it goes through are shown](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-sim-20261225.webp)

## Designer or Agent

| Do it in the designer | Leave it to an Agent |
| --- | --- |
| Name, description, print templates | New approvals and large changes |
| Add and remove fields and nodes | Conditions on several fields |
| Handlers and field permissions | Validation, automatic calculation |
| Notification channels and texts | Updating business data |
| Preview, simulate and test | Custom pages and actions |

For how to ask, see [Design with an Agent](design-with-agent.md).
