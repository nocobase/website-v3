---
title: "Triage and similar tickets"
description: NocoSupport's ticket triage adds tags and sets the priority for new tickets; finding the same problem groups tickets that report the same problem, for people to confirm or correct.
---

When a new ticket comes in, the Agent does three things in turn: **Ticket triage**, **Find the same problem** and [ticket investigation](investigation.md). The first two give a ticket its tags, priority and similar tickets as soon as it arrives, so support agents do not have to sort it out from scratch when they open it.

## Ticket triage

Ticket triage reads the ticket's title and content, picks suitable tags from those that already exist in **System settings › Tags**, and sets the priority. The priority brings the matching SLA targets with it.

- Triage results take effect directly. The timeline gets a line starting with "Ticket triage" that gives the reason.
- Triage does not overwrite tags and priorities a support agent changed by hand, and a value someone changed is not proposed again on that ticket.
- On a ticket where the customer chose an impact, triage only raises the priority, never lowers it.
- When the customer writes again, triage looks again at the parts no one has confirmed yet, taking the new content into account.

Triage uses only existing tags and never creates new ones. For better triage, set up clear tags, and describe your products and editions in the background on the [Agent page](agents.md#basics).

## Find the same problem

After triage, the Agent looks through the tickets of the last 30 days for others that report the same problem:

- **Certain matches** are grouped directly. Each ticket in a group appears under **Similar tickets** in the right pane of the others, marked as **The tickets that report it**.
- **Uncertain matches** are listed as **Possibly related**, for someone to confirm.

Each group has a description of the symptoms its tickets share; when the tickets in the group change, the description is rewritten automatically.

In a ticket's similar tickets, support agents can:

- mark a ticket **Not the same problem**, or take this ticket out of the group;
- for possibly related tickets, confirm **Same problem** or **Not the same problem**;
- click **Look again** to search again.

Decisions people make are remembered: a ticket marked not the same problem is not put into that group again.

Groups are visible to everyone who can see their tickets; each person sees only the tickets they may view. The top issues in [Insights](insights.md#top-issues) are counted by these groups too.

![Similar tickets in a ticket's right pane, listing a possibly related ticket and the reason](https://static-docs.nocobase.com/v3/apps/support/similar.webp)

## Acceptance

On the Agent page, the cards for ticket triage and finding the same problem show their acceptance: how many changes triage made and how many were changed; how many times tickets were grouped and how many were marked not the same problem. When the numbers are low, check your tags and the background, or see how it does on real cases in [Evaluations](evaluations.md).
