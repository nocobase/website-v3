---
title: GitHub 与下载量
description: 跟踪仓库的 Star、访问和 Issue，发现 GitHub 上升温的话题和项目，并按产品线对比 npm、PyPI 和 Docker Hub 的下载量。
---

对开源项目和开发者产品，GitHub 和软件包的数据反映了用户的关注和实际使用。NocoReach 每天保存这些数据，GitHub 和软件包平台不再提供的历史也能继续查看。

## 我们的仓库

**GitHub › 我们的仓库**显示已接入仓库的 Star、Fork、Issue、PR 和版本发布，以及它们的变化。

![GitHub 页面，显示仓库的 Star 增长和访问情况](https://static-docs.nocobase.com/v3/apps/reach/zh-CN/github.webp)

提供只读 token 后，还可以查看仓库的访问、克隆、来源网站和热门页面，以及 Discussions 中的提问。GitHub 只保留最近 14 天的访问数据，NocoReach 从接入时开始每天保存。

## GitHub 热点

**GitHub 热点**显示开发者正在关注什么，每天读取一次：

- **关注的话题**：每个话题的仓库总数和近 7 天新建的数量；
- **涨星榜**：相关仓库、竞品和热门仓库中，哪些 Star 增长最快；
- **Trending**：GitHub 官方的 Trending 榜单；
- **新晋热门**：最近新建、Star 最多的仓库。

![GitHub 热点标签，列出升温的话题和涨星快的仓库](https://static-docs.nocobase.com/v3/apps/reach/zh-CN/github-trending.webp)

勾选话题或仓库后交给 Agent，由它分析这些项目为什么受关注，以及你可以做哪些集成、对比或内容。

涨星榜的涨幅由 NocoReach 每天记录的 Star 数算出，记满相应的天数后才会显示。

## 下载量与分组

**下载量**汇总 npm、PyPI 和 Docker Hub 的下载，以及 GitHub Release 安装包的下载数，并与上一期对比。

![下载量页面，显示各平台的下载量和每日趋势](https://static-docs.nocobase.com/v3/apps/reach/zh-CN/downloads.webp)

一个产品常常发布多个包，相加会重复计算。点击**按产品线分组**，把同一产品线或版本的包归为一组，并指定代表它的主指标包，之后就可以按产品线对比。规模相差很大时，切换到**增长指数**比较增速。

各平台的统计口径不同：npm 和 PyPI 提供每天的下载数，Docker Hub 和 GitHub Release 只提供累计数，NocoReach 用每天的差值计算新增。下载数包含自动构建和镜像同步，不等于用户数。
