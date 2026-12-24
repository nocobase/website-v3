---
title: "Ticket assistant"
description: "Ask the ticket assistant questions on a NocoSupport ticket: it searches the knowledge base, the company's other tickets and GitHub, writes internal notes and adds tags as you, and drafts tasks or issues."
---

The **Ticket assistant** is your conversation with the Agent on a ticket. Click **Ticket assistant** next to the reply box and type a question, for example:

- Has this company had a similar problem before?
- Turn what we have found so far into a note.
- Help me draft a GitHub issue that describes this bug.

![The ticket assistant open on a ticket, with suggested questions](https://static-docs.nocobase.com/v3/apps/support/ticket-assistant.webp)

## What it can do

| Capability | Description |
| --- | --- |
| View this ticket | Reads the ticket's content, timeline and summary |
| Look at this company's tickets | Finds the same company's earlier tickets |
| Search the knowledge base | Searches and reads knowledge base articles |
| Read GitHub | In the [repositories the agent may read](investigation.md#github): searches and reads issues, looks at the releases since a version, and searches and reads code |
| Write internal notes, add tags | Writes an internal note as you, or adds tags to the ticket |
| Draft tasks or issues | Drafts a task, or an issue on a connected platform |

Under each answer it lists what it did this time, for example "Looked at this company's tickets" or "Wrote an internal note". Changes made by the ticket assistant are marked "(by the ticket assistant)" on the timeline.

The ticket assistant never replies to the customer, and never changes the ticket's status or owner.

## Draft a task or issue

A task or issue the ticket assistant drafts is not created automatically: the answer has an **Open New task** button (or the new issue button for the platform). Clicking it fills the draft into the create dialog, where you check and edit it before clicking create. The draft never says who the customer is; only the title and description you confirm are sent; see [What is sent out](tasks-and-approvals.md#what-is-sent-out).

Only people who can work on the ticket and can create tasks can use this.

## Conversations

Each person can have several conversations on each ticket: click **New conversation** to start a new one, and see earlier ones in **All conversations**. Only you can see your conversations. While the assistant is answering, you can click **Stop**.

Type `/` in the question box to choose a skill, for example `/ticket-investigation` to investigate again, `/ticket-brief` to sum up where things stand, or `/reply-draft` to draft a reply.

The ticket assistant has its own switch on the [Agent page](agents.md#capabilities); when it is off, the entry no longer shows on tickets.
