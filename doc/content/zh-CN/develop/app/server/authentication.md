---
title: 认证
metaDescription: "在 NocoBase 3 服务端集成四档路由认证守卫、声明式热更新 auth.authenticators（含内置双因素认证、通行密钥插件与专业版飞书/钉钉/企业微信插件）、API 密钥与服务账号、用户管理与用户范围选择器，以及 LDAP、验证码与企业版平台 SSO 扩展。"
---

NocoBase 3 默认模板将身份认证、API 密钥与成员管理拆分为三个预装启用的核心插件，回答「请求者是谁」以及「使用什么凭证访问」；登录后的页面准入、操作与行级数据边界由 [授权](authorization.md) 负责。

> [!TIP]
> 管理员在后台界面配置认证方式与维护成员，见 [身份认证](../../../manual/foundation/authentication.md) 与 [用户](../../../manual/foundation/users.md)；前端读取会话、调用登录动作 Hook 与配置页面路由守卫，见 [认证与授权](../client/auth.md)。

## 核心插件与职责边界

| 预装插件 | 插件负责 | 应用负责 |
| --- | --- | --- |
| `@nocobase/app-plugin-authentication` | Better Auth 运行时，`user`、`session`、`account`、`verification`、`deviceCode`、`twoFactor` 迁移，`/api/auth/*` 与 `/api/authentication/*`，可弹出 `/settings/authentication` 与 `/me/security`，客户端会话与登录 Hook | `server/config/auth.ts`、`client/config/auth.ts`、访客页面（`/login`、`/register`、`/forgot-password`、`/reset-password`、`/device`）、`secrets.keys` 及额外 Better Auth 插件迁移 |
| `@nocobase/app-plugin-api-keys` | `apikey` 表迁移、个人与系统 API 密钥接口、`/settings/api-keys` 与个人密钥面板、`requireSignInSession()` 与密钥服务 Token | `server/config/api-keys.ts`、按需调整有效期与闲置禁用策略、物理删除用户时清理关联密钥 |
| `@nocobase/app-plugin-users` | `/api/users/*`、`/api/users/invitations/*`、`/api/users/me/preferences/*`、`/api/users/scopes/*`，可弹出 `/settings/users` 与 `/invite/:token`，默认 `app` 角色范围 | `server/config/users.ts`、自定义 `UserRoleScope`（含删除清理）、以 `userId` 关联的业务资料表、示例演示账号 |

## 保护路由与读取会话

### 四档认证守卫

挂载在 `/api` 下不会自动认证，前端路由守卫也仅用于导航体验。每个受保护的服务端接口都必须显式挂载对应档位的认证中间件：

| 守卫组合 | 允许的凭证类型 | 拒绝状态码与适用场景 |
| --- | --- | --- |
| `auth.required({ scopedKeys: true })` | 浏览器 Cookie、CLI Bearer、已授权作用域/系统 API 密钥、Agent `runToken` | 常规业务 API；未放行 `scopedKeys` 返回 `403 SCOPED_KEY_FORBIDDEN` |
| `auth.required()` | 浏览器 Cookie、CLI Bearer、未限权个人密钥（仅当开启 `allowSameAsMe`） | 拒绝所有作用域密钥、所有服务账号密钥与 Agent `runToken`（`403 SCOPED_KEY_FORBIDDEN`） |
| `auth.required()` + `requireSignInSession()`（`@nocobase/app-plugin-api-keys/server`） | 浏览器 Cookie、CLI Bearer | 拒绝一切 API 密钥（含未限权个人密钥，返回 `403 API_KEY_SESSION_FORBIDDEN`）；适用于个人偏好与安全设置接口 |
| `auth.required()` + `requireBrowserSession(auth)`（`@nocobase/app-plugin-authentication/server/route-kit`） | 仅浏览器 Cookie 会话 | 拒绝 API 密钥、Bearer 令牌与签发凭证（`403 AUTHENTICATION_BROWSER_SESSION_REQUIRED`）；适用于浏览器交互协议步骤 |

