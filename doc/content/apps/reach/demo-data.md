---
title: Demo data
description: Add two fictional products' data at first start to try NocoReach, and sign in with demo accounts in different roles.
---

The demo data fills NocoReach with the growth work of two fictional products, so you can try every page, including insights, opportunities, tasks, keywords and community discussions, before connecting your own data.

## Add the demo data

It is added once per system:

- **At first start**: add `--sample-data` when installing with Docker, or set `APP_SAMPLE_DATA=true` when running from the source code.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

- **Later, in development**: on a system that has already started, run `pnpm nocobase db sample`.

The demo data follows the system's default language and does not change with it afterwards. It comes in English and Simplified Chinese: a system whose default language is Simplified Chinese gets Chinese data, and any other gets English data. The default language is English unless you change it.

## What it includes

There are two projects: **Acme**, project management software, and **Acme CRM**, customer management software. They come with:

- 16 months of website traffic and search data;
- keywords, AI search, competitors, GitHub, downloads and community discussions;
- findings of the daily analysis, and opportunities and tasks in different states;
- articles and page changes waiting for review, and the results of changes already live;
- project memory, a knowledge base and inbox notifications.

Demo projects never contact external services, and the daily analysis skips them. You can view and review their tasks, but to have an agent really carry one out, connect your own [runtime](agents.md#runtimes).

## Demo accounts

Besides the administrator, the demo data creates five members. Each one's password is the username followed by `123`, for example `grace123`.

| English data | Chinese data | Job |
| --- | --- | --- |
| `grace` | `xulan` | Growth lead |
| `ethan` | `linyao` | Content editor |
| `sophie` | `zhouning` | Member |
| `henry` | `hechuan` | Community and developer relations |
| `chloe` | `chencheng` | View only |

Sign in as different people to compare what each role can see and do.

## Use it for real

The demo data can't be removed, and the demo accounts' passwords are public. For real use, start NocoReach on a new database without the demo data; see [Get started](get-started.md#install).
