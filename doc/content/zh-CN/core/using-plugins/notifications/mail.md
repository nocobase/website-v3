---
title: "邮箱"
description: "连接用户邮箱，收发邮件、同步历史并集成邮箱工作台与团队邮箱。"
deprecated: true
---

## 提供的能力

`@nocobase/app-plugin-mail` 面向成员连接的个人工作邮箱，提供账户授权、邮件同步、阅读、撰写、发送、草稿、附件、团队邮箱与发送记录。找回密码、邮箱验证与用户邀请通过应用发件服务（`mailers`）发送，业务通知通过[通知渠道](providers.md)发送；需要读取成员邮箱或以成员连接的账户发信时使用本插件。

Client 插件自动注册 **邮箱**（`/mailboxes`）、**团队邮箱**（`/mailboxes/team`）、**邮箱设置**（`/mailboxes/accounts`）与 **系统设置 › 通信 › 邮箱**（`/settings/mail`）四个页面，同时导出客户端和可复用组件供业务页面嵌入。

## 使用场景与示例

### 示例：在客户详情中查看往来邮件

1. 成员从邮箱侧边栏底部进入 **邮箱设置** 连接邮箱并选择首次同步的日期边界。
2. 等待同步完成，确认目标邮件已经进入本地数据。
3. 应用通过 `MailClient.listMessages({ participant: 'alice@example.com' })` 查询往来邮件，或用 `participant: '@example.com'` 匹配一个精确域名。
4. 使用邮箱组件展示记录；需要发信时让用户选择可发送的身份，核对真实发送结果。

`participant` 精确匹配 From、To、Cc 的实际地址，域名不包含子域名，不扩展用户的邮箱权限，也不临时查询尚未同步的远端历史。关键字模糊搜索使用独立的 `q`。

**开发提示词**（交给当前应用目录中的 Coding Agent）：

```prompt
请使用邮箱插件，在客户详情页展示当前成员与该客户邮箱或公司域名的往来邮件，支持直接套用模板发信并用返回的 submission ID 关联客户活动记录。只显示当前成员自己有权看到的已同步邮件。
```

**完成标志**：客户详情展示该用户已同步的对应邮件，发送结果能关联到准确记录，其他用户邮箱不可访问。

## 重要原理与实现

以下是实现本例时的接入位置与预期界面变化；它们是开发说明，具体文件名沿用当前应用结构。

| 接入位置 | 代码或配置变化 | 界面与行为变化 |
| --- | --- | --- |
| server/config/mail.ts 与应用配置组合 | 接入 `mailConfig`，在线添加或在 `mail.providers` 声明服务商 | 邮箱授权与同步使用真实配置 |
| client/plugins.ts 导航选项 | 注册 `mail()`，按需通过 `routes` 控制主菜单入口 | 内置四页可用，成员可连接邮箱并在工作台收发 |
| 客户详情与发信回调 | 查询 `participant`，记录 submission ID | 只展示已同步且有权读取的邮件，发送结果可追踪 |

### 接入与配置

注册 Client、Server 插件并执行迁移。显式组合 Mail 配置：

```ts
// server/config/mail.ts
import { mailConfig } from '@nocobase/app-plugin-mail/server';
export default mailConfig;
```

在应用 `defaultAppConfigs()` 中以 `mail` 键接入上述工厂并更新配置类型。管理员可直接在 **系统设置 › 通信 › 邮箱** 中在线添加 Gmail、Microsoft 365 与 IMAP / SMTP 服务商（凭据保存在配置存储中）；`mail.providers` 作为可选的配置起点，自定义服务商类型仍写在配置中。

使用 OAuth 时需在提供方登记回调地址，回调与发起授权的浏览器及当前用户通过短期 HttpOnly Cookie 绑定，因此回调地址与发起请求需处于同一主机。`mail.oauthReturnUrl` 默认为 `/mailboxes/accounts`（**邮箱设置**）；若隐藏或移动了该页面，再显式修改 `mail.oauthReturnUrl`。

