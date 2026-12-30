---
title: Company signals
description: The Company signals agent checks the web every day for news about your customers' companies, records it on the company page and notifies the salespeople concerned.
---

The Company signals agent follows your customers' companies on the web, records the changes worth a salesperson's attention on the company page, and notifies the people concerned. It never looks up individuals.

## Company signals

The Company signals agent finds a company's **Funding**, **Hiring**, **Executives**, **Major news** and **Risk** from the last 30 days, each with the web pages it read as sources. Routine news is not a signal.

The **Signals** card in the company's particulars shows the latest signal, and **All signals** opens the full list. **Dismiss** a signal that does not matter, and it will not come back.

![A company page with its introduction, timeline and particulars, including the Signals card](https://static-docs.nocobase.com/v3/apps/crm/company-detail.webp)

A new signal is written to the company's timeline and notified to the company's owner and the owners of its open opportunities. Signals never change the company's fields. When **The daily check** is on for [Opportunity follow-up](opportunity-follow-up.md), a new signal other than hiring makes the next check follow up the company's open opportunities.

## When it checks

- **The daily check**: once an administrator turns it on, every day at 08:00 it checks the companies with open opportunities and the companies someone chose to **Watch**, each at most once a week and at most 100 a day. The switch is in [Managing the agents](agents.md#automatic-triggers).
- **Watch**: click **Watch** under the company's name to add the company to the daily check.
- **Check now**: click it under the company's name to search the web for the company right away.

Only people who can edit the company can watch it or check it now.

## The model it needs

The Company signals agent searches the web with its own model, chosen in **Settings** on its page; see [Models, skills and instructions](agents.md#models-skills-and-instructions). For models that can search the web, see [Web search](agents.md#web-search).

What counts as a signal is written in the `company-signals` [skill](agents.md#skills).
