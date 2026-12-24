---
title: "Services and SLA"
description: In NocoSupport's service catalog, set the working hours and the first response, next response and resolution targets for each priority, and see how a ticket's due times are calculated and reminded.
---

NocoSupport's deadlines follow the services customers buy. The service catalog records each service's working hours and targets, and which service a company bought and the dates it is valid are recorded on the [company](customers.md#services-a-company-buys). Each ticket's due times come from these.

## Service catalog

Manage services in **System settings › Service catalog**. Each service has:

| Setting | Description |
| --- | --- |
| **Name**, **Description** | The service's name and description. Customers see their own services on the portal's home page |
| **Enabled** | A disabled service can no longer be given to a company |
| **Default** | When a customer has no active service, the ticket follows the default service. There must be exactly one default service |
| **Working hours** | **24×7**, or custom working days, start and end times and a time zone. Targets count only working hours |
| **Targets** | Each priority has three: **First response**, **Next response** and **Resolution**, in minutes, hours or days. Leave one empty to not track it |
| **At risk** | When the time left falls below this value, the ticket is marked at risk |

A new installation has no services, and the first one you create becomes the default. Create them to match the services you sell, for example:

| Service | Working hours | Targets for urgent tickets (first response / next response / resolution) |
| --- | --- | --- |
| **Standard support** (default) | Monday to Friday, 9:00–18:00 | 1 hour / 2 hours / 1 working day |
| **Premium support** | 24×7 | 30 minutes / 1 hour / 4 hours |

Changing the targets affects only tickets created afterwards; changing At risk applies at once to tickets that are not done.

![The service catalog, listing three services with their working hours and the number of companies using each](https://static-docs.nocobase.com/v3/apps/support/services.webp)

## The three targets

- **First response**: from when the ticket is created to your team's first reply to the customer.
- **Next response**: from each customer reply to your team's next reply.
- **Resolution**: from when the ticket is created to when it is resolved or closed.

The two response targets keep counting while the ticket is paused (waiting on the customer, or postponed), and stop when the ticket ends. The resolution target counts only while the ticket is not done, and freezes while it is paused or ended. Resolution time in the reports also leaves out the time spent waiting on the customer.

## Where the SLA shows

- **Ticket list**: each row shows how much time is left on the target due soonest, or how long it is overdue, in the largest unit of time only. **Breached** and **At risk** under **All tickets › SLA risk** in the sidebar list the tickets at risk.
- **Ticket page**: the SLA in the right pane shows each target's status, **On track**, **At risk**, **Breached** or **Not tracked**, and whether it was met or missed.
- **Customer lists**: the number of open tickets for a company or contact is colored by the most serious one.
- **Insights**: the reports include the SLA met rate and the tickets past their SLA; see [Insights](insights.md).

## Reminders

When a ticket is at risk or overdue, the system notifies its owner (**SLA due soon**, **SLA overdue**). Overdue tickets can also be pushed to your team's chat group; see [Ticket push](ticket-push.md).

Tickets that wait on the customer too long have their own reminder: when a ticket stays in Waiting on customer longer than the set number of days, its owner is reminded, and a few days later it is closed automatically; see [Ticket rules](ticket-rules.md).
