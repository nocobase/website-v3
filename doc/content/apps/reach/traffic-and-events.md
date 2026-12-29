---
title: Traffic and events
description: Tell real visitors from bots, see where visits come from and land, sort GA4 events into tiers, and read conversion funnels and event attribution.
---

The Traffic and Events pages turn GA4 data into answers to two questions: where real visitors come from and what they look at, and which valuable actions they take. Both pages need [Google connected](google.md) first.

## Which traffic to count

Website visits often include bots and anomalous sessions. NocoReach recognizes them by their source, time on site, device and other traits. Switch between views at the top of the page:

- **Real visitors**: leaves out the bots and anomalous sessions it recognized; use it to judge how the business is doing;
- **Bots & anomalies**: only what was left out, to see where it comes from;
- **All traffic**: GA4's original figures, for checking against GA4 itself.

The recognition is an estimate and cannot be right about every session. GA4 is still processing the last two days, so their figures may change.

## Sources and landing pages

**Traffic** breaks visits down by channel, source, country/region and device, and lists the first page visitors land on. Every figure is compared with the previous period of the same length, and you can change the time range at the top.

Visits from AI assistants such as ChatGPT and Perplexity have their own analysis in [AI search](ai-search.md#ai-traffic).

## Event tiers

GA4 records many events, and most of them say little about interest. NocoReach sorts them into four tiers by name, and lists problems separately:

| Tier | What it means | Examples |
| --- | --- | --- |
| **L1 Deep attention** | Read or watched the content properly | Finishing an article, searching the site |
| **L2 Active evaluation** | Working out whether the product fits | Viewing pricing, opening a demo |
| **L3 Hands-on adoption** | Starting to use the product | Copying an install command, downloading |
| **L4 Commercial conversion** | Left contact details or signed up | Submitting a form, starting a trial |
| **Friction & errors** | Ran into a problem | Errors, pages not found |

If the automatic sorting doesn't suit your business, click **Configure events** to change an event's display name, its tier and the funnel steps. **GA4 setup** points out what needs attention in GA4, such as an automatic event marked as a key event by mistake.

## Conversion funnel

The funnel shows how many sessions reach each tier in turn, and what share that is. Each session is counted once. There are two ways to count:

- **Tier coverage**: a session counts for a tier if any event of that tier happened in it;
- **Sequential**: a session counts only if it completed the funnel's steps in order.

## Event attribution

Click an event to see which visits brought it about:

- **Channels** and **Sources & AI**: where the visitors came from;
- **Landing pages**: the page they entered the website on;
- **Pages**: the page where the event happened;
- **Parameters**: a breakdown by event parameter, such as which file was downloaded. You need to create a custom dimension for the parameter in GA4 first.
