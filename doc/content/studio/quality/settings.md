---
title: Quality settings
metaDescription: Configure automatic test triggers and owners, core scenario language, active quality dimensions, and custom dimension standards for a project.
---

Project managers use **Quality › Settings** to control when tests trigger automatically, which dimensions run, what language new core scenarios use, and which custom dimension standards apply to the project.

![Select an owner after enabling automatic daily tests](https://static-docs.nocobase.com/studio-en-quality-20261126-038f8c97d6.webp)

<span id="settings-by-test-type"></span>

## Automatic test triggers

Open the project's **Quality › Settings** tab to configure trigger rules and default dimensions for each test type (see [Four test types](overview.md#test-types) for scope details):

| Test type | Configurable options |
| --- | --- |
| Daily | Enable toggle, daily run time, minimum completed tasks required to trigger, included dimensions |
| Release | Automatic trigger toggle, number of newly pending tasks required to trigger, included dimensions |
| Project | Schedule cadence (Off / Weekly / Monthly), day of week or month, run time, included dimensions |
| Custom | Default pre-selected dimensions (can still be overridden per manual run) |

Automatic tests are disabled by default on new projects. When you enable an automatic trigger, select an **Owner** on the same row and save. By default, this is the project lead, or you can assign any member who has project access and permission to create tasks and run quality tests. Custom tests are always owned by the member who starts them.

If the configured owner's account is deactivated or loses project access, automatic runs for that test type pause and the Quality overview displays an alert explaining why along with a **Change owner** action.

## Scenario language

Configure **Scenario language** under **Quality › Settings** to control the language used for newly generated core scenario descriptions. Leave it blank to inherit the Studio instance's default language.

For where core scenarios are stored and how they stay updated, see [Maintain core scenarios](overview.md#maintain-core-scenarios).

## Manage dimensions

Default criteria for all six built-in dimensions are documented in [Six dimensions](overview.md#six-dimensions). In **Quality › Settings**, tailor dimensions to your project:

- **Enable and configure built-in dimensions**: The Functional dimension is always enabled. For the remaining dimensions (Permissions, Security, Performance, Code quality, and User experience), select which test types include them and inspect or replace their bound [Skill](../project/skills.md).
- **Add custom dimensions**: Click to add a new dimension, enter a name, select a skill from your library, and pick the applicable test types—ideal for project-specific audits such as compliance checklists or industry standards.

<span id="customize-dimension-standards"></span>

## Customize dimension standards

Built-in skills provided by the Quality plugin are read-only. To adjust pass thresholds or audit checklists for a dimension:

1. Create a standard skill containing your team's rules under **Agent management › Skills** (see [Skills](../project/skills.md) for authoring and versioning).
2. Open the project's **Quality › Settings**, bind your custom skill to the target dimension, and save.

For example, the Performance dimension's default budgets live in its skill's `budgets.json` (where API P95 latency defaults to ≤ 500 ms). Clone the skill, adjust the threshold to 800 ms, and bind it to your project's Performance dimension—all future test runs will then evaluate against 800 ms.

Changing a dimension's skill only applies to newly launched tests. Tests already created remain locked to the skill version active at creation time, and historical results are never rewritten. See [Six dimensions](overview.md#six-dimensions) for the built-in defaults.
