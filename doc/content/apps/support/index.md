---
title: "What is NocoSupport?"
description: NocoSupport is an open-source customer support ticket system built on NocoBase 3, for companies whose customers are businesses. Tickets come from email, the customer portal, the web form, the API and the chat apps your customers already use. The Agent triages, investigates and drafts replies, and your team decides what is sent.
---

<figure class="crm-banner support-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/support/nocosupport-logo.svg" alt="NocoSupport" width="167" height="22">
<p><span>The support ticketing system</span><span><b>built for humans and agents</b></span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/support/nocosupport-banner.svg" alt="" width="640" height="340">
</figure>

NocoSupport is an **open-source customer support ticket system** built on NocoBase 3, for companies whose customers are businesses. Tickets come from email, the customer portal, the web form, your customers' own systems, and the chat apps your customers already use. Each ticket's deadlines follow the service the customer bought, and a reply goes back through the channel the ticket came from.

## How the Agent and people share the work

| The Agent | Your team |
| --- | --- |
| Adds tags and sets the priority when a new ticket comes in, and finds tickets from the last 30 days that report the same problem | Changes them when needed, or marks a ticket as not the same problem |
| Looks at the same company's recent tickets, similar tickets, the knowledge base, linked tasks and the GitHub repositories you allow, and writes an investigation note that cites its sources | Reads the findings and decides what to do |
| Writes two sentences on what the customer wants, who the ticket is waiting on, and what to do next | Takes the next step |
| Drafts a reply from the knowledge base, internal notes and the investigation's findings, and says what it used | Sends it as it is, edits it and sends it, or rejects it |
| Answers questions the knowledge base can already answer, and hands the rest to your team | Runs it on trial first, and turns on sending directly once it meets the bar |
| Translates customer messages into your language, and your replies into the customer's | Checks the translation before sending |
| Sums up each week what customers are asking about, and records the questions it could not answer | Fills in the knowledge base |

The Agent reads only what you allow it to read. Nothing written for a customer is sent until a person clicks send, except automatic replies once they are turned on after meeting the bar.

## What NocoSupport covers

- **Tickets**: [tickets and statuses](tickets.md), [working on a ticket](ticket-page.md), [SLA](services-and-sla.md) that follows each service, and auto-assignment.
- **Customers**: [companies and contacts](customers.md), the services they bought, and the [customer portal](customer-portal.md) where customers submit and follow their tickets.
- **Collaboration**: [tasks](tasks-and-approvals.md), [approvals](approvals.md), [following issues on GitHub, Linear, Jira and NocoBase Studio](tasks-and-approvals.md#follow-external-issues), and the [Inbox](inbox.md).
- **Knowledge**: the [knowledge base](knowledge.md), [knowledge gaps](knowledge-gaps.md) and [insights](insights.md).
- **AI and the Agent**: the [Agent page](agents.md), with [triage and similar tickets](triage-and-grouping.md), [ticket investigation](investigation.md), [summaries and reply drafts](summary-and-drafts.md), [auto-reply](auto-reply.md), the [ticket assistant](ticket-assistant.md), [translation](translation.md) and [evaluations](evaluations.md).
- **Channels**: [email](mail.md), the [web form](web-form.md), [Slack, Discord, Teams, Lark / Feishu, WhatsApp and WeChat customer service](chat-platforms.md), [API access](api.md), and [ticket push](ticket-push.md), which posts new and overdue tickets to your team's chat groups. For an overview, see [Channels and group binding](channels.md).
- **Administration**: [roles and permissions](roles-and-permissions.md), [business configuration](settings.md), [ticket rules](ticket-rules.md) and [demo data](demo-data.md).

On any page, press ⌘K (Ctrl+K on Windows) to search tickets, tasks, approvals, companies and contacts by number, title or name.

NocoSupport runs on your own server, uses the AI models you choose, and its interface supports 12 languages. It is a NocoBase application, so you can change it in [Studio](../../studio/index.md) or with a coding agent, as you would any other NocoBase application. See [Development overview](development.md).

## Try it online

The [online demo](https://solutions.nocobase.com/support/) runs NocoSupport with demo data. It signs you in when it opens; the data is read-only and is reset every day.

To deploy your own NocoSupport, see [Get started](get-started.md).
