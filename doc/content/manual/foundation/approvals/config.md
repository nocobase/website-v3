---
title: Approval configuration
description: "Configure NocoBase 3 approvals: basic information, form fields, flow design, advanced customization, version control and Git delivery, and application or flow-level notifications."
---

We recommend using an Agent first to build approvals and write complex logic. The flow designer complements it with visual inspection and fast, targeted adjustments:

- **Inspect the full picture at a glance**: verify routing branches, field permission matrices and events directly through the flow diagram and structured views.
- **Make deterministic local tweaks faster**: renaming an approval, swapping a handler, tweaking a single field permission, editing notification copy or uploading a Word print template is often faster and more predictable in the UI than through chat.
- **Preview and dry-run immediately**: preview resolved handlers for any applicant, simulate submission paths and run automated tests before going live.

The flow designer is provided by Pro; see [Install Pro](quickstart.md#install-pro-optional).

On the Flows tab of **System settings › Approvals**, click an approval to open the designer, or click **New approval** to start from scratch. Changes are saved automatically to the version shown in the header. Editing requires a desktop browser; mobile browsers are view-only.

## Basic information

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

- **Name, icon and category**: change them directly at the top of the page.
- **Start entry**: write the start description and choose who can start.
- **Request display**: set the title and summary fields. Fields a step cannot see do not appear in its summary.
- **Print**: add your company's own Word templates (`.docx`), use variables to fill in the approval content, and set when and by whom they can be printed. Templates are saved with the version; without one, the built-in Standard document is used.

![The Basic information tab, with the start entry and request display](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-basic-20261225.webp)

### When you can make changes

| State of the version | Can it be changed? |
| --- | --- |
| Never had a request | Yes |
| In use, no request yet | Yes, from the next request |
| Has had a request | No, copy it first |

Click **Copy as new version** and change the copy. New requests follow it only after a person chooses to [use the version](config.md#version-control).

## Form fields

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Click **Add field** to create fields one by one, or **Import fields from a business table** to copy them from a business table. Importing copies only the field settings; request data is still stored separately.

For content with several rows, such as purchase items, use a subtable field. Fill it in row by row, or pick existing records from a business table. Preview and try the form in the Start form view beside the list.

![The field list on the Form fields tab, with a Start form view beside it for previewing and trying the form](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-form-fields-20261225.webp)

## Flow design

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

In the flow diagram, click **＋** between steps to add a node, and click a node to open its settings.

![The diagram on the Flow design tab: a manager review and a finance review by amount, with the start node's settings on the right](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261225.webp)

For detailed rules of each node type (start, approve, handle, branch, CC, and subflow), handler resolution, voting modes, actions, and field permissions, see [Node types](nodes.md).

### Replace a person

When someone changes jobs, click **Replace a person** in the Node list view to swap that user for another in every node that names them.

- Only the version you have open changes. Other versions and other approvals are not affected.
- Only people named directly are replaced. Roles and departments stay as they are.
- Requests in progress stay with their original handlers; use a [task handover](manage.md#task-handover) if needed.

### Events and code views

Flow design has two more views for checking an approval. Only the Pro designer has them; Community has just a read-only diagram and node list.

The source in both views is read-only, so leave changes to events and code logic to the online or a local Agent. Only `flow.json` can be adjusted, in the node panel on the right.

- **Events**: lists what the approval does automatically at each moment and which tables it reads or writes. Turn on **Defined only** to hide the moments that are not used. To change something, click **Ask the Agent to change it**; see [Develop › Event](../../../develop/app/approvals/hooks.md) for moments and review checkpoints.
- **Code**: shows every file of the approval, with search and the differences from the current version; see [Approval package layout](../../../develop/app/approvals/definition.md) for what each file does. When `flow.json` is open, the matching node's settings appear on the right.

![The Events view, listing automatic actions by moment, with their triggers and the tables they read or write](https://static-docs.nocobase.com/v3/manual/foundation/approvals/approvals-events-20261225.webp)

## Advanced customization

### Custom node pages

For columns, groups or live hints, click **Customize the interface with the Agent** on the node's Interface tab, or ask a local Agent to maintain it. For permissions, previews, and limits, see [Custom form page boundaries and fallback](../../../develop/app/approvals/form-pages.md) (for host setup and developer APIs, see [Custom form page development](../../../develop/app/approvals/form-pages.md)).

If a custom page fails to load, the standard form is used automatically, so handlers can still finish the approval.

### Events and code extensions

When standard forms, built-in actions, or default notifications are not enough, applications and plugins can extend approvals at the code level:

- **Events**: run server-side logic before or after key moments to validate rules, update business tables, or sync with external systems. See [Develop › Event](../../../develop/app/approvals/hooks.md).
- **Custom form pages (Pro+)**: customize step form layouts with React and `@nocobase/approval-ui`. See [Develop › Custom form pages](../../../develop/app/approvals/form-pages.md).
- **Custom actions, notifications, nodes, and programmatic control**: extend approval capabilities from application or plugin code. See [Develop › Extension development](../../../develop/app/approvals/extensions.md).

## Version control

NocoBase 3 packages the form fields, node permissions, flow diagram, handler rules, notification overrides and events of each approval into one independent version.

When an approval is modified, changes go into a new version without affecting the active one, and an administrator reviews and chooses to activate it. Requests already started finish under their original version.

### Version states

An approval can have several versions:

| State | Meaning |
| --- | --- |
| Current | New requests follow this version; only one is active at a time |
| Candidate | Ready, not yet activated as the current version |
| Used | Has had requests; cannot be edited, can still be reused |

Once a version has had a request, it can no longer be changed. Requests in progress finish under their rules, and the rules of finished requests can still be looked up. When you need a change:

- **Pro**: click **Copy as new version** and change the copy.
- **Community**: have a local Agent change the approval in the repository. Releasing it again gives you a new candidate version.

![Version history: V2 is a draft waiting to be used, with actions to compare, copy, export, use or delete it, and V1 is the active version](https://static-docs.nocobase.com/v3/manual/foundation/approvals/version-history-20261225.webp)

### Enable an approval

**Enable** decides whether an approval can be started. **Use this version** decides which version new requests follow. The two are controlled separately.

- In a brand-new approval, V1 is already the current version. Review it and click **Enable** in the header so that others can start it. In Pro, you can do both at once by checking **Also enable this approval flow** when you confirm using V1.
- Disabling an approval only stops new requests. Requests in progress continue to the end.

![The Pro confirmation dialog when V1 is used for the first time, with Also enable this approval flow checked](https://static-docs.nocobase.com/v3/manual/foundation/approvals/enable-version-20261225.webp)

### Verify before going live

Before you use a new version, confirm that it does what you need:

- **Community**: have a local Agent check the approval and run the automated tests, then review the diff and test results it reports.
- **Pro**: complete these three steps in the designer.

1. **Simulate**: enter typical data to see which steps it goes through and who handles them. No request is created.
2. **Run the tests**: open **More actions › Test results**, click **Run tests** and confirm that nothing failed.
3. **Compare**: in **Version history**, click **Compare with current** beside the new version to review changes to the flow, handlers and data access.

![Comparing V2 with V1: changes listed by nodes, settings, texts and files](https://static-docs.nocobase.com/v3/manual/foundation/approvals/compare-versions-20261225.webp)

When everything is right, click **Use this version**.

### Switch and roll back

Switching and rolling back work the same way. They need the "Manage approval flows" permission, and an Agent cannot do them for you:

1. Open the approval's **Version history** and find the candidate or earlier version you want.
2. Review the changes, handlers and test results.
3. Click **Use this version** and confirm.

Requests started from then on follow this version. A start form that is already open uses it only after a refresh.

Before you confirm, Pro lists what changed from the current version, which business data it reads or writes, and the latest test results:

![The Pro confirmation dialog after clicking Use this version, with the test result and a summary of changes from the current version](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version-20261225.webp)

In Community, an earlier version that reads or writes business data may say it needs to be rebuilt. Tell a local Agent:

```prompt
Restore the expense claim approval to the content of V1, check it and rebuild. I want to use that version again.
```

After it is released again, use the version in the version history.

### Delete versions

- You can delete candidate versions that were never used, but not the current version or a version that has requests.
- Deleting a candidate that came from a deployment means giving up that delivery; it does not come back after a restart. To get it back, have the Agent make a change and release again.
- You can also delete a whole approval when it has no requests. If it is still in the repository, the next start imports it again, so have the Agent remove it there too.

### Git delivery

Approvals live in the same repository as the rest of the application and are released with it. Both editions work this way:

1. **Change**: a local Agent changes the approval, then checks and tests it.
2. **Merge**: review the diff and test results, then commit and merge.
3. **Deploy**: when the application starts, a changed approval becomes a candidate version, and a brand-new one becomes V1.
4. **Use**: a person reviews it in the target environment, then uses the candidate version or enables the new approval.

Delivery follows three rules:

- **Everything arrives as a candidate**: deploying only creates candidate versions and never changes the version in use. An unchanged approval creates no new version.
- **Handlers are separate in each environment**: the flow is released with the code, and handlers are set in each environment.
- **Online changes come back first**: sync an approval changed in the designer to the repository before the next release.

**Startup import rules**

Running `pnpm build` automatically re-checks and packages all approvals—you do not need to run engineering commands manually (for build and verification commands, see [Develop › Local commands and build verification](../../../develop/app/approvals/cli.md#local-engineering-commands-and-build-verification)). Each time the application starts, it automatically checks every approval in the deployment directory:

- **New approval**: imported as V1 and set as current, while remaining disabled.
- **Changed delivery**: creates a new candidate (or reuses an identical candidate) without changing the current version.
- **Unchanged delivery**: skipped; commit-only or test-only edits do not create a new version.
- **Failed approval**: logged at startup while leaving the current version intact and continuing with other approvals.

Deleting a delivered candidate discards that delivery so restarts will not recreate it. Pro displays import results under **Git deliveries**; Community inspects startup logs or runs `nocobase-app approvals versions list <key> --json`.

**View deliveries**

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Expand **Git deliveries** in **Version history** to see the time, commit and resulting version of each deployment. If no version was created, it says why.

![Version history with Git deliveries expanded: imported candidate versions above, with V3 waiting to be used and the active V2 below](https://static-docs.nocobase.com/v3/manual/foundation/approvals/git-deliveries-20261225.webp)

**Handlers in several environments**

The flow is released with the application, and handlers are chosen in each environment. For example, test accounts approve in the test environment, and the real manager approves in production.

- **Prefer roles**: when someone joins or changes jobs, you only adjust the members of the role, not the flow.
- **When it must be a specific person**: in Pro, someone with "Configure approval participants" chooses them in that environment's designer. In Community (or from a terminal), assign handlers on unused versions via the [Application CLI](../cli-and-mcp.md).
- **Keep real people out of the repository**: put only test accounts in `env.json` (use test usernames clearly distinct from real production accounts so they never match accidentally).

People already chosen online are kept; a release only fills in steps that are still empty. A version that lacks a handler cannot be used. Before activating a delivered version, check its handlers:

- **Pro (or an Agent connected to the Application CLI)**: ask the Agent to run a read-only check for missing or disabled accounts:

  ```prompt
  Check the candidate version of the equipment purchase approval. Is any step missing a handler, or matched to the wrong or a disabled account? Only check, do not change anything, and list what I need to deal with.
  ```

- **Community via the Application CLI**: sign in to `nocobase-app` for the target environment, look up user IDs, inspect the version's `revision` and missing steps (also check `unknownUsers` in startup logs), and assign handlers:

  ```bash
  nocobase-app approvals people list --q mike
  nocobase-app approvals versions get expense-claim 2 --json
  nocobase-app approvals versions env set expense-claim 2 --revision 0 --nodes '{"mgr":{"users":["<user ID>"]}}'
  ```

**Sync online changes**

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Changes made in the designer are not written back to the repository automatically. Using the candidate from the next release as it is would overwrite online changes, so bring them back to the repository first.

**From production**

1. In production, open the current version and click **More actions › Export package** to download a ZIP file.
2. Put the file in the application's source directory and send a local Agent:

   ```prompt
   This is the expense claim approval exported from production. Compare it with the version in the repository and merge in the online changes, without bringing in any real people. Then check it and run the tests, and tell me where the two differed and how you resolved any conflicts.
   ```

3. Review the diff, merge and release, then use the new candidate version in production.

Connecting a development environment directly to the production database in order to merge is not recommended.

**From a local development database**

When a flow has been edited in the local application's designer, tell a local Agent:

```prompt
I changed the expense claim approval in the designer of my local application. Sync the current version back to the repository without losing the changes already there.
```

The Agent uses `pull` under the hood to bring the version into the repository, and `push` to write repository changes back to the local development database—you do not need to run those commands manually. If both sides changed, the Agent lists the conflicts so your team can decide which to keep. For manual sync commands, see [Develop › Sync local files with a version](../../../develop/app/approvals/cli.md#sync-local-files-with-a-version).

## Notifications

Community and Pro both use the application's default notifications, which you edit per language under the Approvals group in **System settings › Notifications › Notification templates**. Changes take effect immediately for subsequent deliveries, including requests in progress; **Restore built-in text** resets to the default copy.

- **Channels**: in-app messages, email, and web push by default; copies do not send email by default.
- **Flow and node overrides (Pro)**: override defaults [per flow or per node](config.md#basic-information) in the designer, with node settings taking precedence over flow settings.

### Built-in notification events

| Notification (event key) | When sent | Recipients | Node override (Pro) |
| --- | --- | --- | --- |
| New task (`todo`) | A task becomes actionable, including next sequential signer, transfer, or assignment | Task handler | Approval, Handling |
| Reminder (`urge`, Pro) | A reminder is recorded | Urged handler | Approval, Handling |
| Missing assignee (`unassigned`, Pro) | No handler is found and the flow hands off to administrators | Approval administrators | Approval, Handling |
| Copy (`cc`) | A copy node dispatches copies | Copied people | Copy |
| Approved (`approved`) | Request is approved | Applicant | — |
| Rejected (`rejected`) | Request is rejected | Applicant | — |
| Returned for changes (`returned`) | Request is returned to the applicant for revision | Applicant | — |
| Terminated (`terminated`) | Request is terminated by an administrator | Applicant | — |

- Applicant-initiated withdrawals and cancellations send no outcome notification.
- To add custom notification events (such as overdue reminders or custom-action notices), see [Develop › Register custom notification events](../../../develop/app/approvals/extensions.md#custom-notification-events).

### Template variables and field visibility

Notification titles and bodies support dynamic placeholders:

- **Request and step metadata**: `{{document.title}}`, `{{approval.name}}`, `{{node.name}}`, `{{action.comment}}`, `{{document.url}}`, and `{{actor.nickname}}`.
- **Form fields**: `{{values.<field>}}`, restricted to fields visible to the recipient at that step; fields hidden from the recipient never appear in the notification.
- **Localization and locale keys**: each recipient receives the template in their preferred language (saved separately per language); keep existing locale keys when renaming or moving nodes so node-level overrides stay attached.

### Flow and node notification overrides

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Without settings of its own, an approval uses the application's [default notifications](config.md#notifications). To change the recipients, channels or texts, override them in one of two places:

- **The whole approval**: the designer's Notifications tab.
- **One step**: the node's Notifications tab, which takes priority over the whole approval.

Use **Insert variable** to insert the request title, step name or comment. The preview below uses sample data. Save each language separately.

![The Notifications tab, listing recipients, channels and text source by event](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-notifications-20261225.webp)
