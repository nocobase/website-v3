---
title: 了解 NocoSupport
description: NocoSupport 是基于 NocoBase 3 开发的开源客户支持工单系统，面向客户是企业的公司。工单来自邮件、客户工单中心、网页表单、API 和客户在用的聊天软件，Agent 负责分诊、调查和起草回复，发什么由你的团队决定。
---

<figure class="crm-banner support-banner">
<div class="cb-text">
<img src="https://static-docs.nocobase.com/v3/apps/support/nocosupport-logo.svg" alt="NocoSupport" width="167" height="22">
<p><span><b>人和 Agent</b> 协作的</span><span>客户支持工单系统</span></p>
</div>
<img class="cb-art" src="https://static-docs.nocobase.com/v3/apps/support/nocosupport-banner.svg" alt="" width="640" height="340">
</figure>

NocoSupport 是基于 NocoBase 3 开发的**开源客户支持工单系统**，面向客户是企业的公司。工单来自邮件、客户工单中心、网页表单、客户自己的系统，以及客户本来就在用的聊天软件；每张工单按客户购买的服务计算时限，回复从哪个渠道来就回到哪个渠道去。

## Agent 与人如何分工

| Agent | 你的团队 |
| --- | --- |
| 新工单进来时加标签、定优先级，并找出近 30 天里报同一问题的工单 | 需要时改掉，或标为不是同类 |
| 查同公司最近的工单、同类工单、知识库、关联任务和授权的 GitHub 仓库，写一条注明来源的调查备注 | 读调查结论，决定怎么处理 |
| 用两句话写出客户要什么、在等谁，以及下一步该做什么 | 按下一步处理 |
| 结合知识库、内部备注和调查结论起草回复，注明参考了什么 | 直接采用、修改后发送，或者驳回 |
| 回答知识库已经能回答的问题，其余的转给客服 | 先试运行，达标后再开启直接发送 |
| 把客户消息译成你的语言，把你的回复译成客户的语言 | 发送前检查译文 |
| 每周汇总客户在问什么，记下答不上来的问题 | 补充知识库 |

Agent 只读你允许它读的资料。写给客户的内容，除了达标后开启的自动回复，都要有人点发送才会发出。

## NocoSupport 涵盖哪些内容

- **工单**：[工单列表与状态](tickets.md)、[处理工单](ticket-page.md)，按服务计算的 [SLA](services-and-sla.md)，以及自动分配。
- **客户**：[公司与联系人](customers.md)、他们购买的服务，以及供客户提交和跟进工单的[客户工单中心](customer-portal.md)。
- **协作**：[任务](tasks-and-approvals.md)，[审批](approvals.md)，[跟随 GitHub、Linear、Jira 和 NocoBase Studio 上的事项](tasks-and-approvals.md#跟随外部事项)，以及[站内信](inbox.md)。
- **知识**：[知识库](knowledge.md)、[知识缺口](knowledge-gaps.md)和[洞察](insights.md)。
- **AI 与 Agent**：[Agent 页面](agents.md)，以及[分诊与同类工单](triage-and-grouping.md)、[调查工单](investigation.md)、[摘要与起草回复](summary-and-drafts.md)、[自动回复](auto-reply.md)、[工单助手](ticket-assistant.md)、[多语言翻译](translation.md)和[评测](evaluations.md)。
- **沟通渠道**：[邮件](mail.md)、[网页表单](web-form.md)、[Slack、Discord、Teams、飞书、WhatsApp 和微信客服](chat-platforms.md)、[API 接入](api.md)，以及把新工单和超时工单推送到团队群的[工单推送](ticket-push.md)；概览见[渠道与群绑定](channels.md)。
- **管理**：[角色与权限](roles-and-permissions.md)、[业务配置](settings.md)、[工单规则](ticket-rules.md)和[演示数据](demo-data.md)。

在任何页面按 ⌘K（Windows 上按 Ctrl+K）可以按编号、标题或名称搜索工单、任务、审批、公司和联系人。

NocoSupport 运行在你自己的服务器上，使用你选择的 AI 模型，界面支持 12 种语言。它是一个 NocoBase 应用，因此你可以像修改其他 NocoBase 应用一样，在 [Studio](../../studio/index.md) 中或用编程 Agent 修改它，见[二次开发概览](development.md)。

## 在线试用

[在线体验](https://solutions-cn.nocobase.com/support/)站点运行着带演示数据的 NocoSupport：打开后自动登录，数据只读，每天重置。

要部署你自己的 NocoSupport，见[开始使用](get-started.md)。
