---
title: 认证
metaDescription: 在 NocoBase 3 应用中集成 Better Auth 登录、会话保护、用户管理、邀请、用户范围选择器、偏好设置、LDAP 与验证码能力。
---

NocoBase 3 将身份认证与成员管理拆分为两个核心预装插件：

- **`@nocobase/app-plugin-authentication`**：集成 Better Auth，提供登录方式、会话与 Cookie、密码找回、SSO/OIDC 扩展及服务端认证中间件，回答“请求者是谁”。登录后的操作边界由[权限与数据访问规则](authorization.md)决定。
- **`@nocobase/app-plugin-users`**：提供成员目录 API、可弹出的用户管理页面、成员邀请、角色范围编排、通用用户范围选择器和个人偏好存储。

关于管理员在 **系统设置 › 账号与权限 › 身份认证** 与 **用户** 页面中的操作指南，请参阅[身份认证](../../../manual/foundation/authentication.md)与[用户管理](../../../manual/foundation/users.md)。

## 职责边界

| 能力域 | 插件负责 | 应用负责 |
| --- | --- | --- |
| 身份认证 | `user`、`session`、`account`、`verification` 表及迁移、`/api/auth/*`、`/api/authentication/*`、可弹出的 `/settings/authentication` 与 `/me/security` 页面、无头 Hook | `server/config/auth.ts`、`client/config/auth.ts`、`client/pages/auth/` 中的访客路由（`/login`、`/register`、`/forgot-password`、`/reset-password`）、密钥配置、额外 Better Auth 插件的迁移 |
| 用户管理 | `/api/users/*`、`/api/users/invitations/*`、`/api/users/me/preferences/*`、`/api/users/scopes/*`、可弹出的 `/settings/users` 页面与 `/invite/:token`、默认 `app` 角色范围 | 角色定义与授权、自定义 `UserRoleScope`、以 `userId` 关联的扩展资料表、弹出页面或路由覆盖 |

## 集成身份认证

### 配置服务端与客户端认证

默认模板已在客户端与服务端注册 `@nocobase/app-plugin-authentication`，并通过 `server/config/auth.ts`（`defineAuthConfig`）和 `client/config/auth.ts` 组合认证插件。修改配置时请保留现有 `plugins` 数组并按需追加，不要整体覆盖。

| 文件或配置项 | 作用 |
| --- | --- |
| `server/config/auth.ts` | 使用 `defineAuthConfig` 组合登录方式与 Better Auth 插件 |
| `client/config/auth.ts` | 注册匹配的 Better Auth 客户端插件 |
| `auth.emailAndPassword.enabled` | 启用邮箱与密码登录 |
| `auth.emailAndPassword.disableSignUp` | 关闭自助注册（适用于仅邀请制应用） |
| `auth.passwordReset` | 配置找回密码（`enabled`、公开访问地址及邮件通道或 `sendResetPassword`） |
| `secrets.keys` / `SECRETS_KEYS` | 持久化密钥环，认证签名与会话密钥由此派生 |
| `users.initialAdmin` | 首次执行 Seed 前配置初始管理员账号（生产环境必须配置且不得保留占位密码） |

启用官方 Better Auth 插件（如 `deviceAuthorization()` + `bearer()`、`twoFactor()`、`passkey()`）时，必须在应用的 `database/main/migrations/` 中新增对应表或字段迁移，切勿修改插件迁移或让 Better Auth 自动修改表结构。

### 保护路由与读取会话

在服务端从 `@nocobase/app-plugin-authentication/server` 解析 `authenticationToken`，在权限守卫与请求校验之前挂载 `auth.required()`（或 `auth.optional()`）：

```ts
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';

const auth = container.resolve(authenticationToken);

router.get('/api/projects', auth.required(), async (c) => {
  const { user } = c.get('auth')!;
  return c.json({ actorId: user.id });
});
```

挂载在 `/api` 下并不会自动认证。前端路由守卫（`auth: 'required'`、`'guest'`、`'optional'`）仅用于导航体验，每个受保护 API 都必须在服务端独立执行 `auth.required()` 与业务权限检查。

在客户端，从 `@nocobase/app-plugin-authentication/client` 读取会话状态与无头操作 Hook：

