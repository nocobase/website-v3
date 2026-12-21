---
title: 常见问题与排错
description: 排查安装、Git、运行环境、任务和交付中的常见问题。
---

可以把现象、相关任务和错误信息交给本地 Coding Agent 排查。不要在提示词中粘贴密码或令牌。已连接 Studio 的 Agent 可用 `nb-studio` 查询状态。

## 安装与登录

| 问题 | 检查方法 |
| --- | --- |
| 看不到登录页 | 使用 `https://studio.example.com/main/`，检查容器健康和反向代理 |
| 初始账号无法登录 | 核对部署时的 `INITIAL_ADMIN_USERNAME` 与密码；修改环境变量不会重置已有账号 |
| 容器反复重启 | 查看 `docker compose logs --tail=100 studio`；检查配置文件、数据库连接和 storage 写权限 |
| CLI 批准后未登录 | 保持登录命令运行，过期后用新验证码重试 |

安装步骤见[部署 Studio](../setup/install.md)，密码恢复见[通知与推送](../admin/notifications.md)。

看不到「需求负责人」或「质量」时，先核对当前 Studio 的[版本](../setup/index.md#选择版本)。要查看项目质量数据，还需有该项目的访问权限。

## Git 连接

GitHub 拒绝内网 Webhook 地址时，关闭 Webhook，使用轮询。新仓库创建后不可见时，检查 GitHub App 的安装范围，将仓库加入授权后按[已有仓库](../project/settings.md#接入已有仓库)接入。

个人 Git 账号只有只读权限时，不能推送 PR。为该账号授予仓库写权限，或按团队安排使用工作区连接。详见[代码平台](../configure/git.md)。

### 排查 GitLab 仓库和流水线

| 现象 | 先检查什么 |
| --- | --- |
| 保存时提示令牌看不到群组 | 从仓库 URL 核对 GitLab 的部署路径和群组拼写。检查令牌所属群组、有效期及 `api` 范围 |
| 连接显示正常，检出却报 `HTTP Basic: Access denied` | 展开连接卡片的仓库列表，核对项目实际使用的连接和克隆地址。使用个人 Git 授权时，也检查该账号对这个私有仓库的权限 |
| 任务提示 `glab: command not found` | 在任务实际使用的执行机上，用运行服务的系统用户检查 `glab --version` 和服务的 PATH |
| 能看到检查失败，读不到日志 | 先确认失败项来自 GitLab CI。让 Agent 在该仓库的任务运行中查询 MR 流水线，再按作业 ID 读取日志。返回 404 时，核对项目路径、编号和本次任务使用的账号权限 |
| 手动关联 MR 时提示无法读取 | 核对仓库路径和 MR 编号，再确认 Studio 的 GitLab 连接能读取该 MR。MR 不存在或凭据无法读取时，Studio 不会保存关联。若关联成功但缺少检查结果，检查该连接读取流水线的权限。 |

例如，查看 `inventory-team/warehouse` 的 MR 12 和其中的作业 345。替换为实际编号：

```bash
glab ci get --merge-request 12 -R inventory-team/warehouse
glab ci trace 345 -R inventory-team/warehouse
```

## 运行环境与任务

| 现象 | 下一步 |
| --- | --- |
| 环境离线 | 在机器上运行 `nocobase-runner status`，检查服务与网络 |
| 工具未安装或未登录 | 用运行服务的系统用户安装和登录，再重新检测 |
| 终端可用，后台找不到工具 | 在正确终端运行 `nocobase-runner service install` |
| 任务不开始 | 查看状态、前置任务、初始化进度和队列等待原因 |
| 其他执行机空闲，任务仍在排队 | 在 [Agent 队列](../use/my-tasks.md#agent-queue)查看等待原因。检查原执行机是否满载，或同一任务是否还有步骤在运行。详见[任务如何选择运行环境](../configure/runtimes.md#runtime-selection) |
| 执行机在线，但状态为「已暂停」 | 查看状态旁的「磁盘不足」「内存紧张」或「CPU 过载」标签。打开「系统资源」，按[资源阈值](../configure/runtimes.md#设置资源阈值)下方的恢复条件排查。磁盘不足时可[清理工作目录](../configure/runtimes.md#检查与维护) |
| 多次运行后暂停 | 查看是否达到任务运行上限，确认问题后继续 |
| 工具额度耗尽 | 有明确重置时间时，任务等待额度恢复。连续三次因限流失败后，负责人可选择继续、更换 Agent 或更换执行机。未推送的改动仍保留在原执行机 |

待规划任务先点「开始」。共享运行环境忙碌时，任务可能正常排队。具体状态见[跟进任务](../use/follow-progress.md)。

想用的模型一直排队时，检查开发负责人能使用哪些执行机。这些机器中至少有一台需要在线、已登录对应工具和模型，并有空闲执行名额。

Studio 报错时，复制错误详情中的请求 ID，连同任务编号、执行机和发生时间交给管理员。管理员可导出对应时段的 Studio 和执行机日志。GitLab 流水线的作业日志需在 GitLab 中查看。

## 检查、预览与合并

没有检查结果时，先核对仓库选择的检查来源。代码平台 CI、外部 CI 和 Agent 自检互不混用，见[配置仓库检查](../configure/checks.md)。

没有预览时，先看任务是否开启「不需要预览环境」，再核对[仓库的构建方式](../configure/pr-previews.md)和当前提交。使用 CI 时，还要检查构建记录、流水线到 Studio 的网络和 PR 上的 `no-preview` 标签。

出现 `BUILD_TARGET_MISMATCH` 时，部署包与目标环境不兼容。复制错误中给出的命令，按目标平台和 Node.js 版本重新构建并上传。

PR 冲突、草稿或检查尚未结束时，先解决阻塞。失败或缺失检查的强制合并需要相应权限，代码平台保护规则仍有效。

已在 Git 平台合并但任务未更新时，等待同步，并检查所有关联 PR 是否都已合并。

## 邮件与交付

邀请结果显示「邮件未发送」时，可先复制邀请链接。检查 `config.yml` 中的 `app.publicOrigin` 和发件服务。若密码重置邮件能收到，但邀请邮件收不到，再检查 `users.invitations.mailer` 是否指定了其他服务。见[邀请邮件](../admin/notifications.md#邀请邮件)。

部署显示「等待审批」时，请环境审批人在收件箱核对应用和制品。生产部署完成后，需要负责人[记录生产版本](../project/release.md#记录生产版本)，发布页才会更新交付标记。
