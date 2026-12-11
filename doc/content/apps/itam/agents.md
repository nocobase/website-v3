---
title: Agent team
description: "NocoITAM's Asset Steward and its two background agents: when they run, how to handle their suggestions, and how to set their models, skills and business guidance."
---

NocoITAM has one agent you talk to, [Asset Steward](assistant.md), and two agents that work in the background. The background agents only suggest; the person responsible decides whether to accept.

| Agent | What it does | Where the results appear |
| --- | --- | --- |
| [Approval assistant](approval-review.md) | When a purchase order or disposal is submitted for approval, analyses the request for the approver, recommends a decision and drafts the decision comment. | The approver's inbox, and **Waiting on you** on the request's page |
| [MDM difference follow-up](mdm-follow-up.md) | After each sync from MDM, turns the differences on the MDM review into a plan for handling them. | The inboxes of the device owners and the IT Asset Managers, and the **MDM review** page |

Beyond these, AI also does work for you directly on some pages, such as AI organise, repair diagnosis and choosing equipment for a joiner; see [AI on the pages](assistant.md#ai-on-the-pages).

**Agent team** in the menu holds two pages:

| Page | What it is for |
| --- | --- |
| **Agent work** | The background agents' switches, how they did, and their runs |
| **Business guidance** | Your company's rules, written for every agent |

**System settings › AI** holds three more pages:

| Page | What it is for |
| --- | --- |
| **Model services** | Model services and the models they provide |
| **Skills** | The method each agent follows |
| **Usage** | The usage of every model call |

## Automatic triggers

Open **Agent team › Agent work**, which has a tab for each background agent. Under **When it runs**, the **Runs on its own** switch controls the whole agent, and each trigger below it has its own switch. All of them are on by default.

| Agent | Trigger | When it fires |
| --- | --- | --- |
| Approval assistant | **Sent for approval** | When a purchase order or disposal goes to its approver |
| MDM difference follow-up | **After an MDM sync** | After the nightly sync at 01:30, and after someone clicks **Sync now** in the MDM settings |

Changing the switches needs permission to edit the asset management settings, which IT Asset Managers and IT Support both have by default.

Whatever the switches say, you can run an agent by hand at any time: an approver clicks **Review** or **Review again** on the request's page; on the MDM review, click **MDM difference follow-up**, or **Run again** on an existing follow-up card.

A run that has not finished after 10 minutes counts as failed.

## Handle suggestions

A suggestion waits for you as a card:

- The **AI suggestions** tab of the **Inbox** lists the suggestions waiting for you, and the number in the menu is how many are waiting. Open one, and the request or MDM review page it belongs to appears beside it.
- The same card also appears on the record: the approval assistant's suggestion under **Waiting on you** below the request's title, and the MDM difference follow-up's plan on the matching tab of the MDM review.

The two kinds of card offer different actions:

| Agent | You can |
| --- | --- |
| Approval assistant | Edit the draft decision comment, then **Approve** or **Reject**; **Dismiss** this suggestion and decide yourself; or click **Revise**, write what you want changed, and have it redo the suggestion. See [Approval assistant](approval-review.md). |
| MDM difference follow-up | Tick the steps to carry out and click **Carry out**; **Decline** the whole plan; and handle by hand the remaining items the plan lists. See [MDM difference follow-up](mdm-follow-up.md). |

Nothing on the register changes until you decide. Changes you accept are made as you, with your permissions. A suggestion no one has handled yet is replaced by a newer suggestion on the same record. If the request has already been decided or withdrawn elsewhere, the suggestion is marked **Handled elsewhere**.

## Models, skills and instructions

**Model**: add model services and enter their keys in **System settings › AI › Model services**, for example DeepSeek, OpenAI, Claude, Gemini or Qwen. NocoITAM's background work uses the first enabled chat model in the list: the approval assistant, MDM difference follow-up, AI organise, repair and disposal diagnosis and choosing equipment for a joiner all use it, and you cannot pick a separate model for one agent. The Agent work page shows the model in use, or **No model available** when there is none. When you talk to Asset Steward, you can choose another enabled model for a new conversation.

Model services can also be written under `ai.llmServices` in the server's `config.yml`. When the application starts and the Model services page has no service of the same name, it creates the service from the configuration once; after that, the Model services page is what counts, and later changes to `config.yml` have no effect. Keys are stored encrypted, which needs `secrets.keys` to be set in `config.yml`.

> [!NOTE]
> Web search uses the model's own search, through the model service's own key. It works with DeepSeek, OpenAI, Claude, Gemini and Qwen model services that use the provider's official address; a self-hosted model, such as one on Ollama, cannot search. With such a model, AI organise looks things up on the web first when you create a model, software product or manufacturer, and Asset Steward can search the web and links the pages it used, as long as **Web search** is on for its agent in **System settings › AI › Agents** (on by default for models that can search). Without one, these features answer only from the model's own knowledge, and Asset Steward says so.

**Skills**: a skill is a method an agent follows, written in Markdown. NocoITAM ships these skills:

| Skill | Used by |
| --- | --- |
| `approval-review` | Approval assistant |
| `device-sync` | MDM difference follow-up; Asset Steward also uses it to explain MDM differences |
| `form-capture` | AI organise: new purchase orders, manufacturers and categories, and **Parse a document** on draft purchase orders |
| `product-lookup` | AI organise: creating or refining models and software products |
| `delivery-matching` | Receiving from delivery notes |
| `onboarding` | Asset Steward preparing a joiner's equipment |
| `offboarding` | Asset Steward recovering a leaver's assets |

View and edit them in **System settings › AI › Skills**, or click a skill's name on the Agent work page to open it. Every save creates a new version, and the agents always use the latest one. When you upgrade NocoITAM, built-in skills that no one has changed are updated to the new version; changed skills keep what you saved.

**Instructions**: the base instructions of each piece of background work are written in the code and cannot be changed in the interface. To make the AI work by your rules, write them in the [business guidance](#business-guidance) or change the skills; to change the instructions themselves, see [Customization](customization.md).

**AI working language**: what the background work writes (repair diagnoses, disposal diagnoses, AI organise, the approval assistant's suggestions and MDM difference follow-up) is in the **AI working language** set in **System settings › Asset management settings › General**: Follow the system default, 中文（简体） or English. Asset Steward answers in the language you ask in.

## Business guidance

Business guidance describes your company's rules: who your company is, standard equipment, budgets, replacement cycles and what needs approval. Asset Steward reads it in every conversation, and the approval assistant, MDM difference follow-up and choosing equipment for a joiner read it on every run.

Open **Agent team › Business guidance** and write it in Markdown. Once saved, it applies from the next conversation and the next run. Leave it empty for none.

A new installation comes with an example, written in the system's default language, in the parts below. Change it to your company's rules:

- **Onboarding**: use stock before buying, reserve before the start date and assign on the first day. The standard equipment itself is kept in **Reference data › Departments › Onboarding kits**.
- **Replace or repair**: use the manufacturer's warranty while it lasts; prefer replacing laptops and desktops once they are 4 years old, or when they need frequent repairs after the warranty ends; suggest disposal when a repair quote exceeds half the book value.
- **Purchasing and approval**: purchase orders and disposals both need approval; reclaim idle seats before buying more software; give a clear reason for expensive devices and subscriptions.
- **Offboarding**: recover every asset on the last working day, deactivate the accounts in each software's admin console, and wipe devices before reassigning or disposing of them.
- **Naming**: the format of device names.

Business guidance is an explanation for the AI, not a rule the system enforces. For example, if you write "a single purchase order over 50,000 needs the CFO's approval", the approval assistant makes its recommendations accordingly, but the approval flow does not change because of it; approvers are set in [Flows](settings.md).

Anyone who can open the asset management settings can edit the business guidance; by default, IT Asset Managers and IT Support.

## Performance

**How it did** on the **Agent work** page covers the last 7 days or the last 30 days: **Runs**, **Accepted**, **Dismissed**, **Waiting**, **Failed** and the **Acceptance rate** (the share of handled suggestions that were accepted).

Below it, **Runs** lists the runs of the last 90 days on records you can see, newest first, and you can filter them by **Waiting**, **Accepted**, **Dismissed**, **Running** and **Failed**. Each row shows how the run started (**Sent for approval**, **Asked by a person** or **After an MDM sync**). The content of a suggestion is shown only to the people who decide on it; everyone else sees only the run's status. A failed run states why, for example no model was available, the model's reply could not be read, or it timed out.

While an agent is running, its tab shows a progress mark. Model calls are recorded under the name of each piece of work in **System settings › AI › Usage**. How the AI does at receiving from delivery notes is shown on a separate settings page; see [Receiving from delivery notes](form-capture.md#receiving-from-delivery-notes).
