---
title: Talking to the Sales Expert
description: Ask NocoCRM's Sales Expert about your records, have it draft and plan changes, and confirm them before anything runs.
---

The **Sales Expert** is the agent you talk to in NocoCRM. It answers questions about your customers and sales, and proposes changes for you to confirm. It reads the CRM with exactly your permissions.

![A conversation with the Sales Expert about negotiating a discount](/assets/apps/crm/conversation.png)

## Open the Sales Expert

- **Ask box**: the box at the bottom of most pages ("Ask anything…", or "Ask anything about this lead…" on a record) asks about what you are looking at, and suggests questions. It does not appear on phones, or on the mail, inbox, WhatsApp and conversation pages.
- **Header**: the ✨ button at the top right, or ⌘J, opens the Sales Expert's panel.
- **Overview**: the [Overview](overview-and-reports.md#overview) page has its own ask box, with up to three questions drawn from your data, and your recent conversations.
- **Search**: in the global search (⌘K), the last row, **Ask AI**, answers right in the search dialog. **Continue asking** saves that answer as a conversation.

All your conversations are on the **All conversations** page, which you reach from **View all** on the Overview or **Open full page** in the panel. You can archive conversations there.

Administrators can switch the ask box off for everyone with **Ask box at the bottom of pages** on the Sales Expert's page in **AI › Agents**. The ✨ button stays.

Administrators can also switch the Sales Expert off with the switch on its card in **AI › Agents**. It then disappears from the header button, the ask box, **Ask AI** in search, **Discuss** on suggestion cards and the analysis in reports. The background agents are not affected.

## Ask and look things up

The Sales Expert can read records, the mail in your own mailbox, reports, the agents' cards and their skills. For example:

- "What should I do next with the H World opportunity?"
- "Which of my opportunities close this month, and which look stalled?"
- "Summarise the recent emails with Kevin Liang."

Add attachments with the paperclip. The Sales Expert sees the content of images, and only the names of other files. You can choose a different model for a conversation, from the models an administrator allows; see [Models, skills and instructions](agents.md#models-skills-and-instructions).

The Sales Expert answers in the language you ask in. It does not search the web.

When a question asks for a judgement on a lead, opportunity, approval or task, such as "Should we keep pursuing this opportunity?", the Sales Expert hands it to the work agent responsible for that record and shows that agent's card in the conversation.

## Let the Sales Expert change records

The Sales Expert never changes anything on its own. Every change appears as **Suggested changes** on a card in the conversation:

1. Each step shows the old value struck through, with the new value beside it.
2. You can untick a step or change its value, then carry out or ignore the card.

A card expires after a day. If a step's record changes in the meantime, that step is not carried out. An email can be one of the steps: the card shows the whole email, it is sent from your mailbox only when you carry out the plan, and the recipient must be an address recorded in the CRM.

The Sales Expert never deletes records, exports data, decides an approval outside a plan the approver confirms, or changes a lead's original message.
