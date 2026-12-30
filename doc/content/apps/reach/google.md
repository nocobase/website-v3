---
title: Connect Google
description: Create a Google OAuth client and authorize it, choose a GA4 property and Search Console site, then sync past data and turn on daily updates.
---

One Google authorization covers both GA4 and Search Console, and provides the data for traffic, events, search performance and results. NocoReach only reads data and never changes your Google settings.

![The Google panel, with the authorized account and the selected resources](https://static-docs.nocobase.com/v3/apps/reach/en/google.webp)

## Authorize

NocoReach uses your own Google OAuth client, which an administrator sets up once:

1. Create or choose a project in [Google Cloud](https://console.cloud.google.com/).
2. Enable the **Google Analytics Admin API**, **Google Analytics Data API** and **Google Search Console API**.
3. Create an OAuth client of type "Web application", and add the callback address NocoReach shows to its "Authorized redirect URIs".
4. Under "Audience", publish the app to production. While it is in testing, the authorization expires every 7 days.
5. Open Google under **Settings › Data sources**, enter the client ID and secret, and save.

Then click **Authorize Google account**, sign in with an account that can access GA4 and Search Console, and tick both permissions on the page. The secret and authorization are stored encrypted.

## Choose GA4 and Search Console

Choose the GA4 property and Search Console site that belong to this project's website. If the one you need isn't in the list, check the authorized account's access in Google.

For Search Console, choose a domain property if you can. It covers the whole domain, with all its subdomains and protocols.

If you switch to another property, the earlier data is kept but no longer shown, and it comes back when you switch back. Tasks whose results are being tracked may show not enough data because of this.

## Sync

For the first sync, choose **Last 56 days**, so the last 28 days can be compared with the 28 before, and click **Sync now**. Earlier page history continues to be read in the background. Then select **Turn on daily updates**, and NocoReach syncs every day and reads the last 7 days again to pick up data Google updated late.

Search Console data is usually 2–3 days late, and GA4's last two days may still change.

If Google refuses access or the authorization expires, authorize again in the same panel; synced data is not affected. If the server needs a proxy to reach Google, see [Proxy and outbound access](projects-network-schedules.md#proxy-and-outbound-access).
