---
title: FAQ
description: Answers to common questions about NocoReach's AI, data, costs, publishing and deployment.
---

## Will AI change my website or publish articles on its own?

No. Website changes and articles must be reviewed by the task's owner or an administrator, and are published only once approved. Community replies and link-building emails are only drafts, which you send yourself. See [Execution and review](execution-and-review.md).

## Which AI models can I use?

Any model an administrator adds under model services. The daily analysis, editing and suggestions, and the chat panel can each use a different one. Tasks are carried out by Claude Code or Codex on your computer. See [Managing agents](agents.md).

## What works without an AI model?

Data connections, data pages, the site audit, the current situation and results all work, and you can create and complete tasks by hand. The daily analysis, organizing and rewriting with AI, and cloud conversations need a model service. For agents to carry out tasks, you only need a [runtime](agents.md#runtimes).

## How much does NocoReach cost?

NocoReach is open source and free. What you pay for is the third-party services you choose: AI models, a Claude Code or Codex account, and optionally DataForSEO and the X API. You can set a monthly limit for the last two. See [Costs and quotas](connections.md#costs-and-quotas).

## Can I use it without DataForSEO?

Yes. Traffic, events, search performance, the site audit, GitHub, downloads, forums and Hacker News don't depend on it. Keywords, backlinks, AI search questions and brand mentions, Google Trends, Reddit and YouTube do.

## Where is my data stored?

In the database and on the server you deploy yourself. During analysis and tasks, the content involved is sent to the model provider or agent you chose. Data sources' credentials are stored encrypted.

## Why are there no new opportunities today?

The changes in the data may not amount to one, or something may have gone wrong with the data or the analysis. Check in turn:

1. whether today's daily analysis succeeded, under **Settings › Automatic runs**;
2. whether data sources are syncing, under [Data health](connections.md#data-health);
3. whether changes are still being tracked, under **Opportunities › Watching**;
4. whether too many [analysis rules](daily-analysis.md#adjust-the-rules) are turned off, or the data sources they need are missing.

## Why hasn't my task started?

A task starts only after you click **Start** on its page. If you have confirmed it and it is still in the queue, usually no runtime is online: make sure that computer is on and online, and that the Runner is running.

## Why are some menus missing?

A data page appears only after its data source is connected. If it is connected and you still can't see it, ask an administrator to check your [role](members-and-keys.md#roles-and-what-they-can-do).

## Why do the numbers differ from Google's?

There are three common reasons. The Traffic page leaves out recognized bots by default, so switch to **All traffic** before comparing. Search Console's data is 2–3 days late and leaves out queries with very few searches. Or the time ranges or properties on the two sides differ.

## Why does the Google authorization expire every few days?

The app in Google Cloud is still in testing, where authorizations expire every 7 days. Under "Audience", publish the app to production, then authorize again.

## Can I manage several websites?

Yes. [Add a project](projects-network-schedules.md#several-projects) for each website; their data, opportunities and tasks are separate.

## Which language does AI write in?

The analysis, opportunities, task documents and project memory use the project's **AI content language**, which you can change in the project knowledge. Articles use the languages chosen in the task. Everyone chooses their own interface language in the account menu, and the two don't affect each other.

## Are code repositories other than GitHub supported?

For now, website changes can only be submitted as GitHub PRs. With another code host, you can publish articles through an [article API](publishing-targets.md#blog-cms), or have the agent produce a document and change the website yourself.

## Why have my saved keys stopped working?

NocoReach encrypts saved credentials with the encryption keys (`secrets.keys`) in `config.yml`. If `config.yml` is lost or generated again, they can't be read. Restore `config.yml` from a backup; without one, enter the model keys again and reconnect each data source.

## What if I forget the administrator's password?

Another administrator can reset it under **Settings › Members & roles**. If you installed with Docker, the password first generated is kept in `~/.nocoreach/.env`.

## How do I clear the data and start over?

When running from the source code, stop NocoReach, delete the `storage/` directory and keep `config.yml`; the next start creates an empty database. With Docker, remove it with `--uninstall --purge` and install again. Both ways delete all data, so back up first. If you use your own PostgreSQL or MySQL, clear that database too.
