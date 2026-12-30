---
title: 数据接入概览
description: 了解 NocoReach 可以接入哪些数据源、各自的费用和限制，并在数据健康中检查同步情况。
---

NocoReach 的分析以接入的数据为基础。数据源按项目接入，同步后的数据保存在你自己的数据库中，时间越长，可以对比的历史越完整。没有接入的数据源不会显示对应的菜单。

![数据接入页面，按类别列出可以接入和已接入的数据源](https://static-docs.nocobase.com/v3/apps/reach/zh-CN/connections.webp)

## 数据源一览

| 数据源 | 提供什么 | 需要什么 |
| --- | --- | --- |
| [Google（GA4、Search Console）](google.md) | 访问、事件、搜索表现 | Google 账号授权 |
| [网站内容](other-sources.md#网站内容) | 页面清单、网站审计 | 官网地址 |
| [DataForSEO](dataforseo.md) | 关键词、竞品、AI 搜索、外链，以及 Reddit、YouTube 和 Google Trends | API 账号，按量付费 |
| [GitHub 仓库](other-sources.md#github-与软件包) | Star、Issue、版本、访问和讨论 | 公开仓库地址；访问和讨论需要只读 token |
| [npm、PyPI、Docker Hub](other-sources.md#github-与软件包) | 下载量 | 包名 |
| [论坛、Hacker News](other-sources.md#社区平台) | 主题、帖子和评论 | 论坛地址或产品名 |
| [X、Discord、Slack](other-sources.md#社区平台) | 提及、消息和提问 | 你自己的 token |
| [Bilibili、小红书](other-sources.md#自建采集器) | 视频和笔记 | 自行部署的采集器 |
| 竞品 | 新页面和新版本 | 竞品的官网和仓库地址 |

**网站源码**和**博客 CMS** 也在这个页面接入，用于发布 Agent 的改动，见[发布目标](publishing-targets.md)。

不想逐个接入时，可以让 NocoReach 从官网查找，或者交给电脑上的 Agent，见[开始使用](get-started.md#接入第一个数据源)。

## 费用与额度

大部分数据源不收费。以下几项由第三方按量收费，费用直接付给对方：

- **DataForSEO**：按查询收费，可以设置每月预算，用完即停止；
- **X API**：按读取的帖子数收费，每条约 0.005 美元，可以设置每月上限；
- **AI 模型**：按 token 收费，见[用量](agents.md#用量)。

本月已经使用的金额显示在对应数据源的面板中。

## 数据健康

**数据健康**列出每个数据源的更新频率、状态、上次成功时间、数据截至日期和下次同步时间。

![数据健康页面，列出各数据源的状态和上次同步时间](https://static-docs.nocobase.com/v3/apps/reach/zh-CN/data-health.webp)

同步失败时会自动重试。连续失败超过一天，机会和观察中可能缺少这部分数据，请按提示处理，例如重新授权或更换 token，然后点击重试。
