---
title: Articles
description: Edit the agent's articles directly as you review them, have AI rewrite selected text, manage versions and translations, and publish to a CMS or repository.
---

In tasks that write a blog post, write documentation or change an existing article, the agent delivers the first draft, and you edit, translate and publish it on the task page, with no copying between tools.

![An article task, with the draft saved to the CMS and a preview of the article](https://static-docs.nocobase.com/v3/apps/reach/en/article-cms.webp)

## Editing and rewriting with AI

Once a task is in review, you can edit the article's title, summary, address and body directly, and your changes are saved automatically. You can insert images, tables and links. One person edits at a time; others can read.

To change a passage, select it, click **Rewrite with AI** and say how, for example "more concise". AI rewrites only the selection, and you can use the result, keep adjusting it or discard it.

To aim at different readers or reorganize the article, click **Request changes** and hand the whole of it to the agent. Your own edits are first saved as a version, and the agent continues from there.

## Version history

A version is kept each time the agent delivers and each time you request changes. Click **View all versions** to look at each one and restore any of them. Restoring creates a new version, and the one before it stays in the history, so you can go back.

## Translations

An article is first written in its main language. Once that is approved, the agent translates it into the other languages you ticked, and you review and publish them together. You can change the main language until the article is approved.

When an existing article is changed, the agent updates its translations to match the changes in the main language and leaves the rest as it was. Languages the article doesn't have yet are translated in full.

If you only need translations, create a task with the **Translate into other languages** playbook, then choose the article and languages. The agent writes only the languages you tick and leaves the original alone.

## Publish

Once approved, an article is published according to its [publishing target](publishing-targets.md):

- **New article**: saved as a draft in the CMS, not made public. You set the cover, check the layout and publish it in the CMS. NocoReach checks every 30 minutes, and once it finds the article published, it starts recording results.
- **Existing article**: updated directly in the CMS.
- **Git files**: committed to the repository, and launched by your website's own process.

Before writing, NocoReach reads the article in the target once more. If someone changed it in the meantime, it stops and shows both sides' differences, and you decide which version to keep.
