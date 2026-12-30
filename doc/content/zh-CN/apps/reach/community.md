---
title: 社区与社交媒体
description: 汇总论坛、Hacker News、Reddit、X、Discord、Slack 和视频平台上的讨论，找出没人回复的问题，并让 Agent 起草回复。
---

用户在社区中的提问和讨论，是内容选题和产品反馈的来源。NocoReach 把各平台的公开讨论汇总到一处，由每日分析从中找出热点和反复出现的问题。NocoReach 只读取内容，不会发帖或回复。

各平台的接入方法见[社区平台](other-sources.md#社区平台)。只有接入的平台才会显示在菜单中。

## 论坛与 Hacker News

**论坛**支持 Discourse 论坛的公开分类，显示新主题、回复、浏览和各分类的讨论量，并列出**无人回复的主题**。勾选主题后点击**交给 Agent**，它会为每个主题各起草一条回复，由你审核后复制到原帖。

![论坛页面，显示每天的新主题和无人回复的主题](https://static-docs.nocobase.com/v3/apps/reach/zh-CN/forum.webp)

**Hacker News** 显示提到产品的帖子和评论，以及关注话题中的热门帖子。每日分析会在运行前更新 Hacker News，因为那里的讨论通常只持续一天。

## Reddit 与 X

- **Reddit**：每周通过 Google 搜索一次提到产品的帖子和关注话题中的讨论，并显示涉及的版块。不需要 Reddit 账号，费用计入 [DataForSEO](dataforseo.md) 的预算。
- **X**：每天通过 X API 查询一次提到产品的帖子，显示互动最多的内容和每天的提及数。使用你自己的 X API，按条收费，可以设置每月上限。

![Reddit 页面，显示提到产品的帖子和版块](https://static-docs.nocobase.com/v3/apps/reach/zh-CN/reddit.webp)

勾选帖子后交给 Agent，可以整理用户在问什么、网站上缺少哪些内容，也可以起草回复。

## Discord 与 Slack

显示所选频道的消息量、活跃情况和可能没有人回答的提问。超过一天没有回复的提问会列出来，方便及时处理。

消息内容只保存 30 天，不保存发送者。

## YouTube、Bilibili 与小红书

- **YouTube**：每天按搜索词、每周按关注的话题查找相关视频，显示播放、点赞和评论数，以及哪些视频近期增长较快。
- **Bilibili** 和**小红书**：平台没有开放读取接口，通过你自己部署的[采集器](other-sources.md#自建采集器)读取。小红书只能手动采集。

![YouTube 页面，显示相关视频及其播放数](https://static-docs.nocobase.com/v3/apps/reach/zh-CN/youtube.webp)

视频数据帮助了解用户关心的主题和竞品的宣传方式，也可以勾选后交给 Agent 做选题。
