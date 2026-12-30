---
title: Talking to the Sales Expert
description: Ask NocoCRM's Sales Expert about your records, have it draft and plan changes, and confirm them before anything runs.
---

The **Sales Expert** is the agent you talk to in NocoCRM. It answers questions about your customers and sales, and proposes changes for you to confirm. It reads the CRM with exactly your permissions.

![The Sales Expert's panel open beside a record](https://static-docs.nocobase.com/v3/apps/crm/assistant-panel.webp)

## Open the Sales Expert

- **Header**: the **Open chat** button at the top right, or ⌘J (Ctrl+J on Windows), opens a panel beside the page you are on. On a record, that record is attached to the conversation, so you can simply ask "What should I do next?".
- **Overview**: the [Overview](overview-and-reports.md#overview) has an ask box, with up to three questions drawn from your data, and your recent conversations.
- **Search**: in the global search (⌘K), the last row, **Ask AI**, answers right in the search dialog. **Continue asking** saves that answer as a conversation.
- **Suggestion cards and reports**: **Discuss** on a card opens a conversation with the record and the card attached. **Analyze sales and make a report** in the reports asks for a written analysis.

In the panel you can start a new conversation, look through earlier ones, or open it full screen. All your conversations are on the **My conversations** page, which you reach from **View all** on the Overview; there you can search, filter and archive them.

![The My conversations page, with a conversation about negotiating a discount](https://static-docs.nocobase.com/v3/apps/crm/conversation.webp)

## Ask and look things up

The Sales Expert can read records, the mail in your own mailbox, reports, the agents' cards and their skills. For example:

- "What should I do next with the H World opportunity?"
- "Which of my opportunities close this month, and which look stalled?"
- "Summarise the recent emails with Kevin Liang."

Add attachments with the paperclip. The Sales Expert sees the content of images, and only the names of other files. You can switch models in the message box, among those an administrator allows; see [Choose the conversation models](#choose-the-conversation-models).

The Sales Expert answers in the language you ask in. It works from what is in the CRM. To let it search the web too, turn on **Search the web** (the globe button) in the message box; the button works only with a model that can search, see [Web search](agents.md#web-search).

To keep a company's recent news in the CRM, ask the Sales Expert to check the company for signals. There is no plan to confirm; you only need permission to edit the company. The [Company signals](company-signals.md) agent searches in the background, and the result comes back to the conversation and is kept on the company page.

When a question asks for a judgement on a lead, opportunity, approval or task, such as "Should we keep pursuing this opportunity?", the Sales Expert hands it to the work agent responsible for that record and shows that agent's card in the conversation.

## Let the Sales Expert change records

The Sales Expert never changes anything on its own. Every change appears as **Suggested changes** on a card in the conversation:

1. Each step shows the old value struck through, with the new value beside it.
2. You can untick a step or change its value, then carry out or ignore the card.

A card expires after a day. If a step's record changes in the meantime, that step is not carried out. An email can be one of the steps: the card shows the whole email, it is sent from your mailbox only when you carry out the plan, and the recipient must be an address recorded in the CRM.

The Sales Expert never deletes records, exports data, decides an approval outside a plan the approver confirms, or changes a lead's original message.

## Choose the conversation models

An administrator opens the Sales Expert in **AI › Agents** and sets:

- **Available models**: the models people can use in conversations, at least one. Without an available model, no one can start a conversation.
- **Default model**: the model new conversations start on.

## Switch the Sales Expert off

An administrator can switch the Sales Expert off with the switch on its card in **AI › Agents**. The header button, the ask box on the Overview, **Ask AI** in search, **Discuss** on suggestion cards and the analysis in reports then disappear. The background agents are not affected.
