---
title: Working with Agents
description: "Use local Coding Agents and online Agents to create, update, and test NocoBase 3 approvals, and understand Agent boundaries for assisting with pending tasks."
---

In NocoBase 3, we recommend using an **Agent** first to design and orchestrate approvals. In Community, a local Agent works in the application repository; Pro adds the [flow designer](config.md) for visual inspection and targeted adjustments.

Orchestrating approvals with an Agent brings four key advantages:

- **Understands business semantics directly**: describe roles, multi-condition branches and field permissions in plain language to generate the entire flow without configuring it node by node. Omitted details are filled in by common practice, and ambiguities are clarified before changes are applied.
- **Generates and runs automated tests**: every business rule is turned into an automated test case and executed, verifying branch boundaries and permissions before release so existing rules are not broken.
- **Supports code-level extensions and custom frontends**: beyond preset forms and nodes, Agents can write [events](../../../develop/app/approvals/hooks.md) (Community supports basic events; Pro adds external DB and async sync) and [custom form pages](../../../develop/app/approvals/form-pages.md) (Pro), and developers can add [custom approval actions](../../../develop/app/approvals/extensions.md#custom-approval-actions).
- **Auditable changes with human sign-off**: every change produces a clear diff, test summary and data access report, while enabling or switching versions always requires human confirmation.

Both options share the same underlying approval definition format. Choose based on workflow and edition:

| Dimension | Local Agent | Online Agent (Pro+) |
| --- | --- | --- |
| Workspace | Application source directory (e.g., Claude Code, Codex) | Admin interface in the browser |
| Target modified | Approval source files in the Git repository | Approval version in the running environment |
| How changes take effect | Committed, built and delivered via [Git delivery](config.md#version-control), then enabled manually | Reviewed in the designer, then activated via **Use this version** |
| Extensions | Basic events, custom actions; external-DB events and form pages (Pro) | Events, form pages, field completion |
| Prerequisites | Application source directory and a Coding Agent | [Install Pro](quickstart.md#install-pro-optional) and enable a chat model in **System settings › AI › Model services** |
| Edition | Community and Pro | Pro |

Use a **local Agent** when approvals are developed alongside application code, reviewed in pull requests, delivered across multiple environments or need new custom approval actions. Use the **online Agent** when administrators want to create, iterate or complete field labels directly in a running environment.

## Configure approvals with a local Agent

A local Agent operates inside the application's source directory in four stages:

1. **State the requirement**: describe the approval to create or modify in plain language inside the source directory.
2. **Generate and test**: the Agent writes or updates the approval files and automatically runs the approval engineering commands in the background for static checks and isolated automated tests—you do not need to run CLI commands manually. It asks before assuming when rules are ambiguous.
3. **Preview and review**: inspect the form and flow in the local application, then verify two things in the Agent's reply and pull request (see [Approval package layout](../../../develop/app/approvals/definition.md) to check which files changed):
   - **Diff**: changes stay scoped to the target approval, with accurate fields, steps, conditions and handlers. Pay special attention to newly added business data reads or writes.
   - **Test results**: every business rule has a corresponding test case and all tests pass.
4. **Deliver and enable**: merge the changes and ship them via [Git delivery](config.md#version-control), then follow [Verify before going live](config.md#version-control) in the target environment before enabling.

If the code diff is hard to read directly, ask the Agent to summarize it:

```prompt
List this change in plain business terms, and for each of my requirements, tell me which test covers it and what the result was.
```

### Describe requirements

Whether working with a local or online Agent, covering five points up front prevents rework:

- **Who starts it**: everyone, or specific roles.
- **Who approves**: who handles each step, and whether one approval suffices or everyone must agree.
- **Conditions**: which steps apply by amount, type or department, with explicit boundaries (such as whether "over 50,000" includes 50,000).
- **Field visibility and editability**: which fields each step can view, edit or must not see.
- **Post-completion actions**: who is copied or notified, and whether business data should be updated.

Details left unspecified are filled in by common practice and listed in the Agent's reply. When no matching role exists or several people share a name, the Agent asks for clarification first.

### Common prompts reference

The examples below use an equipment purchase approval. When using the online Agent, open the target approval in the designer before sending follow-up prompts.

| Scenario | Example prompt | Expected result and notes |
| --- | --- | --- |
| Create an approval | Create an equipment purchase approval. The applicant fills in the item name, quantity, total amount, date needed and reason, and can attach quotes. The department manager role approves first, then the finance role. Once approved, copy the purchasing team. | Generates a complete approval with form fields, two sequential approval steps, a copy step and baseline tests. |
| Add a step for large amounts | For purchases over 50,000 in total, add a general manager approval after finance. Keep 50,000 or less as it is. | Adds an amount branch and general manager approval step, with boundary tests below, equal to and above 50,000. |
| Approve by department head | Change the first step so that the head of the applicant's department approves. If that department has no head, keep looking in the department above. | Resolves the head from the applicant's primary department and walks up if vacant. Requires the departments plugin. |
| Set field permissions | Let finance change the total amount and add attachments when approving. The department manager and general manager can only view. Do not show the reason to the purchasing team when they are copied. | Sets hidden, read-only and editable permissions per step. Everyone in the same step shares identical visibility; the Agent suggests splitting steps when views differ. |
| Update business data after approval | When a purchase is approved, deduct it from the requesting department's budget. Leave the budget alone if it is rejected or canceled. | Generates an approval event to deduct the budget on approval, or lists developer prerequisites if the budget table is missing. See [Develop › Event](../../../develop/app/approvals/hooks.md). |
| Diagnose why a version cannot be used | Why can't this version of the equipment purchase approval be used yet? List what is missing and where to fill in each item. | The online Agent inspects the current environment's version; the local Agent checks repository files. For missing handlers, see [Handlers in several environments](config.md#version-control). |

## Configure approvals with the online Agent

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

The online Agent is available from three entry points in the admin interface:

- **Create an approval**: click **Describe it to the Agent** on the Flows tab of approval management.
- **Change an approval**: click **Ask Agent** in the designer; it automatically knows which approval and version are open.
- **Complete fields**: click **Complete with Agent** under Form fields to fill in localized labels, option texts and display styles for existing fields.

![Asking the online Agent in approval management to create an equipment purchase approval; the panel lists what it can and cannot do](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-create-request-20261225.webp)

After completing the change, the Agent reports what was updated, whether checks passed and how typical sample data routes through the flow. When a turn edits approval package files, a **Changes this turn** card appears below the reply (listing modified files and added/removed line counts, retained for 30 days); click any file to open the unified **View changes** dialog for that turn alone, with a toggle to switch to all changes against the active version:

![The Agent's reply with the test results, adjustable defaults and human handoff steps](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-reply-20261225.webp)

Then review the result in the designer in three steps (using the expense claim V2 draft as an example):

1. **Check the version and flow**: confirm the version number matches the Agent's reply (①), the condition and amount match the requirement (②) and review each step marked `Changed` (③); click a change badge or header **More actions › View changes** to inspect full structured changes, code diffs, and all files.

   ![A V2 draft in the designer, with the version number, amount condition and finance countersign step marked](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-version-20261226.webp)

2. **Check the test results**: open **More actions › Test results**, click **Run tests**, and confirm no test failed (①) and every rule is covered (②).

   ![The test results dialog, with the number passed and the list of cases marked](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-tests-20261226.webp)

3. **Check the change summary and activate**: a person with "Publish approval flows" clicks **Use this version** and verifies risks (including subflow references and added data access), test status, and the compact change summary before confirming—clicking **View all changes** whenever a file-by-file check is needed.

   ![The confirmation dialog before using V2, showing subflow reference notice, test status, change summary, and View all changes](https://static-docs.nocobase.com/v3/manual/foundation/approvals/use-version-20261231.webp)

Confirm to activate if everything is accurate; otherwise cancel and continue refining with the Agent.

### Online Agent permissions and limits

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

The online Agent acts on your behalf and never exceeds your permissions. In addition to your own permissions, an administrator must select **Custom scope** under the Agent's **Action permissions** and grant the required permissions:

| Intended action | Permissions to select |
| --- | --- |
| View approvals and versions | View approval flows |
| View other people's requests | View all approvals |
| Create and modify flows (without code) | View approval flows, Manage approval flows |
| Write event hooks and custom step page code | View approval flows, Manage approval flows, Edit approval code |
| Adjust this environment's handlers only | View approval flows, Configure approval participants |

> [!NOTE]
> With "Follow current user (business operations only)", the Agent has no approval management permission at all and cannot even view approvals. "Edit approval code" allows writing event hooks with system-level database access, and "Publish approval flows" controls version activation and enabling—both are high-risk permissions and should be granted only to system administrators.

The Agent is checked against the same permissions as a person. With "View all approvals", for example, it can read requests submitted by others. Commands that need confirmation must be completed by a person; the online Agent cannot run them even with the permission, and points to the relevant page instead:

- Using a version, or enabling and disabling an approval (including when "Publish approval flows" is granted).
- Importing an approval, or deleting an approval or version.
- Terminating a request, executing a task handover, recovering subflow issues, or retrying an external sync.

Online editing also has the following limits:

- When editing an active version, the Agent copies it into a new candidate version rather than modifying the live version in place.
- A version that has already received a request cannot be edited; copy it and edit the copy.
- Images and similar binary files cannot be read or generated.
- New sessions default to 200 model steps per turn (configurable via `approvals.agentMaxSteps`), and each command runs for at most 10 seconds; split large changes into multiple requests.

## Assist with pending tasks using Agents

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Business Agents can assist reviewers and administrators with pending approval work while keeping final decisions under human control:

- **Pre-review and comment drafting**: in business applications with an approval review Agent configured, the Agent checks submitted requests against policy criteria, flags risks, and drafts recommended comments for the assigned reviewer.
- **Read-only inspection and handover preview**: an authorized Agent can read requests, look up users, inspect candidate version status, and preview task handover impact before an administrator confirms.
- **Human-only final decisions**: approving, rejecting, returning, activating versions, importing/deleting approvals, and executing task handovers always require a human operator and cannot be performed autonomously by an Agent.
