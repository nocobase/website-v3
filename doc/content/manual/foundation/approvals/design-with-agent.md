---
title: Create and adjust flows with an Agent
description: Explain what you need and let a local Agent or the in-app online Agent create and change approvals. Learn what the online Agent can and cannot do, useful prompts and how to review the result.
---

Once you explain what you need, an Agent can set up a complex approval quickly, without you configuring it node by node. This equipment purchase, for example, has several conditions and roles, and each step sees and changes different content:

```prompt
Create an equipment purchase approval. Any employee can start one and fills in the item name, quantity, total amount, date needed and reason, and can attach quotes.
The department manager role approves first, then the finance role. If the total is over 50,000, the general manager role approves after finance.
Finance can change the total amount; everyone else can only view.
Once approved, copy the purchasing team, but do not show them the reason. If it is rejected, notify the applicant.
```

Cover these points and the Agent will not have to keep asking:

- **Who starts it**: everyone, or certain roles.
- **Who approves**: which role or person handles each step, and whether one approval is enough or everyone must agree.
- **On what conditions**: which steps apply by amount, type or department. State the boundary, such as whether "over 50,000" includes 50,000.
- **What each person can see and change**: what each step can view and edit.
- **What happens at the end**: who is copied or notified, and whether business data is updated.

The Agent fills in what you leave out by common practice and lists it in its reply so you can adjust it. It does not guess handlers: when no role matches, or several people share a name, it asks you first.

When it finishes, the Agent checks the approval, turns each of your rules into a test, runs the tests and tells you the conclusion. The result is a version waiting for your review. A person decides whether to use it; the Agent never enables an approval or handles requests for you.

Flows can be defined in code, so they are not limited to the preset node types or a fixed form. You can extend them freely with conditions that combine several fields and earlier results, [custom form pages](../../../core/using-plugins/approvals/form-pages.md) or [custom approval actions](../../../core/using-plugins/approvals/actions.md).

## Two ways to work

| | Local Agent | In-app online Agent |
| --- | --- | --- |
| Where you use it | The application's source directory | The application itself |
| What it changes | Approvals in the application repository | A version in the current environment |
| How it takes effect | Released with the application, then used by a person | Used directly after a person reviews it |
| Best for | Developing with the application and releasing to several environments | Making changes inside the application |
| Edition | Community and Pro | Pro |

### Local Agent

Describe what you need in the application's source directory. The Agent uses the approval Skills that come with the plugin to write, check and test the approval, and its changes are committed with the rest of your code. It does not touch other environments. For how changes are released, see [Deliver with Git](versions.md#deliver-with-git).

### In-app online Agent

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

