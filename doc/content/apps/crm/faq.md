---
title: FAQ
description: Answers to common questions about NocoCRM's AI, data and setup.
---

## Does the AI change my records on its own?

No. The Agents only make suggestions; a person decides. Follow-up suggestions, Approval review's analyses and task preparations wait as cards until someone accepts them, and the [Sales Expert](assistant.md) makes a change only after you confirm its plan. Nothing is sent to a customer until a person sends it. See [Handle suggestions](agents.md#handle-suggestions).

## Which AI models can I use?

Any model an administrator adds in Model services, such as OpenAI, Anthropic, Google, DeepSeek or Qwen. Each Agent can use a different model. The Agents that search the web need a model that can search; see [Web search](agents.md#web-search). See [Get started](get-started.md#set-up-ai-models).

## What works without an AI model?

Everything except the Agents: records, tasks, approvals, reports, mail and WhatsApp. **New** opens the plain form, AI buttons are greyed out, and no follow-ups start. Cards generated earlier can still be handled.

## Why didn't a follow-up start?

Check in **AI › Agents** that the Agent and the trigger are switched on; the daily check is off by default. A record with a card already waiting is not followed up again, nor is a won or lost opportunity or a lead in the [lead pool](leads.md#the-lead-pool), and imported leads are not followed up when they are created. You can always select **Run Lead follow-up** or **Run Opportunity follow-up** on the record. See [Agents](agents.md#automatic-triggers).

## Why can't I see a suggestion my colleague mentioned?

Suggestions wait only for the record's owner. Approval review's analyses show only to the approvers the request went to, and task preparations only to the task's owner and participants.

## How do I find a record quickly?

Use the search button at the top left, or press ⌘K (Ctrl+K on Windows), to search leads, opportunities, companies, contacts, tasks and approvals at once, by name, company, email, phone, website or LinkedIn. Opportunities and contacts can also be found by their company's name. The last line, **Ask AI**, hands the question to the [Sales Expert](assistant.md).

## I @mentioned a colleague in a comment. Why weren't they notified?

Only people who can view the record receive mention notifications.

## In which language does the AI write?

The Agents write in the **AI working language**, which can be any of the 12 languages the interface supports, set in [Business settings](settings.md#defaults). AI organise fills in field values in the language of the text you paste. The Sales Expert answers in the language you ask in.

## How do I change the default language?

NocoCRM uses English by default. The system's default language decides the interface language new members first see, and the language of the demo data: Simplified Chinese data is added when the default language is Chinese, English data otherwise.

To keep Simplified Chinese as the default language for good, set `i18n.defaultLocale: zh-CN` in `config.yml`. If you only add `APP_DEFAULT_LOCALE=zh-CN` before the start command, the default language goes back to English the next time you start without it. Demo data, once added, does not change with the language.

Each person can also switch their own interface language in the account menu.

## How do I teach the Agents our prices and rules?

Write them in the [business guidance](agents.md#business-guidance). Approval standards are in the skills; see [Approval standards](approval-review.md#approval-standards).

## Can I add fields?

Yes. An administrator can add fields to companies and contacts in **System settings › Custom fields**; see [Custom fields](custom-fields.md). Adding fields to other records means changing the code; see [Data model](data-model.md#add-a-field).

## Can I change NocoCRM itself?

Yes. NocoCRM is an open-source NocoBase application, so you can add fields, pages and rules in [Studio](../../studio/index.md) or with a coding agent. Business guidance and skills change the Agents' behaviour without any code.

## Why doesn't the page open after I start it?

Open the address on the line of `pnpm dev`'s output that starts with `Local:`, including its path, such as `/main/`. If port 13000 is taken, another port is used. Only one `pnpm dev` can run in a folder, so stop any other one first.

## Why is the assistant not available?

"The assistant is not available" means there is no model it can use yet. An administrator adds a model service in **System settings › AI › Model services**, then chooses the **Available models** in the settings of the Sales Expert; see [Set up AI models](get-started.md#set-up-ai-models).

## What if I forget the administrator password?

Another administrator resets it in **System settings › Users**, with **Reset password** in the account's actions menu. On a local copy with no other administrator, set a new initial administrator password under `users.initialAdmin` in `config.yml` and [start over with an empty database](#how-do-i-start-over-with-an-empty-database).

## Why did saved keys or mailboxes stop working?

NocoCRM encrypts the model keys, mailbox tokens and WhatsApp tokens it stores with the encryption keys in `config.yml` (`secrets.keys`). If `config.yml` was lost or generated again, the stored credentials can no longer be read. Restore the backed-up `config.yml`, or enter the model keys again and reconnect the mailboxes and WhatsApp numbers.

## How do I start over with an empty database?

Stop NocoCRM and delete the `storage/` folder, which holds the SQLite database `storage/crm.sqlite` and the uploaded files; keep `config.yml`. The next start creates an empty database. This deletes all local data. On PostgreSQL or MySQL, also empty that database.