当接口通过 `auth.required({ scopedKeys: true })` 向作用域密钥或 CLI 开放时，须配合 `authz.guard(...)` 并在 `describeRoute()` 中声明 `security: credentialRouteSecurity` 与 `cliRoute({ action })`（缺失凭证方案声明会返回 `403 CREDENTIAL_NOT_ACCEPTED`）：

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import {
  authenticationToken,
  credentialRouteSecurity,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import {
  apiErrorResponses,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { actionAccess } from '@nocobase/authorization/core';
import { Hono } from 'hono';
import { z } from 'zod';

const ORDERS_VIEW = actionAccess('orders', 'view');

const OrderSummarySchema = z.object({
  id: z.string(),
  viewerId: z.string(),
});

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

  router.get(
    '/orders',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'List orders',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: {
        200: listResponse(OrderSummarySchema),
        ...apiErrorResponses,
      },
    }),
    async (c) => {
      const { user } = c.get('auth')!;
      return c.json({
        data: [{ id: 'ord_001', viewerId: user.id }],
        meta: { page: 1, pageSize: 20, total: 1 },
      });
    },
  );

  return router;
});
```

### 运行时安全边界与服务端受信任操作

编写认证相关路由或后台任务时，需留意两条运行时规则：

- **Cookie 写入 CSRF 校验**：`auth.required()` 与 `auth.optional()` 在每次带 Cookie 的非安全方法请求中都会强制校验 `Origin`（即使命中 `skip` 之前也会执行），来源不匹配返回 `403 INVALID_CSRF_ORIGIN`。
- **实时状态检查与动态动作检查**：`Auth.getSession()` 始终绕过 Cookie 缓存并实时校验 `disabledAt` / `deletedAt`；禁用账号后，HTTP 会话、API 密钥与实时连接均立即失效。需要按动态动作检查签发凭证时，调用 `credentialHolds(auth, action)`。

`@nocobase/app-plugin-authentication/server` 同时导出以下服务端受信任入口：

- `userAdministrationServiceToken`：底层账号生命周期操作（`create`、`disable`、`enable`、`resetPassword`、`revokeSessions`、`remove`、`findPeopleByIds`）。
- `beforeUserRemovalToken`：注册底层删除账号前在同一数据库事务内执行的清理钩子。
- `signInMethodsToken`：供插件向认证设置页注册额外登录方式行，或隐藏默认入口。
- `Auth.withTransaction(tx, work)`、`Auth.pluginApi(pluginId)` 与 `Auth.signInUser(...)`：在调用方事务内执行类型化账号操作或受信任登录。

前端读取会话状态、判断注册与重置密码能力及调用无头登录动作 Hook，全部收口在 `@nocobase/app-plugin-authentication/client` 与 `@nocobase/app-plugin-authentication/client/actions`，用法与常见陷阱详见 [认证与授权](../client/auth.md)。

## 配置认证方式与安全边界

### 声明式 auth.authenticators 与在线热更新

默认模板的 `server/config/auth.ts` 使用 `defineAuthConfig()`，以纯数据声明 `defaults.authenticators`；`client/config/auth.ts` 保持为空对象 `defineAppConfig((_runtime) => ({}))`，各认证器的客户端能力由插件自动注册，无需手工维护 `plugins` 数组：

```ts
// server/config/auth.ts
import type { AppConfigFactory } from '@nocobase/app-server/config';
import {
  defineAuthConfig,
  type AuthConfig,
} from '@nocobase/app-plugin-authentication/server';

const auth: AppConfigFactory<AuthConfig> = defineAuthConfig({
  fields: {
    'passwordReset.mailer': {
      type: 'string',
      references: 'mailers',
      description: 'Name of an application mailer.',
    },
  },
  defaults: {
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      'two-factor': {
        type: 'two-factor',
        enabled: false,
        issuer: 'NocoBase',
        trustDeviceDays: 30,
      },
      'api-key': { type: 'api-key', enabled: true },
      device: {
        type: 'device-authorization',
        enabled: true,
        verificationUri: '/device',
        expiresIn: '10m',
        interval: '5s',
        clientIds: ['nocobase-cli'], // 默认模板同时合并 package.json 中的 nocobase.cli.auth.clientId
      },
      bearer: { type: 'bearer', enabled: true },
    },
    emailAndPassword: { enabled: true, autoSignIn: true },
    session: { storeSessionInDatabase: true },
    account: { encryptOAuthTokens: true },
  },
});

