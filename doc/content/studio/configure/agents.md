---
title: Configure the Agent team
metaDescription: Configure workspace Execution Agents, capability descriptions, and reasoning effort, and set up the Lead Agent, assignment principles, and per-task comment run limits.
---

Once a runtime comes online, every **Coding tool · Model** combination it reports can be configured as an Agent on your team. Defining clear strengths, reasoning effort, Lead Agent models, and assignment principles ensures planning, coding, independent code review, and debugging each go to the right model.

## Add Execution Agents

Open **Agent Management › Agents** in the sidebar. Common models reported by a new runtime are added and enabled automatically. To add others, click **Add Agent**, pick a reported model, and describe its strengths.

![Agent team strengths, available runtimes, and reasoning effort](https://static-docs.nocobase.com/studio-en-agents-20261111-normal-2x.webp)

- **Runtime scope**: **Where it runs** lists the runtimes providing that model. An Agent available only on a personal runtime works strictly for that runtime's owner and is never dispatched for other members.
- **Status and disabling**: If a model flags a setup or version warning, sign in or upgrade the tool on the runtime host and recheck it—see [Runtimes](runtimes.md). Toggle **Enabled** off to stop assigning new work to an Agent, and check **Show disabled** to re-enable it later. If a model disappears from the list, verify tool authentication and runtime connectivity.

## Capability descriptions

When editing an Agent, write a crisp description under **Good at**. The Lead Agent relies on these descriptions to route each step:

| Focus area | Example description |
| --- | --- |
| Design and review | Architecture proposals, tricky investigations, and independent code review |
| Feature development | Standard feature implementation, cross-module changes, and refactoring |
| Small changes | Targeted fixes, adding tests, and analyzing CI failures |

The more specific your descriptions, the more predictable routing becomes—preventing slow or expensive models from being spent on trivial edits.

## Reasoning effort

Select a **Reasoning effort** level for each model in the Agent editor. The Lead Agent strictly honors the level you configure and never overrides it:

- Assign higher reasoning effort to Agents handling architecture design, difficult debugging, or independent code review to catch subtle edge cases.
- Assign moderate reasoning effort to Agents handling routine implementation, test coverage, or small fixes to balance speed and cost.

## Configure the Lead Agent

All projects in a workspace share a single Lead Agent that breaks down steps, assigns Execution Agents, and summarizes deliveries. Click **Settings** in the **Lead Agent** card at the top of **Agent Management › Agents**:

![Select the Lead Agent's first choice and fallback models](https://static-docs.nocobase.com/studio-en-coordinator-20261111-normal-2x.webp)

- **First choice and fallback**: Choose a strong planning and reasoning model as **First choice**, and set a **Fallback** if another model is available.
- **Automatic fallback**: If the primary model waits in the queue longer than the configured wait time (120 seconds by default), an idle fallback takes over automatically. If no online runtime supports the primary model, Studio tries the fallback right away so tasks never sit idle.

## Assignment principles

Configure **Assignment principles** inside the Lead Agent's **Settings** panel to define which Execution Agent should be preferred for each category of work. Project-level stages and standards are governed by [Workflows](../project/workflows.md) and [Skills](../project/skills.md); see [How the Agent team works](../intro/agent-team.md) for the full coordination model.

For example, to coordinate with Codex while implementing with Claude Code: set Codex as the Lead Agent's **First choice**, describe the Claude Code Agent's strengths as feature implementation and testing, and specify in **Assignment principles** that development and testing steps should go to Claude Code first. Changing only the Lead Agent's primary model without setting assignment principles still allows Codex to receive coding steps.

## Comment run limit

In the Lead Agent's **Settings** panel, configure **Task run limit** to cap how many Agent runs can be automatically triggered by comments on a single task within any 24-hour window (default: 20).

When a task hits this limit, Studio pauses further automatic runs and notifies the task owner to prevent runaway loops from burning quota. See [Follow progress](../use/follow-progress.md) for how to investigate and resume a paused task.
