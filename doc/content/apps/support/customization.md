---
title: "Customization"
description: "What you can adjust in NocoSupport without changing code: services, tags, assignment rules, workflow parameters, acknowledgements, the Agent's background and skills, and roles; and where to start when you need to change code."
---

Many adjustments need no code: you make them in the interface, they are saved in the database, and they are kept as they are when you upgrade. First see whether the following meets your needs.

## Adjust in the interface

| To adjust | Where |
| --- | --- |
| The services you sell, working hours, and targets for each priority | **System settings › Business configuration › Service catalog**; see [Services and SLA](services-and-sla.md) |
| Ticket categories | **Tags**; see [Business configuration](settings.md#tags) |
| Who new tickets go to | **Assignment rules**; see [Business configuration](settings.md#assignment-rules) |
| The reopening period, the reminder and automatic closing for tickets waiting on the customer, and approvers | **System settings › Workflows & automation › Workflow management**; see [Workflows](workflows.md) |
| Which priority each customer impact maps to | **Manage** on the customer portal card on the Connections page; see [Priority](tickets.md#priority) |
| The text of acknowledgements | Each channel's settings; see [Acknowledgements](settings.md#acknowledgements) |
| What the Agent knows about your company, products and policies | **Background** on the Agent page; see [The Agent page](agents.md#basics) |
| How the Agent works and the tone of its replies | **System settings › AI › Skills**; see [Skills](agents.md#skills) |
| Which capabilities are on, and the level of auto-reply | The capabilities on the Agent page; see [Auto-reply](auto-reply.md) |
| Who can do what | **System settings › Roles & permissions**; see [Roles and permissions](roles-and-permissions.md) |
| Which tickets are pushed to your team's groups | **System settings › Business configuration › Ticket push**; see [Ticket push](ticket-push.md) |
| The help center's content | **Knowledge** in the sidebar; see [Knowledge base](knowledge.md) |

After changing a skill, check the effect with [evaluations](evaluations.md).

## Change the code

When you need new fields, pages, channels or Agent capabilities, you need to change the code. We recommend handing it to a coding agent in the NocoSupport folder; just state the business goal clearly, for example:

- "Add an 'Affected version' field to tickets that customers can choose when they submit in the portal, and show it on the ticket page and in the list."
- "Add a channel that connects our own live chat system."
- "Add the number of tickets each support agent handled to the weekly insights."

The agent reads the conventions in `AGENTS.md` and `.agents/rules/`, finds what to change, and adds the migrations, permissions, translated text and tests. For the code structure and common commands, see [Development overview](development.md).

When you make changes, keep in mind:

- **Text**: all interface text is in `client/locales/`, and all 12 languages must be filled in.
- **Permissions**: new business objects and actions must be registered in the role editor, with suitable default permissions for the Agent and Supervisor roles.
- **Agent**: what is written for customers follows the skill `customer-voice`; a new capability needs its own skill, switch and eval set.
- **Data**: if a new business table will have demo data, make sure clearing the demo data covers it too.

## Make future upgrades easier

Put customizations in new files where you can, change upstream's large files as little as possible, and explain the reason where you change something. This means fewer conflicts when you merge new versions of NocoSupport; see [Upgrading](upgrading.md).