- `useAuthentication()` 返回 `{ client, session, isPending, refresh }`；`useAuthenticationClient()` 返回 Better Auth 客户端实例。
- `useSignUpAvailable()` 与 `usePasswordResetCapability()` 用于根据服务端配置控制注册与找回密码入口。
- `@nocobase/app-plugin-authentication/client/actions` 导出 `usePasswordLogin`、`usePasswordRegistration`、`usePasswordResetRequest` 与 `usePasswordReset`，自动映射错误码与多语言提示。
- 在 `client/plugins.ts` 中通过 `authentication({ signInButtons: ['github'], signInMethods: ['ldap'] })` 声明登录页实际展示的按钮与方式，使 **系统设置 › 身份认证** 准确反映入口状态。

服务端还导出以下受信任服务 Token（来自 `@nocobase/app-plugin-authentication/server`）：

- `userAdministrationServiceToken`：底层账号生命周期操作（`create`、`disable`、`enable`、`resetPassword`、`revokeSessions`、`remove`、`findPeopleByIds`）。
- `beforeUserRemovalToken`：注册删除账号前在同一事务内执行的清理钩子。
- `signInMethodsToken`：供其他插件向认证设置页注册登录方式状态行。
- `Auth.withTransaction(tx, work)` 与 `Auth.pluginApi(pluginId)`：在调用方事务内执行类型化账号操作。

## 集成用户管理

在 `client/plugins.ts` 与 `server/plugins.ts` 中将 `@nocobase/app-plugin-users` 注册在 Authentication 和 Authorization 之后，并执行数据库迁移。插件自带可弹出的系统设置页面 `/settings/users`（`USERS_ROUTE_ID`）、`/settings/users/create`、`/settings/users/:userId/edit` 及公开邀请接受页 `/invite/:token`。

### 账号管理、邀请与个人偏好

| 能力 | 客户端与 HTTP 接口 | 服务端契约 |
| --- | --- | --- |
| 用户目录与账号维护 | `UsersClient`（`@nocobase/app-plugin-users/client`）、`/api/users/*` | `userManagementServiceToken`（`@nocobase/app-plugin-users/server/tokens`） |
| 资料与角色原子保存 | `UsersClient.update(userId, { name?, email?, roleScopes? }, idempotencyKey)` / `PATCH /api/users/:userId` | 在同一事务中完成资料更新与多范围角色替换 |
| 成员邀请 | `POST /api/users/invitations`、`POST .../resend`、`DELETE .../revoke`、`/invite/:token` | `UserManagementService.invite(...)`、`defineUsersConfig()`（`invitations.mailer`） |
| 自定义角色范围 | `GET /api/users/options`、`PUT /api/users/:userId/roleScopes/:scope` | `userRoleScopeRegistryToken`（`UserRoleScope`，含 `assertCanAdminister`、`assertCanDelete`、`onDelete`） |
| 账号状态事件 | 提交后的尽力通知监听 | `userAccountEventsToken.subscribe(listener)`（`disable`、`enable`、`delete`） |
| 个人偏好设置 | `useUserPreference(key, { defaultValue })`（`/client/preferences`）、`/api/users/me/preferences` | `userPreferencesServiceToken`、后台任务用的 `resolveUserLocale(...)` |

所有 `/api/users` 接口均要求认证与 `users` 资源权限（`view`、`invite`、`create`、`edit`、`disable`、`enable`、`assignRole`、`resetPassword`、`revokeSessions`、`delete`）。创建账号同时需要 `create` 与 `assignRole`。写操作接受 `Idempotency-Key` 请求头（格式 `<13位毫秒时间戳>.<UUID v4>`）。

删除账号（`DELETE /api/users/:userId?confirm=true`）需要业务角色范围同时实现 `assertCanDelete` 与 `onDelete`；删除后仍会保留已禁用的历史身份用于记录归属，并保留原邮箱与用户名不可复用。邀请邮件优先使用应用 `mailers`（或旧版不留存凭据快照的 `sendTransient()`），并始终向有权限的邀请人返回可分享的 `inviteUrl`，便于区分创建成功与发信失败。

### 在示例数据中初始化演示账号

演示账号和直接角色分配应通过服务端 ServiceProvider 的 `boot()` 注册到 `sampleDataToken` 中调用 `userManagementServiceToken`（普通 Seed 运行在受限数据库上下文中，无法直接调用业务服务）：

```ts
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import { sampleDataToken } from '@nocobase/app-server/sample-data';

container.resolve(sampleDataToken).register({
  name: 'sales/demo',
  packageName: metadata.name,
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
```

### 使用用户范围（User Scope）选择人员

当业务需要配置审批人、通知接收人或协作对象时，应存储标准 JSON 数组 `[{ type, params }]` 并复用 Users 插件的范围选择器与解析服务，而不是自建选人组件：

