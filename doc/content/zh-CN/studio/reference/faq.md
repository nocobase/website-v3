---
title: 常见问题
metaDescription: 优先借助本地 Coding Agent 定位问题，并按安装与登录、运行环境与并发、Git 平台与预览三大场景快速排查 Studio 常见异常。
---

遇到报错、任务卡住或预览无法打开时，先交给已连接 Studio 的本地 Coding Agent 查状态与日志，再对照下方按场景整理的排查清单定位根因。

## 优先直接问本地 Coding Agent

如果你已按[用本地 Agent 运维 Studio](../admin/local-agent-ops.md)搭好本地运维入口（或按[在本地 Coding Agent 中使用](../join/local-agent.md)接好 `nb-studio`），不需要手工翻找界面和命令行——直接把报错现象、任务编号和界面复制的「请求 ID」发给本地 Coding Agent，让它调用 `nb-studio` 拉取任务状态、运行记录、执行机状态和脱敏诊断日志一起分析（切勿在提示词中粘贴密码、令牌或密钥）：

```prompt
任务 PM-12 在执行机上卡在排队状态，刚才界面报错的请求 ID 是 req_xxx。帮我用 nb-studio 查一下这个任务、相关运行环境和最近的运行记录，告诉我卡在哪里以及该怎么处理。
```

遇到跨服务端与执行机的复杂异常时，按以下三步配合诊断日志包查因：

1. 点击报错详情中的「复制请求 ID」，记下任务编号、涉及的运行环境与发生时间。
2. 在「设置 › 诊断 › 日志」或通过 `nb-studio logs export` 导出自动脱敏后的服务端与运行环境日志包，详见[诊断日志](../admin/logs.md)。
3. 用 `nb-studio logs timeline` 按请求 ID 合并多端时间线，并把生成的 `timeline.jsonl` 交给本地 Coding Agent 分析。

## 安装与登录

