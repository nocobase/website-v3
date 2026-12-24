---
title: Design with an Agent
description: Create and change approvals with a local or online Agent, review the result, learn the online Agent's permissions and limits, and find useful prompts.
---

You can leave the design of an approval to an Agent: describe your business rules in plain language, and it creates the form, flow and permissions, then gives you the check and test results to review. Even an approval with several conditions and roles needs no node-by-node setup.

When you describe what you need, cover these points:

- **Who starts it**: everyone, or certain roles.
- **Who approves**: who handles each step, and whether one approval is enough or everyone must agree.
- **On what conditions**: which steps apply by amount, type or department. State the boundary, such as whether "over 50,000" includes 50,000.
- **What each person can see and change**: what each step can view and edit.
- **What happens at the end**: who is copied or notified, and whether business data is updated.

The Agent fills in what you leave out by common practice and lists it in its reply. When no role matches, or several people share a name, it asks you first.

| | Local Agent | Online Agent |
| --- | --- | --- |
| Where you use it | Application source directory | The application itself |
| What it changes | Approvals in the repository | A version in this environment |
| How it takes effect | Released, then enabled | Enabled after review |
| Edition | Community and Pro | Pro |

## Local Agent

A local Agent works in the application's source directory. It suits approvals that are developed with the application and released to several environments:

