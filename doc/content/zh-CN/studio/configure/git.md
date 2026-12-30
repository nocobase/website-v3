---
title: Git 平台集成
metaDescription: 连接 GitHub、GitLab、Gitee 与 Gitea 平台，配置仓库访问、Webhook、SSH 密钥、Git 凭据使用顺序与个人账号授权。
---

连接代码托管平台后，Studio 可以自动创建和检出仓库、推送开发分支、发起 PR 或 MR，并同步平台 CI 检查结果。团队连接统一在「设置 › 集成 › Git」管理，页面分为「连接」与「SSH 密钥」两个页签。

![管理团队的代码平台连接](https://static-docs.nocobase.com/studio-zh-git-20261111-normal-2x.webp)

## 支持的平台

Studio 支持接入以下四种代码托管平台，各平台的认证方式与执行机所需 CLI 如下：

| 平台 | 支持实例 | 团队连接方式 | 传输协议 | 执行机 CLI |
| --- | --- | --- | --- | --- |
| GitHub | github.com、GitHub Enterprise Server | GitHub App | HTTPS | `gh` |
| GitLab | gitlab.com、自建 GitLab 14.1+ | 群组访问令牌或个人访问令牌 | HTTPS / SSH | `glab` |
| Gitee | gitee.com | 私人令牌 | HTTPS / SSH | `gitee` |
| Gitea | 自建 Gitea | 个人访问令牌（可选 OAuth2） | HTTPS / SSH | `gt` |

如果自建 GitHub Enterprise Server 或 GitLab 的 REST API 路径与默认规则不同，可在 `config.yml` 的 `studio.git.apiBaseUrls` 中按域名覆盖，见[配置项参考](../reference/config.md)。执行机上编码工具与平台 CLI 的安装与检测方法，见[运行环境](runtimes.md)。

添加连接并保存后，在项目的「设置 › 代码仓库」中选择对应仓库即可完成关联；已有仓库的接入步骤见[项目设置](../project/settings.md)。当多个群组共用一台 Git 服务器时，可展开连接卡片上的仓库列表核对每个项目绑定的连接。

## 接入 GitHub

GitHub 与 GitHub Enterprise Server 通过 GitHub App 接入，支持一键创建或手动填写已有 App。

1. 打开「设置 › 集成 › Git」，点击「添加连接」并选择「GitHub」。
2. 选择 App 归属为「我的账号」或「组织」（选择组织时填写组织登录名，即 `github.com/<登录名>`）。
3. 按网络情况选择是否开启 Webhook：Studio 可被 GitHub 直接访问时建议开启；本地试用或内网环境关闭 Webhook，改由 Studio 每分钟轮询。
4. 点击「在 GitHub 上创建」，在跳转页面为 App 命名并确认创建。
5. 将 App 安装到目标账号或组织，并选择仓库授权范围，完成后返回 Studio。

![连接 GitHub 组织并按需开关 Webhook](https://static-docs.nocobase.com/studio-zh-github-connection-20261111-normal-2x.webp)

| 仓库访问范围 | 适用情况 |
| --- | --- |
| All repositories | 需要由 Studio 自动创建新仓库，并覆盖后续新建的仓库 |
| Only select repositories | 只接入指定的已有仓库 |

已有 GitHub App 时，点击「已有 GitHub App？手动填写」录入 App 凭据；同一个 App 安装到多个账号或组织时，可通过「添加安装」继续接入。创建后如果新建仓库未出现在 Studio 列表中，先检查该 App 的安装目标与仓库授权范围。

## 接入 GitLab、Gitee 与 Gitea

### GitLab

推荐使用群组访问令牌（需要群组 Owner 权限；使用 GitLab.com 时需 Premium 或 Ultimate 套餐），也可在 GitLab 14.1 及以上使用有目标仓库权限的群组成员个人访问令牌。

1. 在 GitLab 目标群组进入 **Settings › Access tokens**，新建令牌并勾选 `api` 范围。
2. 按需选择角色：推送分支、创建 MR 和读取流水线需要 **Developer**；需要 Studio 自动为仓库创建 Webhook 时选择 **Maintainer**。
3. 在 Studio 添加 GitLab 连接，填写主机地址、群组路径和令牌。

以仓库 `https://git.example.com/gitlab/inventory-team/warehouse.git` 为例：

| Studio 字段 | 填写示例 |
| --- | --- |
| 主机 | `https://git.example.com/gitlab`，保留 GitLab 的部署路径 |
| 群组 | `inventory-team`，填仓库所属群组的 URL 路径；子群组填写完整路径，例如 `inventory-team/apps` |
| 连接名称 | 便于团队识别的名称，例如「库存团队」 |

![填写 GitLab 主机地址与群组的完整路径](https://static-docs.nocobase.com/studio-zh-gitlab-20261119-c0ec43b2e2.webp)

保存后核对连接卡片上的群组名称和令牌到期时间，再回到项目中关联仓库。

### Gitee

在 gitee.com 使用有目标仓库权限的账号创建私人令牌，勾选 `user_info`、`projects`、`pull_requests` 和 `hook` 权限，并在 Studio 中添加 Gitee 连接。当前仅支持 gitee.com，合并请求采用 squash 合并。

### Gitea

在 Studio 添加 Gitea 连接时，填写实例地址（包含部署路径，不包含 `/api/v1`）与专用账号的个人访问令牌。

- 令牌权限需要包含 `write:user`、`write:organization`、`write:repository` 和 `write:issue`。
- 账号需要有目标仓库的访问权限；需要自动创建 Webhook 时还需仓库管理员权限。
- 目标仓库需启用 squash 合并。

如需成员通过浏览器 OAuth2 授权登录 Gitea，可在 Gitea 创建 OAuth2 应用，并将 Studio 表单中显示的回调地址、客户端 ID 与密钥填入连接配置。

## Webhook 配置

当代码托管平台可以访问 Studio 的 HTTPS 地址时，建议开启 Webhook 实时接收 PR、MR、标签推送和 CI 检查更新。如果 Studio 仅部署在内网或本机、代码平台无法回调，请关闭该连接的 Webhook，Studio 会改为每分钟轮询一次状态。

连接卡片会展示连接状态、可访问仓库数和 Webhook 状态。注意在平台访问令牌过期前及时更新凭据，避免流水线同步、版本识别和任务检出中断。

## SSH 密钥管理

GitLab、Gitee 和 Gitea 连接支持将克隆方式切换为「SSH」，用于执行机拉取与推送代码；PR/MR 与 CI 检查状态仍通过平台 API 凭据查询。

1. 在「设置 › 集成 › Git」新建或编辑连接，将克隆方式选为「SSH」。
2. 选择已有密钥，或在「SSH 密钥」页签点击「新建密钥」并填写名称。
3. 复制生成的公钥，添加到代码平台上有目标仓库读写权限的机器人账号中。
4. 保存新连接时 Studio 会自动测试 SSH；编辑已有连接时点击「测试 SSH 连接」，通过后保存。原有项目无需重新关联仓库。

![在 Git 设置的「SSH 密钥」页签新建共用密钥](https://static-docs.nocobase.com/studio-zh-ssh-20261126-8d7f477b7c.webp)

如果连接卡片显示「SSH 待测试」，请核对公钥所属账号的仓库权限以及仓库的 SSH 地址，再重新点击「测试 SSH 连接」。

<span id="git-credential-order"></span>

## Git 凭据使用顺序

Agent 在任务或「我的会话」中执行 Git 操作（以及调用 `gh`、`glab`、`gt`、`gitee` 等平台 CLI）时，按以下顺序使用凭据：

| 场景 | 使用顺序 | 说明 |
| --- | --- | --- |
| 已接入 Studio 的仓库（任务，或已选项目的会话） | **1. 个人 Git 授权 → 2. 团队/组织 Git 连接** | 优先使用任务负责人或会话发起人在「个人设置 › Git」配置的凭据；未配置时使用「设置 › 集成 › Git」中的团队连接。不会使用执行机本机的 Git 登录态。 |
| 未接入 Studio 的仓库（未选项目的会话，或未绑定连接的外部仓库） | **执行机本机已有的 Git 凭据** | Studio 不为这类仓库下发凭据，直接使用运行环境机器上已配置的 Git 与 CLI 登录态。 |

对已接入 Studio 的仓库，如果已绑定的个人 Git 授权过期、被撤销，或缺少目标仓库写权限，写操作会直接报错提示修复，不会静默改用团队连接，也不会回退到执行机本机凭据。

## 个人账号授权开关

默认情况下，成员未在个人设置中绑定个人 Git 账号时，其发起的 Agent 任务会以团队连接的身份推送代码并创建 PR 或 MR。

如需让成员以自己的 Git 身份提交和发起 PR/MR，可在对应团队连接中启用个人授权：

- **允许个人令牌**：开启后，成员可在「个人设置 › Git」粘贴个人访问令牌，Studio 会使用该令牌以成员本人身份操作仓库。关闭后，成员无法通过个人令牌授权。
- **OAuth / 验证码授权**：GitHub App 填写 Client ID 与 Client secret（或在 GitHub App 中开启 Device Flow）、Gitea 配置 OAuth2 应用后，成员可通过浏览器登录或设备验证码授权个人账号。

已连接的个人账号仍需具备目标仓库的对应写权限；仅具备只读权限的个人账号无法推送分支或创建 PR/MR。
