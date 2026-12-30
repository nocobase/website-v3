---
title: Agents
description: "NocoITAM's Agents page: Asset Steward and the four agents that work in the background, when they run, how to handle their suggestions, and how to set up models, skills, instructions and the business guidance."
---

NocoITAM has one agent you talk to, [Asset Steward](assistant.md), and four that work in the background. They only make suggestions or fill in forms; the person responsible decides whether to accept or save.

| Agent | What it does | Where the results appear |
| --- | --- | --- |
| [Asset Steward](assistant.md) | Answers questions about the register and turns the changes you need into a plan that runs once you confirm it. | The conversation panel, the ask box at the bottom of pages, and the global search |
| [Approval assistant](approval-review.md) | When a purchase order or disposal is submitted for approval, analyses the request for the approver, recommends a decision and drafts the decision comment. | The approver's **To decide**, and **Waiting on you** on the request's page |
| [MDM difference follow-up](mdm-follow-up.md) | After each sync from MDM, turns the differences on the MDM review into a plan for handling them. | **To decide** for the device owners and the IT Asset Managers, and the **MDM review** page |
| [Onboarding suggestions](onboarding-suggestions.md) | Chooses devices, accessories and entitlements from stock for a joiner and explains why. | The joiner's **Onboarding** card |
| [Form capture](form-capture.md) | Turns a pasted or uploaded quote, delivery note, invoice, product sheet or repair report into a purchase, receiving, model, repair or disposal form. | The form you are filling in |

