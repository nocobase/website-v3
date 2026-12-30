---
title: "Data model"
description: "NocoSupport's main data tables: customers and services, tickets and timelines, tasks and approvals, channels, the Agent and knowledge, and how they relate."
---

NocoSupport's data tables are all in the application's main database, created by the migrations in `database/main/migrations/`. The main tables are listed below by area. You can browse every field read-only in **System settings › Database**, or see the generated definitions in `database/main/collections/`.

## Customers and services

| Table | Content |
| --- | --- |
| `companies` | Customer companies |
| `contacts` | Contacts, each belonging to a company; a contact with portal access is linked to a sign-in account |
| `services` | The service catalog: working hours, targets for each priority, and the at-risk threshold |
| `companyServices` | The services companies bought, with their start and end dates |

## Tickets

| Table | Content |
| --- | --- |
| `tickets` | Tickets: number, title, company, contact, channel, priority, owner, service, and the stored SLA targets and due times |
| `ticketEntries` | Ticket timelines: customer messages, replies, internal notes and activity |
| `ticketSubstatuses` | The five ticket statuses |
| `tags`, `ticketTags` | Tags, and which tickets have which tags |
| `ticketParticipants` | Ticket participants |
| `ticketNextResponses` | The target and result of each round of next response |
| `assignmentRules` | Assignment rules |

Tickets and timelines are always written through the application's services, and every timeline entry records who wrote it; do not change these tables directly around the services.

## Tasks and approvals

| Table | Content |
| --- | --- |
| `tasks`, `taskEntries` | Tasks, and their comments and activity |
| `ticketTaskLinks` | Links between tasks and tickets |
| `issueLinks` | The external issues tasks follow, and the content last read |
| `approvalFlowDocuments`, `approvalFlowTasks`, `approvalFlowEvents` | Approvals, who has to decide them, and what happened to them. They belong to the approvals plugin |

## Channels

| Table | Content |
| --- | --- |
| `supportMailboxes`, `supportMailThreads`, `supportMailMessages` | Support mailboxes, email threads and each email |
| `supportFormRequests` | Web form requests |
| `supportApiClients`, `supportWebhookDeliveries` | API accesses and webhook delivery records |
| `support<Platform>Connections` | NocoSupport's own settings on each platform connection, such as `supportGithubConnections` |
| `messaging*` | Chat platform groups, chats, messages and replies waiting to be sent |
| `supportImPeople`, `supportImChatContacts` | Which contacts the people in chats are |
| `channelNotificationRules` | Ticket push rules |

## The Agent and knowledge

| Table | Content |
| --- | --- |
| `supportAgentRuns` | Each Agent run: capability, how it was triggered, status, the skill version used and who turned on the setting |
| `supportAgentSuggestions` | What the Agent produced and what people decided, such as used, changed or rejected |
| `supportAgentGroups` | Similar-ticket groups |
| `supportKnowledgeGaps` | Knowledge gaps |
| `supportKnowledgeSources`, `supportKnowledgePages` | External document sources and the pages read |
| `supportInsights` | Weekly insights |
| `supportTranslations`, `supportTextTranslations` | Translations of messages and content |
| `supportEvalRuns`, `supportEvalJobs` | Evaluation records and evaluations started on the page |
| `supportSettings` | NocoSupport's settings, such as the Agent's switches and levels |

Knowledge base articles themselves are stored in the knowledge plugin's tables, and model services and skills in the Agents plugin's tables.

## Demo data

`supportDemoRecords` and `supportDemoState` record which records the demo data created, so that demo mode can clear exactly those when it resets.
