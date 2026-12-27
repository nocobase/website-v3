---
title: PR 预览
metaDescription: 为代码仓库选择 PR 预览构建方式，通过 Agent 或 CI 自动发布在线预览应用，并在验收时打开、重试或按需跳过预览。
---

启用 PR 预览后，Studio 会为每个开放 PR 自动部署可访问的在线预览应用，并在任务页直接提供访问入口与初始账号，让产品、业务和研发在合并代码前实测改动效果。每个仓库的预览构建方式与[仓库检查](checks.md)相互独立。

![从任务打开预览，或查看预览应用的初始账号](https://static-docs.nocobase.com/studio-zh-preview-20261218-1286b52765.webp)

## 选择构建方式

打开项目的「设置 › 代码仓库」，在目标仓库的「预览环境」行点「修改」，选择预览构建方式并保存：

| 构建方式 | 适用场景 | 发布方式 |
| --- | --- | --- |
| Agent 构建 | 未搭建 CI 或希望由开发 Agent 一并验证预览的项目 | Agent 按仓库 `README` 或 `AGENTS.md` 中的应用目录、构建命令与产物路径打包，通过 `nb-studio deploy --preview --file <部署包路径>` 发布 |
| CI 构建 | 已有 GitHub Actions、Jenkins 等 CI 流水线的仓库 | CI 为每个 PR 构建部署包并调用 CLI 发布，使用仓库 CI 密钥（可复用外部 CI 检查密钥） |
| 不构建 | 类库、脚本等无需在线运行预览的仓库 | 不为该仓库创建预览应用 |

![在「预览环境」中单独选择构建方式](https://static-docs.nocobase.com/studio-guide-zh-preview-20261127-121d9c6618de.webp)

任务首次通过「Agent 构建」创建预览应用时，发起人需具备创建应用权限。如果预览托管环境已上报运行平台与 Node.js 版本，Studio 会自动生成对应目标架构的构建命令；即使 CI 执行机运行在其他系统上，也要保留命令中的 `--target` 和 `--node-version`。

## 通过 CI 发布预览

### GitHub Actions

1. 选择「CI 构建」，切换到「GitHub Actions 工作流」，选择 PR 触发条件和目标预览托管环境，填写应用目录（根目录填 `.`，子目录填相对路径如 `apps/shop`）并核对应用 ID。
2. 将面板提示词交给有仓库权限的 Coding Agent，或展开手动配置将生成的工作流放入 `.github/workflows/`；在仓库 Actions secrets 中将密钥保存为 `NB_STUDIO_API_KEY`。
3. 打开或更新 PR，构建发布成功后，可在仓库的「构建记录」中核对应用和提交。

![在「CI 构建」中查看仓库密钥和流水线配置](https://static-docs.nocobase.com/studio-guide-zh-ci-build-20261127-83f163c60fa7.webp)

### Jenkins 或其他 CI

1. 在「其他 CI」页签复制「构建并发布」命令到 PR 流水线，配置 `NB_STUDIO_URL` 和 `NB_STUDIO_API_KEY`，在执行机安装 `nb-studio` 后执行登录：

   ```sh
   printf '%s' "$NB_STUDIO_API_KEY" | nb-studio login --server "$NB_STUDIO_URL" --api-key-stdin
   ```

2. 将 `PR`、`SHA`、`CI_RUN_URL` 分别设为 PR 编号、最新提交哈希和构建日志地址。脚本会先上报构建状态，再向 Studio 确认该 PR 是否需要预览。
3. 将项目构建命令填入脚本条件分支（例如面向 Node.js 24 的 Alpine Linux ARM64 预览环境，执行 `pnpm build --target linux-arm64-musl --node-version 24 --tar` 并将 `--file` 指向 `storage/exports/dist.tar.gz`）。保留条件判断，以便 Studio 跳过预览时自动跳过构建和部署。

<span id="pr-previews"></span>

## 打开与重试预览

**打开预览验证**：

1. 打开任务的「代码与预览」，找到目标 PR。
2. 核对预览对应的提交是否与 PR 最新提交一致；如有新提交，等新构建发布后再验证。
3. 点开预览应用。需要登录时，有任务编辑权限的成员可在任务顶部的 PR 行点「账号」复制初始管理员凭据。

在预览应用中对照交付报告逐项验证后，回到[验收与合并](../use/accept.md)决定合并或退回。采用「Agent 构建」且任务需要预览时，Agent 会带上本地验证的插件与示例数据构建预览并在部署后登录核对；关联的每个开放 PR 都具备最新提交的预览后，才允许提交验收。

**闲置休眠与自动回收**：预览应用在闲置后会自动停止或休眠以释放内存，下次访问时自动唤醒（休眠后首次唤醒需要重新解压准备，耗时略长）。PR 合并或关闭后，对应预览应用会自动回收，生命周期策略见[托管环境](../admin/environments.md#预览应用生命周期)。

**排查与重试部署**：预览部署失败时，打开「代码与预览」查看原因；若是缺少环境变量，补齐后重试；如果刚切换过构建方式，需按当前方式重新上传部署包。使用「Agent 构建」时，也可以在私人会话中提供任务编号让 Agent 发布或重试，或使用 `nb-studio preview status` 与 `nb-studio preview retry` 处理，见 [nb-studio 命令](../reference/cli.md#常用业务命令分类)。

## 跳过预览

对于文档修改、底层重构等无需运行预览应用的改动，可以按任务或按 PR 跳过预览：

- **按任务跳过**：有任务编辑权限的成员可在任务属性中开启「不需要预览环境」（已有预览会保留）。在「Agent 构建」下，提交验收不再强制要求最新预览；在「CI 构建」下，生成的工作流在下一次触发时自动跳过构建与部署（一个 PR 关联多个任务时，只要其中一个任务开启该选项，CI 就会跳过）。
- **按 PR 跳过**：在代码平台的 PR 上添加 `no-preview` 标签，CI 流水线同样会跳过为该 PR 构建预览。
