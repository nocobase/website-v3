---
title: Common prompts
metaDescription: Natural-language prompt templates for creating apps, designing features, building HTML prototypes, reviewing changes, handing off sessions, upgrading, and deploying.
---

Replace the bracketed placeholders with your own business details. You do not need to include internal table names or implementation contracts.

## Create an app

```prompt
Read https://docs.nocobase.com/manual/start/create-and-start/ and create a local NocoBase 3 app in this directory using the default template and SQLite. Start it and share the local URL and initial sign-in credentials.
```

## Discuss design and optional design doc

Align on business rules before writing code:

```prompt
I want to build a <system name>. Do not write code yet—let's work through the design together.
<2-3 sentences describing roles and main workflows>
Ask me any decisions you need in grouped questions and include your recommendation for each.
```

For larger projects, optionally save the agreed design for future reference:

```prompt
Summarize the agreed design into docs/design.md: roles, core data, workflows, pages, permissions, phased delivery plan, and acceptance criteria.
Note its path in AGENTS.md so future sessions can refer to it before making changes.
```

## Build an HTML prototype first (recommended)

Before implementing real code, ask your coding agent for a single-file interactive HTML prototype you can open in the browser to settle layout and interactions early:

```prompt
Do not modify app code yet. Based on the <module name> design we just agreed on, generate a single-file interactive HTML prototype (e.g. prototypes/<module>.html) with realistic sample data covering the list view, filters, detail drawer, and create form.
I will open it in the browser to review the layout and interactions before we start implementing.
```

Iterate directly on visual details:

```prompt
The prototype direction looks good. Adjust these three things before we lock it in:
1. <Columns or filters to add/remove in the list>
2. <Fields to group together on the detail view and where action buttons go>
3. <Form validation hints or dependent field behavior>
```

Once approved, switch to real implementation:

```prompt
The HTML prototype is approved. Implement the full backend, frontend, permissions, and tests in this NocoBase app matching the prototype's layout, fields, and interactions.
```

## Request a feature and review the plan first

```prompt
<Who uses it and what business goal it serves>
<Key rules: who can see which records, which actions are sensitive, and what alerts or flows apply>
Do not modify code yet—list what you plan to change, any open decisions, and how you will verify it.
```

## Ask questions and diagnose issues

When unsure about a capability, config setting, or error, ask read-only first (see [Ask your Coding Agent first](ask-coding-agent.md)):

```prompt
I have a question about <capability or configuration>. Based on this project, tell me whether it is supported and what changes are needed. Answer only—do not edit any files.
```

```prompt
Signed in as <account>, running <steps> hits an error: <paste log or symptom>. Diagnose the root cause and propose a fix before editing any code.
```

## Report issues and run cross-model review

Give concrete facts when something is wrong:

```prompt
<Feature> has an issue: signed in as <account>, after <steps>, I saw <actual result>, expected <expected result>. Fix it and re-verify with the same account.
```

Before committing major work, open a separate session with a model from another provider:

```prompt
Review the current uncommitted changes against AGENTS.md. Check permission boundaries, data integrity, and potential issues. List findings by severity without editing code.
```

## Hand off sessions and persist rules

Continue smoothly in a new session:

```prompt
Read AGENTS.md, any design notes, and recent commits, then summarize what is done and what remains. Next, implement: <next requirement>.
```

Record recurring conventions as project rules:

```prompt
Save this rule to .agents/rules/<topic>.md and register it in AGENTS.md with when it applies:
<business or engineering convention>
```

## Upgrade and deploy

Upgrade NocoBase:

```prompt
Upgrade this app to the latest NocoBase version. Give me an upgrade plan first—covering template files, plugins, and any ejected overrides—and wait for my confirmation. After upgrading, run all tests and verify existing data stays intact.
```

Deploy to a server with Docker:

```prompt
Deploy this app for the first time with Docker to <user>@<server>, directory <path>, public URL https://<domain>/main/.
Keep config and data in the deployment directory so container recreates preserve data. I will supply the admin password separately—never write it to code or reports.
After deployment, verify sign-in, business read/write, and persistence across container recreate, then list anything remaining (such as HTTPS).
```

## Related documentation

- Iterative delivery workflow, HTML prototypes, and cross-model reviews: [Continuous development and collaboration](workflow.md)
- Check built-in capability reuse and local customization boundaries: [Reusing and customizing built-in capabilities](built-in-capabilities.md)
- Production deployment options and version upgrades: [Production deployment overview](../operations/deployment/overview.md), [Upgrading versions](../operations/upgrade.md)
