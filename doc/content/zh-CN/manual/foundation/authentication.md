---
title: 身份认证
metaDescription: 了解 NocoBase 3 的身份认证底座：在系统设置中核对生效的登录方式、注册策略、密码找回与会话安全配置，并在个人设置中自助修改密码与管理已登录设备。
---

**身份认证**底座由 `@nocobase/app-plugin-authentication` 插件（基于 Better Auth）提供，回答“当前请求是谁”——负责登录认证、会话维护、命令行设备登录、第三方单点登录（SSO）以及多因素安全校验。登录后能操作什么，由[角色与权限](roles-and-permissions.md)决定。

- **管理员配置总览入口**：**系统设置 › 账号与权限 › 身份认证**（`/settings/authentication`，只读展示当前生效配置与来源）
- **成员自助安全入口**：**个人设置 › 账号 › 账号与安全**（`/me/security`，所有已登录成员可见）

## 系统设置：生效认证总览与四大页签

认证策略属于影响整站安全的核心配置，存储在应用配置（`config.yml`、环境变量与 `server/config/auth.ts`）中并在部署或重启后生效。**系统设置 › 身份认证** 以只读面板清晰呈现当前生效值、每项配置的来源（`config.yml` / `env` / `Code` / `Default`）以及待处理提醒，且永远不会暴露密钥或凭据：

![在系统设置 › 账号与权限 › 身份认证中查看待关注提醒、生效登录方式列表、配置来源以及 OIDC、社交账号、两步验证与通行密钥启用指引](/assets/manual/foundation/authentication-settings.png)

页面顶部的 **待关注提醒（items need attention）** 会自动标出常见生产遗漏（例如尚未配置 `app.publicOrigin` 导致邮件链接和第三方回调地址无法生成，或密码找回未启用）。下方分为四个页签：

### 1. 登录方式（Sign-in methods）

列出全部默认与可扩展的登录入口及开关状态，并在未配置项右侧提供内置的 **How to enable** 指引页：

- **默认已开启**：
  - **密码登录（Password）**：邮箱或用户名 + 密码（`emailAndPassword · username()`）；
  - **命令行设备登录（Command line sign-in）**：供[应用 CLI](../agent/app-cli.md) 通过浏览器 `/device` 页面授权登录（`deviceAuthorization() · bearer()`）；
  - **API 密钥（API keys）**：供脚本、CI 和外部系统以 `x-api-key` 访问接口（详见[API 密钥](api-keys.md)）。
- **按需配置开启**：
  - **单点登录 OIDC（Single sign-on）**：通过 `genericOAuth()` 接入飞书、钉钉、企业微信、Okta、Microsoft Entra ID 等企业身份源；
  - **社交账号（Social accounts）**：接入 Google、GitHub、Microsoft 等常见第三方登录；
  - **两步验证（Two-factor authentication）与通行密钥（Passkeys）**：启用对应的官方 Better Auth 扩展并执行迁移即可开启二次验证码或指纹/安全密钥登录；
  - **LDAP / 平台级单点登录**：可选安装 `@nocobase/app-plugin-auth-ldap` 接入企业 LDAP / Active Directory 目录；在[多应用](../platform/multi-app.md)企业版架构下，可通过平台身份提供方与平台单点登录插件打通主应用与子应用统一登录。

### 2. 注册（Registration）

控制新成员如何获得账号：

- **自助注册（Self-registration）**：默认允许在登录页自助注册（`auth.emailAndPassword.disableSignUp`）。面向内部企业系统，通常建议关闭自助注册，统一改由管理员在[用户](users.md)页发送邀请链接加入；关闭后登录页会隐藏注册入口，服务端也会直接拒绝注册请求。
- **邮箱验证与注册后自动登录**：可按需开启注册邮箱验证（需先配置系统发信渠道）。

### 3. 密码与找回（Password & recovery）

展示密码长度（默认 `8–128` 位）与用户名格式规范，以及 **忘记密码（邮件找回）** 的三项前置就绪检查——**只有同时满足以下三项，登录页才会开放自助找回密码**：

1. 配置开启 `auth.passwordReset.enabled`；
2. 已配置可用的系统发信渠道（`mailers`）；
3. 已设置应用的公开访问地址 `app.publicOrigin`（用于生成重置链接）。

未开启邮件找回时，成员忘记密码可由管理员在[用户](users.md)页手动重置。

### 4. 会话与安全（Sessions & security）

展示当前会话生命周期与 Cookie 安全属性：

- **会话时长**：默认保持登录 `7` 天，活跃使用时最多每天自动续期一次；
- **存储与吊销**：会话默认存储在数据库中（多实例集群可接入 Redis 共享），支持管理员在[用户](users.md)页即时撤销指定成员的所有会话；
- **Cookie 属性**：默认启用 `HttpOnly` 与 `SameSite=Lax`，生产 HTTPS 环境下确保正确配置可信来源与持久加密密钥 `secrets.keys`（重启或多实例必须共享同一密钥，更换当前密钥会使全员重新登录）。

## 个人设置：账号与安全

每个已登录成员都可以通过右上角头像进入 **个人设置 › 账号 › 账号与安全**（`/me/security`），自助管理本人账号安全：

![在个人设置 › 账号与安全中查看当前登录信息、修改个人密码、查看全部已登录设备并一键下线其他设备](/assets/manual/foundation/account-security.png)

- **查看登录凭据与修改密码**：查看用户名与邮箱（如需更改需联系管理员），自助修改登录密码；
- **已登录设备管理（Signed-in devices）**：查看当前全部活跃浏览器与命令行设备会话，支持单独点击 **Sign out** 踢掉某台设备，或点击 **Sign out of all other devices** 一键下线除当前设备外的全部会话；
- **第三方账号绑定**：当应用配置了 OIDC 或社交登录后，成员可在此关联或解绑第三方身份。

## 与 Agent 协作时怎么用

调整认证方式（例如关闭自行注册改为仅邀请制、接入企业飞书/OIDC 单点登录、开启两步验证或通行密钥）时，直接把目标告诉本地 Agent 即可：

```prompt
将应用改为仅允许受邀成员加入（关闭自助注册），并接入飞书 OIDC 单点登录；
保留已有邮箱密码登录、命令行设备登录和 API 密钥，同步更新登录页按钮并在系统设置 › 身份认证中核对无待处理告警。
```

Agent 会按 `nocobase-app-plugin-authentication` Skill 成对修改服务端与客户端认证配置、补充必要迁移并保留已有扩展，不会误删默认的设备登录或 API 密钥能力。改完后打开 **系统设置 › 身份认证** 核对状态与待关注提醒即可验收。

## 相关文档

- 管理成员账号、发送邀请与后台撤销会话：[用户](users.md)
- 为脚本、CI 与外部系统签发受限凭据：[API 密钥](api-keys.md)
- 通过设备登录接入外部编码 Agent：[应用 CLI](../agent/app-cli.md)
- 面向源码开发者的认证配置与扩展指南：[开发 › 身份认证](../../core/using-plugins/authentication/sign-in.md)
