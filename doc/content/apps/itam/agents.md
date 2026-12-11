---
title: Agents
description: "NocoITAM's Agents page: Asset Steward, the approval assistant, MDM difference follow-up and form capture, with their switches, triggers, models, skills, instructions and the business guidance."
---

NocoITAM has one agent you talk to, [Asset Steward](assistant.md), and three kinds of work the AI does in the background. The approval assistant and MDM difference follow-up only suggest, and the person responsible decides whether to accept; form capture only fills in forms, and the person filling them in checks and saves.

| Agent | What it does | Where the results appear |
| --- | --- | --- |
| [Asset Steward](assistant.md) | Answers questions about the register and turns the changes you need into a plan that runs once you confirm it. | The conversation panel, the ask box at the bottom of pages, and the global search |
| [Approval assistant](approval-review.md) | When a purchase order or disposal is submitted for approval, analyses the request for the approver, recommends a decision and drafts the decision comment. | The approver's inbox, and **Waiting on you** on the request's page |
| [MDM difference follow-up](mdm-follow-up.md) | After each sync from MDM, turns the differences on the MDM review into a plan for handling them. | The inboxes of the device owners and the IT Asset Managers, and the **MDM review** page |
| [Form capture](form-capture.md) | Turns a pasted or uploaded quote, delivery note, invoice, product sheet or repair report into a purchase, receiving, model, repair or disposal form. | The form you are filling in |

