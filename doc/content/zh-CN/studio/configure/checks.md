---
title: 仓库检查
metaDescription: 为代码仓库选择 PR 检查来源、配置分支自动化规则，并将外部 CI 检查结果与日志链接上报到 Studio。
---

合并代码前，Studio 会把关联 PR 的自动化检查结果和构建日志汇总到任务页中，供负责人验收决策。每个代码仓库的检查来源与 [PR 预览](pr-previews.md)构建方式相互独立，可按团队已有的 CI 基础设施自由组合。

## 选择检查来源

打开项目的「设置 › 代码仓库」，在目标仓库的「检查」行点「修改」，选择检查结果来源并保存：

| 检查来源 | 适用场景 | 结果如何进入 Studio |
| --- | --- | --- |
| Agent 自检（默认） | 新仓库或尚未建设独立 CI 的项目 | 开发 Agent 运行项目脚本，通过 `nb-studio check report` 上报结果 |
| 代码平台 CI | 仓库已有 GitHub Actions、GitLab CI 等流水线 | Studio 直接从关联 PR / MR 读取平台检查状态 |
| 外部 CI | 检查运行在 Jenkins 等独立 CI 系统中 | 流水线执行时向 Studio 上报状态和构建日志链接 |

![在仓库的「检查」中选择 GitHub Actions](https://static-docs.nocobase.com/studio-guide-zh-checks-20261127-10558ddc7784.webp)

## 分支自动化规则

在同一张仓库卡片的「分支规则」中，可以控制检查结果与合并冲突发生时的自动化处理：

- 必需检查失败时，是否自动唤醒调度 Agent 安排修复。
- 检查全部通过后，是否自动继续推进后续步骤。
- PR 出现合并冲突时，是否自动安排修复。
- 指定哪些检查仅作为「参考检查」——参考检查失败不会阻止 Studio 内的正常合并；未列出的检查默认按必需检查处理。

代码平台自身的分支保护规则始终生效。如果关闭了自动唤醒，需要继续处理时在任务中评论即可重新唤起调度 Agent。

## 外部 CI 上报

在仓库「检查」中选择「外部 CI」后，可以复制面板里的提示词交给本地 Coding Agent 自动修改仓库，也可以展开手动配置接入。以 Jenkins 为例：

1. 在面板中生成仓库 CI 密钥（仅显示一次，默认有效期 90 天）。在 Jenkins 为该流水线添加 **Secret text** 凭据，ID 填 `nb-studio-api-key`。
2. 将面板生成的 `ci/nb-studio-check.sh` 提交到仓库，并参考生成的 `Jenkinsfile` 将环境变量和检查阶段并入现有流水线：`NB_STUDIO_URL` 指向执行机可访问的 Studio 地址，`NB_STUDIO_API_KEY` 从上一步的凭据读取。生成的脚本会在执行机缺少 CLI 时自动从 `NB_STUDIO_URL` 下载并安装匹配版本的 `nb-studio`。
3. 按项目实际测试命令调整检查阶段，每个希望在 Studio 中单独展示的检查使用独立名称。例如运行名为 `test` 的检查：

```bash
sh ci/nb-studio-check.sh test pnpm test
```

脚本会先上报 `pending`，再按命令退出码上报成功或失败，并附上 Jenkins 构建日志链接。提交改动并运行 PR 流水线后，在任务的「代码与预览」中核对当前提交是否已出现 `test`（显示「还没收到上报」表示所选来源尚未推送结果）。

使用其他独立 CI 时，在面板切换为「其他 CI」，沿用同一上报脚本，并将本次构建的日志地址传给 `BUILD_URL`。如果 CLI 无法自动识别仓库或提交，在脚本的 `nb-studio check report` 调用中显式传入 `--repository` 和 `--sha`。
