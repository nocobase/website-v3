---
title: Form capture
description: The Form capture agent turns pasted text into the form of a new lead or opportunity, and completes a new company from the web with nothing but its name.
---

The Form capture agent helps you fill in the form when you create a lead, an opportunity or a company: it organises an email, a chat log or notes you paste into the lead or opportunity form, or, from nothing but a company's name, looks up its public information on the web and fills in the company form. It only fills in the form. You check it and save it; it never saves anything itself.

## When to use it

The Form capture agent has no triggers and never runs on its own. While it is enabled, **New lead**, **New opportunity** and **New company** open on **Organise with AI**; switch to **Fill in a form** to fill it in yourself.

On its page, **Forms** lists these three forms, each with its own switch. With a form turned off, creating opens the form directly, without **Organise with AI**; with all three off, the card shows **Off**. By default only administrators can change the switches. When no model is configured, creating also opens the form directly.

It makes no suggestions, so it has no run history or acceptance rate.

## New lead

Paste an email, a chat log or notes from a trade show or a call into **Text to organise**, and the Form capture agent fills in the form. Nothing is saved until you check it and create it.

It makes one lead for each enquiry. Several people from the same company asking about the same need become one lead: the person leading it is the lead's contact, and the others, with what the text says about them, go into the lead's **Original message**. People from different companies, or unrelated needs from the same company, become separate leads. People from your own company never become leads.

![Organise with AI turning trade show notes about two people into one lead, with the original text beside the form](https://static-docs.nocobase.com/v3/apps/crm/lead-capture.png)

When you check:

- Fields marked **Check** hold values the text did not state outright, such as a company size estimated from a headcount. Empty fields were not in the text.
- **Set for all** sets the owner and source of every lead at once.
- **Possibly already in the CRM** lists records that may be duplicates, marked **(same person)** or **(same company)**. **Merge into it…** adds what you pasted to the existing lead instead of creating a new one; see [Duplicate leads and merging](leads.md#duplicate-leads-and-merging).
- You can change **Your text** and **Organise again**, or write a change in **Tell AI what to change**, such as “Set the source of both to Customer referral”. The AI changes only what you mention and keeps your own edits.

Values are written in the language of the text. The text you paste is not saved. Only the leads you tick are created; with **Run Lead follow-up once created** ticked, the [Lead follow-up](lead-follow-up.md) agent looks at each new lead right away.

## New opportunity

Paste text, such as a customer's email about buying more, a renewal or a tender notice, and the Form capture agent fills in an opportunity: its name, company, stage, amount and currency, close date, source, business type and description, and the people on the customer's side with their roles.

- The company is matched to an existing company, and the people to that company's contacts. People not found are marked **New** and are created as contacts along with the opportunity.
- If the company already has open opportunities, the check lists them, so the same deal is not opened twice.
- The stage is judged from the evidence in the text and leans to the earlier stage when unsure.
- An amount with a unit, such as “500k”, is written as the full number.

When needed, write a change in **Tell AI what to change**.

## New company

When you create a company, enter the **Company name**, and add what you know, such as its city or website, in **What you know (optional)**. The Form capture agent searches the web (it takes about half a minute) and fills in the company form: its official name, website, LinkedIn page, industry, number of employees, annual revenue, location and a short introduction.

- **Sources** lists the web pages it read. Values from these pages are not marked for checking; values it inferred are.
- **Already in the CRM** lists companies with the same name.
- **Search again** runs the search once more.

The web search uses the Form capture agent's model; for models that can search, see [Web search](agents.md#web-search).

## Adjust how it organises

Choose the model, skills and instructions in **Settings** on the Form capture page; see [Models, skills and instructions](agents.md#models-skills-and-instructions). The default skill is `form-capture`, which sets out how to fill in the form from the text, such as when to mark a field **Check**. See [Skills](agents.md#skills).
