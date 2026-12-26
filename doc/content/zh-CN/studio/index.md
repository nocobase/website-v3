---
title: Studio 是什么
metaDescription: NocoBase Studio 是面向团队的 AI 开发治理平台，组织 Claude Code、Codex、OpenCode 等 Coding Agent 协同完成设计、开发、测试、评审与版本交付。
---

NocoBase Studio 是面向团队的 AI 开发治理平台。它把 Coding Agent、项目管理、代码评审、质量测试与版本交付整合到同一套流程中，让业务和研发团队在统一规范下持续开发和维护业务系统。

![Studio 组织 Agent 推进多个应用的开发与交付，新需求与反馈持续进入任务](https://static-docs.nocobase.com/studio-zh-architecture-20261119-58581f0dbf.svg)

## 核心能力

本地使用 Coding Agent 可以提升个人开发效率，但团队长期维护多个业务系统时，分散的个人会话往往会带来需求不清、交接频繁、规范漂移和经验流失。Studio 通过四项能力把个人 AI 编程升级为团队协作交付：

- **多 Agent 协同交付**：接入 Claude Code、Codex、OpenCode、Pi 等编码工具与多家厂商模型，由调度 Agent 按特长分派设计、开发、测试与跨模型独立评审。
- **需求到上线全链路可见**：成员通过「我的会话」或任务列表提出需求，讨论记录、Agent 交接、运行日志、PR 检查、预览应用和交付报告全部归档在同一条任务中。
- **持续质量管理**：围绕核心业务场景执行功能、权限、安全、性能、代码质量与用户体验六个维度的自动化实测，问题自动登记为跟进任务形成修复闭环。
- **规范沉淀与交付洞察**：用技能统一开发与评审规范，用知识库与项目记忆沉淀业务规则，通过交付效率和用量统计持续优化团队吞吐与成本。

<figure class="map concept-map" aria-label="项目组织任务与代码，Agent 和运行环境提供执行能力，技能与资料提供共同背景">
<div class="row"><div class="box brand"><b>项目</b><span>组织相关任务、代码仓库与团队资料</span></div></div>
<div class="down">任务与代码关联到同一项目</div>
<div class="row c2"><div class="box human"><b>任务</b><span>需求、负责人、进展与交付结果</span></div><div class="box"><b>代码仓库</b><span>代码、PR 与版本</span></div></div>
<div class="down">Agent 团队执行任务，提交代码改动</div>
<div class="row c2"><div class="box agent"><b>Agent</b><span>调度 Agent 分派，执行 Agent 完成步骤</span></div><div class="box agent"><b>运行环境</b><span>提供编码工具、模型与执行资源</span></div></div>
<div class="row"><div class="box knowledge"><b>技能 · 知识库 · 项目记忆</b><span>为 Agent 提供开发规范、业务资料与项目经验</span></div></div>
</figure>

## 人与 Agent 的分工

在 Studio 中，人负责把握业务方向、确认关键规则、验收交付结果和决定发布时机；方案设计、编码实现、自动化验证、缺陷修复与独立代码评审交由 Agent 团队完成。

::figure roles | 人掌握决策与验收，调度 Agent 组织执行 Agent 完成任务

遇到需要业务拍板的规则或方案取舍时，调度 Agent 会暂停当前步骤并向负责人提问；自动检查与独立评审全部通过后，再整理交付报告提交验收。完整过程见[一个需求怎样完成](intro/how-a-request-gets-done.md)。

## 与 NocoBase 底座的关系

Studio 负责组织 Agent 团队开发和交付应用；业务应用本身基于 [NocoBase](../manual/index.md) 底座构建。NocoBase 提供用户、权限、组织架构、审批与文件等通用业务能力，Agent 在此基础上专注实现具体业务模块与界面。

<figure class="map studio-architecture" aria-label="团队通过 Studio 调度 Agent 开发基于 NocoBase 的业务应用">
<div class="row"><div class="box team"><b>你的团队</b><span>提出需求 · 确认规则 · 验收与发布</span></div></div>
<div class="down">通过 Studio 推进任务</div>
<div class="delivery"><div class="delivery-title"><b>NocoBase Studio</b><span>管理开发与交付</span></div><div class="row c2"><div class="box"><b>调度 Agent</b><span>分派任务 · 跟进结果 · 提请决策</span></div><div class="box"><b>执行 Agent</b><span>设计 · 开发 · 测试 · 评审</span></div></div><div class="delivery-tools">项目与任务 · Git 与 CI/CD · 技能与项目记忆</div></div>
<div class="down">开发、验证与交付</div>
<div class="application"><div class="app-title"><b>你的业务应用</b><span>业务功能与界面</span></div><div class="core-base"><b>NocoBase</b><span>数据 · 权限 · 审批 · 文件</span></div></div>
</figure>

## 版本说明

Studio 与业务应用均支持私有部署在企业自有服务器上，代码、凭据与业务数据完全归企业所有，编码工具与大模型按需自由选择：

| 版本 | 适用场景 |
| --- | --- |
| 社区版（CE） | 免费使用，提供标准与精简开发流程及核心团队协作交付能力，由任务负责人验收交付 |
| 专业版 | 扩展[多角色协作](use/multi-role-workflow.md)与自定义开发流程，支持分别指定需求负责人与开发负责人 |
| 企业版（EE） | 包含专业版全部能力，新增持续[质量管理](quality/overview.md)，支持核心场景维护、多维度实测与质量趋势追踪 |

## 下一步

- [本机快速体验](setup/quick-try.md)：在自己电脑上几分钟跑起 Studio 社区版试用环境
- [生产环境部署](setup/install.md)：在自有服务器上正式部署 Studio 并接入本地 Agent 运维
- [一个需求怎样完成](intro/how-a-request-gets-done.md)：通过完整示例直观了解从提需求到上线的全过程
- [我的会话](join/runner-agent.md)：在网页内与 Runner Agent 讨论需求并一键创建任务