- **客户端**：渲染 `@nocobase/app-plugin-users/client` 导出的 `<UserScopePicker value={scope} onChange={setScope} />`。内置支持 `users`（指定用户）与 `role`（单个或多个角色），可通过 `userScopeTypesToken` 注册新条件类型。
- **服务端**：在运行时通过 `userScopeServiceToken` 解析启用的成员 ID 列表：

```ts
import { userScopeServiceToken } from '@nocobase/app-plugin-users/server';

const userIds = await container
  .resolve(userScopeServiceToken)
  .resolve(record.approvers, { connection: transaction, subjectId: requesterId });
```

拥有组织数据的插件（如部门插件）可在服务端通过 `userScopeServiceToken.register(...)`、在客户端通过 `userScopeTypesToken.add(...)` 扩展新的选人条件。

## 相关认证扩展插件

### LDAP 与 Active Directory（`@nocobase/app-plugin-auth-ldap`）

需要企业目录登录（Active Directory 或 OpenLDAP）时，注册 `@nocobase/app-plugin-auth-ldap`，在 `server/config/index.ts` 添加 `defineLdapConfig()`，并在 `server/config/auth.ts` 的 `auth.plugins` 中加入 `ldap(runtime)`：

- 提供 `authLdapServiceToken`，支持 `testConnection(username?)`、`onBeforeSignIn(check)` 与 `onSignIn(listener)` 扩展点。
- 支持在登录时将目录组 DN 映射为权限集（插件不做定时全量目录同步）。
- 客户端提供 `useLdapSignInMethod()` 与 `useLdapLogin()` 接入 `client/pages/auth/login.tsx`，并注册 `/settings/authentication/ldap` 只读诊断与连接测试页。

### 一次性验证码与二次验证（`@nocobase/app-plugin-verification`）

需要短信验证码、手机号绑定（`userPhones`）以及敏感操作二次确认（step-up）时，在认证与通知提供方插件之后安装注册 `@nocobase/app-plugin-verification`：

- 通过 `defineVerificationConfig(...)` 配置短信通道与频率限制（多实例部署需使用 Redis 共享缓存计数）。
- 解析 `verificationServiceToken` 注册业务场景（`registerScene`）、校验验证码（`verify`），或通过 `registerStepUpPurpose` 与 `consumeStepUp` 消费 `X-Verification-Token` 请求头。
- 验证码仅通过 `sendTransient()` 发送，不会写入持久化通知快照。

## 使用场景与 Coding Agent 提示词

### 示例：仅邀请制工作区与按角色受控的成员管理

```text
请使用 @nocobase/app-plugin-authentication 和 @nocobase/app-plugin-users 将当前应用配置为仅邀请制。
保留现有 Better Auth 扩展与密钥配置；在服务端关闭自助注册并同步隐藏 client/pages/auth/ 中的注册入口。
基于 UsersClient 接入成员邀请与可分配角色选择，逐条展示邀请结果（邮件通道不可用时显示可复制的 inviteUrl）。
请验证直接调用注册接口被拒绝、新老用户接受邀请生效、普通成员调用 /api/users 返回 403，
以及禁用账号后会话与实时连接立即失效。
```

**完成标志**：直接发起的自助注册请求在服务端被拒绝，受邀成员加入后获得预期角色，普通成员调用管理 API 返回 `403`。

## 开发约束与验证

- **客户端与服务端认证扩展需成对变更**：保留持久化 `SECRETS_KEYS` 与受信任来源配置，避免重启后会话失效。
- **不要直接写认证表或修改 `user` 表结构**：应用扩展的用户字段应建独立表并以 `userId` 关联，需要管理页读写时再弹出 `usersListUsers`、`usersGetUser`、`usersCreateUser`、`usersUpdateUser`（见[插件弹出与源码覆盖](../../plugins/delivery/source-customization.md)）。
- **核对状态码与账号生命周期**：匿名访问受保护接口返回 `401 AUTHENTICATION_REQUIRED`，已登录但缺权限返回 `403`；禁用账号后应立即吊销 HTTP 会话、API 密钥与实时连接。
- **区分邀请创建与邮件投递**：重试前先核对逐条返回结果，刷新邀请会使旧链接失效；系统邀请邮件不依赖[邮件服务与邮箱同步](notifications.md)中的个人邮箱。

相关文档：[权限与数据访问规则](authorization.md)、[API 密钥](authentication.md)、[管理插件](../../plugins/delivery/build-and-publish.md)、[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)、[测试与验收检查](../testing.md)。
