---
title: "Companies and contacts"
description: Manage customer companies, contacts and the services each company buys in NocoSupport, and how contacts are matched to people in chat channels.
---

NocoSupport is for companies whose customers are businesses: every ticket belongs to a company and one of its contacts, and the ticket's targets follow the services that company bought. Open **Customers** in the sidebar; the tabs at the top of the page switch between **Companies** and **Contacts**.

## Companies

A company records the customer's basic information: full name, short name, type (direct, partner, distributor or other), industry, country or region, city and address, website, LinkedIn, annual revenue, number of employees, a description, the owner and a logo.

- **Status**: **Active** or **Inactive**. Emails from an inactive company do not become tickets directly; they are left for a support agent to handle, and its contacts cannot sign in to the portal.
- **Share tickets**: when on, the company's contacts see the tickets their colleagues submitted in the [customer portal](customer-portal.md), as well as their own.

Each row of the company list shows the company's open tickets, colored by the most serious one: red if any are breached, amber if any are at risk. Hover to see how many are breached, at risk and urgent. The list also shows the company's current service, with a note when the service is about to expire or has expired.

A company's detail page has the tabs **Contacts**, **Services**, **Tickets**, **Tasks** and **Attachments**.

![A company page with the company's ticket list and its details](https://static-docs.nocobase.com/v3/apps/support/company.webp)

## Contacts

Contacts are the people at a company who ask you for help: name, company, phone, email, job title, owner, and whether they are still employed. Each company can make one contact its **Primary contact**, shown with a star next to the name.

In the contact list and in a company's contacts, click a phone number or email address to copy it.

**Channels** in a contact's details lists the contact's identities on each chat platform. When someone speaks in a group for the first time, the system looks for a contact with that name at the company, and creates a new contact if none is found. If a match is wrong, you can **Let go** of it, then **Match** it to the right contact.

To let a contact sign in to the [customer portal](customer-portal.md), turn on **Portal sign-in** for the contact.

## Services a company buys

On the **Services** tab of a company's details, record the services the company bought: choose a service from the [service catalog](services-and-sla.md), and fill in the **Start date** and **End date**.

A service's status changes with the dates: **Not started**, **Active**, **Expiring soon** (expires within 30 days) and **Expired**. Two services cannot overlap in the same period.

A new ticket uses the company's active service for its SLA; when there is no active service, it uses the default service. A support agent can also choose another service for a single ticket.

By default, support agents can view a company's services, and supervisors can add, change and delete them.

## Deleting

Supervisors can delete companies and contacts; support agents can only create and edit them. For a company you no longer work with, you can set it to **Inactive** instead of deleting it, and its tickets and messages are kept.
