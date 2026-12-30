---
title: 数据模型
description: NocoSupport 的主要数据表：客户与服务、工单与时间线、任务与审批、渠道、Agent 与知识，以及它们之间的关系。
---

NocoSupport 的数据表都在应用的主数据库中，由 `database/main/migrations/` 中的迁移创建。下面按业务列出主要的表；完整的字段可以在 **系统设置 › 数据库** 中只读浏览，或在 `database/main/collections/` 中查看生成的定义。

## 客户与服务

| 表 | 内容 |
| --- | --- |
| `companies` | 客户公司 |
| `contacts` | 联系人，属于一家公司；开通了工单中心的联系人关联一个登录账号 |
| `services` | 服务目录：工作时间、各优先级的时限和快超时 |
| `companyServices` | 公司购买的服务及其生效日期和到期日期 |

## 工单

| 表 | 内容 |
| --- | --- |
| `tickets` | 工单：编号、标题、公司、联系人、来源、优先级、负责人、服务，以及保存下来的 SLA 时限和到期时间 |
| `ticketEntries` | 工单时间线：客户消息、回复、内部备注和活动 |
| `ticketSubstatuses` | 五个工单状态 |
| `tags`、`ticketTags` | 标签，以及工单和标签的关系 |
| `ticketParticipants` | 工单的参与人 |
| `ticketNextResponses` | 每一轮下次响应的时限和结果 |
| `assignmentRules` | 分配规则 |

工单和时间线的写入都经过应用的服务，时间线上的每一条都记录是谁写的；不要绕过服务直接改这些表。

## 任务与审批

| 表 | 内容 |
| --- | --- |
| `tasks`、`taskEntries` | 任务和任务的评论、活动 |
| `ticketTaskLinks` | 任务和工单的关联 |
| `issueLinks` | 任务跟随的外部事项，以及最近一次读到的内容 |
| `approvalFlowDocuments`、`approvalFlowTasks`、`approvalFlowEvents` | 审批、由谁处理，以及处理经过，属于审批插件 |

## 渠道

| 表 | 内容 |
| --- | --- |
| `supportMailboxes`、`supportMailThreads`、`supportMailMessages` | 客服邮箱、邮件往来和每封邮件 |
| `supportFormRequests` | 网页表单的请求 |
| `supportApiClients`、`supportWebhookDeliveries` | API 接入和 Webhook 的投递记录 |
| `support<平台>Connections` | 各平台连接上 NocoSupport 自己的设置，例如 `supportGithubConnections` |
| `messaging*` | 聊天平台的群、会话、消息和待发的回复 |
| `supportImPeople`、`supportImChatContacts` | 聊天中的人对应哪位联系人 |
| `channelNotificationRules` | 工单推送的规则 |

## Agent 与知识

| 表 | 内容 |
| --- | --- |
| `supportAgentRuns` | 每一次 Agent 运行：能力、触发方式、状态、用到的技能版本和是谁开启的设置 |
| `supportAgentSuggestions` | Agent 的产出和人的决定，例如采纳、修改或驳回 |
| `supportAgentGroups` | 同类工单的分组 |
| `supportKnowledgeGaps` | 知识缺口 |
| `supportKnowledgeSources`、`supportKnowledgePages` | 外部文档的来源和读到的页面 |
| `supportInsights` | 每周洞察 |
| `supportTranslations`、`supportTextTranslations` | 消息和内容的译文 |
| `supportEvalRuns`、`supportEvalJobs` | 评测记录和在页面上发起的评测 |
| `supportSettings` | NocoSupport 的设置，例如 Agent 的开关和档位 |

知识库文章本身保存在知识库插件的表中，模型服务和技能保存在 Agents 插件的表中。

## 演示数据

`supportDemoRecords` 和 `supportDemoState` 记录演示数据创建了哪些记录，供演示模式重置时精确清除。
