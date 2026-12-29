---
title: Connect other data sources
description: Connect your website content, GitHub repositories, packages, forums and social platforms, and read Bilibili and Xiaohongshu with your own collector.
---

Besides Google and DataForSEO, the other data sources are also connected under **Settings › Data sources**. Each one's panel first checks what you entered and shows a sample of what it read, so you can make sure it is right before connecting.

## Website content

Enter your website address, and NocoReach reads its sitemap, lists every page, and recognizes the blog and documentation. You can enter up to 5 addresses, such as your main site and docs site. Pages are read again once a week and used for [Pages](pages-and-audit.md), the site audit, and working out whether a subject is already covered.

## GitHub and packages

**GitHub repository**: enter a public repository's address to read its stars, forks, issues and releases. To see its visits, clones and Discussions, also provide a read-only fine-grained token for that repository alone; the panel shows how to create one. GitHub keeps traffic data for only 14 days, so connect early.

**Packages**: enter the names or addresses of packages on npm, PyPI or Docker Hub, up to 10 per project. PyPI provides the last 180 days; Docker Hub has only a running total, so daily increases are counted from the time you connect.

## Community platforms

| Platform | How to connect | Notes |
| --- | --- | --- |
| Forum | Enter the address of a Discourse forum | Reads only public categories and saves no usernames |
| Hacker News | Enter up to 5 product names or domains | No account needed; fills in nearly a year of history after you connect |
| Reddit | Enter up to 5 product names | Searched once a week through DataForSEO |
| YouTube | Enter up to 5 search terms | Read through DataForSEO |
| Google Trends | Enter your product name; competitors come from the **Competitors** page | Looked up once a week through DataForSEO |
| X | Enter the Bearer Token from the X developer console | Charged per post; you can set a monthly limit |
| Discord | Create a bot, turn on Message Content Intent, and invite it to the server | Needs only the View Channels and Read Message History permissions |
| Slack | Create an internal app and enter its Bot User OAuth Token, which starts with `xoxb-` | Scopes: `channels:read`, `channels:history` and `channels:join` |

For Discord and Slack, choose up to 10 channels each. They are read once a day, and the first reading covers the last 14 days. Messages are kept for 30 days, without their authors.

When your product name is a common word, the results will include unrelated content. Use your domain or add a qualifying word for better matches.

## Your own collector

Bilibili and Xiaohongshu have no open API for reading, so you need to run a collector on a computer or server you manage. It reads only public content and never posts or comments.

1. Put the `collectors/` directory of the NocoReach repository on that computer and start it as described for [Bilibili](https://github.com/nocobase/NocoReach/blob/main/docs/BILIBILI-COLLECTOR.md) or [Xiaohongshu](https://github.com/nocobase/NocoReach/blob/main/docs/XIAOHONGSHU-COLLECTOR.md).
2. Make sure the NocoReach server can reach the collector. Use HTTPS for remote access.
3. Open the platform under **Data sources**, enter the collector's address and access token, and then the search terms.

Bilibili is read automatically every day. Xiaohongshu needs a browser that is signed in, and is read only when you click **Read now**. Before you use it, make sure this complies with the platform's rules and the requirements where you are.