[Install Pro](quickstart.md#install-pro) first. An administrator then adds a model service and enables a chat model in **System settings › AI › Model services**.

To create an approval, click **Describe it to the Agent** on the Flows tab of **System settings › Approvals**, write what you need and send it:

![Asking the online Agent in approval management to create an equipment purchase approval; the panel lists what it can and cannot do](/assets/manual/foundation/approvals/agent-create-request.webp)

To change an existing approval, click **Ask Agent** in the designer. The Agent knows which approval and version you are viewing. Here it is asked to add a general manager approval above 50,000, and it first explains what it changed:

![Asking for a general manager approval in the designer; the Agent's reply lists the changes](/assets/manual/foundation/approvals/agent-designer-request.webp)

It then reports the checks, and which steps amounts of 20,000 and 80,000 go through:

![The Agent's reply with the check result, trial results for two amounts and things you may want to adjust](/assets/manual/foundation/approvals/agent-reply.webp)

The changes are saved in the version shown at the top of the page. The approval in the screenshots is brand new, so V1 is shown as the Current version, but the approval is not enabled and nobody else can start it. Review it, then click **Enable**.

## Online Agent permissions and limits

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

The online Agent works as you and never has more permission than you do.

**What it can do**

- Create approvals and change fields, steps, handlers, conditions, field permissions and notifications.
- Check a version, try typical data to see which steps it goes through, and run tests.
- Copy the version in use and change the copy.

**What it cannot do**

- Use a version, or enable or disable an approval.
- Import an approval, or delete an approval or version.
- View or handle requests other people submitted.
- Carry out a task handover. When given the permission, it can only preview the to-dos to be handed over.

Someone with permission does these. The Agent tells them which page to open.

**Limits when using it**

| Situation | What happens |
| --- | --- |
| You want to change the version in use | You choose first: copy it as a new version, switch to another version, or disable the approval |
| The version has had a request | It cannot be changed; copy it and change the copy |
| Images and similar files are attached | It cannot read or create them |
| An operation takes long | Each step runs for at most 10 seconds, so split large changes into several requests |

Having the permission yourself is not enough; an administrator also has to give it to the Agent. With "Follow current user (business operations only)", the Agent has no approval management permission at all and cannot even view approvals. In the Agent's **Action permissions**, the administrator chooses **Custom scope** and selects what is needed:

| What the Agent should do | Permissions to select |
| --- | --- |
| View approvals and versions | View approval flows |
| Create and change flows | View approval flows, Manage approval flows |
| Adjust only handlers | View approval flows, Configure approval participants |

You need the same permissions yourself; see [Permissions you need](manage.md#permissions-you-need).

"Manage approval flows" is equivalent to system administrator permission: its holder, and an Agent acting for them, can make approvals read and write business data, so grant it only to system administrators.

## Scenarios and prompts

These examples continue with the equipment purchase, from the first version to changes after it goes live. When using the online Agent, open this approval in the designer first.

### Start with the simplest flow

Purchase requests are confirmed by email today, and you want the main steps running first.

```prompt
Create an equipment purchase approval. The applicant fills in the item name, quantity, total amount, date needed and reason, and can attach quotes. The department manager role approves first, then the finance role. Once approved, copy the purchasing team.
```

You get an approval to review: the form has these fields, and the flow goes from the department manager to finance, then copies purchasing.

### Have the applicant's department head approve

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

The company has several departments, and each request should go to the head of the applicant's own department. Open the equipment purchase in the designer and tell the online Agent:

```prompt
Change the first step so that the head of the applicant's department approves. If that department has no head, keep looking in the department above.
```

The first step now finds the head from the applicant's primary department, so you do not need a flow per department. The departments plugin must be enabled and the applicant needs a primary department. For now this can only be set inside the application, not built with the application repository; approvals a local Agent writes should use roles.

### Add a step for large purchases

After a trial, the general manager wants to confirm large purchases personally.

```prompt
For purchases over 50,000 in total, add a general manager approval after finance. Keep 50,000 or less as it is.
```

The flow gains an amount condition and a general manager approval. The Agent tests amounts just below, exactly at and above 50,000 and tells you which steps each goes through.

### Let finance correct the amount

Quotes change often, and finance wants to correct the amount without returning the request.

```prompt
Let finance change the total amount and add attachments when approving. The department manager and general manager can only view. Do not show the reason to the purchasing team when they are copied.
```

What each step can see and change is set as you asked. Everyone in the same step sees the same content; when different people need different content, the Agent suggests splitting it into two steps and asks you to confirm the order.

### Deduct the department budget after approval

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Someone still records the budget by hand after each approval, and it is easy to miss.

```prompt
When a purchase is approved, deduct it from the requesting department's budget. Leave the budget alone if it is rejected or canceled.
```

The budget is deducted automatically on approval. The Agent works out how to do it: it first checks whether the application has budget data it can write to. If something is missing, it finishes the rest and lists what a developer needs to prepare.

### Find out why a version cannot be used yet

Nobody is set for the general manager step, so the version cannot be used.

With the online Agent (Pro), open the version in the designer and ask:

```prompt
Why can't this version be used yet? List what is missing and where to fill in each item.
```

With a local Agent, say in the application's source directory:

```prompt
Check the equipment purchase approval in the repository and tell me what is still missing before it can be used. For local use, let the test account fiona handle the general manager approval for now, then run the checks and tests again.
```

The online Agent looks at the version in the current environment; the local Agent looks at the files in the repository. Only test accounts go in the repository; people in production are chosen in that environment. See [Handlers in each environment](versions.md#handlers-in-each-environment).

## Review the Agent's work

### Local Agent

Look at two things in its reply and pull request. You do not need to run any commands:

- **The diff**: it touches only the approval you asked about, and the fields, steps and handlers are right. Pay special attention to new reads and writes of business data.
- **The test conclusion**: every rule you gave has a test, and all tests passed.

If something is unclear, ask:

```prompt
List this change in words I can follow, and for each of my requirements, tell me which test covers it and what the result was.
```

### Online Agent

<span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span>

Review in the designer in three steps. The screenshots use the expense claim example, where the finance review now applies above 1,500 dollars instead of 1,000, and finance can add signers.

1. **Check the version and flow**

   ![A V2 draft in the designer, with the version number, amount condition and finance review marked](/assets/manual/foundation/approvals/agent-review-version.webp)

   - ① The version number is the one in the Agent's reply, and it is a draft.
   - ② The condition and amount are what you asked for.
   - ③ Steps marked "Changed" were modified; check their handlers and allowed actions.

2. **Check the test results**: open **More actions › Test results** and click **Run tests**.

   ![The test results dialog, with the number passed and the list of cases marked](/assets/manual/foundation/approvals/agent-review-tests.webp)

   - ① No test failed.
   - ② Every rule has a test.

3. **Check the change summary**: click **Use this version** and review before confirming.

   ![The confirmation dialog before using V2, with the test conclusion, change summary and data access marked](/assets/manual/foundation/approvals/agent-review-changes.webp)

   - ① The conclusion of the latest test run.
   - ② What changed from the current version, with nothing unexpected.
   - ③ Whether it reads or writes business data; look closely at anything new.

If everything is right, confirm. Otherwise cancel and ask the Agent for further changes.
