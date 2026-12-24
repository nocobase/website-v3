---
title: Chat with Asset Steward
description: Ask Asset Steward about your asset register, and have it turn the changes you need into a plan that runs once you confirm it.
---

**Asset Steward** is the agent you talk to in NocoITAM. It looks things up on the register and answers questions, and when something needs changing it proposes a plan that runs once you confirm it. It reads the register with exactly your permissions.

Ways to open Asset Steward:

- **Header**: the conversation button at the top right, or ⌘J, opens the conversation panel on the right. On phones, this is the only way in.
- **Ask box**: most pages have an ask box at the bottom ("Ask anything…"); click it to see suggested questions for the current page. Ask on a record's page, and Asset Steward knows you mean that record. The ask box does not appear on the Workbench, the conversation pages or in System settings. Administrators can switch **Ask box at the bottom of pages** off for everyone on Asset Steward's page; see [Models, skills and instructions](agents.md#models-skills-and-instructions).
- **Global search**: press ⌘K (Ctrl+K on Windows) and switch to **Ask AI**; Asset Steward's answer appears right in the search box. The question is saved as a conversation like any other; **Keep asking** continues it in the panel.

![The conversation panel, opened on the Agents page](https://static-docs.nocobase.com/v3/apps/itam/chat-panel.webp)

![Asset Steward's answer in the global search](https://static-docs.nocobase.com/v3/apps/itam/global-search-ai.webp)

From the panel you can open the conversations page, where you can view and archive conversations. An empty conversation greets you as Asset Steward. A new conversation starts on the **Default model** set on Asset Steward's page, and you can switch to another available model in the conversation. See [Models, skills and instructions](agents.md#models-skills-and-instructions).

When no model is available, the conversation button is shown as unavailable, with a hint to check **System settings › AI › Model services**. When an administrator switches Asset Steward off on the [Agents page](agents.md#the-agents-page), the ask box, the conversation button and the AI shortcuts on pages are hidden, and no new conversation can be started. On the online demo site you cannot start new conversations, but you can read the sample conversations that come with it.

## Ask about your assets

Asset Steward can read devices, stock, entitlements, purchase orders, repairs, audits, disposals, people and reference data. It can also count and total figures, check available stock, and look at a joiner's onboarding equipment and at MDM differences. For example:

- "Should this device be repaired or replaced?"
- "Which subscriptions are up for renewal soon?"
- "Are any entitlements over-allocated?"
- "What have recent leavers not handed back yet?"
- "Who in R&D still has no monitor?"

It sees only the records and fields you are allowed to see: if you cannot see costs, neither can it. The conversation shows what it did in one line, such as "Searched the register" or "Counted the figures".

You can use **Attach files** to ask about files. When its model can search the web, Asset Steward can also look things up online and link the pages it used; see [Models, skills and instructions](agents.md#models-skills-and-instructions).

Asset Steward answers in the language you ask in, and follows the company rules written in the [business guidance](agents.md#business-guidance).

## Have it make changes

Asset Steward never changes the register on its own. When something needs changing, it proposes a **plan** in the conversation. Each step is one operation, such as "Assign DE-000012 to Li Na":

1. Check what each step will do; click **Show details** to see its parameters.
2. Untick the steps you do not want to carry out.
3. Click **Carry out** to carry out the ticked steps, or **Decline** to drop the whole plan.

Operations a plan can contain:

| Object | Operations |
| --- | --- |
| Devices | Assign, lend, return, transfer, reserve, correct the status |
| MDM | Link a platform device, unlink it, keep it off the register, ignore a difference, mark a device as needing no platform |
| Entitlements | Assign seats, reclaim seats, change the seat count, change auto-renewal |
| Stock | Stock in, issue / install, take back / remove |
| Documents | Draft a purchase order, draft a disposal, receive goods |
| Records | Create a record, update a model or software product |

A plan is checked against your permissions both when it is proposed and when it is carried out. The steps run one after another as you; if a step is refused, the plan stops there, the steps already carried out stay done, and the card shows how far it got. A plan expires after one day. Changes made through a plan are marked **Proposed by Asset Steward** in the record's history.

Submitting for approval, approving, ordering, cancelling, executing a disposal and deleting never appear in a plan; these can only be done on the pages.

## AI on the pages

Some work comes with documents or needs judgement, so the AI does it right on the page: it fills in the form, and you check it and save. These entry points appear as text buttons with ✨ or as a separate tab, and only when a model is available and you have the matching permission. The **AI organise**, **Parse a document**, **Receive from delivery note**, **Refine**, diagnosis and **Record quote** entry points belong to [form capture](form-capture.md), which administrators can switch off by form group.

| Where | Entry point | What the AI does |
| --- | --- | --- |
| New purchase order | **AI organise** | Turns a pasted request, an email or an uploaded quote into a purchase order, matching the lines to existing models and software products. See [AI organise](form-capture.md#ai-organise). |
| Lines of a draft purchase order | **Parse a document** | Reads quotes, invoices and similar documents and adds them to the purchase lines. |
| An ordered purchase order | **Receive from delivery note** | Reads the delivery note and fills in the quantities, serial numbers and warranty for receiving. See [Receiving from delivery notes](form-capture.md#receiving-from-delivery-notes). |
| New model, software product, manufacturer or category | **AI organise** | Fills in the rest from the name, looking things up on the web if it can. |
| A model, software product, manufacturer or category page | **Refine** | Checks the record, completes it and corrects it. |
| Approving a purchase order or disposal | **Review** | Analyses the request for the approver. See [Approval assistant](approval-review.md). |
| New repair | **Repair diagnosis** | Judges the kind of fault and the repair method, and suggests whether to repair or replace. See [Repairs](repairs.md). |
| A repair | **Record quote** | Reads the vendor's quote, compares it with the device's value, and suggests whether to repair or replace. |
| Completing a repair | **AI organise** | Reads the repair report or invoice and fills in the result, the cost and what was done. |
| New disposal | **Disposal diagnosis** | Fills in the reason, method and data wiping, and points out devices that should not be disposed of. See [Disposals](disposals.md). |
| Executing a disposal | **AI organise** | Reads the recycling or data destruction certificate and fills in the recipient, date, amount and wiping method. |
| The **Onboarding** card on a person's page | **Choose** | Chooses devices, accessories and entitlements from stock for the joiner and explains why. See [Onboarding suggestions](onboarding-suggestions.md). |
| MDM review | **MDM difference follow-up** | Turns the differences into a plan for handling them. See [MDM difference follow-up](mdm-follow-up.md). |
| Reports | **Interpret this report** | Interprets the current report in a conversation. See [Workbench and reports](workbench-and-reports.md#reports). |
| Audit items | **Explain the differences** | Groups the differences by likely cause in a conversation and suggests how to handle them. See [Audits](audits.md). |

Values the AI is unsure of are marked **Check**. Nothing is written until you save; once saved, these changes are marked **AI suggested** in the record's history. Choosing equipment for joiners can be switched off with **Onboarding suggestions** on the [Agents page](agents.md#the-agents-page).
