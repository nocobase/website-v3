---
title: Adjust flows in the designer
minimumEdition: professional
description: Set basic information, print templates, form fields, flow nodes, handlers, field permissions and notifications in the approval designer, check and simulate, and learn when a version can be changed and what to leave to an Agent.
---

Use the designer to change an approval directly: replace a handler, add a step or change which fields a step can edit, without waiting for the next release. It comes with Pro; if you have not installed it, see [Install Pro](quickstart.md#install-pro).

On the Flows tab of **System settings › Approvals**, click an approval to open the designer, or click **New approval** to start from scratch. Changes are saved automatically to the version shown in the header. Editing needs a computer; on a phone you can only view.

## When you can make changes

| State of the version | Can it be changed? |
| --- | --- |
| It has never had a request | Yes |
| It has had a request | No; click **Copy as new version** and change the copy |
| It is in use, but nobody has started a request | Yes, and the change applies to the very next request |

In the last case, the online Agent does not change it directly. It first asks you to copy it as a new version, switch to another version, or disable the approval.

When the copy is ready, a person chooses to [use this version](versions.md#use-this-version), and only then do new requests follow it.

## Basic information

![The Basic information tab, with the start entry and request display](/assets/manual/foundation/approvals/designer-basic.webp)

- **Name, icon and category**: change them directly at the top of the page.
- **Start entry**: write the start description and choose who can start. A preview shows how it looks in Start an approval.
- **Request display**: set the title and summary fields, and preview them in to-do lists and notifications. Fields a step cannot see do not appear in its summary.
- **Print**: set which templates a request can be printed with.

### Print templates

Every approval has a built-in Standard document that prints without any setup. To use your company's own format, add a Word template:

![The Print settings, with the Standard document and a Word template available only after approval](/assets/manual/foundation/approvals/designer-print.webp)

1. Under Print, click **Add Word template** and download the sample template.
2. Adjust the layout in Word and place variables where the content should appear. Under **Available variables**, search for one and click it to copy.
3. Upload the `.docx` file and check the variables it recognized. Unknown ones are listed.
4. Choose which request statuses it is available for and who can print it, then click **Done**.

![Adding a Word template: recognized variables, available request statuses and who can print](/assets/manual/foundation/approvals/designer-print-template.webp)

In the template list you can turn a template on or off, set the default, duplicate and delete. The Standard document cannot be deleted. Templates are saved with the version, so if the version has had a request, copy it before changing its templates.

Turn on **Record printing and downloads in the document history** to keep a record of every print and download. For how applicants and handlers print, see [Print](participate.md#print).

## Form fields

The Form fields tab sets what applicants fill in. You can start in two ways:

- **From scratch**: click **Add field**, choose a type, then fill in the name, description, unit and options.
- **From a business table**: click **Import fields from a business table**, then choose the table and fields. Only the field settings are copied; request data is still stored separately.

If a table is not listed, ask a developer to register it and make sure you have permission to read it. System tables such as users and files cannot be imported.

For content with several rows, such as purchase items, use a subtable field. Fill it in row by row, or pick existing records from a business table.

![The field list on the Form fields tab, with a Start form view beside it for previewing and trying the form](/assets/manual/foundation/approvals/designer-form-fields.webp)

## Flow design

In the flow diagram, click **＋** between steps to add a node, and click a node to open its settings.

![The diagram on the Flow design tab: a manager review and a finance review by amount, with the start node's settings on the right](/assets/manual/foundation/approvals/designer-flow.webp)

### Node types

| Node | Purpose | Main settings |
| --- | --- | --- |
| Start | Submit the request | Who can start, drafts, withdrawal, merging repeated approvals |
| Approval | Approve, reject or return | Handlers, approval method, allowed actions |
| Handling | Fill something in and continue | Handlers, completed by anyone or everyone |
| Condition branch | Take different steps by condition | Branch order, conditions, default branch |
| Copy | Keep people informed | Who is copied, whether to copy the applicant |

Branches are checked from left to right, and the first match is taken. If none matches, the default branch is taken.

The start node also decides what happens when no handler is found, or when the handler is the applicant.

### Handlers

On an approval or handling node, click **Add people** and choose one or more options. They come in three groups.

**Related to the applicant**

| Option | Who handles it |
| --- | --- |
| Superiors | The applicant's direct superior, or a superior N levels up |
| Department leaders | Heads of the applicant's own department, or of a department N levels up |
| Department members | Members of the applicant's own department, or of a department N levels up, optionally including sub-departments |

- For Department leaders, **When nobody leads it** decides whether to **Look further up** or **Treat as vacant**. If the applicant leads the department, the head of the department above handles the request.
- For Superiors, follow the **Department structure** or take **Direct superiors first**. The latter needs the direct superiors feature of the Enterprise edition.

**Specific people**

| Option | Who handles it |
| --- | --- |
| Users with a role | Whoever holds the role at that moment, so staff changes need no change to the flow |
| Specific users | The people you choose. This applies only to the current environment; choose again after importing the flow into another one |
| Leaders of specific departments | Heads of the chosen departments |
| Members of specific departments | Members of the chosen departments, optionally including sub-departments |

**From the form**: the person the applicant picks in a user field of the form handles it.

Choosing by department or superior needs the departments plugin, which is enabled by default, and a primary department for the applicant. If there is no such person, the setting for "no handler found" applies.

Once you have chosen, click **Preview users** and pick a person under Preview as if started by. You see who would handle that person's request and how they were found.

The Node list view can filter for nodes that still lack a handler, so you can fill them in one by one.

![Settings of the manager review node: the open Add people menu with its three groups of options, next to Preview users](/assets/manual/foundation/approvals/designer-assignee.webp)

> [!NOTE]
> Keep approvals that choose people by department or superior in the designer. They cannot be built with the application repository yet; see [Choose people by department or superior](../../../core/using-plugins/approvals/files.md#choose-people-by-department-or-superior).

### Approval method and allowed actions

When several people approve together, choose what counts as approved:

| Method | What counts as approved |
| --- | --- |
| Any one | One person approves |
| Everyone | All approve, optionally in order |
| By ratio or by count | Enough people approve to reach the ratio or number you set |

Allowed actions sets, one by one, whether this step can reject, return, transfer, delegate and add signers, and whether a comment is required. If the application has [custom approval actions](../../../core/using-plugins/approvals/actions.md), turn them on here too.

![Allowed actions on the finance review node, with the custom action Request info and adding signers turned on](/assets/manual/foundation/approvals/designer-actions.webp)

### Field permissions

On a node's Fields tab, set each field to hidden, read-only, editable or required.

- Starting and revising after a return are set separately.
- New fields are editable when starting and revising, and read-only in other steps.
- Everyone in the same step sees the same fields. Split it into two steps when people need to see different content.

![The Fields tab of the finance review node, where each field can be hidden, read-only, editable or required](/assets/manual/foundation/approvals/designer-permissions.webp)

### Interface, notifications and events

- **Interface**: preview this step's form. For columns, groups or live hints, click **Customize the interface with the Agent**.
- **Notifications**: set notifications for this step only. See [Notifications](#notifications).
- **Events**: see what this step does automatically, such as writing business data after an approval.

## Notifications

The Notifications tab applies to the whole approval: who receives each kind of notification, through which channels, and what it says.

![The Notifications tab, listing recipients, channels and text source by event](/assets/manual/foundation/approvals/designer-notifications.webp)

Notification texts can be set in three places, and the more specific one wins:

| Priority | Where to set it | What it applies to |
| --- | --- | --- |
| 1 | The node's Notifications tab | This step |
| 2 | The designer's Notifications tab | The whole approval |
| 3 | **System settings › Notifications › Notification templates** | Every approval in the application |

Anything you do not set uses the next level down.

When editing a text:

- Use **Insert variable** to insert the request title, step name or comment. The preview below uses sample data.
- Save each language separately.
- If the preview reports an unknown variable, delete it or replace it with one listed under Insert variable.
- A changed application default also applies to requests in progress. **Restore built-in text** brings back the original.

## Check and simulate

- **Check**: the header shows how many items still need attention. Open it to go to each one and fix it. For items that need code changes, click **Fix with Agent**.
- **Simulate**: enter some data to see which steps it goes through and who handles them. No request is created. After changing conditions or handlers, try a few typical sets of data.
- **Test results**: if the approval has tests, open **More actions › Test results** and click **Run tests** to confirm the existing rules still hold.

When everything passes, click **Use this version**.

## Code view

The Code view of Flow design shows every file of the approval. You can search them and see how they differ from the current version. The source cannot be edited directly; when `flow.json` is open, the matching node's settings appear beside it, and you can change them there.

## What to leave to an Agent

| Do it in the designer | Leave it to an Agent |
| --- | --- |
| Change the name, description and print templates | Create an approval or change it substantially |
| Add and remove fields and nodes | Conditions that combine several fields or earlier results |
| Choose handlers, set field permissions | Validation before submitting, automatic calculation, updating business data |
| Change notification channels and texts | [Custom form pages](../../../core/using-plugins/approvals/form-pages.md), [custom approval actions](../../../core/using-plugins/approvals/actions.md) |

For how to ask, see [Create and adjust flows with an Agent](design-with-agent.md).