export default auth;
```

声明式认证器的核心行为：

- **内置类型与热更新**：内置支持 `username`、`two-factor`（TOTP 双因素认证，自带 `twoFactor` 表迁移，默认关闭，管理员可在 **系统设置 › 身份认证** 开启）、`device-authorization`（供 CLI 通过 `/device` 登录，默认已启用并自带迁移）、`bearer`、`social`（`github`、`google`、`microsoft`、`apple`、`gitlab`、`discord`、`slack`、`wechat`、`line`）、`oidc`，以及由 `@nocobase/app-plugin-api-keys` 注册的 `api-key`。在 `config.yml`、环境变量或 **系统设置 › 身份认证** 双栏设置页（**认证器** / **会话与安全**）中修改 `auth.authenticators.*` 或启停 `auth.emailAndPassword.enabled` 会触发 `Auth.reconfigure()` 在线热生效，无需重启；关闭或删除最后一种可独立登录的方式会被拒绝并返回 `400 AUTHENTICATION_LAST_SIGN_IN_METHOD`。
- **优先级与故障隔离**：代码层 `auth.plugins` 与 `auth.socialProviders` 始终优先于同 ID 的声明式条目；单个声明式认证器配置出错时，损坏项会被隔离跳过，不会阻断账号密码登录。
- **托管账号绑定原则**：受管理的社交与 OIDC 认证器在登录时不会仅凭邮箱自动合并已有账号，只有已登录用户在 `/me/security` 主动绑定时才建立关联。

### 关键部署配置与多实例会话缓存

| 配置路径 / 环境变量 | 作用与注意事项 |
| --- | --- |
| `secrets.keys` / `SECRETS_KEYS` | 持久化密钥环，Better Auth 版本化签名密钥由此派生（`auth.secret` 仅作旧配置回退）；生产环境务必持久化，避免重启后全员会话失效 |
| `app.publicOrigin` / `APP_PUBLIC_ORIGIN` | 对外完整源地址（含协议与端口，**不含基础路径**），用于找回密码链接、OAuth 回调与 Origin 校验 |
| `auth.emailAndPassword.enabled` / `disableSignUp` | 控制邮箱密码登录与是否关闭自助注册（仅邀请制应用将 `disableSignUp` 设为 `true`） |
| `auth.passwordReset.enabled` / `mailer` / `template` | 开启自动找回密码、指定应用共享发信器名称（引用 `mailers` 配置段）及模板；自定义发信回调配置在 `auth.emailAndPassword.sendResetPassword` |
| `users.initialAdmin` | 首次 Seed 前配置的初始管理员账号；生产环境必须显式配置且不得使用占位密码 |

多实例部署时，只要 [缓存](cache.md) 配置了共享驱动（例如企业版 Redis，`caching.describe().sharing === 'shared'`），`AuthenticationProvider` 会自动为 Better Auth 挂载 `secondaryStorage`；Cookie 前缀也会按应用名、基础路径与端口自动隔离。切勿在服务端安装 Better Auth 的 `openAPI()` 插件，它会在未鉴权状态下暴露 `/api/auth/reference`。

### 扩展自定义认证器、通行密钥与原生 Better Auth 插件

- **推荐：注册自定义声明式认证器类型**：插件通过 `defineAuthenticatorVariant()`（来自 `@nocobase/app-plugin-authentication/server`）声明配置变体，在服务端 `boot()` 调用 `authenticatorTypesToken.register(...)` 注册构造器，在客户端通过 `clientAuthenticatorTypesToken` 注册对应前端适配，即可统一接入热更新与认证设置页。
- **通行密钥插件（`@nocobase/app-plugin-auth-passkey`）**：默认模板已预装但不注册（`pluginPolicy: "preinstall-only"`）。运行 `pnpm nocobase plugin register auth-passkey` 写入 `server/plugins.ts` 与 `client/plugins.ts`，重启并确认 `202612290002_create_passkey` 迁移执行后，即可在 **系统设置 › 身份认证** 通过 `+` 添加 `type: 'passkey'` 认证器（或在 `config.yml` 的 `auth.authenticators.passkey` 下配置 `rpName`、`rpID`、`origin`；页面与接口仅允许修改 `rpName`，`rpID` 与 `origin` 仅支持部署配置）。通行密钥不计入最后一种可独立登录的方式，登录时不触发 2FA，且拒绝 API 密钥访问。无需在应用内手动调用 `passkey()` 或手写迁移。
- **接入未内置的原生 Better Auth 插件**：仅当需要官方尚未封装为声明式插件的 Better Auth 扩展时，在 `server/config/auth.ts` 的 `auth.plugins` 与 `client/config/auth.ts` 中成对配置，并在 `database/main/migrations/` 中手动编写对应数据表或字段迁移，切勿修改插件自带迁移或让 Better Auth 自动改表（双因素认证已内置为 `type: 'two-factor'`，通行密钥已由 `@nocobase/app-plugin-auth-passkey` 提供）。

## API 密钥与服务账号

### 个人密钥与服务账号

`@nocobase/app-plugin-api-keys` 区分两类密钥与两类账号：

- **个人作用域密钥**：由自然人用户在 `/me/security` 或 API 密钥页签发，请求时放在 `x-api-key` 请求头，权限受个人当前角色与密钥勾选范围双重交集约束。
- **系统 API 密钥与服务账号（`user.kind === 'service'`）**：面向服务端集成与自动化脚本，通过 `isServiceAccount(user)` 识别。服务账号不能交互登录（尝试登录返回 `403 SERVICE_ACCOUNT_NO_LOGIN`），不持有密码或 OAuth 关联，仅通过系统 API 密钥访问，且仅支持全表或显式对象列表数据范围。

### 规则配置、安全警示与清理

默认模板的 `server/config/api-keys.ts` 调用 `defineApiKeysConfig()`（来自 `@nocobase/app-plugin-api-keys/config`），支持在线热更新的规则项包括：

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `apiKeys.allowSameAsMe` | `false` | 是否允许签发「与本人相同权限」的未限权个人密钥（生产环境建议保持 `false`） |
| `apiKeys.personalMaxDays` | `0`（不限） | 个人密钥最长有效期（`1..365` 天；配置中 `0` 或 `null` 均表示不限，接口与界面展示为 `null`） |
| `apiKeys.personalDefaultDays` | `90` | 创建个人密钥时的默认有效期（不超过 `personalMaxDays`） |
| `apiKeys.idleDisableDays` | `0`（关闭） | 长期未使用自动停用天数（`8..365` 天；`0` 或 `null` 表示关闭） |

`systemApiKeyRoutes`、`keyAdministrationRoutes` 与 `inboxChannel` 等开关变更需重启生效。

> [!WARNING]
> **切勿轻易开启 `allowSameAsMe: true`**：API 密钥走 `x-api-key`，而 CLI `/device` 会话走 `Authorization: Bearer`。若开启未限权个人密钥，该密钥可以调用 `GET /api/auth/list-sessions` 读取原始会话令牌，再用 `Authorization: Bearer` 升级为完整登录会话。

服务端可通过 `@nocobase/app-plugin-api-keys/server` 解析 `scopedApiKeysToken`、`systemApiKeysToken`、`memberApiKeysToken` 与 `idleApiKeysToken`。禁用用户时其 API 密钥会因实时状态校验立即失效；若通过底层 `userAdministrationService.remove()` 物理删除用户，需在 `beforeUserRemovalToken` 中调用 `removeUserApiKeys(connection, userId, configIds)` 一并清理密钥记录。

## 用户管理、邀请与用户范围

### 账号维护、邀请与边界约束

`@nocobase/app-plugin-users` 在 `server/plugins.ts` 与 `client/plugins.ts` 中注册在 Authentication、Authorization 与 API Keys 之后，内置可弹出的 `/settings/users`、`/settings/users/create`、`/settings/users/:userId/edit` 及公开邀请页 `/invite/:token`。

| 能力 | HTTP 接口与访问要求 | 服务端入口 |
| --- | --- | --- |
| 账号目录与维护 | `/api/users/*`（需认证与对应 `users` 资源权限，写操作**必填** `Idempotency-Key`） | `userManagementServiceToken`（`@nocobase/app-plugin-users/server/tokens`） |
| 资料与角色原子保存 | `PATCH /api/users/:userId`（`Idempotency-Key` 必填） | 同事务更新资料与多范围角色 |
| 邀请发起、重发与撤销 | `POST /api/users/invitations`、`POST /api/users/invitations/:invitationId/resend`、`DELETE /api/users/invitations/:invitationId` | `UserManagementService.invite(...)`、`defineUsersConfig()`（`invitations.mailer`） |
| 邀请查看与接受 | `POST /api/users/invitations/lookup`（公开）、`POST /api/users/invitations/accept`（`auth.optional()`） | 新老用户按邀请令牌加入并分配角色 |
| 自定义角色范围 | `GET /api/users/options`、`PUT /api/users/:userId/roleScopes/:scope` | `userRoleScopeRegistryToken`（`assertCanAdminister`、`assertCanDelete`、`onDelete`） |
| 账号状态事件 | 提交后的尽力通知 | `userAccountEventsToken.subscribe(listener)`，事件类型为 `'disabled' \| 'enabled' \| 'deleted'` |
| 个人偏好 | `/api/users/me/preferences/*`（`auth.required()` + `requireSignInSession()`，无需 `users` 权限） | `userPreferencesServiceToken`、`resolveUserLocale(...)` |

使用中的三条关键边界：

- **必填 `Idempotency-Key`**：默认模板启用 `repositoryIdempotencyToken` 后，标准用户写接口（创建、编辑、删除、禁用、启用、替换角色、重置密码、吊销会话）缺少 `Idempotency-Key` 会直接返回 `400 OPERATION_KEY_REQUIRED`；邀请与个人偏好接口不要求该请求头。
- **删除账号前置条件**：内置默认 `app` 角色范围仅实现了 `assertCanDelete`，未实现业务表清理的 `onDelete`。因此直接调用 `DELETE /api/users/:userId?confirm=true` 会返回 `400 USER_DELETION_NOT_CONFIGURED`，直到应用的角色范围同时实现两者。管理端删除后会保留已禁用历史身份以维系业务外键，且原邮箱与用户名不可复用。
- **邀请重发与链接返回**：邀请邮件优先复用应用共享 `mailers`；调用 `resend` 时，只有原邀请人在 `invitation.data` 为空的情况下才会收到可分享的 `inviteUrl`。

> [!IMPORTANT]
> **切勿直接修改认证插件自带的数据表结构**：业务侧需要为成员补充扩展资料（如工号、职称、审批偏好等）时，一律新建独立的业务表并通过 `userId` 关联。若需要定制成员管理页面或接口行为，通过 [开放源码定制](../../plugins/delivery/source-customization.md) 弹出对应单元。

### 在示例数据中初始化演示账号

演示账号和直接角色分配应在服务端 Provider 的 `boot()` 中注册到 `sampleDataToken`（普通 Seed 运行在受限数据库上下文中，不能调用完整业务服务）：

```ts
// server/providers/demo-users.ts
import type { Application } from '@nocobase/app-server/application';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { ServiceProvider } from '@nocobase/service-provider';

export class DemoUsersProvider extends ServiceProvider<Application> {
  readonly name = 'demo-users';

  boot(): void {
    const container = this.app.container;

    container.resolve(sampleDataToken).register({
      name: 'sales/demo-users',
      packageName: 'my-app', // 应用 package.json 中的包名
      async run() {
        const users = container.resolve(userManagementServiceToken);
        await users.create({
          name: 'Alice Chen',
          username: 'alice',
          email: 'alice@example.com',
          password: 'demo12345',
          roleScopes: { app: ['sales-engineer'] },
        });
      },
    });
  }
}
```

### 用户范围选择器与个人偏好

当业务需要配置审批人、通知接收人或协作者规则时，直接存储标准 JSON 数组 `[{ type, params }]` 并复用用户范围能力：

- **服务端解析与扩展**：从 `@nocobase/app-plugin-users/server/tokens` 解析 `userScopeServiceToken`，调用 `resolve()`、`validate()` 或 `explain()` 计算有效成员 ID，或在组织类插件中调用 `register()` 扩展条件类型（内置 `users` 与 `role`）：

```ts
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server/tokens';

// 在服务端 Service 或路由处理函数中解析用户范围
const userIds = await container
  .resolve(userScopeServiceToken)
  .resolve(record.approvers, {
    connection: transaction,
    subjectId: requesterId,
  });
```

- **个人偏好与前端配合**：后台任务发送通知或邮件时，通过 `@nocobase/app-plugin-users/server` 导出的 `resolveUserLocale(...)` 读取接收人偏好语言；前端则可使用 `@nocobase/app-plugin-users/client` 的 `<UserScopePicker />` 与 `@nocobase/app-plugin-users/client/preferences` 的 `useUserPreference(key, { defaultValue })`。

## 可选与企业版认证扩展

### 专业版办公平台认证与通知（飞书 / 钉钉 / 企业微信）

专业版与企业版应用模板预装了 `@nocobase/app-plugin-feishu`（`type: 'feishu'`）、`@nocobase/app-plugin-dingtalk`（`type: 'dingtalk'`）与 `@nocobase/app-plugin-wecom`（`type: 'wecom'`），均为 `edition: "pro"` 且 `pluginPolicy: "preinstall-only"`（不建表，注册前由 `@nocobase/im-platform` 在认证设置页 `+` 菜单展示占位激活命令）。

- **注册与配置**：运行 `pnpm nocobase plugin register feishu`、`dingtalk` 或 `wecom`（自动注册服务端与客户端入口）并重启后，即可在 **系统设置 › 身份认证** 在线配置并热生效，或在 `config.yml` 的 `auth.authenticators.<name>` 下声明并通过 `defineAuthConfig({ env: ... })` 从环境变量注入密钥（`appSecret` / `clientSecret` / `secret`）。
- **多应用与免登**：三者均支持同一平台配置多个认证器（`multiple: true`），但每个平台最多仅允许一个认证器开启客户端内自动登录（飞书/企业微信为 `inApp.enabled: true`，钉钉为 `inApp.mode: 'oauth' | 'microapp'`）。钉钉启用 `signUp: 'create'` 或 `inApp.mode: 'microapp'` 时必须提供 `corpId`。
- **同源通知渠道**：每个插件同时向通知系统注册同类型渠道（`notification.channels.<name>` 的 `type` 为 `feishu` / `dingtalk` / `wecom`，通过 `authenticator` 字段引用认证器名称），直接复用认证器密钥并在认证器仍被引用时阻止删除。

### LDAP 与 Active Directory

需要接入 OpenLDAP 或 Active Directory 时，注册 `@nocobase/app-plugin-auth-ldap`，在 `server/config/ldap.ts` 中添加 `defineLdapConfig()`，并将 `server/config/auth.ts` 的 `defaults` 改为函数形式以注入 `ldap(runtime)`：

```ts
// server/config/auth.ts
import { defineAuthConfig } from '@nocobase/app-plugin-authentication/server';
import { ldap } from '@nocobase/app-plugin-auth-ldap/server';

export default defineAuthConfig({
  defaults: (runtime) => ({
    authenticators: {
      username: { type: 'username', enabled: true, displayUsername: false },
      'api-key': { type: 'api-key', enabled: true },
      bearer: { type: 'bearer', enabled: true },
    },
    plugins: [ldap(runtime)],
  }),
});
```

- 客户端在 `client/plugins.ts` 中传入 `authentication({ signInMethods: ['ldap'] })`，并用 `useLdapSignInMethod()` 与 `useLdapLogin()` 接入登录页。
- 默认拒绝明文 `ldap://`（须使用 `ldaps://` 或 StartTLS，除非显式设置 `allowInsecureTransport: true`）；提供 `authLdapServiceToken`（`testConnection`、`onBeforeSignIn`、`onSignIn`），支持登录时将目录组 DN 映射为权限集。

### 验证码与敏感操作二次验证

需要短信验证码、手机号绑定（`userPhones`）与敏感操作二次确认（step-up）时，在认证、API 密钥与通知插件之后注册 `@nocobase/app-plugin-verification`：

- 通过 `defineVerificationConfig(...)` 配置短信通道与频率限制（多实例部署需配合共享 [缓存](cache.md) 计数）。
- 解析 `verificationServiceToken` 注册业务场景（`registerScene`）、校验验证码（`verify`），或通过 `registerStepUpPurpose` 与 `consumeStepUp` 消费 `X-Verification-Token` 请求头。
- 插件提供 4 个 API 与客户端 Hook，不自带完整界面也不内置短信登录或找回密码路由；验证码一律通过 `sendTransient()` 发送，绝不落库持久化。

### 企业版平台 SSO 与身份提供方

在企业版多应用部署中，主应用可启用 `@nocobase/app-plugin-identity-provider`（`defineSsoConfig`、`identityAuthPlugins`）作为内部 OIDC 身份提供方，子应用启用 `@nocobase/app-plugin-platform-sso`（`platformAuthOptions`、`signInMethodsToken.hideProvider`）一键承接平台单点登录。这两者用于平台内主子应用统一登录，与对接外部 IdP 的通用 `oidc` 声明式认证器彼此独立。

## 相关文档

- 页面与操作权限声明、四层数据规则及接口授权守卫：[授权](authorization.md)
- 自定义 API 路由、请求校验、幂等写接口与 OpenAPI 契约：[路由](routes.md)
- 前端会话 Hooks、无头登录动作与前端路由守卫：[认证与授权](../client/auth.md)
- 弹出认证或用户管理页面与服务端路由进行源码定制：[开放源码定制](../../plugins/delivery/source-customization.md)
- 管理员在后台界面中配置登录方式、API 密钥与成员账号：[使用手册 › 身份认证](../../../manual/foundation/authentication.md)、[使用手册 › 用户](../../../manual/foundation/users.md)