内置凭据存储使用 `secrets.keys` 加密 OAuth 令牌与 IMAP / SMTP 密码（可通过 `nocobase secrets rotate` 轮换）。IMAP / SMTP 未开启隐式 TLS 时要求 STARTTLS，且默认拒绝回环、内网、链路本地与云元数据地址（返回 `MAIL_HOST_NOT_ALLOWED`）；需要连接明文或内网中继服务器时，仅可通过部署配置 `mail.imapSmtp.allowPlaintext`（`MAIL_IMAP_SMTP_ALLOW_PLAINTEXT`）与 `mail.imapSmtp.allowedPrivateHosts`（`MAIL_IMAP_SMTP_ALLOWED_PRIVATE_HOSTS`）放开。运行时保存的推送 Webhook 地址须使用 `app.publicOrigin`；Gmail 推送可配置 `mail.gmailPushAudience` 与 `mail.gmailPushServiceAccount` 改用 Pub/Sub OIDC 令牌验签。

### 内置页面与扩展

Client 插件默认注册四个页面，可通过 `routeComponentOverrides` 按路由名整页替换：

| 路由名 | 路径 | 位置 | 权限要求 |
| --- | --- | --- | --- |
| `mail` | `/mailboxes` | 主导航 **邮箱** | `page:mail.workspace/access` |
| `mailTeam` | `/mailboxes/team` | 邮箱侧边栏底部的 **团队邮箱** | `page:mail.team/access` |
| `mailAccounts` | `/mailboxes/accounts` | 邮箱侧边栏底部的 **邮箱设置** | `mail.workspace/use` |
| `mailSettings` | `/settings/mail` | **系统设置 › 通信 › 邮箱** | `page:settings.mail/access` |

旧地址 `/mail`、`/mail/team`、`/mail/accounts` 和 `/me/mail` 会带着查询参数和锚点重定向到对应页面。

传入 `mail({ workspaceRoutes: false })` 可关闭 `/mailboxes`、`/mailboxes/team`、`/mailboxes/accounts` 三个页面和这些重定向；传入 `mail({ routes: { mail: false, mailTeam: false } })` 仅隐藏主导航入口而保留路由与权限。需要自行组装页面或嵌入业务模块时，可从 `/client` 与 `/client/components` 复用：

- `MailAccountsPage`、`MailWorkspacePage`（自组装工作台时通过 `accountsHref` 指向账户页）；
- `MailClient`、`mailClientToken`：调用 `/api/mail`；
- `/client/components`：写信编辑器、邮件列表、会话、标签、签名等组件。

接口权限按资源划分：`mail.workspace`（`use`、`send`，其中所有 `/api/me/mail/*` 个人邮箱接口也要求 `mail.workspace/use`）、`mail.team`（`view`、`process`，团队邮箱不展示成员草稿、备注、待办与标签）、`mail.admin`（`read`、`manage`）与 `mail.settings`（`manage`）。

## AI 开发的约束与验证

### 本插件的开发约束

- 系统设置与团队邮箱不代替用户授权连接；查询保留邮箱权限，`participant` 不扩大访问范围。
- 精确地址与域名匹配和模糊 `q` 分开，不将未同步邮件描述成查询不到的远端数据。
- 检查 OAuth 返回路径、同步范围与发送状态，结果未知时先核实具体 submission，避免重复发信。

### 验证与扩展

检查授权回调、首次同步、收发、草稿和附件，并区分已提交、失败与结果未知。若需把发送结果关联到业务记录，应使用返回的具体 submission ID，避免取“最新一条历史记录”。`GET /api/mail/conversations` 按会话分页，`MailMessageList` 改用 `rows`（旧的 `messages` 属性已弃用）。

服务端使用 `/server` 的 `mailServiceToken`；自定义服务商通过 `mailProviderRegistryToken` 注册。不同服务商能力不同，界面应按能力展示。已有邮件数据升级时，检查相应版本的迁移要求，参与人索引或 IMAP 位置迁移可能需要停写维护窗口。

相关文档：[通知渠道](providers.md)、[身份认证](../authentication/sign-in.md)、[管理插件](../../developing-apps/manage-plugins.md)。

上述检查是接入后的验收要求，不表示本文已完成运行验证。让 Agent 报告实际改动、执行过的检查和未验证项；项目指引、Skills 与通用检查流程见[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)和[测试](../../developing-apps/testing-and-acceptance.md)。

源码依据：[插件公开入口与实现](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-mail)。
