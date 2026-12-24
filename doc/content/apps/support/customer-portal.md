---
title: "Customer portal"
description: "NocoSupport's customer portal: customers submit, follow and resolve tickets online, and how you give contacts sign-in, reset their passwords and turn off access."
---

The **Customer portal** is a website for your customers: their contacts sign in to submit tickets, see progress, reply to your team, and confirm when a problem is resolved. It is the same application your team uses, at `<application address>/portal`, for example `https://support.example.com/main/portal`.

## What customers can do

- **Submit a ticket**: fill in the **Subject** and **How can we help?**, choose an **Impact** (only me, some of my colleagues, our business has stopped, or not sure), and attach files if needed. The impact decides the ticket's initial priority; see [Priority](tickets.md#priority).
- **See their tickets**: **Mine** lists the tickets they submitted; when their company has **Share tickets** turned on, there is also **My company's**. They can filter by status and by who submitted, and sort by latest activity or latest submitted.
- **Follow up**: tickets with a new reply are marked **New reply**, and the home page says how many tickets are waiting for the customer's reply. When a customer replies on a ticket, the message appears on the ticket's timeline.
- **Confirm it is resolved**: when the problem is solved, they click **Mark as resolved**. After a ticket is resolved, a reply within the reopening period reopens it; a closed ticket cannot be replied to.
- **Account and password**: change their own password.

The home page also shows the company's **Support services** and the dates they are valid.

Customers see simpler statuses than your team does: **In progress**, **Waiting for you**, **Resolved** and **Closed**; see [Statuses](tickets.md#statuses). Internal notes, owners and SLA are not shown to customers.

![The customer portal, where a customer sees their tickets, the services they bought and ticket counts](https://static-docs.nocobase.com/v3/apps/support/portal.webp)

## Give contacts sign-in

The portal has no self-registration. Your team opens accounts for contacts:

1. Turn on **Portal sign-in** for the contact. The contact needs an email address and must be employed, and their company must be active.
2. The contact's email address is their sign-in name. The system generates an **Initial password** that is shown only this once; tell it to the customer in a secure way.
3. After signing in, the customer can change the password in **Account and password**.

When customers forget their password, they can recover it from the sign-in page (this needs a mail service), or your team can **Reset password** on the contact. When a customer no longer needs access, turn off **Portal sign-in**. Portal accounts cannot be deleted; you can only turn off access.

A team member's account that opens `/portal` sees "This page is for customers", and a customer's account cannot open your team's pages either.

## Turning it on and off

On the **Customer portal** card in **System settings › Connections**, **Turn on the support portal** controls the whole portal, and is on by default. You can also set the mapping for [Priority by impact](tickets.md#priority) under **Manage** on the card.

## Help center

The **Help center**, which needs no sign-in, is at `<application address>/help`. Customers can search and read the help articles you publish; see [Help center](knowledge.md#help-center). Customers who do not want an account can also submit questions through the [web form](web-form.md).
