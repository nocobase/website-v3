---
title: "API access"
description: Let a customer's own system create tickets through NocoSupport's API, send messages as the customer, read your support team's replies and attachments, and receive changes through webhooks. Each access belongs to one company.
---

Some customers want to submit tickets from their own systems, for example by adding a "contact vendor support" entry to their ERP or internal portal. **API access** gives these customers a set of endpoints: create tickets, send messages as one of the customer's contacts, and read replies and attachments.

## Create an access

In the **Ticket channels** group of **System settings › Connections**, open **API access**, click to add one, fill in the name of the other system, and choose the company it belongs to. After you save, the key is shown **only this once**; give it to the other system's developers to store safely. After that, the list shows only the first few characters of the key and when it was last used.

Each access belongs to one company and can reach only the tickets that company created through the API. It cannot reach tickets from the portal, email or entered by staff, or any staff feature. When the company is set to inactive, its accesses stop working.

![The API access page, listing the accesses of two customer systems and the priority each impact maps to](https://static-docs.nocobase.com/v3/apps/support/api-access.webp)

## Endpoints

Send the key in the `x-api-key` request header. Each write request also carries an `Idempotency-Key`; a repeated request with the same key within 24 hours returns the result of the first one, so no duplicate ticket is created.

| Endpoint | Purpose |
| --- | --- |
| `POST /api/integration/tickets` | Create a ticket for a contact, optionally with the other system's number `externalId` and the impact `impact` |
| `GET /api/integration/tickets` | List tickets, optionally filtered by update time or `externalId` |
| `GET /api/integration/tickets/:id` | Read a ticket |
| `GET /api/integration/tickets/:id/messages` | Read the messages |
| `POST /api/integration/tickets/:id/messages` | Send a message as the ticket's contact |
| `POST /api/integration/files` | Upload an attachment, to refer to when creating a ticket or sending a message |
| `GET /api/integration/files/:id` | Download an attachment of a ticket or message |

The endpoints return only what the customer can see: the ticket's status (in progress, waiting for you, resolved, closed), the customer's messages and your team's replies. Internal notes, owners, SLA and tasks are never returned. A message sent through the API works like one the customer sends in the portal: it brings a ticket waiting on the customer back to work, and reopens a resolved ticket within the reopening period.

The full field reference is in the application's API document: `<application address>/api/swagger/docs`.

## Rate limits

By default, each access may make at most 300 reads, 60 writes and 30 uploads a minute. Beyond that, it gets a 429 with `Retry-After`, and the other system just waits and tries again. The **Last refused** column on the API access page shows requests that were rate-limited. The limits can be adjusted with server environment variables.

## Webhooks

The other system can subscribe to changes instead of polling. Set up a webhook in the access's actions menu: the receiving address, the events to send, and a switch. The signing secret is shown the first time you save, only once.

| Event | When it is sent |
| --- | --- |
| `ticket.created` | The company created a ticket through the API |
| `ticket.statusChanged` | The status the customer sees changed |
| `message.created` | The customer sent a message, or your team replied |
| `ping` | You click test in the settings |

A notification carries only the ticket and message numbers, not their content; the other system reads them through the endpoints when it receives it. Each notification is signed with the signing secret, and the other system must check the signature and timestamp. A notification that fails to send is retried eight times over 1 minute to 12 hours, after which you can resend it by hand in the settings. The receiving address must be a public `https` address.
