---
title: Managing the agents
description: "NocoCRM's Sales Expert and its six background agents: when they run, how to handle their suggestions, and how administrators set their models, skills, instructions and business guidance."
---

NocoCRM has one agent you talk to, the [Sales Expert](assistant.md), and six agents that work in the background. Each background agent handles one kind of work and leaves its results as suggestions for a person to decide on.

Open **AI › Agents** in the menu. The Sales Expert is under **Ask**, and the six work agents are under **Works in the background**. Each agent has a card that shows whether it is on, how many runs are in progress, its runs and acceptance rate over the last 30 days, and when it last ran. Form capture works only while you create a record, so its card has none of these numbers.

![The Agents page, with a card for the Sales Expert and each work agent](https://static-docs.nocobase.com/v3/apps/crm/agent-work.webp)

| Agent | What it does |
| --- | --- |
| [Lead follow-up](lead-follow-up.md) | Reviews a lead and suggests the next step, looking the lead's company up on the web when needed; proposes how to merge duplicate leads. |
| [Opportunity follow-up](opportunity-follow-up.md) | Reviews an opportunity and suggests the next step, looking the opportunity's company up on the web when needed; checks the terms and suggests the approvals to request. |
| [Approval review](approval-review.md) | Analyses an approval request for the approver, with a recommendation and a draft decision comment. |
| [Task preparation](task-preparation.md) | Prepares the owner on the morning of a task; organises the task result when you complete it. |
| [Company signals](company-signals.md) | Checks the web each day for news about customer companies, records it on the company page and notifies the people concerned. |
| [Form capture](form-capture.md) | Turns pasted text into the form for a new lead or opportunity; fills in a new company from the web using only its name. |

## Automatic triggers

An agent's page lists its triggers under **Runs automatically**, each with its own switch. The switch to the right of the page title controls the whole agent, and you can also switch it on the card. When every trigger is off, the card shows **Manual only**. By default only administrators can change the switches.

Every trigger is on by default except **The daily check**. The daily check runs once each morning and is off by default; what it looks for is on each agent's page. Form capture has no triggers and is switched per form; see [Form capture](form-capture.md#when-to-use-it).

Whatever the switches say, you can run an agent by hand at any time: on a record, click the button named **Run** plus the agent's name, such as **Run Lead follow-up**. For Company signals, click **Check now** under the company's name.

## Handle suggestions

A suggestion appears as a card in the record's timeline and waits in the owner's [To decide](inbox.md) page.

- The accept button says what will happen, such as **Accept and plan the contact** or **Accept and advance**. **Accept all** first lists every action it will take. Before you accept, you can change the name, time, owner and description of a planned task.
- **Ignore** sets the suggestion aside.
- Write your changes in **Tell AI what to change**, and the agent redoes the card the way you asked.
- **Discuss** opens the [Sales Expert](assistant.md) with this record and this card attached. It changes nothing.

A change you accept is recorded on the record as an AI proposal you confirmed. A card no one has handled yet is replaced by a newer suggestion.

## Models, skills and instructions

By default, administrators change these under **Settings** on an agent's page:

- **Model**: the agent uses the model chosen here. With none chosen, it uses the first model in the model services. On the Sales Expert's page, you choose instead which models can be used in conversations and which one new conversations use by default; see [Choose the conversation models](assistant.md#choose-the-conversation-models).
- **Skills**: the skills every run follows. You can pick several from the skill library. The agent's own skills are picked by default; with none picked, the agent works from its instructions alone.
- **Instructions**: what the agent follows first on every run. Changed instructions can be put back with **Restore the default**.

Everyone else can see the model and skills an agent uses, but not its instructions, and cannot change them.

The model must answer within 8 minutes, or the run counts as failed. Models that reason for a long time tend to time out. If that happens often, switch to a faster model.

### Web search

Four agents search the web: Company signals checks company news, Form capture fills in a new company, and Lead follow-up and Opportunity follow-up look up the record's company before following up. Each agent searches with its own model, and the search usage is recorded under that agent's name. The [Sales Expert](assistant.md#ask-and-look-things-up) also searches in a conversation where you turn on **Search the web**, with the model chosen there.

Web search works only when the model service is OpenAI, Anthropic, Google, DeepSeek, Alibaba Cloud (Qwen) or Ollama Cloud, using the provider's official address. Searches with other providers' models fail.

## Business guidance

Business guidance describes how your company sells: what you offer, at what price, when to follow up and when approval is needed. Every agent except Company signals starts from it.

![The Business guidance page](https://static-docs.nocobase.com/v3/apps/crm/guidance.webp)

Open **System settings › AI › Business guidance** and click **Edit**; **Business guidance** at the top right of the **AI › Agents** page leads there too. It is written in Markdown. The built-in guidance is a template:

- **Company profile**: your company name, products and services, editions and prices, target customers and typical decision makers. The AI never quotes a customer a price that is not written here.
- **Follow-up and approvals**: how soon to contact a new lead, when a lead or opportunity counts as stalled, when to check the expected close date, and when to suggest requesting an approval. The days follow [Time limits](settings.md#time-limits).
- **Record boundaries**: what the AI must not guess or promise, and that every change waits for a person to confirm it.

**Restore the default** brings back the template, and what you wrote cannot be recovered. By default only administrators can edit the business guidance.

## AI working language

Choose it in [Business settings](settings.md#defaults), from any of the 12 languages the interface supports. The background agents write their cards, approval analyses, AI-organised replies and task titles in it, so the whole team's AI records read the same. Until you write your own business guidance, the built-in guidance follows this language too. The Sales Expert answers in the language you speak to it.

## Skills

A skill is a method an agent follows, written in Markdown. NocoCRM ships these skills:

| Skill | Used by |
| --- | --- |
| `lead-follow-up` | Lead follow-up |
| `opportunity-follow-up` | Opportunity follow-up, including the sales stages and the evidence each stage needs |
| `approval-review` | Approval review, including the approval standards |
| `task-preparation` | Task preparation |
| `company-signals` | Company signals |
| `form-capture` | Form capture |

View and edit them in **System settings › AI › Skills**, or click a skill's name on an agent's page to open it. Every save creates a new version, and you can compare and restore earlier versions. Once saved, the agent uses the current version straight away.

When you upgrade NocoCRM, built-in skills that no one has changed are replaced with the new version. Once someone saves, restores, renames or deletes a built-in skill, upgrades leave it alone.

## Performance

**How it did** on an agent's page covers the last 7 days, the last 30 days or all time: **Runs**, accepted, ignored, failed, and the **Acceptance rate** (the share of handled suggestions that were accepted). Company signals shows **Checks**, **Signals found**, **Dismissed**, **Failed checks** and **Dismiss rate**.

Below it, **Runs** lists every run on records you can see, newest first. You can filter it by status, for example **Waiting** to find the suggestions still awaiting a decision.

While runs are in progress, **Agents** in the menu and the agent's card both show how many. Model calls are recorded under each agent's name in **System settings › AI › Usage**.
