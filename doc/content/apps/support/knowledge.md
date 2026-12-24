---
title: "Knowledge base"
description: "NocoSupport's knowledge base: the help center for customers, external product documentation read in, and internal articles only your team sees, and how the Agent uses and cites them."
---

The knowledge base is shared by your team and the Agent: support agents look up answers in it, the Agent cites it in reply drafts and automatic replies, and customers help themselves in the help center. Open **Knowledge** in the sidebar. The page has three tabs at the top: **Help center**, **External documents** and **Internal**.

![The Help center tab of the knowledge base, showing recently updated articles and articles not checked lately](https://static-docs.nocobase.com/v3/apps/support/knowledge.webp)

| Tab | What goes in it | Who can see it | How the Agent uses it |
| --- | --- | --- | --- |
| **Help center** | Articles for customers | When the help center is open, anyone, without signing in | Cited by both [reply drafts](summary-and-drafts.md#draft-a-reply) and [automatic replies](auto-reply.md), with a link to the article |
| **External documents** | Pages read in from your product documentation website | Only the Agent; they do not appear in the help center | Cited by both reply drafts and automatic replies, with links to the original pages |
| **Internal** | Articles only your team sees, such as internal procedures and troubleshooting steps | Only your team | Reply drafts can refer to them but never write their text to the customer; automatic replies do not read them |

Help center and internal articles are written in Markdown and organized in folders, and each save is a new version. By default, support agents can read articles and suggest changes, and supervisors can edit and manage the knowledge base.

## Help center

The help center is a public website at `<application address>/help`, with no sign-in. Customers can search articles, browse the folders on the left, and page from one article to the next.

The help center's content is the articles in the **Help center** space. In the actions next to the title of the **Help center** tab in the knowledge base, you can turn off **Open the help center**; it is open by default. When it is off, the help center is no longer public, and automatic replies stop reading it.

When a reply or automatic reply cites a help article, it ends with "Reference:" and the article's link. The link uses the [public address](deploy-from-source.md#configure-before-going-live) `app.publicOrigin`, so set it for real use.

![The public help center, with the article folders on the left and the search box in the middle](https://static-docs.nocobase.com/v3/apps/support/help-center.webp)

## External documents

If you already have a product documentation website, you do not have to copy it into the knowledge base. Add it as a source in **External documents**, and the system reads it regularly.

1. Click **Add source** and choose the type: **Sitemap** (the address of a sitemap, or of a website whose robots.txt names its sitemap) or **Single page**.
2. Set a **Path prefix** (read only the pages under these folders) and **Exclude paths** if needed.
3. Choose how often to sync: **Daily**, **Weekly** or **Manual only**.

Each source reads at most 500 pages and respects the website's robots.txt. While a sync runs, its progress shows and you can **Stop sync**; you can **Sync now** at any time. Click the page count to see each page read and its text.

What is read in is stored separately. It does not become help center or internal articles, and only the Agent uses it. When the Agent cites it, the link points to the original page. When a sync fails, the system notifies the person who last saved the source (**Document sync failed**). When you delete a source, the Agent stops using its content at once.

Adding, changing and syncing sources needs permission to edit the knowledge base, which supervisors have by default.

## Internal

Articles on the **Internal** tab are only for your team. Use them for what you cannot tell customers directly: internal procedures, troubleshooting steps, workarounds for known problems, how to work with engineering, and so on. They work the same way as the help center: organized in folders, written in Markdown, and each save is a new version.

Internal articles never appear in the help center. When the Agent [drafts a reply](summary-and-drafts.md#rules-for-writing-to-customers), it can refer to them but never writes their text to the customer. Automatic replies and customer-facing search do not read internal articles.

When an internal article is fit to publish, rework its content into the help center. The advice for a [knowledge gap](knowledge-gaps.md) may suggest this too, or suggest adding a new internal article.

## Keep the knowledge base growing

- **[Knowledge gaps](knowledge-gaps.md)**: questions the Agent could not answer while drafting a reply are recorded as knowledge gaps, and the Agent can suggest which article to add to and what to write.
- **[Insights](insights.md)**: weekly insights sum up the themes customers asked about most that week.