Beyond these, AI also does some work for you directly on pages, such as repair diagnosis; see [AI on the pages](assistant.md#ai-on-the-pages).

## The Agents page

Open **Agents** in the menu. Asset Steward is under **Ask** and the other four are under **Works in the background**, a card each.

![The Agents page, with a card for Asset Steward and each background agent](https://static-docs.nocobase.com/v3/apps/itam/agents.webp)

Each card shows the agent's switch and its state: **On**, **Manual only** when the agent is on but all its automatic triggers are off, or **Off**. A background agent's card also shows its runs over the last 30 days and when it last ran, with the acceptance rate for the agents whose suggestions wait for a decision; form capture's card shows the forms it is used in instead. Click a card to open the agent's own page, where it is set up and its runs are listed.

While no model is set up, a **No AI model is set up yet** banner appears at the top, with **Set up model services** for administrators.

Switching agents and changing their setup needs permission to change the business settings, which IT Asset Managers and IT Support both have by default. Other people see each background agent's model and skills but cannot change them.

## Automatic triggers

On the page of the approval assistant or MDM difference follow-up, **Runs automatically** lists its triggers, each with its own switch and all on by default. The switch on the card turns the whole agent on or off.

| Agent | Trigger | When it fires |
| --- | --- | --- |
| Approval assistant | **Sent for approval** | When a purchase order or disposal goes to its approver |
| MDM difference follow-up | **After an MDM sync** | After the nightly sync at 01:30, and after someone clicks **Sync now** in the MDM settings |

Whatever the switches say, you can run these two agents by hand at any time: an approver clicks **Review** or **Review again** on the request's page; on the MDM review, click **MDM difference follow-up**, or **Run again** on an existing follow-up card.

The other two agents have no automatic trigger:

- Onboarding suggestions runs only when the onboarding owner clicks **Choose**; see [Onboarding suggestions](onboarding-suggestions.md).
- Form capture's page lists **Where it is used**: **Purchasing**, **Receiving**, **Catalog**, **Repairs** and **Disposals**, each with its own switch; see [Form capture](form-capture.md#where-it-is-used).

A run that has not finished after 10 minutes counts as failed.

## Handle suggestions

The suggestions of the approval assistant and MDM difference follow-up wait for you as cards. [To decide](inbox.md#to-decide) in the menu lists the ones waiting for you. The same card also appears on the record: the approval assistant's under **Waiting on you** below the request's title, and MDM difference follow-up's on the matching tab of the MDM review.

| Agent | You can |
| --- | --- |
| Approval assistant | Edit the draft decision comment, then **Approve** or **Reject**; **Dismiss** this suggestion and decide yourself; or click **Revise**, write what you want changed, and have it redo the suggestion. See [Approval assistant](approval-review.md). |
| MDM difference follow-up | Tick the steps to carry out and click **Carry out**; choose **Not now** to set the plan aside; and handle by hand the remaining items the plan lists. See [MDM difference follow-up](mdm-follow-up.md). |

Nothing on the register changes until you decide. Changes you accept are made as you, with your permissions. A suggestion no one has handled yet is replaced by a newer suggestion on the same record. If the request has already been decided or withdrawn elsewhere, the suggestion is marked **Handled elsewhere**.

## Models, skills and instructions

### Model services

Add model services and enter their keys in **System settings › AI › Model services**, for example DeepSeek, OpenAI, Claude, Gemini or Qwen.

Model services can also be written under `ai.llmServices` in the server's `config.yml`. When the application starts and the Model services page has no service of the same name, it creates the service from the configuration once; after that, the Model services page is what counts, and later changes to `config.yml` have no effect. Keys are stored encrypted, which needs `secrets.keys` to be set in `config.yml`.

### Asset Steward

Click **Asset Steward** on the Agents page, make your changes on the **Settings** card and click **Save**:

| Setting | What it does |
| --- | --- |
| **Available models** | The models conversations may answer with, chosen from the enabled model services. Choose at least one. |
| **Default model** | The model a new conversation starts on; people can switch in the conversation. **Automatic** uses the first available model. |
| **Ask box at the bottom of pages** | Shows the ask box at the bottom of pages, for everyone. When it is off, open Asset Steward from the conversation button at the top right. |

By default, only system administrators can change the available models and the default model.

The switch beside Asset Steward's name turns it off for everyone: the ask box, the conversation button at the top right and the AI shortcuts on pages are hidden, and new conversations are refused.

### Background agents

Each background agent's page has a **Settings** card. Changes apply once you click **Save**:

- **Model**: **Default** uses the system's default chat model, shown in brackets; or choose another model for this agent alone.
- **Skill**: the skills from the skill library that each run follows, after the instructions. The agent's own skills are chosen by default; with none chosen, it follows the instructions alone.
- **Instructions**: what every run starts with. You can rewrite them.

**Restore the default** brings back the original skills or instructions.

![The approval assistant's page](https://static-docs.nocobase.com/v3/apps/itam/approval-assistant.webp)

### Web search

Web search uses the model's own search, through the model service's own key. It works with DeepSeek, OpenAI, Claude, Gemini and Qwen model services that use the provider's official address; a self-hosted model cannot search.

With such a model, AI organise looks things up on the web first when you create a model, software product or manufacturer, and Asset Steward can search the web and link the pages it used. Without one, these features answer only from the model's own knowledge, and Asset Steward says so.

### Skills

A skill is a method an agent follows, written in Markdown. NocoITAM ships these skills:

| Skill | Used by |
| --- | --- |
| `approval-review` | Approval assistant |
| `device-sync` | MDM difference follow-up; Asset Steward also uses it to explain MDM differences |
| `form-capture` | Form capture: new purchase orders, manufacturers and categories, and **Parse a document** on draft purchase orders |
| `product-lookup` | Form capture: creating or refining models and software products |
| `delivery-matching` | Form capture: receiving from delivery notes |
| `onboarding` | Asset Steward preparing a joiner's equipment |
| `offboarding` | Asset Steward recovering a leaver's assets |

Onboarding suggestions has its method in its instructions and no skill of its own. Each form reads only the one of form capture's own skills that is meant for it.

View and edit skills in **System settings › AI › Skills**. Every save creates a new version, and the agents always use the latest one. When you upgrade NocoITAM, built-in skills that no one has changed are updated to the new version; changed skills keep what you saved.

### AI working language

What the background work writes (repair diagnoses, disposal diagnoses, AI organise, the approval assistant's suggestions and MDM difference follow-up) is in the **AI working language** set on the [General tab](settings.md#general). Asset Steward answers in the language you ask in.

## Business guidance

Business guidance describes your company's rules: who your company is, standard equipment, budgets, replacement cycles and what needs approval. Asset Steward reads it in every conversation, and the background agents work by it too.

![The business guidance page](https://static-docs.nocobase.com/v3/apps/itam/guidance.webp)

Open **System settings › AI › Business guidance** and click **Edit**; **Business guidance** at the top right of the **Agents** page leads here too. Write it in Markdown. Once saved, it applies from the next conversation and the next run. Leave it empty for none.

A new installation comes with an example, written in the system's default language, in the parts below. Change it to your company's rules:

- **Onboarding**: use stock before buying, reserve before the start date and assign on the first day. The standard equipment itself is kept under **Onboarding kits** in **Reference data › Departments**.
- **Replace or repair**: use the manufacturer's warranty while it lasts; prefer replacing laptops and desktops once they are 4 years old, or when they need frequent repairs after the warranty ends; suggest disposal when a repair quote exceeds half the book value.
- **Purchasing and approval**: purchase orders and disposals both need approval; reclaim idle seats before buying more software; give a clear reason for expensive devices and subscriptions.
- **Offboarding**: recover every asset on the last working day, deactivate the accounts in each software's admin console, and wipe devices before reassigning or disposing of them.
- **Naming**: the format of device names.

**Restore default** brings back the example; what you wrote cannot be recovered.

Business guidance is an explanation for the AI, not a rule the system enforces. For example, if you write "a single purchase order over 50,000 needs the CFO's approval", the approval assistant makes its recommendations accordingly, but the approval flow does not change because of it; who can be chosen as approver is set in [Business settings](settings.md#who-may-approve).

By default, IT Asset Managers and IT Support can both edit the business guidance.

## Performance

On the pages of the approval assistant, MDM difference follow-up and Onboarding suggestions, **How it did** shows the runs and failures of the last 7 or 30 days. For the approval assistant and MDM difference follow-up it also shows **Accepted**, **Dismissed**, **Waiting** and the **Acceptance rate** (the share of handled suggestions that were accepted).

Below it, **Runs** lists the runs of the last 90 days on records you can see, newest first, and you can filter them by status. The content of a suggestion is shown only to the people who decide on it; everyone else sees only the run's status. A failed run states why, for example no model was available, the model's reply could not be read, or it timed out.

Form capture keeps no runs; its page shows how receiving from delivery notes is doing instead; see [Receiving from delivery notes](form-capture.md#receiving-from-delivery-notes). Model calls are recorded under each agent's name in **System settings › AI › Usage**.
