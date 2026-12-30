---
title: Daily analysis and its rules
description: Learn when the daily analysis runs, control what AI looks at with rule schemes, adjust and add rules, and choose the skills it uses.
---

The daily analysis first uses rules to pick noteworthy changes out of the data, then AI checks the evidence and judges whether each is worth acting on. You can adjust the rules so the results fit your team's priorities.

![The Analysis rules page, listing rules and their switches by type of opportunity](https://static-docs.nocobase.com/v3/apps/reach/en/analysis-rules.webp)

## When it runs

By default the daily analysis runs at 09:00 every day and works through all projects in turn. Most data sources finish the day's sync before then. You can change the time, run it now or pause it under **Settings › Automatic runs**; see [Automatic run times](projects-network-schedules.md#automatic-run-times).

A failed run is retried automatically, up to 3 times. If a retry might charge you twice, NocoReach stops and leaves the decision to an administrator. If it fails in the end, administrators are notified.

When you need a result right away, run it again from [Insights](insights.md#run-the-analysis-again).

## Rule schemes

A scheme is a set of rules and their parameters. Each project can have up to 5 and uses one at a time: for example, the default most of the time, and one that looks more at community discussions while you launch a new product.

Copy a scheme and change it, then click **Use scheme**, and it applies from the next analysis. The original stays as it was, and you can switch back at any time.

## Adjust the rules

Rules are grouped by the [four types of opportunity](opportunities.md#four-types-of-opportunity) and **Current situation**. Each can be turned on or off, and **Edit parameters** changes its thresholds:

| Group | Example rules |
| --- | --- |
| **Trending now** | Topic discussed more, popular video, rising searches, new GitHub project |
| **New content** | Searched for but no page, asked again and again, other-language market, searched on the site with no page |
| **Competitor gaps** | Competitors have it and you don't, AI recommends competitors, lists naming only competitors, competitor launch |
| **Content optimization** | Close to page one, many impressions but few clicks, rankings fell, outdated content, technical page issue |
| **Current situation** | Facts shown directly on the right of Insights, without AI's judgment |

When a data source a rule needs isn't connected, the rule says which one is missing.

The signal observation period sets how many days a change is watched at most, 14 by default.

If you aren't sure what to change, click **Let AI adjust the rules** and say what you want, for example "Report fewer pages with little traffic." AI looks at what each rule found recently and proposes changes, which apply only once you confirm.

## Custom rules

For something the built-in rules don't cover, click **Add rule** and write its name, its data source, when it deserves attention and what evidence is needed. A scheme can have up to 20.

![The form for adding a custom rule](https://static-docs.nocobase.com/v3/apps/reach/en/custom-rule.webp)

Custom rules use only data that has already been synced. Their results appear under **Current situation** and don't create opportunities directly.

## Skills for the analysis

Besides rules, the daily analysis can look for opportunities with the methods in [skills](skills.md), for example finding topics with a content strategy method, or gaps with a competitor comparison method. Choose up to 5 skills per scheme. Each skill proposes up to 3 opportunities a day, and leaves out any whose growth potential can't be worked out.

Each skill adds one model call a day. When an opportunity found by a skill is handed to an agent, the skill goes with it.
