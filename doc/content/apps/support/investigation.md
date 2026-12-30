---
title: "Ticket investigation"
description: "NocoSupport's ticket investigation looks things up before a support agent opens the ticket, and writes an internal note that cites its sources: the conclusion, what was done, related information and next steps. For a bug, it also searches the GitHub repositories you allow."
---

When a new ticket comes in and triage and finding the same problem are done, the Agent **investigates the ticket**: it looks through the relevant material and writes an internal note. By the time a support agent opens the ticket, the investigation is often already done.

## What it looks at

| Material | Description |
| --- | --- |
| This ticket | The title, the content and the customer's later messages |
| The same company's tickets | The company's other tickets from the last 7 days |
| Similar tickets | Tickets grouped together by [Find the same problem](triage-and-grouping.md#find-the-same-problem), and the tasks linked to them |
| Knowledge base | Knowledge base articles and external documents |
| Linked tasks and external issues | The tasks linked to this ticket, and the GitHub, Linear, Jira and NocoBase Studio items they follow |
| GitHub | When it judges the problem to be a bug: issues and pull requests, releases and code in the repositories it may read |

For any material it did not look at, the note says why, for example that GitHub is not connected.

## The investigation note

The result is an **internal note** on the ticket's timeline, which the customer cannot see. The note has four parts:

- **Conclusion and status**: what the problem is likely to be.
- **What has been done**: which material it looked at.
- **Related information**: the tickets, articles, issues, releases and code it found, each with its source, which you can open to check. Conclusions drawn only from code are marked separately and are not treated as confirmed facts.
- **Suggested next steps**: what the support agent should do next, and what not to do.

The investigation only writes the note: it does not change the ticket or reply to the customer. To investigate again, click the **Investigation** icon next to the summary's title.

![An investigation note written by the Agent on a ticket's timeline, with its conclusion and status and the work done](https://static-docs.nocobase.com/v3/apps/support/tickets.webp)

## GitHub

For the investigation to read GitHub, set up two things:

1. Connect GitHub in **System settings › Connections**; see [Follow external issues](tasks-and-approvals.md#connect-a-platform).
2. Under **Agent reading** on the GitHub connection, set the **Repositories the agent may read**, up to 10. The token needs read-only access to Issues and Pull requests; to read code and releases, it also needs read-only access to Contents.

The Agent reads only these repositories and sends only the search terms the model picks from the ticket. It never sends ticket content to GitHub, and never writes anything on GitHub. The [ticket assistant](ticket-assistant.md) reads GitHub through the same connection.

## Switch and cost

Ticket investigation has its own switch on the [Agent page](agents.md#capabilities). It calls the model once for each new ticket, and reads the knowledge base and GitHub several times while it looks things up, which makes it one of the Agent's heavier users. Usage is recorded in **System settings › AI › Usage**.
