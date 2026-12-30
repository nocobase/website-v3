---
title: "Email"
description: "Connect your support mailbox to NocoSupport, with Gmail, Microsoft 365 or IMAP/SMTP: customer emails become tickets, replies go back to the original ticket, and emails the system cannot place are turned into tickets or ignored by hand."
---

Once your support mailbox (for example `support@example.com`) is connected to NocoSupport, emails from customers become tickets, customers' replies go back to the original ticket, and the replies support agents write on tickets are sent from this mailbox.

## Connect a support mailbox

In the **Ticket channels** group of **System settings › Connections**, open **Email** and add your support mailbox:

- **Gmail** or **Microsoft 365**: authorize it as the page guides you.
- **IMAP/SMTP**: fill in the IMAP and SMTP servers and ports, whether to use TLS throughout, and the username and password. For **Sent copies**, choose whether the mail server or NocoSupport keeps them: customer replies are matched to tickets through the sent emails, so if the server does not keep emails sent through SMTP, choose NocoSupport.

The system checks for new mail every 15 seconds. Each support mailbox can also set:

| Setting | Description |
| --- | --- |
| **Sender display name** | The sender name customers see on the emails they receive |
| Defaults for new tickets | The default service, priority and tags for new tickets |
| **Ignored senders** | Emails from these addresses or domains do not create tickets |
| **Send an acknowledgement for new tickets** | Sends an automatic acknowledgement once a new ticket is created; see [Acknowledgements](settings.md#acknowledgements) |

**Mail activity** lists the emails this mailbox received and sent, and how each one was handled.

## How emails become tickets

- **New email**: when the sender is a contact of an active company, the email becomes a new ticket for that contact.
- **Reply**: when it replies to an email of a ticket, or its subject contains a ticket number, it goes onto that ticket's timeline. A resolved ticket that gets a reply within the reopening period reopens.
- **Cc**: the email's Cc recipients are recorded and kept when you reply.

Emails from automatic senders such as noreply and mailer-daemon, or whose subject marks an automatic reply or a bounce, are filtered out automatically and do not create tickets.

## Waiting mail

Emails the system is not sure how to handle go to **Support › Channels › Mail** in the sidebar, for a support agent to decide. Common reasons:

- The sender is unknown: the address does not belong to any contact.
- The contact is no longer employed, or the company is inactive.
- The email it replies to is not in the system, for example the customer replied to an email sent from someone's personal mailbox, or the ticket number in the subject does not exist.
- The ticket number in the subject and the email's reply chain point to different tickets.
- The original ticket is past its reopening period.

Select an email to:

- **Create ticket**: **Add to ticket** (an existing ticket) or **Create a new ticket**. Choose the company and contact; when the sender is not an existing contact, you can create a **New contact**, or add this address to an existing contact.
- **Ignore mail**: choose what to **Ignore**: only this email, all emails from this address, or all emails from this domain. Ignored emails move to "Ignored", and you can process them again at any time.

Emails that hit an error while being handled are retried automatically each time new mail is checked, and you can also click **Retry**.

![Waiting mail, each email saying why it did not become a ticket](https://static-docs.nocobase.com/v3/apps/support/pending-mail.webp)

## Replies

When a support agent replies on a ticket, the email is sent from this support mailbox into the original email thread, and the customer simply replies to it. A reply that fails to send is marked on the ticket and can be retried, and the person who replied is notified (**Reply not delivered**).

Once a support mailbox is disabled, its tickets can no longer be replied to by email, and the reply box says so.