| 现象 | 检查与处理方法 |
| --- | --- |
| 打开域名看不到登录页 | 确认访问路径包含 `/main/`（如 `https://studio.example.com/main/`），并检查容器健康状态与反向代理转发规则，见[部署 Studio](../setup/install.md) |
| 初始管理员无法登录 | 核对首次初始化时设置的 `INITIAL_ADMIN_USERNAME` 与密码；后续修改该环境变量不会重置已有账号 |
| 容器反复重启 | 运行 `docker compose logs --tail=100 studio`，重点核对 `config.yml` 语法、数据库连接与 `storage` 目录写权限 |
| CLI 批准后仍未登录 | 保持终端里的 `nb-studio login` 命令处于运行状态，直到浏览器批准完成；验证码过期后重新执行获取新码 |
| 邀请邮件提示未发送 | 先在弹窗中复制邀请链接发给成员应急，再检查 `config.yml` 中的 `app.publicOrigin`、`mailers` 及 `users.invitations.mailer`，详见[通知配置](../admin/notifications.md#邀请邮件) |
| 看不到部分高级功能入口 | 确认当前账号在目标项目中具备相应角色与页面访问权限（见[成员与角色](../admin/members-and-roles.md)）；质量管理模块同时受实例版本与项目访问权限控制，见[质量管理](../quality/overview.md) |

## 运行环境与并发

| 现象 | 排查与处理方法 |
| --- | --- |
| 运行环境显示离线 | 在执行机上以运行服务的系统用户执行 `nocobase-runner status`，检查后台服务进程、网络连通性与 Studio 地址 |
| 编码工具未安装或未登录 | 切换到运行服务的系统用户完成编码工具安装与登录，再回到 Studio「运行环境」页面重新检测 |
| 终端可用，但后台服务找不到工具 | 在工具可正常执行的终端重新运行 `nocobase-runner service install`，重新捕获 `PATH` 和代理变量 |
| 任务处于「待规划」不自动推进 | 先点击「开始」交由调度 Agent 推进；同时检查前置任务、项目初始化状态与队列原因 |
| 有其他空闲执行机但任务仍在排队 | 在[我的任务](../use/my-tasks.md#agent-queue)的「Agent 队列」视图查看等待原因；检查原执行机是否满载、同一任务是否仍有步骤在运行，或可用执行机中是否有已登录目标工具与模型的在线机器。调优规则见[运行环境调优](../configure/runtime-tuning.md) |
| 执行机在线但状态为「已暂停」 | 查看状态旁的「磁盘不足」「内存紧张」或「CPU 过载」标签，按[运行环境调优](../configure/runtime-tuning.md)恢复条件处理；磁盘不足时可通过 `nocobase-runner gc` 清理旧工作目录。团队执行机建议至少 **16 核 / 32 GB 内存 / 200 GB 磁盘**，本机试用建议 **并发 2 / 8 GB 内存** 起步，见[硬件与容量规划](../setup/hardware.md) |
| 编码工具额度耗尽或限流 | 有明确重置时间时任务会自动等待恢复；连续三次限流失败后，负责人可选择继续、更换 Agent 或更换执行机，未推送代码仍保存在原执行机工作目录，详见[跟进进展](../use/follow-progress.md) |

## Git 平台与预览

### GitHub、GitLab 与仓库权限

- **内网环境 Webhook 报错**：代码平台无法回调内网地址时，在「设置 › 集成 › Git」中关闭该连接的 Webhook，改由 Studio 每分钟轮询。
- **新建仓库未出现在列表**：检查 GitHub App 的安装范围是否为「All repositories」或是否已手动勾入该仓库，随后在[项目设置](../project/settings.md)中关联。
- **个人 Git 账号无法推送 PR**：个人账号只有目标仓库只读权限或授权过期时，写操作会直接报错，不会静默改用团队连接。请补充仓库写权限、重新授权，或解除个人绑定以改用团队连接。
- **在执行机上登录了 Git / CLI 但未生效**：对已接入 Studio 的仓库，Agent 只按「个人 Git 授权 → 团队/组织连接」取用凭据，不会使用执行机本机登录态；仅未接入 Studio 的仓库或无项目会话才会使用执行机本机凭据，详见[Git 凭据使用顺序](../configure/git.md#git-credential-order)。

| GitLab 现象 | 排查重点 |
| --- | --- |
| 保存连接时提示令牌看不到群组 | 对照仓库 URL 核对 GitLab 部署子路径与群组完整路径拼写；检查令牌所属群组、有效期及是否勾选 `api` 范围 |
| 连接显示正常，检出时报 `HTTP Basic: Access denied` | 展开连接卡片的仓库列表，确认项目绑定的连接与克隆方式；如启用了个人 Git 授权，同时核对个人账号对该私有仓库的权限 |
| 任务提示平台 CLI 未找到（如 `glab: command not found`） | 在实际执行任务的机器上，以运行服务的系统用户检查对应 CLI 是否可用，并重新运行 `nocobase-runner service install` 刷新服务 `PATH` |
| 能看到检查失败但读不到作业日志 | 确认失败项来自 GitLab CI，且项目路径、MR 编号与所用账号具备读取流水线权限；必要时可直接在执行机上用 `glab ci get --merge-request <MR编号> -R <仓库路径>` 和 `glab ci trace <作业ID> -R <仓库路径>` 验证权限 |
| 手动关联 MR 提示无法读取或缺少检查结果 | 核对仓库路径与 MR 编号是否正确，并确认 Studio 的 GitLab 连接具备读取该 MR 及流水线的权限 |

其他平台的令牌范围、SSH 密钥测试、凭据优先级与个人授权开关见[Git 平台集成](../configure/git.md)。

### 检查、PR 预览与交付

- **看不到检查结果**：先核对仓库选择的检查来源（代码平台 CI、外部 CI 与 Agent 自检相互独立，不会混用），见[仓库检查](../configure/checks.md)。
- **没有生成 PR 预览**：确认任务未开启「不需要预览环境」且 PR 未打 `no-preview` 标签，再核对仓库构建方式、当前最新提交的构建记录及 CI 到 Studio 的网络连通性，见[PR 预览](../configure/pr-previews.md)。
- **部署报 `BUILD_TARGET_MISMATCH`**：说明上传的构建产物与目标托管环境的系统平台或 Node.js 版本不兼容；按报错提示中的目标架构与 Node.js 版本重新构建并上传。
- **PR 已合并但任务未完成**：等待下一次 Webhook 或轮询同步，并检查该任务关联的所有 PR 是否都已合并；存在冲突、草稿或未通过必需检查时需先解除阻塞。
- **部署停在「等待审批」或生产版本未更新**：受保护环境需由环境审批人批准；生产部署完成后需在项目发布页登记生产版本以更新交付状态，详见[发布概览](../release/overview.md)。
