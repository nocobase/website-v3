---
title: Data sources overview
description: Learn which data sources NocoReach can connect to, what each costs and its limits, and check that they sync under Data health.
---

NocoReach's analysis rests on the data you connect. Data sources are connected per project, and synced data is saved in your own database, so the longer it runs, the more history you have to compare. A data source that isn't connected doesn't show its menu.

![The Data sources page, listing connected and available data sources by category](https://static-docs.nocobase.com/v3/apps/reach/en/connections.webp)

## Data sources at a glance

| Data source | What it provides | What it needs |
| --- | --- | --- |
| [Google (GA4, Search Console)](google.md) | Traffic, events and search performance | Authorization from a Google account |
| [Website content](other-sources.md#website-content) | Page list and site audit | Your website address |
| [DataForSEO](dataforseo.md) | Keywords, competitors, AI search and backlinks, plus Reddit, YouTube and Google Trends | An API account, paid by usage |
| [GitHub repository](other-sources.md#github-and-packages) | Stars, issues, releases, traffic and discussions | A public repository's address; a read-only token for traffic and discussions |
| [npm, PyPI, Docker Hub](other-sources.md#github-and-packages) | Downloads | Package names |
| [Forum, Hacker News](other-sources.md#community-platforms) | Topics, stories and comments | The forum's address, or your product name |
| [X, Discord, Slack](other-sources.md#community-platforms) | Mentions, messages and questions | Your own token |
| [Bilibili, Xiaohongshu](other-sources.md#your-own-collector) | Videos and notes | A collector you deploy yourself |
| Competitors | New pages and new versions | Competitors' website and repository addresses |

The website source and blog CMS, used to publish agents' changes, are connected on this page too; see [Publishing targets](publishing-targets.md).

If you'd rather not connect them one by one, NocoReach can look for them on your website, or you can hand the job to an agent on your computer; see [Get started](get-started.md#connect-your-first-data-source).

## Costs and quotas

Most data sources are free. These are charged by usage, and you pay the third party directly:

- **DataForSEO**: charged per lookup. You can set a monthly budget, and lookups stop when it is used up;
- **X API**: charged by the number of posts read, about $0.005 each. You can set a monthly limit;
- **AI models**: charged by token; see [Usage](agents.md#usage).

What you have spent this month is shown in the panel of each data source.

## Data health

**Data health** lists how often each data source updates, its status, its last successful sync, the date its data runs to, and its next sync.

![The Data health page, with each data source's status and last sync](https://static-docs.nocobase.com/v3/apps/reach/en/data-health.webp)

A failed sync is retried automatically. When a data source has failed for more than a day, opportunities and watched changes may be missing its data. Follow the instructions shown, such as authorizing again or replacing the token, and then retry.
