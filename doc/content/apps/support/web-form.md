---
title: "Web form"
description: "NocoSupport's web form is a public page that needs no account: visitors fill in their name, email, company and question, a support agent confirms it into a ticket, and the conversation continues by email. You can link to it or embed it in your website."
---

The **Web form** lets people without a portal account submit questions too: a public "contact support" page where visitors fill in **Name**, **Email**, **Company**, **Subject** and **How can we help?**, then submit. The form does not support attachments.

![The public web form, with fields for name, email, company, subject and question](https://static-docs.nocobase.com/v3/apps/support/web-form.webp)

## Open the form

In the **Ticket channels** group of **System settings › Connections**, open **Web form**:

1. In **Form settings**, choose the **Mailbox that answers**. People who fill in the form can get replies only by email, so first [connect a support mailbox](mail.md#connect-a-support-mailbox).
2. Turn on **Open the form**. The form is closed by default.
3. Optionally, turn on the **Acknowledgement**: once a form request becomes a ticket, an acknowledgement is sent to the person from the chosen mailbox, with `{{number}}` replaced by the ticket number.

The **Address of the form** is `<application address>/support-request`; you can link to it from your website or help pages. **Embed in a web page** gives you a piece of HTML to paste into a page of your website, and the form shows in that spot. When embedded, it shows no NocoSupport logo, and its language follows the visitor's browser.

## Handle form requests

What is submitted first becomes a **form request**, which appears in **Support › Channels › Web form** in the sidebar:

- Every request stays in **Waiting** until a support agent confirms it: **Create ticket** (choose or create the company and contact), or **Set aside**. Before that, no email is sent and the Agent does not work on it.
- When the email address belongs to a contact of an active company, the request shows that contact and company. The form does not verify email addresses, so check that the request makes sense for them before you create the ticket.

Processed and set-aside requests are under **Processed** and **Set aside**. If you set one aside by mistake, click **Process again** to move it back to **Waiting**.

The ticket's channel is **Web form**, and the conversation continues by email; the customer simply replies to the email. See [Email](mail.md).

The form is protected against abuse: when submissions come too often, visitors see "Too many requests have come in. Please try again later."
