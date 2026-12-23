---
title: Mail
description: Connect your mailbox to NocoCRM, see the mail you exchange with each customer on their records, and send mail, including mail the AI drafts.
---

Each person connects their own mailbox. Once it is connected, NocoCRM shows the mail you exchange with a customer on their lead, contact, company or opportunity, and the agents read this mail when they follow up.

## Connect your mailbox

The common mail services are built in and connect by IMAP/SMTP: Gmail, Yahoo, iCloud, Zoho, Fastmail, Tencent Exmail, Alibaba Mail and QQ Mail. To connect another mail service, or to sign in with a Google or Microsoft account, an administrator selects **Add Provider** on the **Providers** tab of **System settings › Mailboxes**. Signing in with a Google or Microsoft account also needs an OAuth client registered with Google or Microsoft first, whose redirect URL is the application's address followed by `/mail/oauth/callback`, such as `https://crm.example.com/main/mail/oauth/callback`.

To connect:

1. Open **Communication › Mailboxes** and select **Mail settings** on the left.
2. Select **Connect account**, choose the date to import messages from, then choose the **Account type**.
3. Sign in with your Google or Microsoft account; for IMAP/SMTP, enter your email address and password. Many mail providers need an app password here.
4. After connecting, choose the folders to sync.

Your credentials are kept only on the server. Mailboxes sync every minute.

## The mailbox page

**Communication › Mailboxes** is a complete mailbox, with folders, search, drafts, signatures, templates and labels. The number beside it in the menu is your unread mail.

![The mailbox page showing the inbox of a connected account](/assets/apps/crm/mail.webp)

## Mail on a record

The **Mail** tab of a lead, contact, company or opportunity lists the mail you exchanged with its people:

- a lead or contact: mail with its email address;
- a company: mail with its contacts, and mail with addresses at its website's domain (except the domains of public mail services);
- an opportunity: mail with its contacts; when the opportunity has no contacts, mail with its company's contacts.

![An opportunity's Mail tab showing the mail exchanged with its contacts](/assets/apps/crm/deal-mail.webp)

After your own mail, the tab also lists the record's mail held in colleagues' mailboxes, as summaries only: only the mailbox's owner can open them. Exchanges also appear on the record's timeline, and each exchange of mail counts as contact with the customer.

Open a message to read the whole conversation and reply; the conversation is then marked as read. You can also mark it unread, star it or delete it. **Write email** starts a new message to the record's people. Mail you send from a record is logged on it as a completed email task.

## Send mail the AI drafts

When [Lead follow-up](lead-follow-up.md) or [Opportunity follow-up](opportunity-follow-up.md) suggests sending an email, its card shows a draft with **From**, **To**, **Cc**, **Subject** and **Message**. Edit it on the card or in the mail editor, then send it from your mailbox. If you have not connected a mailbox yet, copy the draft instead.

The [Sales Expert](assistant.md) can also put an email in a plan that needs your confirmation. No email is ever sent until a person sends it.

## Which mail the agents read

Follow-ups read the mail of the record's owner, and of colleagues whose exchanges with the customer are linked to the record: the ten most recent messages with the record's people in the last 180 days, without drafts or quoted text. A customer's reply reaches the record within a minute or two and starts a follow-up.
