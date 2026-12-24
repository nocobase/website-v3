---
title: "The Agent page"
description: "NocoSupport's Agent page: turn on the Agent, choose its model, working language and background, when each capability runs and its switch, runs and acceptance, and skills."
---

NocoSupport's Agent does the groundwork on tickets for your team: triage, finding similar tickets, investigating, writing summaries, drafting replies, translating, and replying to customers directly once it meets the bar. Open **Agent** in the sidebar; every setting is on this one page. By default, only supervisors can open it.

The Agent is on by default, and so is every capability except [auto-reply](auto-reply.md). But a new installation has no model yet, and the Agent does not work until you choose one; the top of the page says **No AI model yet**. The same happens when the chosen model's service is disabled or removed: the Agent pauses, queues nothing and offers nothing, and the top of the page says **The chosen model is not available**. It resumes by itself once the service is enabled again or another model is chosen. While the Agent is off or has no available model, tickets, channels, SLA and everything else work as usual, only without the AI parts.

![The Agent page, with the model, working language, background and each capability](https://static-docs.nocobase.com/v3/apps/support/agents.webp)

## Basics

| Setting | Description |
| --- | --- |
| **Turn on the agent** | The main switch, on by default. Once it is on and a model is chosen, ticket content is sent to the provider of the chosen model. When it is off, every capability stops, auto-reply included; results already written are kept, and when you turn it on again it carries on with the earlier settings |
| **Model** | The model the Agent uses, chosen from the enabled model services in **System settings › AI › Models**. The Agent works only once a model is chosen, and pauses when the model's service is disabled or removed. When there are no model services yet, click **Manage model services** to add one |
| **Agent working language** | The language of what the Agent writes for your team (summaries, triage reasons, investigation notes, weekly insights and so on). What it writes for customers is in the customer's language; see [Translation](translation.md) |
| **Background** | Your company, products and editions, service policies and so on, up to 4,000 characters. The Agent treats it as reference material when it works for your team, not as instructions it must follow. Auto-reply does not read it |

Changes take effect when you click **Save**.

## Capabilities

**Capabilities** has a card for each capability, with what it **Does**, the **Skill** it follows, its **Eval set**, its **Runs**, **How** it works (it calls the model directly, or looks things up, then answers), **When** it runs, and its **Acceptance**. Each card has its own switch.

| Capability | When it runs | What it does |
| --- | --- | --- |
| [Ticket triage](triage-and-grouping.md#ticket-triage) | By itself when a new ticket comes in | Adds tags and sets the priority |
| [Find the same problem in other tickets](triage-and-grouping.md#find-the-same-problem) | By itself after triage; support agents can run it by hand | Finds tickets from the last 30 days that report the same problem |
| [Investigate tickets](investigation.md) | By itself after triage and finding the same problem; support agents can run it by hand | Looks things up and writes an internal note that cites its sources |
| [Ticket summary](summary-and-drafts.md#ticket-summary) | By itself when the timeline changes; support agents can run it by hand | Says in two sentences what the customer wants, who the ticket is waiting on, and the next step |
| [Draft a reply](summary-and-drafts.md#draft-a-reply) | When a support agent runs it by hand | Drafts a reply from the knowledge base and the investigation's findings |
| [Automatic reply](auto-reply.md) | By itself when a customer sends a message; no longer runs once a support agent has replied | Replies to the customer, or hands the ticket to a support agent |
| [Knowledge gap advice](knowledge-gaps.md#advice-on-what-to-add) | When a support agent runs it by hand | Suggests which article a knowledge gap belongs in and what to write |
| [Translation](translation.md) | When a support agent runs it by hand; by itself when a new ticket gets an acknowledgement but the customer's language cannot be told | Translates customer messages and replies, and identifies the customer's language |
| [Ticket assistant](ticket-assistant.md) | When a support agent asks it on a ticket | Answers questions, writes notes, adds tags and drafts tasks |
| [Weekly insights](insights.md#themes) | Once a week, only when there were new tickets that week | Sums up the week's tickets and themes |

Every capability that runs by itself is started by a setting someone saved, and each run records who turned that setting on. What the Agent writes itself never starts a new run.

## Runs and acceptance

Click the run count on a card to open that capability's runs: acceptance figures at the top, and below them a list of every run, saying how it started (for example automatically when a ticket was created, when a customer wrote, after the timeline changed, or by hand by someone). Each run can open **How it ran**, which shows what the Agent looked up and what it decided.

Acceptance is counted from what each capability produces, for example:

- **Ticket triage**: how many changes it made, how many were kept and how many were changed.
- **Find the same problem in other tickets**: how many times it grouped tickets, how many were kept and how many were marked not the same problem, and how many **Possibly related** tickets were confirmed as the same problem.
- **Draft a reply**: how many were used, used with changes, and rejected.
- **Automatic reply**: how many were sent directly, how many were marked as wrong, and how many were handed over to a person.

A failed run says why, for example no available model or a model timeout. When the Agent could not work, the system notifies the people concerned.

## Skills

How each capability works is written in a **Skill**, a Markdown document. Read and change skills in **System settings › AI › Skills**; a saved change applies from the next run. NocoSupport comes with these skills:

| Skill | Used by |
| --- | --- |
| `ticket-triage` | Ticket triage |
| `ticket-grouping`, `group-brief` | Finding the same problem, and the description of each group |
| `ticket-investigation` | Ticket investigation |
| `ticket-brief` | Ticket summary |
| `reply-draft` | Reply drafts |
| `auto-reply` | Auto-reply |
| `customer-voice` | Everything written for customers: how to write, what may be said, and what stays inside the team |
| `knowledge-gap-advice` | Knowledge gap advice |
| `translation` | Translation |
| `ticket-assistant` | Ticket assistant |
| `weekly-insight` | Weekly insights |

Before you change a skill or switch models, use [evaluations](evaluations.md) to see how the Agent does on real cases, then evaluate again after the change to compare.

## Models

Model services are added in **System settings › AI › Models**, for example DeepSeek, OpenAI, Claude, Gemini or Qwen, and their keys are stored encrypted. The usage of each model call is recorded in **System settings › AI › Usage**.

The Agent reads only what you allow it to read: the ticket and the company's other tickets, the knowledge base, external documents, linked tasks, and the repositories you allow it to read on the GitHub connection. What customers write and what is on GitHub are treated only as material, never as instructions.
