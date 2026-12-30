---
title: Projects, network and automatic runs
description: Manage different websites in separate projects, set a proxy for reaching external services, and change when automatic runs such as the daily analysis happen.
---

## Several projects

A project stands for one website or product. Each has its own data sources, rules, opportunities, tasks and project knowledge, shared with no other. Click the project name at the top of the page to switch projects, or choose **Add project**.

Members see only the projects they belong to. Playbooks, skills, model services and runtimes are shared by all projects.

## Proxy and outbound access

When the server can't reach services such as Google or X directly, click **Set up proxy** under **Settings › Network**. HTTP, HTTPS and SOCKS5 are supported, with an optional username and password. The proxy applies to all projects.

![The Network page, with the proxy settings and whether each data source can be reached](https://static-docs.nocobase.com/v3/apps/reach/en/network.webp)

Then choose for each data source whether to **Use the proxy**, and click **Check access** to see whether its service can be reached.

These connections don't use this proxy:

- AI models: set up the network in the deployment environment;
- agents on a runtime: they use that computer's own network;
- the Bilibili and Xiaohongshu collectors: they use the network of the computer they run on.

If the proxy uses a self-signed certificate, set the environment variable `NODE_EXTRA_CA_CERTS` to the certificate file on the server.

## Automatic run times

**Settings › Automatic runs** lists the time, next run and latest result of each automatic run, such as the daily analysis.

![The Automatic runs page, with the daily analysis's time, next run and status](https://static-docs.nocobase.com/v3/apps/reach/en/schedules.webp)

From a run's menu you can **Change time**, **Run now** or **Pause** it, and see its past runs. Schedule the daily analysis after the data has synced: most data sources start the day's sync after 00:00 UTC.

The server has to stay up for automatic runs to happen on time.
