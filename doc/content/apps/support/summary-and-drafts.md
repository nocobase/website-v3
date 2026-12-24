---
title: "Summaries and reply drafts"
description: NocoSupport's ticket summary says in two sentences what the customer wants, who the ticket is waiting on and the next step; a reply draft is written from the knowledge base, internal notes and the investigation's findings, for a support agent to use, edit or reject.
---

## Ticket summary

The ticket summary shows at the bottom of the timeline, above the reply box. In two sentences it says what the customer wants and who the ticket is waiting on, with a last sentence that starts with "Next:" and names the one thing to do next, such as replying to the customer, asking the customer for information, following up a linked task or starting an approval.

- When the timeline changes, the summary is regenerated: at once if someone has the ticket open, otherwise the next time someone opens it.
- Click **Regenerate summary** to refresh it by hand.
- The summary may draw on internal notes, so only your team sees it; customers cannot.

The summary is written in the [Agent working language](agents.md#basics), and can be translated into your language.

![The ticket summary at the bottom of the timeline, saying what the customer wants and the next step](https://static-docs.nocobase.com/v3/apps/support/ticket-page.webp)

## Draft a reply

Click **Draft a reply** next to the reply box, and the Agent writes a draft reply for the ticket:

1. It first works out from the ticket what to search for, then searches the knowledge base and external documents as you.
2. It writes the draft from the articles it found, the internal notes on the ticket, the [investigation's](investigation.md) findings, and replies from resolved similar tickets.
3. The draft is written in the customer's language, with the articles it used listed under **Sources:**.

On the draft card, you can:

- **Use and send**: send it to the customer as it is.
- **Edit**: put it in the reply box to change it before sending.
- **Reject**: do not use this draft.

A few cases come with a special note:

- When the knowledge base does not back the answer, the draft says "The knowledge base does not back this, so check it before sending.", and the question is also recorded as a [knowledge gap](knowledge-gaps.md).
- When the customer sends a new message after the draft was written, the draft is marked out of date.
- Internal articles can serve as reference, but the draft never writes their text to the customer, and never mentions colleagues, internal tasks or the numbers of other tickets.

When the reply cites a help center article, the article's link is added at the end of the reply; see [Help center](knowledge.md#help-center).

A reply is drafted only when someone clicks; the Agent does not draft on its own. To have the Agent prepare a reply as soon as a customer writes, see [Auto-reply](auto-reply.md).

## Rules for writing to customers

Reply drafts and automatic replies follow the same rules, written in the skill `customer-voice`: how to write a reply, what may be said, and what stays inside the team, such as internal notes, internal articles, colleagues' names, tasks and approvals. To adjust the tone of replies, change this skill in **System settings › AI › Skills**.

## Acceptance

On the [Agent page](agents.md#runs-and-acceptance), the card for reply drafts shows how many were used, used with changes, and rejected. When many are changed or rejected, first check whether the knowledge base is missing content, then consider adjusting the skill.
