---
title: FAQ
description: Answers to common questions about NocoITAM's AI, MDM, data and configuration.
---

## Does the AI change the register on its own?

No. The background agents only make suggestions, and the person responsible decides; the plans [Asset Steward](assistant.md) proposes run only after you confirm them, and a form AI organise filled in is written only when you save it. Submitting for approval, approving, ordering, executing a disposal and deleting can only be done by a person on the pages. See [Handle suggestions](agents.md#handle-suggestions).

## Which AI models can I use?

Any model an administrator adds in **System settings › AI › Model services**, such as DeepSeek, OpenAI, Claude, Gemini or Qwen. Each agent on the Agents page uses the system's default chat model unless you choose another one on its page, and Asset Steward's page sets which models conversations may use. Web search needs a DeepSeek, OpenAI, Claude, Gemini or Qwen model service that uses the provider's official address. See [Models, skills and instructions](agents.md#models-skills-and-instructions).

## What works without an AI model?

Everything except the AI: the register, purchasing, repairs, audits, disposals, MDM sync and review, To-dos and reports. New-record dialogs open straight on the form, the AI entry points on pages do not appear, the ✨ button at the top right is shown as unavailable, and the background agents cannot make suggestions.

## Why didn't the approval assistant make a suggestion?

First check in **Agent team › Agents** that the approval assistant and its **Sent for approval** trigger are switched on, and that a model is available. The suggestion is shown only to the approvers named in the request; nobody else can see it. An approver can always start it by hand with **Review** on the request's page. See [Approval assistant](approval-review.md).

## Why can't I see anything about MDM?

The Management platform group on the device page, the sync status in the device list and the MDM review appear only after Intune or Jamf Pro is connected. Connect a platform in **System settings › Asset management settings › MDM**, or try the demo platforms in a system with [demo data](demo-data.md). See [Connect Intune and Jamf](device-sync.md).

## Why can't an uploaded document be read?

The AI reads text: Excel, CSV, Word, text-based PDF and plain text files work. Photos, scans and old .xls and .doc files have no readable text, so paste their content instead.

## Can employees sign in to NocoITAM?

No. Only the IT team has accounts. Employees are people on the register who hold devices, accessories and seats, but do not sign in. When a person leaves, the user account linked to them is deactivated automatically. See [Roles and permissions](roles-and-permissions.md).

## How do I find a record quickly?

Press ⌘K (Ctrl+K on Windows) to search devices, people, purchase orders and reference data by name, number or serial number; searching "MacBook" also finds devices by their model name. Results are grouped by list, and the chips at the top show how many each list found: pick one to see more from that list, or click **All N in …** to open the list filtered by your words. Switch to **Ask AI** to ask in your own words and have Asset Steward answer.

## In which language does the AI write?

What the background work writes (diagnoses, AI organise, the approval assistant's suggestions and MDM difference follow-up) is in the **AI working language** set in **System settings › Asset management settings › General**. Asset Steward answers in the language you ask in.

## How do I make Simplified Chinese the default language?

Run this before the first start:

```bash
pnpm nocobase config set i18n.defaultLocale=zh-CN
```

The system's default language decides the interface language new members see first. It also decides the language of the categories, locations, departments and business guidance written at installation, and the initial currency and time zone (CNY and Shanghai time). Once written, this data does not change with the language; you can change the currency and time zone later in **General**. Everyone can also switch their own interface language in the account menu at the top right.

## Saved model keys or MDM connections suddenly stopped working?

`config.yml` was lost or regenerated, and with it the `secrets.keys` used for encryption changed. Restore `config.yml` from a backup, or enter the model keys again and reconnect the MDM platforms.

## The page does not open after starting?

Open the address on the line starting with `Local:` in the output of `pnpm dev`, including the path, such as `/main/`. When port 13000 is taken, another port is used. Only one `pnpm dev` can run in a folder; stop the other one first.

## What if I forget the administrator password?

Another administrator resets it on **System settings › Users**, with **Reset password** in that account's action menu. On a local copy with no other administrator, set a new initial administrator password under `users.initialAdmin` in `config.yml`, then [clear the data and start over](#how-do-i-clear-the-data-and-start-over).

## How do I clear the data and start over?

Stop NocoITAM and delete the `storage/` folder, which holds the SQLite database `storage/itam.sqlite`, the uploaded files and the files the AI has read; keep `config.yml`. The next start creates an empty database and writes the starting data again. This deletes all local data. On PostgreSQL or MySQL, also empty that database.

## How do I teach the agents our rules?

Write your standard equipment, budgets, replacement cycles and approval requirements in the [business guidance](agents.md#business-guidance); the AI's working methods are written in [skills](agents.md#models-skills-and-instructions). Change them with **Business guidance** on **Agent team › Agents** and in **System settings › AI › Skills** respectively; each agent's instructions can also be rewritten on its page.

## Can I change NocoITAM itself?

Yes. NocoITAM is an open-source NocoBase application, and you can add fields, pages and rules in [Studio](../../studio/index.md) or with a coding agent. Business guidance and skills change how the agents behave without any code. See [Development overview](development.md).
