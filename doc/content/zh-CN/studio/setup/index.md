---
title: 安装概览
description: 用一条命令在自己的电脑上试用 Studio，或为团队部署 Studio，准备项目、Agent 和检查方式，再邀请团队成员使用。
---

在本机试用 Studio，推荐[一键安装](install.md#一键安装)。为团队部署时，可将安装与配置交给本地的 Claude Code、Codex 等 Coding Agent。

已收到邀请的成员可直接[加入项目](../join/index.md)。

安装前可参考[硬件需求](hardware.md)，按部署方式和预计并发数准备机器。

## 一键试用

```bash
curl -fsSL https://get.nocobase.com/studio | sh -s -- --lang zh-CN --mirror registry.cn-shanghai.aliyuncs.com --npm-registry https://registry.npmmirror.com/
```

安装程序会准备好社区版、本地 Git 服务、运行环境和首个项目。安装完成后，可直接[提交第一个需求](../../getting-started/collaborate-with-studio.md)，无需再执行下方的团队部署步骤。

<span id="交给-agent"></span>

## 让 Agent 部署团队环境

```prompt
请按 https://docs.nocobase.com/zh-CN/studio/setup/ 的团队部署步骤安装 NocoBase Studio，并配置好首个项目。
```

Agent 先检查目标环境，询问缺少的信息，再按下方步骤完成配置和验证。需要本人登录或授权时，按提示操作。

## 选择版本

| 版本 | 适用场景 |
| --- | --- |
| 社区版（CE） | 使用标准或精简流程开发任务，由任务负责人验收交付 |
| 专业版 | 可[分别指定需求负责人和开发负责人](../use/multi-role-workflow.md#requester)。需求负责人确认需求和验收交付，开发负责人启动任务并合并代码 |
| 企业版（EE） | 包含专业版功能，并提供质量管理，可维护核心场景、定期测试、查看报告和跟进问题 |

专业版和企业版的镜像及授权请[联系我们](https://www.nocobase.com/zh-CN/contact/)获取。

## 开始前

为团队部署时，本指南使用 Docker Compose、GitHub 和一台共享运行环境。请准备：

- **Studio 镜像**：社区版镜像为 `registry.cn-shanghai.aliyuncs.com/nocobase/studio-ce:latest`。
- **部署环境**：服务器访问方式和 Studio 访问地址。本机试用无需域名。
- **Git 账号**：可创建仓库、安装 GitHub App 的账号或组织。
- **编码工具与模型账号**：如 Claude Code 或 Codex，可以继续使用已有账号。

软件安装和配置可由 Agent 完成。已有数据库、反向代理、存储或邮件服务时，优先沿用现有配置；缺少必要信息时，由 Agent 询问。

建议将运行环境部署在独立的容器或虚拟机中，与 Studio 隔离。编码工具和执行机都安装在该环境内。

## 准备团队环境

| 步骤 | 结果 |
| --- | --- |
| 1. [部署 Studio](install.md) | 管理员可以登录。专业版和企业版已[激活授权](license.md) |
| 2. [连接 Git 平台](git.md) | Studio 可以创建仓库、提交代码 |
| 3. [接入运行环境](shared-runtimes.md) | 编码工具在线，可以执行任务 |
| 4. [配置 Agent](agents.md) | 调度 Agent 可以分派工作 |
| 5. [创建首个项目](new-project.md) | 应用代码初始化完成 |
| 6. [配置检查与预览](ci.md) | 选择 Agent 自检或 CI，准备验证改动 |
| 7. [邀请成员](invite.md) | 成员收到邀请，可以加入项目 |

## 成员开始工作

成员[接受邀请并登录](../join/sign-in.md)后，按[走完第一个需求](../../getting-started/collaborate-with-studio.md)提交需求、跟进开发并验收结果。使用团队已准备好的运行环境即可。

## 调整配置

| 要调整的内容 | 文档所在板块 |
| --- | --- |
| 模型分工、执行机器、团队技能 | Agent 管理：[配置 Agent 团队](../configure/agents.md)、[运行环境](../configure/runtimes.md)、[技能](../project/skills.md) |
| 检查来源、CI 流水线 | [配置仓库检查](../configure/checks.md) |
| 仓库的 PR 预览方式 | [配置仓库的 PR 预览](../configure/pr-previews.md) |
| 项目资料与成员 | 项目管理：[管理项目](../project/settings.md) |
| Git 连接、其他代码平台 | 系统管理：[代码平台](../configure/git.md) |
| 数据库、访问地址等部署参数 | 参考：[配置项](../reference/config.md) |
