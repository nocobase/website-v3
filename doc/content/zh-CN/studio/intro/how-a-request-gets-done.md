---
title: 一个需求怎样完成
description: 以供应商评分与分级为例，了解需求确认、Agent 开发、检查评审、验收与版本交付的完整过程。
---

采购团队希望在基于 NocoBase Core 的供应商管理应用中增加评分与分级。采购主管周航负责确认业务规则和验收，Agent 团队负责设计、开发、测试与评审。

> 按交付准时率、质量合格率和价格给供应商评分，分为 A、B、C 三级；C 级供应商下单前需要采购经理审批。

::figure request-lifecycle | 从需求确认到版本交付，决策与执行记录关联到同一个任务

## 明确需求与验收标准

周航在「我的会话」中与 Runner Agent 讨论需求。Agent 查看现有供应商模块，确认评分权重和新供应商的定级方式：

- **评分权重**：交付准时率 40%、质量合格率 40%、价格 20%。
- **新供应商**：默认 B 级，合作满三个月后按评分重新定级。

Agent 创建任务 **PUR-23「供应商评分与分级」**，写入业务规则和验收场景。周航点击「开始执行 1 个任务」，由调度 Agent 接手推进。

![Runner Agent 将确认后的规则整理为任务，周航确认后开始执行](https://static-docs.nocobase.com/studio-zh-req-session-20261111-normal-2x.webp)

周航是任务负责人，可以继续在会话中跟进进展，也可以在任务中补充要求。其他创建方式见 [提出需求](../use/raise-a-request.md)。

## 分派方案设计

改动涉及供应商数据和订单审批，调度 Agent 先安排 Claude 设计方案。交接内容包括需求、知识库中的采购制度与评分表，以及需要验证的业务场景。

方案需要明确评分如何计算、等级如何保存，以及怎样接入已有审批流程。后续开发和评审也由调度 Agent 根据各 Agent 的能力分派。

![调度 Agent 将方案设计交给 Claude，并附上业务资料和验证要求](https://static-docs.nocobase.com/studio-zh-req-dispatch-20261111-normal-2x.webp)

## 确认审批规则

现有采购制度规定，超过 5 万元的订单需要采购经理审批。Agent 需要确认新规则与金额门槛的关系：C 级供应商的小额订单是否也要审批？

调度 Agent 将任务设为「阻塞中」，在「需要你」卡片中提出问题。周航从「我的任务」回复：

> C 级供应商的订单不论金额都要审批，其他供应商仍按金额。

规则确认后，调度 Agent 安排 Codex 开发。

![「需要你」卡片列出待确认的审批规则，任务等待周航回复](https://static-docs.nocobase.com/studio-zh-req-blocked-20261111-normal-2x.webp)

## 开发业务功能

Codex 在运行环境中开发，基于 Core 的数据和权限能力扩展供应商模块，调整订单审批逻辑，并补充测试。代码提交到任务分支后创建 PR，Studio 将 PR 关联到 PUR-23。

![任务顶部显示当前执行的 Agent、运行环境和下一步安排](https://static-docs.nocobase.com/studio-zh-req-now-20261111-normal-2x.webp)

## 检查与评审

代码仓库的 CI 运行检查和测试。这次测试发现：新供应商的等级为空，没有按约定默认为 B 级。调度 Agent 将问题交回 Codex，修复后重新检查。

检查通过后，Claude 评审评分逻辑、审批规则和测试覆盖。开发、修复与评审的结果都保存在任务动态中。相关机制见 [PR 检查与代码评审](../project/checks-and-review.md)。

![Codex 修复新供应商的默认等级问题，Claude 完成独立评审](https://static-docs.nocobase.com/studio-zh-review-thread-20261111-normal-2x.webp)

## 验收交付结果

检查与评审通过后，任务进入「待验收」。调度 Agent 提交交付报告，说明改动、验证结果和遗留问题。周航依据报告和验收标准确认结果。

![交付报告汇总业务改动和验证结果，负责人可合并或退回修改](https://static-docs.nocobase.com/studio-zh-req-accept-20261111-normal-2x.webp)

周航从任务打开 [PR 预览](../release/previews.md)，给一家 C 级供应商创建 1 万元订单，确认订单进入采购经理审批。这个项目由 CI 运行检查，预览方式在[仓库设置](../configure/pr-previews.md)中指定。

![任务中的 PR 预览提供构建状态、访问入口和登录信息](https://static-docs.nocobase.com/studio-zh-req-preview-20261111-normal-2x.webp)

结果符合要求，周航点击「合并」，任务变为「已完成」。若不符合要求，可选择「退回修改」并说明问题，由调度 Agent 安排后续修复。操作说明见 [任务验收](../use/accept.md)。

## 发布版本与记录上线

合并后，项目已配置的 CI 将改动部署到测试环境。项目负责人在「发布」页确认待发布任务，将供应商评分与分级纳入 **v1.4.0**。

团队完成生产部署后，在 Studio 记录生产版本为 v1.4.0。Studio 将版本与任务关联，标出这次改动已上线。版本、制品和上线记录的管理方式见 [发布概览](../release/overview.md)。

![「发布」页关联测试环境、v1.4.0 版本和生产版本记录](https://static-docs.nocobase.com/studio-zh-supplier-releases-20261111-normal-2x.webp)

## 为后续需求保留项目经验

Agent 将已确认的审批规则写入 [项目记忆](../project/project-memory.md)，并记录评分权重的资料来源。记忆随代码一起评审和合并，供后续任务读取。

![项目记忆保存 C 级供应商的审批规则，以及评分权重的资料来源](https://static-docs.nocobase.com/studio-zh-supplier-memory-20261111-normal-2x.webp)

后续开发「按供应商等级调整付款周期」时，Agent 可以复用这些规则、资料和已有测试。更换负责人或执行 Agent 后，项目背景仍可延续。

## 周航做了什么

周航提出需求、确认评分规则，在开发前回答审批问题，最后核对交付报告并试用，确认结果后合并。方案设计、编码、测试、修复和评审由 Agent 团队完成。

执行过程中，周航可以随时在任务中补充要求、查看进展，见 [跟进进展](../use/follow-progress.md)。
