---
title: "FAQ"
description: Answers to common questions about NocoSupport's AI, channels, customer accounts, data and setup.
---

## Does the Agent reply to customers on its own?

Not by default. Triage, finding the same problem, investigation and summaries only prepare the ticket for your team, and a reply draft is sent only when someone clicks send. The Agent replies to customers directly only when [auto-reply](auto-reply.md) is set to **Send directly**, and that first requires meeting the bar on trial. Even then it answers only questions backed by public material, pleasantries and a single request for information, and hands the rest to a support agent.

## Which AI models can I use?

Any model an administrator adds in **System settings › AI › Models**, such as DeepSeek, OpenAI, Claude, Gemini or Qwen, and you can also use a model you host yourself. Choose the model the Agent uses on the [Agent page](agents.md#basics).

## What works without an AI model?

Everything except the AI: tickets, channels, SLA, auto-assignment, tasks, approvals, the knowledge base, the help center and reports all work as usual. The Agent is on by default, but it does nothing until a working model is chosen, and no AI content appears on tickets until then.

## Why was a new ticket not triaged?

First, in **Agent** in the sidebar, check that **Turn on the agent** is on and a model is chosen, whether the top of the page says **The chosen model is not available** (the model's service was disabled or removed), and the switch for **Ticket triage**. Then open ticket triage's runs to see whether a run failed and why, for example the model service refused the key or the quota ran out.

## Why didn't messages in a group become tickets?

A new group or customer must first be bound to a company. In **Support › Channels › <platform>** in the sidebar, find the group marked **Not bound** and click **Bind**; see [Bind groups and chats](channels.md#bind-groups-and-chats). In Slack, Discord and Teams, customers also have to @mention the bot to start a ticket.

## Why didn't a customer's email become a ticket?

When the system cannot tell the sender, the contact is no longer employed, the company is inactive, or the original ticket is past its reopening period, the email stays in **Support › Channels › Mail** in the sidebar, for a support agent to turn into a ticket or ignore. See [Waiting mail](mail.md#waiting-mail).

## Can customers register for the portal themselves?

No. Your team opens portal accounts on contacts; the system generates an initial password, which you tell the customer. Customers who do not want an account can submit questions through the [web form](web-form.md). See [Customer portal](customer-portal.md).

## How are a ticket's due times calculated?

From the service the ticket uses: the first response, next response and resolution targets for its priority, counted within the service's working hours. When the company has no active service, the default service is used. See [Services and SLA](services-and-sla.md).

## Why can't I delete a ticket?

Only tickets entered by staff that have no approvals can be deleted, and by default only supervisors can delete them. Tickets from customers are a record of what was said; when they are no longer needed, set them to **Closed**.

## Why don't help center links in replies open?

The links use the [public address](deploy-from-source.md#configure-before-going-live) `app.publicOrigin`. A system for real use must set it to an address customers can reach.

## Why did saved model keys or channel connections suddenly stop working?

`config.yml` was lost or regenerated, which changed `secrets.keys`, the encryption keys in it. Restore `config.yml` from a backup, or enter the model keys, mailbox passwords and platform credentials again.

## How do I make Simplified Chinese the default language?

Before the first start, run:

```bash
pnpm nocobase config set i18n.defaultLocale=zh-CN
```

The system's default language decides the interface language new members see first, and the language the demo data is written in. Each person can also switch their own interface language in the account menu at the top right. What the Agent writes for your team uses the **Agent working language** on the Agent page.

## The page does not open after starting. What should I do?

Open the address on the line of the `pnpm dev` output that starts with `Local:`, including the path, such as `/main/`. When port 13000 is taken, another port is used. Only one `pnpm dev` can run in a folder, so stop the other one first.

## How do I clear the data and start over?

Stop NocoSupport and delete the `storage/` folder, which holds the SQLite database `storage/database.sqlite` and the uploaded files; keep `config.yml`. The next start creates an empty database and writes the initial data again. This deletes all local data. When you use PostgreSQL or MySQL, also empty that database.

## How do I tell the Agent about our products and policies?

Write your company, products and editions, and service policies into the [background](agents.md#basics) on the Agent page, write the answers you can make public into the help center, and add your product documentation as [external documents](knowledge.md#external-documents). How the Agent works is written in [skills](agents.md#skills), which you can change in **System settings › AI › Skills**.

## Can I change NocoSupport itself?

Yes. NocoSupport is an open-source NocoBase application, and you can add fields, pages, channels and rules in [Studio](../../studio/index.md) or with the help of a coding agent. See [Development overview](development.md) and [Customization](customization.md).
