---
title: Managing agents
description: See which model or agent does each kind of work, connect Claude Code or Codex on your computer, set up model services, and check usage.
---

NocoReach uses two kinds of AI. Cloud models handle the daily analysis, editing suggestions and conversations; local agents write articles, change the website and open PRs. **AI team › Agent** shows who does each kind of work, whether it can be used now, and what to do when something is wrong.

![The Agent page, with the model for each kind of work and the status of local agents](https://static-docs.nocobase.com/v3/apps/reach/en/agents.webp)

| Work | Done by | What it does |
| --- | --- | --- |
| **Daily analysis** | A cloud model | Finds opportunities every day, and tidies up the project knowledge every week |
| **Editing and suggestions** | A cloud model, by default the daily analysis one | Rewrites selected text, organizes new tasks, and suggests keywords and competitors |
| **Chat panel** | A cloud model, by default the daily analysis one | Answers questions |
| **Tasks** | A local agent | Writes articles, drafts community replies, changes the website and opens PRs |

## Local agents

A local agent uses Claude Code or Codex on your computer or server, and its usage counts toward the account signed in there. Enable a local agent and make it the project's default, and it carries out every task that has no other agent chosen. You can also change the agent in a task's **Properties**.

You can enable several, for example one that writes content with Claude Code and one that changes the website with Codex.

When tasks fail, the reason is shown here, such as a tool that isn't signed in, a quota used up, a model that isn't available or a missing tool; see [Retry after a failure](execution-and-review.md#retry-after-a-failure).

## Runtimes

A runtime is a computer or server with the Runner installed. The Runner takes tasks from NocoReach and calls Claude Code or Codex on that machine.

1. Install Claude Code or Codex on the computer and sign in. To change your website, also sign in to a GitHub account that can write to the repository.
2. On the **Agent** page, click **Add runtime**, copy the command it shows, and run it on that computer.
3. When the page shows **Online**, it is ready to use.

The computer needs to stay on and online. While it is offline, tasks wait in the queue.

A runtime can be shared with the team or kept for its owner only. When it is shared, other members' tasks also use the account signed in on that computer. For more settings, see [Runtimes](../../manual/foundation/runtimes.md).

## Model services

In the **Model services** tab, add a provider, enter the API key, and enable the models you want once the test passes. For supported providers, see [Configure AI models](../../manual/foundation/models.md).

The daily analysis, editing and suggestions, and the chat panel can each use a different model. The daily analysis works through a lot of content each day, while editing and suggestions are called often, so choose each by quality and price.

## Usage

The **Usage** tab shows the number of calls, tokens and cost by model and agent. Enter each model's unit prices to have costs estimated.

This covers AI usage only. For the cost of data lookups, see [Data sources](connections.md#costs-and-quotas). For more, see [Usage](../../manual/foundation/usage.md).
