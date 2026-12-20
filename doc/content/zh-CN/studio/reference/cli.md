---
title: nb-studio 命令
description: 安装和使用 Studio CLI，查询当前版本提供的命令。
---

`nb-studio` 供本地 Coding Agent、脚本和 CI 调用 Studio。业务命令由登录的 Studio 提供，随服务端版本和调用身份变化。

执行机的注册、日志、更新和卸载命令，见 [nocobase-runner 命令](../reference/runner.md)。

## 安装与登录

在账户菜单打开「在 Agent 中使用 Studio」，把安装指令交给本地 Coding Agent，见[在本地 Agent 中使用](../join/local-agent.md)。需要 Node.js 24 或更高版本。

安装后登录，地址包含 `/main`：

```bash
nb-studio login --server https://studio.example.com/main
nb-studio whoami
nb-studio skills install
```

登录期间保持命令运行，在浏览器核对验证码并批准。无浏览器的机器可加 `--no-browser`，从另一台设备打开批准地址。

## 查找命令

```bash
nb-studio docs
nb-studio issue --help
nb-studio quality --help
nb-studio whoami --missing
```

`docs` 查看当前命令，`--help` 查看参数。`whoami --missing` 按所需权限列出不可用命令。加 `--json` 获取结构化输出。

| 分组 | 用途 |
| --- | --- |
| `issue`、`comment`、`attachment` | 任务、讨论和附件 |
| `project`、`label` | 项目、成员和标签 |
| `project-manager`、`agent`、`runtime` | 调度、Agent 与运行环境 |
| `skill`、`variable`、`run` | 技能、变量和运行记录 |
| `kb`、`memory` | 知识库与项目记忆 |
| `git`、`pr`、`commit` | 仓库、PR 和检查 |
| `report` | 任务交付、执行机分配和用量统计 |
| `quality` | 项目测试、报告、核心场景、指标和跟进任务 |
| `app`、`deploy`、`preview`、`env`、`release`、`build` | 应用、环境、制品和交付 |
| `conversation` | Runner Agent 会话 |
| `user`、`access`、`api-key` | 授权范围内的管理操作 |

## 查看执行机分配统计

有报告查看权限的成员可以用以下命令统计跨执行机运行的任务数。

```bash
nb-studio report metrics
```

在输出的 `Runners` 行中，`single-runner` 表示全程使用同一台执行机的任务占比。`workers single-runner` 只统计执行 Agent，排除调度 Agent 临时换机的影响。

如果两项占比分别为 80% 和 100%，说明有些任务的调度 Agent 换过机器，但每个任务的执行 Agent 始终在同一台机器上工作。

有权查看全部运行记录的成员还可以看到重复保留的工作目录数量、多余副本数和占用空间。

## 查看和重试 PR 预览

例如，先查看任务 `PM-12` 的预览状态，核对应用 ID 和部署的提交。部署失败时，解决报错后重试。将 `shop-pr-42` 换成查询到的应用 ID。

```bash
nb-studio preview status --issue PM-12
nb-studio preview retry PM-12 shop-pr-42
```

仓库使用 Agent 构建时，私人会话中的 Agent 也可以为指定任务发布预览。发起人需要任务编辑、应用创建和部署权限。将 `PR_HEAD_SHA` 设为 PR 最新提交的完整哈希，`--file` 指向该提交的部署包。

```bash
nb-studio deploy --preview --issue PM-12 --sha "$PR_HEAD_SHA" --file storage/exports/dist.tar.gz
```

## 多个 Studio

```bash
nb-studio profile list
nb-studio profile use <profile-name>
nb-studio logout
```

脚本或 CI 可通过 `NB_STUDIO_SERVER` 和 `NB_STUDIO_API_KEY` 指定服务器与密钥，不需要浏览器登录。将密钥放在 CI 的密钥管理中，见[API 密钥](../admin/api-keys.md)。

## 更新

```bash
nb-studio update --check
nb-studio update
```

更新来自当前 Studio，并同步已安装的技能。CLI 登录批准和 Git 平台授权仍需在对应网页完成；Agent 运行身份不能替人验收或合并 PR。
