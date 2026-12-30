---
title: 准备首个项目
metaDescription: 完成 Studio 部署与本地 Coding Agent 接入后，连接代码平台、接入共享运行环境、确认调度 Agent 并创建初始化首个项目。
---

完成[生产环境部署](install.md)并按[用本地 Agent 运维 Studio](../admin/local-agent-ops.md)搭好本地运维入口后，按以下四步打通代码仓库、共享执行机、调度 Agent 与首个项目。

![在项目列表管理业务应用、查看任务进度与新建项目](https://static-docs.nocobase.com/v3/studio/projects-list-zh-20261225.webp)

## 交给本地 Coding Agent 推进（推荐）

连接 Git（包括 GitHub、GitLab、Gitea、Gitee）、通过 SSH 接入与调优运行环境、确认调度 Agent 以及创建并跟踪首个项目初始化，均可通过 `nb-studio` 与 SSH 交由本地 Coding Agent 协助完成；你只需在浏览器点一下 GitHub App 授权（使用 Token 连接时只需提供 Token）或在执行机上完成编码工具首次登录。

```prompt
请阅读 https://docs.nocobase.com/zh-CN/studio/setup/new-project/ ，帮我完成 Studio 的首个项目准备：
1. 用 nb-studio 检查或连接我的 Git 平台（<GitHub / GitLab / Gitea / Gitee，以及账号或地址>），验证仓库访问正常；
2. 通过 SSH 检查并接入我的共享执行机 <runner-1>，确认已安装并登录所需编码工具且状态在线；
3. 检查调度 Agent 的首选与备选模型配置；
4. 创建首个项目 <项目名称> 并跟踪「初始化项目」任务完成，确认仓库检查与 PR 预览开关符合预期。
```

下文保留每一步的界面操作与核对标准，供人工操作或结果确认使用。

## Git 平台集成

使用 Token 认证（GitLab、Gitea、Gitee 或 GitHub Token）时，可直接让本地 Coding Agent 运行 `nb-studio git connection create` 创建连接并校验连通性；在界面配置时，打开「设置 › 集成 › Git」，点击「添加连接」并选择「GitHub」（使用 GitLab、Gitee 或 Gitea 见[Git 平台集成](../configure/git.md)）：

1. 选择授权给「我的账号」或目标「组织」；内网或本机试用无法接收公网回调时，可先关闭 Webhook 改由定时轮询。
2. 点击「在 GitHub 上创建」，按提示创建并安装 GitHub App，在「Repository access」中选择「All repositories」，以便 Studio 自动创建和访问后续新仓库。
3. 返回 Studio，确认连接卡片显示「已连接」及可访问仓库数量。

## 接入共享运行环境

准备一台独立的 Linux 或 macOS 执行机（建议按[硬件与容量规划](hardware.md)准备 16 核 / 32 GB / 200 GB 以上规格，Windows 使用 WSL），确认已为运行后台服务的非 root 用户安装 `Node.js 24+`、`pnpm 11.11+`、`Git`、对应代码平台 CLI（如 `gh`）以及至少一个编码工具（如 Claude Code、Codex、OpenCode 或 Pi）。

在 Studio 打开「Agent 管理 › 运行环境」：

1. 点击「添加运行环境」，「使用范围」选择「共享」。
2. 勾选执行机上准备好的编码工具，首次测试可先保守设置「最大并发数」，点击「生成安装命令」。
3. 将生成的安装命令交给[本地 Coding Agent](../admin/local-agent-ops.md#高频运维场景)通过 SSH 远程执行（或直接在执行机终端运行），等待列表状态变为「在线」且工具显示「已登录」。

> [!TIP] 建议在同一台执行机上安装两家或多家工具
> 接入共享执行机时，最好把调度、开发和独立交叉评审会用到的两家或多家编码工具装在同一台机器上。这样同一个任务在不同环节切换模型时，可以直接复用同一套代码目录与依赖，不用在每台机器上重复拉起环境，省时间也省资源。

生产共享运行环境上线后，建议同步按[运行环境调优](../configure/runtime-tuning.md)完成系统层参数优化；更多设置见[运行环境](../configure/runtimes.md)。

## 确认调度 Agent

运行环境上线后，常用「编码工具 · 模型」组合会自动上报并加入团队。打开「Agent 管理 › Agent」：

1. 检查列表中的「在哪跑」已关联刚接入的共享运行环境，首次使用保留默认分工即可。
2. 在页面上方的「调度 Agent」卡片点击「设置」，为「首选」选择一个擅长规划与推理的可用 Agent；有多个可用模型时建议同时配置「备选」并保存。

![为调度 Agent 设置首选和备选模型](https://static-docs.nocobase.com/studio-zh-coordinator-20261111-normal-2x.webp)

自定义模型分工与运行上限见 [Agent 团队配置](../configure/agents.md)。

## 创建首个项目

打开「开发 › 项目」，点击「新建项目」（创建者默认成为项目负责人）：

1. 填写项目名称与描述（例如「供应商管理」）。
2. 「代码位置」选择「新建仓库」，选定已连接的 Git 账号或组织、填写未被占用的仓库名并保留「私有仓库」。
3. 初始化方式选择「NocoBase 应用」，应用模板保留「默认模板」，点击「创建」。

![新建私有仓库，使用 NocoBase 默认模板初始化应用](https://static-docs.nocobase.com/studio-zh-new-project-20261111-normal-2x.webp)

创建后，Studio 会自动生成一条「初始化项目」任务：调度 Agent 分派执行 Agent 初始化 NocoBase 应用代码、安装依赖并推送到默认分支。确认以下三点即表示项目就绪：

- 「初始化项目」任务状态变为「已完成」；
- 代码仓库默认分支已包含完整的 NocoBase 应用代码；
- 项目概览页不再显示「完成项目初始化」提示。

![项目概览中的任务进度与设置入口](https://static-docs.nocobase.com/studio-zh-supplier-overview-20261111-normal-2x.webp)

如需接入已有仓库，创建项目时选择已有仓库且不勾选初始化即可，详见[管理项目](../project/settings.md)。

初始化完成后，可在「项目设置 › 代码仓库」中按需核对两项独立开关：

- **检查**：默认「Agent 自检」，无需额外 CI 即可在交付前跑通检查；已有 GitHub Actions 等流水线时可切换为平台 CI，见[仓库检查](../configure/checks.md)。
- **预览环境**：需要验收人在合并前直接试用界面时设为「Agent 构建」，无需预览的仓库可设为「不构建」，见 [PR 预览](../configure/pr-previews.md)。

项目初始化完成后，可以直接前往[我的会话](../join/runner-agent.md)或[提出需求](../use/raise-a-request.md)开始交付需求；需要邀请其他成员加入时，前往[成员与角色](../admin/members-and-roles.md)。
