---
title: "身份认证"
description: "配置应用登录、会话、注册与密码找回。"
deprecated: true
---

## 提供的能力

`@nocobase/app-plugin-authentication` 将 Better Auth 接入应用，提供登录身份、会话、认证客户端和服务端认证中间件。它回答“当前是谁”；该用户能进行哪些操作由[权限管理](../authorization/permissions.md)决定。

插件自动注册 **系统设置 › 账号与权限 › 身份认证**（`/settings/authentication`）与 **个人设置 › 账号 › 账号与安全**（`/me/security`）两页；登录、注册和密码找回页面由应用维护，业务操作权限由授权插件决定。

## 使用场景与示例

### 示例：只允许受邀成员加入

1. 在 **系统设置 › 账号与权限 › 身份认证 › 注册** 中关闭 **允许自己注册**（也可以通过应用配置关闭）。
2. 将应用注册入口与配置状态同步，不只隐藏一个按钮。
3. 使用[用户管理](users.md)发送邀请，让新成员通过邀请页创建账号。
4. 分别检查访客、已登录成员、被停用用户的页面和接口行为。

内置密码找回邮件使用应用发件服务（`mailers`），按 `auth.passwordReset.mailer` → 内联 `auth.email` → 旧版 `emailChannel`（已弃用）→ `mailers.default` 顺序在每次发信时选择。启用 `auth.passwordReset.enabled`、配置应用公开地址（`app.publicOrigin`）和可用发件服务后，再结合 `usePasswordResetCapability()` 展示入口；应用也可以提供自己的 `sendResetPassword` 回调。邮箱验证在代码未提供发送回调时，使用与找回密码相同的发件服务。在设置页开启 **通过邮件找回密码** 或 **验证邮箱** 时，缺少发件服务或 `app.publicOrigin` 会被拒绝；尚未配置发件服务时，页面会引导前往 `/settings/notifications?add=email` 添加邮件渠道。跨域部署需配置可信来源，不能绕过请求来源检查。

**开发提示词**（交给当前应用目录中的 Coding Agent）：

```prompt
帮我把这个应用改成只允许受邀成员加入：关闭自助注册并隐藏对应页面入口，保留已有登录方式和会话配置。如果需要开启密码找回，先确认公开地址和发件服务已经配置好，再显示找回入口。
```

**完成标志**：直接自行注册请求被拒绝，受邀用户仍可登录并按原有权限访问。

## 重要原理与实现

以下是实现本例时的接入位置与预期界面变化；它们是开发说明，具体文件名沿用当前应用结构。

| 接入位置 | 代码或配置变化 | 界面与行为变化 |
| --- | --- | --- |
| client/config/auth.ts、server/config/auth.ts | 保留并组合匹配的认证扩展，调整注册与找回配置 | 登录方式与可用入口一致 |
| 应用登录、注册、找回页面 | 沿用模板页面，按能力显示操作 | 不再出现不可用的注册或找回入口 |
| 受保护路由与接口 | 接入登录检查，再执行业务授权 | 访客被正确引导，直接 API 调用也受保护 |

### 接入与配置

默认模板已在 Client 和 Server 注册认证插件，并在 `client/config/auth.ts`、`server/config/auth.ts` 组合认证配置。修改现有配置时保留应用需要的扩展，避免用一个示例覆盖整个 `plugins` 数组。

| 配置或文件 | 用途 |
| --- | --- |
| `server/config/auth.ts` | 使用 `defineAuthConfig` 组合登录方式与服务端扩展 |
| `client/config/auth.ts` | 注册与服务端匹配的客户端扩展 |
| `authentication({ signInButtons, signInMethods })` | 声明登录页渲染的第三方按钮与插件登录入口，与 **登录方式** 页签保持一致 |
| `auth.emailAndPassword.enabled` | 是否启用邮箱密码登录 |
| `auth.emailAndPassword.disableSignUp` | 是否关闭自行注册 |
| `secrets.keys` / `SECRETS_KEYS` | 提供持久密钥，认证插件从中派生签名与加密密钥 |
| `auth.passwordReset.enabled` / `auth.passwordReset.mailer` | 开启邮件找回密码及指定发件服务（环境变量 `AUTH_PASSWORD_RESET_MAILER`；`emailChannel` 已弃用，`auth.email` 仅做兼容） |

认证所需表由插件迁移维护。登录、注册、密码找回等页面属于应用源码，使用现有模板页面时应先检查其路由和实际启用的登录方式。

**系统设置 › 账号与权限 › 身份认证** 包含 **登录方式**（表格展示各方式状态及 `incompleteProviders` 缺项）、**注册**、**密码与找回**、**会话与安全** 四个页签。后三个页签支持在线编辑，由环境变量、代码或 `config.locked` 固定的项以及关闭配置存储时的所有项均以只读方式展示来源。后台接口如下：

- `GET /api/authentication/settings`：需要 `authentication.settings` 的 `read` 权限，返回生效配置、每项的 `editable` 标记、可选发件服务列表、`security.blockedAccounts` 和 `incompleteProviders`。
- `PATCH /api/authentication/settings`：需要 `read` 与 `configure` 权限，仅提交修改字段并携带配置 `revision`（并发冲突返回 `409 CONFIG_REVISION_CONFLICT`）；`passwordResetMailer`、`invitationMailer` 传 `null` 恢复默认选择。

### 在页面和接口中使用

客户端从 `/client` 使用 `useAuthentication()` 读取会话和加载状态，使用 `useAuthenticationClient()` 调用认证客户端。页面用 `auth: 'required'` 声明需要登录，访客页面按应用路由约定配置。

服务端从 `/server` 取得 `authenticationToken`，通过认证服务的 `required()` 中间件保护接口；业务权限在认证之后检查。只隐藏登录后的菜单不能保护 API。

## AI 开发的约束与验证

### 本插件的开发约束

- 客户端与服务端扩展成对修改，持久密钥和可信来源沿用部署配置。
- 关闭注册要检查直接注册请求；密码找回和邮箱验证要检查实际投递与链接，不只检查按钮。
- 测试会话恢复、退出和被停用身份，业务接口在认证之后继续执行授权。

### 常见问题

- **安装后没有登录页**：页面由应用负责，检查应用自身路由和模板页面。
- **重启后会话异常**：检查各实例是否使用同一组持久认证密钥，以及会话存储配置。
- **登录成功仍无权访问**：检查业务授权，登录不自动赋予管理权限。
- **需要脚本调用 API**：参阅 [API 密钥](api-keys.md)，不要把浏览器会话处理复制成另一套认证机制。

通用安装与迁移操作见[管理插件](../../developing-apps/manage-plugins.md)。

上述检查是接入后的验收要求，不表示本文已完成运行验证。让 Agent 报告实际改动、执行过的检查和未验证项；项目指引、Skills 与通用检查流程见[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)和[测试](../../developing-apps/testing-and-acceptance.md)。

源码依据：[插件公开入口与实现](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-authentication)。
