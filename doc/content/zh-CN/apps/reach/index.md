---
title: 了解 NocoReach
description: NocoReach 是基于 NocoBase 3 开发的开源 AI 增长运营平台，每天从搜索、AI 回答、竞品和社区数据中找出增长机会，交给 Agent 执行，由人审核后发布。
---

<figure class="crm-banner reach-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/reach/nocoreach-logo.svg" alt="NocoReach" width="142" height="28">
<p><span>AI 找出增长机会，</span><span><b>交给 Agent</b> 执行</span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/reach/nocoreach-banner.svg" alt="" width="640" height="340">
</figure>

NocoReach 是基于 NocoBase 3 开发的**开源 AI 增长运营平台**。它每天采集网站、搜索、AI 回答、竞品和社区的数据，由 AI 找出值得做的增长机会，再交给 Agent 执行，由你审核后发布，并在上线后对比效果。数据采集、每日分析和 Agent 执行在同一个平台完成。

![洞察页面，显示当天的分析结论、待决定的机会和当前状况](https://static-docs.nocobase.com/v3/apps/reach/zh-CN/insights.webp)

## Agent 与人如何分工

| Agent | 你的团队 |
| --- | --- |
| 每天比较各数据源的变化，找出增长机会，写明理由和依据 | 决定交给 Agent 还是忽略 |
| 调研、写大纲、写文章、起草社区回复 | 直接修改、提修改意见或通过 |
| 修改网站页面，提交 PR | 检查改动，确认后合并上线 |
| 把审核通过的文章翻译成其他语言 | 核对译文，一起发布 |
| 每周检查项目知识中需要更新的内容，提出建议 | 勾选要保存的建议 |
| 在对话中查询数据、解释变化、准备任务 | 确认涉及修改的操作 |

Agent 起草的社区回复和外链信件只供你复制使用，NocoReach 不会替你在社区发帖，也不会联系任何网站。

## 涵盖哪些内容

- **增长工作**：每天的[洞察](insights.md)和[机会](opportunities.md)；承接机会的[任务](tasks.md)，以及[执行与审核](execution-and-review.md)；[文章](articles.md)的编辑、翻译和发布；上线后的[成果](results.md)对比；[收件箱](inbox.md)通知。
- **网站与产品数据**：[访问与事件](traffic-and-events.md)、[页面与审计](pages-and-audit.md)、[GitHub 与下载量](github-and-downloads.md)。
- **搜索与市场研究**：[搜索表现](search-performance.md)、[关键词](keywords.md)、[AI 搜索](ai-search.md)，以及[竞品、趋势与外链](competitors-trends-backlinks.md)。
- **社区**：论坛、Hacker News、Reddit、X、Discord、Slack、YouTube、Bilibili 和小红书，见[社区与社交媒体](community.md)。
- **AI 与 Agent**：[Agent 管理](agents.md)、[对话 Agent](assistant.md)、[每日分析与分析规则](daily-analysis.md)、[做法](playbooks.md)、[Skills](skills.md) 和[项目知识](project-knowledge.md)。
- **接入与管理**：[数据接入](connections.md)、[发布目标](publishing-targets.md)、[成员、角色与 API 密钥](members-and-keys.md)，以及[项目、网络与自动运行](projects-network-schedules.md)。

NocoReach 运行在你自己的服务器上，使用你选择的 AI 模型。它是一个 NocoBase 应用，因此你可以像修改其他 NocoBase 应用一样，在 [Studio](../../studio/index.md) 中或用编程 Agent 修改它，见[二次开发](development.md)。

## 在线试用

[在线体验](https://solutions-cn.nocobase.com/reach/)站点运行着带演示数据的 NocoReach：打开后自动登录，数据都是虚构的，每天重置。

要部署你自己的 NocoReach，见[开始使用](get-started.md)。
