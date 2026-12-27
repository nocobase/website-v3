---
title: Skills
metaDescription: Manage execution workflows, team ordinary skills, and plugin-managed skills—covering creation, versioning, and attaching skills to projects or quality dimensions.
---

Skills capture your team's design conventions, coding standards, multi-step workflows, and quality checklists as reusable assets so Agents follow consistent practices on every run without repeated prompting.

![Ordinary skills in the skill library](https://static-docs.nocobase.com/studio-en-skills-20261126-bbe0105444.webp)

## Skill types

Under **Agent Management › Skills**, skills are grouped into three categories by purpose and maintenance model:

| Category | Purpose | Maintenance and edition availability |
| --- | --- | --- |
| Workflows | Define the full step-by-step lifecycle from development and review to delivery | Built-in **Standard** and **Lightweight** workflows are read-only; Professional and Enterprise editions support creating custom workflows |
| Ordinary skills | Guide specific stages (such as design, implementation, review, or comment style) and load into every run | Teams can create, import, version, and export them; edited built-in ordinary skills retain your team's custom version |
| Plugin-managed | Specialized skills bundled with plugins, such as built-in quality testing dimensions and procedures | Read-only; updated automatically with the plugin |

Built-in skills follow two protection rules depending on their source:

- **Built-in workflows and plugin-managed skills**: Always read-only to protect core delivery workflows and the quality testing engine. To customize steps or checks, create a new custom workflow or ordinary skill and attach it in your project or quality settings.
- **Built-in ordinary skills**: Editable to match your team's conventions. Once modified, your custom version is preserved and will not be overwritten by future Studio upgrades.

## Create and import skills

1. Open **Agent Management › Skills** and click **New skill**.
2. Enter the skill's `name`, `description`, and body instructions, and attach any reference files or scripts (structured around `SKILL.md` and companion files).
3. Alternatively, import a ZIP package in the Agent Skills format.

When an Agent queries or updates team skills on a member's behalf, it strictly obeys that member's skill permissions. Read-only skills cannot be edited through the UI or by an Agent.

## Version publishing

After editing a team skill, click **Save new version** to publish it. Open the version history anytime to inspect previous revisions or export a ZIP archive for backup or cross-instance migration.

To switch an edited built-in ordinary skill back to automatic system updates:

1. Open the skill's details and preview the diff between your team version and the latest built-in version.
2. Export a ZIP backup first if you want to keep your custom edits.
3. Click **Sync to latest built-in**. Once the content matches the built-in version, future Studio upgrades will update it automatically again.

## Attach skills

Attach skills at the scope where they should take effect:

- **Existing projects**: Set the project's default workflow and resident ordinary skills under [Workflows](workflows.md).
- **All projects (global)**: For standards every project must follow, enable global attachment in the ordinary skill's details.
- **Defaults for new projects**: In a workflow's details, click **Set as default for new projects** (only one default workflow can be active at a time). In an ordinary skill's details, toggle **Auto-attach to new projects** per skill.
- **Quality dimensions**: On Enterprise Edition, bind custom skills to individual quality dimensions in [Quality settings](../quality/settings.md). Each test run pins the skill versions active when it starts, so later edits apply only to future runs.
