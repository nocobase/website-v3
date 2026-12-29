---
title: 连接其他数据源
description: 接入网站内容、GitHub 仓库、软件包、论坛和社交平台，并用自建采集器读取 Bilibili 和小红书。
---

除了 Google 和 DataForSEO，其他数据源也在**设置 › 数据接入**中接入。每个数据源的面板都会先检查填写的内容，并显示读取到的示例，确认无误后再接入。

## 网站内容

填写官网地址，NocoReach 读取 sitemap，列出全部页面，并识别博客和文档。最多可以填写 5 个地址，例如主站和文档站。页面每周重新读取一次，用于[页面](pages-and-audit.md)、网站审计，以及判断某个主题是否已有内容。

## GitHub 与软件包

**GitHub 仓库**：填写公开仓库的地址即可读取 Star、Fork、Issue 和版本。要查看访问、克隆和 Discussions，再提供一个只授权这个仓库的只读细粒度 token，创建步骤显示在面板中。GitHub 只保留 14 天的访问数据，建议尽早接入。

**软件包**：填写 npm、PyPI 或 Docker Hub 的包名或地址，一个项目最多 10 个。PyPI 提供最近 180 天的历史；Docker Hub 只有累计数，从接入后开始计算每天的新增。

## 社区平台

| 平台 | 怎样接入 | 说明 |
| --- | --- | --- |
| 论坛 | 填写 Discourse 论坛的地址 | 只读取公开分类，不保存用户名 |
| Hacker News | 填写产品名或域名，最多 5 个 | 不需要账号，接入后补读近一年 |
| Reddit | 填写产品名，最多 5 个 | 通过 DataForSEO 每周搜索一次 |
| YouTube | 填写搜索词，最多 5 个 | 通过 DataForSEO 读取 |
| Google Trends | 填写产品名，竞品取自**竞品**页面 | 通过 DataForSEO 每周查询一次 |
| X | 填写 X 开发者后台的 Bearer Token | 按条收费，可以设置每月上限 |
| Discord | 创建机器人，开启 Message Content Intent，邀请进服务器 | 只需要“查看频道”和“读取消息历史”权限 |
| Slack | 创建内部应用，填写以 `xoxb-` 开头的 Bot User OAuth Token | 权限为 `channels:read`、`channels:history` 和 `channels:join` |

Discord 和 Slack 各选择最多 10 个频道，每天读取一次，第一次读取最近 14 天。消息保存 30 天，不保存作者。

产品名是常见词时，搜索结果会混入不相关的内容，改用域名或加上限定词会更准确。

## 自建采集器

Bilibili 和小红书没有开放给第三方的读取接口，需要在一台自己管理的电脑或服务器上运行采集器。采集器只读取公开内容，不发布、不评论。

1. 把 NocoReach 仓库的 `collectors/` 目录放到那台电脑上，按 [Bilibili](https://github.com/nocobase/NocoReach/blob/main/docs/BILIBILI-COLLECTOR.md) 或[小红书](https://github.com/nocobase/NocoReach/blob/main/docs/XIAOHONGSHU-COLLECTOR.md)的说明启动。
2. 确认 NocoReach 服务器可以访问采集器。远程访问使用 HTTPS。
3. 在**数据接入**中打开对应的平台，填写采集器地址和访问令牌，再填写搜索词。

Bilibili 每天自动读取。小红书需要一个已登录的浏览器，只在点击**立即读取**时读取。使用前请确认符合平台的规则和你所在地区的要求。