1. **Describe what you need**: in the application's source directory, tell the Agent your business rules in plain language.
2. **Create and test**: the Agent creates or changes the approval, checks it, and turns each of your rules into a test that it runs. When something is ambiguous, it asks you first.
3. **Preview or review**: look at the form and flow in your local application, or review the diff in the pull request.
4. **Deliver and enable**: once merged, the approval reaches the target environment through [Git delivery](versions.md#git-delivery), where a person reviews and enables it.

Besides forms, flows, handlers and field permissions, a local Agent can write:

- [Custom approval actions](../../../core/using-plugins/approvals/actions.md).
- [Business data hooks](../../../core/using-plugins/approvals/hooks.md) and [custom form pages](../../../core/using-plugins/approvals/form-pages.md), with Pro.

### Review the result

Check two things in the Agent's reply and pull request:

- **The diff**: it touches only the approval you asked about, and the fields, steps and handlers are right. Pay special attention to new reads and writes of business data.
- **The test results**: every rule you gave has a test, and all tests passed.

If something is unclear, ask:

```prompt
List this change in words I can follow, and for each of my requirements, tell me which test covers it and what the result was.
```

## Online Agent

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

[Install Pro](quickstart.md#install-pro-optional) first. An administrator then adds a model service in **System settings › AI › Model services** and enables a chat model.

- **Create an approval**: click **Describe it to the Agent** on the Flows tab of approval management.
- **Change an approval**: click **Ask Agent** in the designer. It knows which approval and version you are viewing.
- **Complete the fields**: click **Complete with Agent** under Form fields to fill in names in each language, option texts and display styles for existing fields.
- **Customize and link data**: it can write [business data hooks](../../../core/using-plugins/approvals/hooks.md) and [custom form pages](../../../core/using-plugins/approvals/form-pages.md), and turn on custom actions the application already has. New custom actions are written by a local Agent.

![Asking the online Agent in approval management to create an equipment purchase approval; the panel lists what it can and cannot do](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-create-request.webp)

When it finishes, the Agent tells you what it changed, whether the checks passed, and which steps typical data goes through:

![The Agent's reply with the check result, trial results for two amounts and things you may want to adjust](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-reply.webp)

### Permissions and limits

The online Agent works as you and never has more permission than you do. Having the permission yourself is not enough: in the Agent's **Action permissions**, an administrator also has to choose **Custom scope** and select what it needs:

| What the Agent should do | Permissions to select |
| --- | --- |
| View approvals and versions | View approval flows |
| Create and change flows | View approval flows, Manage approval flows |
| Adjust only handlers | View approval flows, Configure approval participants |

> [!NOTE]
> With "Follow current user (business operations only)", the Agent has no approval management permission at all and cannot even view approvals. "Manage approval flows" is equivalent to system administrator permission; grant it only to system administrators.

Only a person can do the following. The Agent tells you which page to open:

- Use a version, or enable or disable an approval.
- Import an approval, or delete an approval or version.
- View or handle requests other people submitted, or carry out a task handover.

These limits apply when it makes changes:

- To change the version in use, it first asks you to choose: copy it as a new version, switch to another version, or disable the approval.
- A version that has had a request cannot be changed. Copy it and change the copy.
- It cannot read or create images and similar files.
- Each operation runs for at most 10 seconds, so split large changes into several requests.

### Review the result

Review in the designer in three steps. In the screenshots, the finance review now applies above 1,500 dollars instead of 1,000, and finance can add signers.

1. **Check the version and flow**: the version number matches the Agent's reply (①), and the condition and amount are what you asked for (②). Then check the steps marked "Changed" (③).

   ![A V2 draft in the designer, with the version number, amount condition and finance review marked](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-version.webp)

2. **Check the test results**: open **More actions › Test results**, click **Run tests**, and confirm that nothing failed (①) and every rule has a test (②).

   ![The test results dialog, with the number passed and the list of cases marked](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-tests.webp)

3. **Check the change summary**: click **Use this version** and, before confirming, check the test results (①), what changed from the current version (②) and which business data is read or written (③).

   ![The confirmation dialog before using V2, with the test results, change summary and data access marked](https://static-docs.nocobase.com/v3/manual/foundation/approvals/agent-review-changes.webp)

If everything is right, confirm. Otherwise cancel and ask the Agent for further changes.

## Useful prompts

These examples use an equipment purchase approval. With the online Agent, open this approval in the designer before using any prompt after the first.

### Create an approval

Purchase requests are confirmed by email today, and you want the main steps running first.

```prompt
Create an equipment purchase approval. The applicant fills in the item name, quantity, total amount, date needed and reason, and can attach quotes. The department manager role approves first, then the finance role. Once approved, copy the purchasing team.
```

You get an approval to review: the department manager and finance approve in turn, then purchasing is copied.

### Add a step for large amounts

The general manager wants to confirm large purchases personally.

```prompt
For purchases over 50,000 in total, add a general manager approval after finance. Keep 50,000 or less as it is.
```

The flow gains an amount condition and a general manager approval, and the Agent tests amounts below, exactly at and above 50,000.

### Have the department head approve

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Each request should go to the head of the applicant's own department. For now this can only be set inside the application, so ask the online Agent:

```prompt
Change the first step so that the head of the applicant's department approves. If that department has no head, keep looking in the department above.
```

The first step finds the head from the applicant's primary department. The departments plugin must be enabled, and the applicant needs a primary department.

### Set field permissions

Quotes change often, and finance wants to correct the amount without returning the request.

```prompt
Let finance change the total amount and add attachments when approving. The department manager and general manager can only view. Do not show the reason to the purchasing team when they are copied.
```

What each step can see and change is set as you asked. Everyone in the same step sees the same content; when that does not fit, the Agent suggests splitting the step in two.

### Update business data after approval

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Someone still records the budget by hand after each approval, and it is easy to miss.

```prompt
When a purchase is approved, deduct it from the requesting department's budget. Leave the budget alone if it is rejected or canceled.
```

The budget is deducted automatically on approval. If the application has no budget data yet, the Agent lists what a developer needs to prepare. For the available moments and what hooks can read and write, see [Hooks and notification events](../../../core/using-plugins/approvals/hooks.md).

### Find out why a version cannot be used

Something is missing, and **Use this version** is unavailable.

```prompt
Why can't this version of the equipment purchase approval be used yet? List what is missing and where to fill in each item.
```

The online Agent checks the version in the current environment, and the local Agent checks the files in the repository. If a handler is missing, see [Handlers in several environments](versions.md#handlers-in-several-environments).