Beyond these, AI also does some work for you directly on pages, such as repair diagnosis and choosing equipment for a joiner; see [AI on the pages](assistant.md#ai-on-the-pages).

## The Agents page

Open **Agent team › Agents** in the menu. The page has a card for each agent: Asset Steward under **Ask**, and the approval assistant, MDM difference follow-up and form capture under **Works in the background**.

![The Agents page](/assets/apps/itam/agents.png)

Each card shows the agent's switch and its state: **On**, **Manual only** when the agent is on but all its automatic triggers are off, or **Off**. A background agent's card also shows its runs and acceptance rate over the last 30 days and when it last ran; form capture's card shows the forms it is used in instead. Click a card to open the agent's own page, where it is set up and its runs are listed. **Business guidance** at the top right opens the [business guidance](#business-guidance).

While no model is set up, a **No AI model is set up yet** banner appears above the cards, with **Set up model services** for administrators.

Switching agents and changing their setup needs permission to change the asset management settings, which IT Asset Managers and IT Support both have by default. Other people see each agent's model and skills but cannot change them.

> [!NOTE]
> The Agents page replaces the earlier **Agent work** page, the **Business guidance** page and the **Receiving from delivery notes** tab of the asset management settings. Their old addresses do not redirect, so update any bookmarks.

**System settings › AI** holds three more pages:

| Page | What it is for |
| --- | --- |
| **Model services** | Model services and the models they provide |
| **Skills** | The methods the agents follow |
| **Usage** | The usage of every model call |

## Automatic triggers

On the page of the approval assistant or MDM difference follow-up, **Runs automatically** lists its triggers, each with its own switch. The switch on the card turns the whole agent on or off. All of them are on by default.

| Agent | Trigger | When it fires |
| --- | --- | --- |
| Approval assistant | **Sent for approval** | When a purchase order or disposal goes to its approver |
| MDM difference follow-up | **After an MDM sync** | After the nightly sync at 01:30, and after someone clicks **Sync now** in the MDM settings |

![MDM difference follow-up's page](/assets/apps/itam/mdm-follow-up-settings.png)

Whatever the switches say, you can run these agents by hand at any time: an approver clicks **Review** or **Review again** on the request's page; on the MDM review, click **MDM difference follow-up**, or **Run again** on an existing follow-up card.

Form capture has no triggers. Its page lists **Where it is used** instead: **Purchasing**, **Receiving**, **Catalog**, **Repairs** and **Disposals**, each with its own switch. When a group is switched off, its forms no longer offer **AI organise**; see [Form capture](form-capture.md#where-it-is-used).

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

**Model services**: add model services and enter their keys in **System settings › AI › Model services**, for example DeepSeek, OpenAI, Claude, Gemini or Qwen.

Model services can also be written under `ai.llmServices` in the server's `config.yml`. When the application starts and the Model services page has no service of the same name, it creates the service from the configuration once; after that, the Model services page is what counts, and later changes to `config.yml` have no effect. Keys are stored encrypted, which needs `secrets.keys` to be set in `config.yml`.

**Asset Steward's page** has one **Settings** card, saved with one **Save** button:

| Setting | What it does |
| --- | --- |
| **Available models** | The models conversations may answer with. With none chosen, every model of the enabled model services is offered, including ones added later. |
| **Default model** | The model a new conversation starts on. The ask box and the global search use it too. |
| **Ask box at the bottom of pages** | Shows the ask box at the bottom of pages, for everyone. When it is off, Asset Steward is opened from the ✨ button at the top right. |

![Asset Steward's settings](/assets/apps/itam/assistant-settings.png)

The switch beside Asset Steward's name turns it off for everyone: the ask box, the ✨ button at the top right and the AI shortcuts on pages are hidden, and new conversations are refused. Choosing equipment for a joiner also uses Asset Steward's model, and is not offered while Asset Steward is off.

**A background agent's page** has a **Settings** card for each of the approval assistant, MDM difference follow-up and form capture:

- **Model**: **Default** uses the system's default chat model, shown in brackets; or choose another model of the enabled model services for this agent alone. The page shows **No model available** when there is none.
- **Skill**: the skills from the skill library that each run follows, after the instructions. The agent's own skills are chosen until you change them; with none chosen, it follows the instructions alone. **Restore the default** chooses its own skills again.
- **Instructions**: what every run starts with. You can rewrite them; **Restore the default** brings back the instructions NocoITAM ships.

Nothing is kept until you click **Save**.

![The approval assistant's page](/assets/apps/itam/approval-assistant-settings.png)

> [!NOTE]
> Web search uses the model's own search, through the model service's own key. It works with DeepSeek, OpenAI, Claude, Gemini and Qwen model services that use the provider's official address; a self-hosted model, such as one on Ollama, cannot search. With such a model, AI organise looks things up on the web first when you create a model, software product or manufacturer, and Asset Steward can search the web and link the pages it used. Without one, these features answer only from the model's own knowledge, and Asset Steward says so.

**Skills**: a skill is a method an agent follows, written in Markdown. NocoITAM ships these skills:

| Skill | Used by |
| --- | --- |
| `approval-review` | Approval assistant |
| `device-sync` | MDM difference follow-up; Asset Steward also uses it to explain MDM differences |
| `form-capture` | Form capture: new purchase orders, manufacturers and categories, and **Parse a document** on draft purchase orders |
| `product-lookup` | Form capture: creating or refining models and software products |
| `delivery-matching` | Form capture: receiving from delivery notes |
| `onboarding` | Asset Steward preparing a joiner's equipment |
| `offboarding` | Asset Steward recovering a leaver's assets |

View and edit them in **System settings › AI › Skills**. Every save creates a new version, and the agents always use the latest one. When you upgrade NocoITAM, built-in skills that no one has changed are updated to the new version; changed skills keep what you saved. Each form reads only the one of form capture's own skills that is meant for it.

**AI working language**: what the background work writes (repair diagnoses, disposal diagnoses, AI organise, the approval assistant's suggestions and MDM difference follow-up) is in the **AI working language** set in **System settings › Asset management settings › General**: Follow the system default, 中文（简体） or English. Asset Steward answers in the language you ask in.

## Business guidance

Business guidance describes your company's rules: who your company is, standard equipment, budgets, replacement cycles and what needs approval. Asset Steward reads it in every conversation, and the approval assistant, MDM difference follow-up and choosing equipment for a joiner read it on every run.

Open **Agent team › Agents**, click **Business guidance** at the top right, and write it in Markdown. Once saved, it applies from the next conversation and the next run. Leave it empty for none.

![The business guidance page](/assets/apps/itam/business-guidance.png)

A new installation comes with an example, written in the system's default language, in the parts below. Change it to your company's rules:

- **Onboarding**: use stock before buying, reserve before the start date and assign on the first day. The standard equipment itself is kept in **Reference data › Departments › Onboarding kits**.
- **Replace or repair**: use the manufacturer's warranty while it lasts; prefer replacing laptops and desktops once they are 4 years old, or when they need frequent repairs after the warranty ends; suggest disposal when a repair quote exceeds half the book value.
- **Purchasing and approval**: purchase orders and disposals both need approval; reclaim idle seats before buying more software; give a clear reason for expensive devices and subscriptions.
- **Offboarding**: recover every asset on the last working day, deactivate the accounts in each software's admin console, and wipe devices before reassigning or disposing of them.
- **Naming**: the format of device names.

Business guidance is an explanation for the AI, not a rule the system enforces. For example, if you write "a single purchase order over 50,000 needs the CFO's approval", the approval assistant makes its recommendations accordingly, but the approval flow does not change because of it; approvers are set in [Flows](settings.md).

Anyone who can open the asset management settings can edit the business guidance; by default, IT Asset Managers and IT Support.

## Performance

**How it did** on the page of the approval assistant or MDM difference follow-up covers the last 7 days or the last 30 days: **Runs**, **Accepted**, **Dismissed**, **Waiting**, **Failed** and the **Acceptance rate** (the share of handled suggestions that were accepted).

Below it, **Runs** lists the runs of the last 90 days on records you can see, newest first, and you can filter them by **Waiting**, **Accepted**, **Dismissed**, **Running** and **Failed**. Each row shows how the run started (**Sent for approval**, **Asked by a person** or **After an MDM sync**). The content of a suggestion is shown only to the people who decide on it; everyone else sees only the run's status. A failed run states why, for example no model was available, the model's reply could not be read, or it timed out.

While an agent is running, its card on the Agents page shows how many runs are under way. Form capture keeps no runs of its own; its page shows how receiving from delivery notes is doing instead; see [Receiving from delivery notes](form-capture.md#receiving-from-delivery-notes). Model calls are recorded under the name of each piece of work in **System settings › AI › Usage**.
