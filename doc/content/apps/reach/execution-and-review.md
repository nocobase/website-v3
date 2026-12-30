---
title: Execution and review
description: Choose a playbook and start the agent, review what it delivers, send work back for changes, and continue after a failed run or publish.
---

The agent follows the steps set by the playbook and stops at each step that needs review. Website changes and articles are published only after you approve them.

## Choose a playbook

Open a task that is still to do, check the brief the agent will receive, and confirm:

- **Playbook**: NocoReach recommends one from the task's content, and you can choose another from the list. Click **View steps** to see what the agent will do and where you review; see [Playbooks](playbooks.md).
- **Pages to change**: chosen from your website content. A task can cover several pages.
- **Changes go to**: the website source repository, or a [publishing target](publishing-targets.md) such as your blog CMS.
- **Agent**: the project's default agent, unless you choose another for this task under **Properties**.

![A task before it starts, with its brief, playbook and pages to change](https://static-docs.nocobase.com/v3/apps/reach/en/task-start.webp)

To add a request, leave the agent a message in **Activity**, for example "Only change the English version."

## Start and stop

Click **Start**, and the task moves to **In progress**. If no [runtime](agents.md#runtimes) is online, the task waits in the queue and starts when one is.

While it runs you can follow the agent's progress and stop it at any time. After stopping, start the step again, or **Change playbook** and run it afresh. The playbook can no longer be changed once the task has been published.

The steps are a suggested order. If there is a step the agent can't do, complete it yourself, fill in the result and carry on.

## Review the results

When a task moves to **Needs you**, its owner is notified. Open it and review according to what was delivered:

- **Documents**: research reports, outlines, draft community replies and so on. Click **Edit directly** to change them yourself, then **Accept**.
- **Website changes**: each page's content before and after, with links to the preview and the PR. Once you approve, NocoReach merges the PR and checks that the changes have appeared on the live site.
- **Articles**: edited right in the review card; see [Articles](articles.md).

![Reviewing website changes, with the content before and after and the results of the automatic checks](https://static-docs.nocobase.com/v3/apps/reach/en/review-page.webp)

![Reviewing a document, which you can accept, send back with requests or edit directly](https://static-docs.nocobase.com/v3/apps/reach/en/review-document.webp)

Draft community replies are shown separately for each post. Copy one and reply in the original thread.

## Send work back for changes

Click **Request changes** and say what isn't right and what you'd like instead, and the agent delivers a new version. Earlier versions and requests are kept, so you can compare or restore them.

If you find a problem after a website change goes live, you can undo it on the task page, and NocoReach opens a PR that reverts it.

## Retry after a failure

When a run or a publish fails, the task page shows the reason and what to do. Common cases:

| Reason | What to do |
| --- | --- |
| The runtime is offline | Start the Runner on that computer |
| The coding tool isn't signed in, or its quota is used up | Sign in, wait for the quota to reset, or use another agent |
| No permission for the repository | Sign in to GitHub on that computer with an account that has access |
| The PR can't be merged | Resolve the conflict or failing check and try again, or have the agent update the changes |
| Someone else changed the article in the CMS | Compare the differences, choose which version to keep, and review again |

![A task that failed to publish, with the reason and the options to try again or mark it as published by hand](https://static-docs.nocobase.com/v3/apps/reach/en/task-failure.webp)

Then click **Try again**. It continues from the step that failed, and completed steps are not repeated. You can also leave the agent a message about what happened, or do the step yourself and mark it as completed manually.
