---
title: Pages and site audit
description: See the traffic and search data of every page in one place, find technical problems on your website, and check the performance of a single page.
---

These pages answer two questions: which pages bring in visits, and which have problems to fix. Tick pages or problems to hand them straight to an agent.

## Page list

**Pages** combines GA4 and Search Console data by address and compares it with the previous period, so pages losing visits are easy to spot. Search by address, or filter by site or directory.

![The page list, with each page's visits, search clicks and changes](https://static-docs.nocobase.com/v3/apps/reach/en/pages.webp)

Click a page to see its trend, its sources, the queries that bring it clicks, and the tasks that have changed it.

## Audit issues

**Site audit** checks the pages listed in [Website content](other-sources.md#website-content) and sorts problems into critical issues, warnings and notices. It checks for:

- pages that don't open, or redirect to another domain;
- titles, descriptions or main headings that are missing, duplicated or the wrong length;
- pages set to noindex by mistake, or with a canonical pointing to another page;
- body text that is too short, images without alternative text, and pages no other page links to.

![The Site audit page, listing problems by severity with the number of pages affected](https://static-docs.nocobase.com/v3/apps/reach/en/site-audit.webp)

The audit uses pages that have already been read, so it costs nothing. Pages are read again every week, and you can click **Read all pages again** at any time.

Tick problems and click **Hand off to agent**, and they become one task in which the agent changes the website's source and opens a PR. After the fix goes live, the next reading checks whether the problems are gone.

## Performance check

The **Performance** tab runs Lighthouse on a single page and gives separate scores for phone and computer on performance, accessibility, best practices and SEO, with what could be improved. 90 or above is good, 50–89 needs improvement, and below 50 is poor.

![The Performance check page, with the Lighthouse scores of each page](https://static-docs.nocobase.com/v3/apps/reach/en/performance.webp)

Checks run through [DataForSEO](dataforseo.md) and are charged per check. Tick a result to hand its improvements to an agent.
