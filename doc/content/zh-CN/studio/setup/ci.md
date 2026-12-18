---
title: 配置检查与预览
description: 以 GitHub 为例，设置仓库检查来源和 PR 预览构建方式。
---

新仓库可以先用「Agent 自检」运行检查，由 Agent 构建 PR 预览。两项设置相互独立。已有 CI 的仓库也可以沿用现有检查。

## 选择检查方式

打开「项目设置 › 代码仓库」，查看目标仓库的「检查」。新仓库保留默认的「Agent 自检」即可。

如果仓库已有 GitHub Actions 工作流，点「修改」，选择「GitHub Actions」并保存。Studio 会从 GitHub 读取检查结果。

![在仓库的「检查」中选择 GitHub Actions](https://static-docs.nocobase.com/studio-guide-zh-checks-20261127-10558ddc7784.webp)

## 选择预览构建方式

1. 回到同一张仓库卡片，修改「预览环境」。
2. 选择「Agent 构建」并保存。Agent 交付时按项目脚本构建部署包并发布预览。无需预览的仓库可以选「不构建」。

![在「预览环境」中单独选择构建方式](https://static-docs.nocobase.com/studio-guide-zh-preview-20261127-121d9c6618de.webp)

## 下一步

配置完成后，[邀请成员](invite.md)加入项目。要调整仓库设置，见[配置仓库检查](../configure/checks.md)和[配置仓库的 PR 预览](../configure/pr-previews.md)。

初始化任务通常直接提交到默认分支。第一个开发任务关联 PR 后，再打开任务的「代码与预览」，核对检查结果和预览对应的提交。已启用预览时，点开[预览应用](../release/previews.md)验证改动。
