---
title: Publishing targets
description: Connect your website's source repository and blog CMS, decide where agents' changes and articles are published, and set a target per playbook.
---

Publishing targets decide where approved work goes: website changes are submitted to a code repository as PRs, and articles are written to a CMS or to files in a repository. Agents can write only to the targets you connect, and only after approval.

## Code repositories

Open **Website source (Git repository)** under **Settings › Data sources**, and enter the GitHub repository that holds your website's source and the address it serves. Agents open PRs only in these repositories and never submit to an upstream repository.

A project can connect several repositories, such as one for the website and one for the docs. Each address belongs to only one repository. To let agents change only part of the content, limit the directories.

The [runtime](agents.md#runtimes) that carries out the task needs to be signed in to a GitHub account that can write to the repository.

## Blog CMS

Open **Blog CMS**, click **New publishing target**, and choose a type:

| Type | Suits | New articles |
| --- | --- | --- |
| **Article API** | Any CMS that provides an article API as [described here](https://github.com/nocobase/NocoReach/blob/main/docs/ARTICLE-API.md) | Saved as drafts |
| **Git files** | Articles kept as Markdown files in a repository | Committed to the repository |

Enter the name, address and key. How fields correspond is set in **Advanced settings** (JSON). After saving, click **Check again** to confirm it can be read and written.

Create a separate key for NocoReach that can only read and write articles; don't use an administrator's.

Before publishing, NocoReach checks whether someone else changed the article in the target, and the target checks the version once more as it is written, so other people's changes are not overwritten.

## Set a target per playbook

When you have several targets, make the usual one the default, then use **Publishing target per playbook** to choose others where needed: for example, blog posts to the website's CMS and release notes to the docs repository. You can still change it before a task starts.

![Publishing target per playbook, where each playbook can have its own target](https://static-docs.nocobase.com/v3/apps/reach/en/publishing-target.webp)

A task can have up to 5 targets. The same article is written to each, and each result is recorded separately.
