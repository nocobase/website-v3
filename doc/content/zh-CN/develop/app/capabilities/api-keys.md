---
title: API 密钥
metaDescription: "在 NocoBase 3 应用中集成个人密钥与系统密钥，配置 auth.required({ scopedKeys: true }) 路由接入、humanOnly 限制、凭据模板与动态密钥规则。"
---

`@nocobase/app-plugin-api-keys` 基于 Better Auth 的 API Key 插件扩展了 NocoBase 作用域凭据校验、系统密钥和动态密钥规则，让脚本、定时任务与第三方系统通过 `x-api-key` 请求头调用应用 API。关于 **个人设置 › 个人 API 密钥** 和 **系统设置 › API 密钥** 的管理界面说明，请参阅[API 密钥](../../../manual/foundation/api-keys.md)。

## 接入与配置

运行时注册与 Better Auth 认证配置两者缺一不可：

1. 在 `server/plugins.ts` 注册 `@nocobase/app-plugin-api-keys/server`，在 `client/plugins.ts` 注册 `@nocobase/app-plugin-api-keys/client`。
2. 在 `server/config/auth.ts` 的 `plugins` 中加入 `@nocobase/app-plugin-api-keys/server` 导出的 `apiKey()`，在 `client/config/auth.ts` 的 `plugins` 中加入 `apiKeyClient()`。
3. 在 `server/config/` 中声明 `apiKeys: defineApiKeysConfig()`（来自 `@nocobase/app-plugin-api-keys/config`），并执行 `pnpm nocobase db apply`。

仅注册服务端插件只会创建 `apikey` 表而不会挂载认证接口；仅配置 `apiKey()` 而未运行迁移会在读写数据库时报错。`apiKey()` 提供四项可覆盖默认值（`enableSessionForAPIKeys: true`、`rateLimit: { enabled: false }`、`requireName: true`、`maximumNameLength: 100`），其中 `enableSessionForAPIKeys: true` 是会话解析生效的前提。

客户端插件内置可弹出的 **个人 API 密钥**（`/me/api-keys`）与 **系统 API 密钥**（`/settings/api-keys`，含 `members` 与 `rules`）页面。可通过 `apiKeys({ routes: false })` 关闭内置页面，或使用 `pnpm nocobase plugin eject api-keys --list` 按需弹出定制（见[插件弹出与源码覆盖](plugin-eject.md)）。

## 作用域密钥接入与 `humanOnly` 限制

### 在路由上显式开启作用域密钥

作用域 API 密钥的有效权限是“密钥持有人当前权限”与“密钥声明权限（及可选记录范围）”的交集。所有路由默认拒绝作用域密钥，仅对显式声明 `auth.required({ scopedKeys: true })` 的接口放行：

```ts
router.get(
  '/api/reports',
  auth.required({ scopedKeys: true }),
  authz.guard(REPORT_ACTIONS.view),
  async (c) => {
    const policy = await c.var.authz.policy(REPORT_ACTIONS.view);
    const data = await db.repository('reports').withPolicy(policy).findMany();
    return c.json({ data });
  },
);
```

仅在已完整执行权限守卫与数据策略的接口上开启 `{ scopedKeys: true }`；未适配的接口保持默认关闭即可阻止作用域密钥访问。

### 使用 `humanOnly` 与 `requireSignInSession()` 禁止密钥调用

- **操作级 `humanOnly`**：在 `authz.resources.define(...)` 中为敏感操作声明带多语言原因的 `humanOnly`。声明后，**所有** API 密钥（包括不限范围的“与我相同”密钥）以及应用内 Agent 都会被拒绝并返回 `KEY_HUMAN_ONLY`，仅人工登录会话可执行。
- **仅限登录会话的管理接口**：任何密钥都不能创建、轮换或吊销密钥。内置密钥接口使用 `@nocobase/app-plugin-api-keys/server` 导出的 `requireSignInSession()`，拦截所有密钥认证请求并返回 `403 API_KEY_SESSION_FORBIDDEN`。自定义凭据或账号安全接口也应复用该守卫。

## 密钥权限模板与动态规则

### 凭据模板与记录范围源

密钥权限采用权限集授权结构（`POST /api/apiKeys` 的 `permissions` 字段），并在每次请求时与持有人当前权限实时取交集。在服务端 ServiceProvider 的 `boot()` 中可注册扩展项：

- `authz.credentials.templates.add(...)`：在创建密钥页面提供一键权限预设（如“只读报表”）。
- `authz.credentials.objectSources.add(...)`：允许签发人在创建密钥时进一步限制可访问的具体记录（多表操作通过 `objectSlot` 指定槽位，选择器与计数按签发人自身可见范围过滤）。

### 可写动态密钥规则

`defineApiKeysConfig()` 声明了四项动态配置（见[动态配置、外观与多语言](config-appearance-and-i18n.md)），支持通过 `/settings/api-keys/rules`、`/api/apiKeys/rules`、环境变量或 CLI 管理：

| 配置项 | 环境变量 | 说明 |
| --- | --- | --- |
| `apiKeys.allowSameAsMe` | `API_KEYS_ALLOW_SAME_AS_ME` | 是否允许创建与个人权限完全一致的不限范围密钥 |
| `apiKeys.personalMaxDays` | `API_KEYS_PERSONAL_MAX_DAYS` | 个人密钥最长有效期天数（`0` 表示不限制，替代旧配置 `maxScopedKeyDays`） |
| `apiKeys.personalDefaultDays` | `API_KEYS_PERSONAL_DEFAULT_DAYS` | 新建个人密钥的默认有效期天数 |
| `apiKeys.idleDisableDays` | `API_KEYS_IDLE_DISABLE_DAYS` | 连续 N 天未使用自动停用密钥（`0` 表示关闭） |

还可通过 `apiKeys.systemApiKeyRoutes: false` 关闭 `/api/systemApiKeys` 路由，或通过 `apiKeys.keyAdministrationRoutes: false` 关闭成员密钥审查与规则接口。

## HTTP 接口与服务端服务

| 接口 | 用途 |
| --- | --- |
| `GET /api/apiKeys/scopeOptions` | 读取可用权限选项、模板与有效期规则 |
| `POST /api/apiKeys` / `GET /api/apiKeys` | 创建个人密钥（仅返回一次明文）或列出本人密钥 |
| `POST /api/apiKeys/:keyId/rotate` / `DELETE /api/apiKeys/:keyId` | 轮换密钥（旧密钥立即失效）或吊销密钥 |
| `/api/systemApiKeys/*` | 管理系统级集成密钥 |
| `/api/apiKeys/members/*` 与 `/api/apiKeys/rules` | 审查成员密钥与维护动态密钥规则 |

使用 `x-api-key` 请求已开启接入的业务接口或 OpenAPI 文档：

```bash
curl -H 'x-api-key: <your-key>' https://app.example.com/api/reports
curl -H 'x-api-key: <your-key>' https://app.example.com/api/swagger
```

服务端内部编排可使用 `@nocobase/app-plugin-api-keys/server` 导出的 `scopedApiKeysToken`、`systemApiKeysToken`、`memberApiKeysToken`、`idleApiKeysToken`，以及面向独立非会话凭据配置的 `new ApiKeyService(authentication, configId)`（通过 `withConnection(tx)` 加入调用方事务）。

## 使用场景与 Coding Agent 提示词

### 示例：为只读报表脚本启用作用域密钥

```text
请使用 @nocobase/app-plugin-api-keys 为只读报表脚本接入受限 API 密钥。
确认 server/config/auth.ts 和 client/config/auth.ts 保留 apiKey() 与 apiKeyClient()，
仅在只读报表 GET 路由上启用 auth.required({ scopedKeys: true })，并执行 authz.guard()
与 withPolicy()。
为敏感写入和管理操作声明 humanOnly，禁止任何 API 密钥调用。通过
authz.credentials.templates.add 与 authz.credentials.objectSources.add 注册报表模板
和记录选择器。
验证允许范围内的读取成功、越权记录与写入被拒绝、humanOnly 接口返回 KEY_HUMAN_ONLY、
轮换后旧密钥立即失效，以及吊销密钥或禁用所有者后请求被拒绝。
```

**完成标志**：报表脚本仅能读取同时满足所有者权限与密钥范围的记录，写入、仅人工操作、旧密钥与已吊销密钥均被拒绝。

## 开发约束与验证

- **优先使用作用域密钥**：不限范围密钥继承所有者全部权限，并非默认只读。在同时启用 Better Auth `bearer()` 插件的应用中，不限范围密钥可访问 `/api/auth/list-sessions`，建议关闭 `apiKeys.allowSameAsMe` 或在携带 `x-api-key` 时拦截 `/list-sessions`。
- **切勿直接写 `apikey` 表或记录明文密钥**：数据库仅存哈希，明文只在创建或轮换响应中返回一次。
- **核对错误码与状态联动**：被拒密钥返回标准错误原因（`401 KEY_EXPIRED`、`401 KEY_NOT_FOUND`、`403 KEY_HUMAN_ONLY`、`403 API_KEY_SESSION_FORBIDDEN`、`429 USAGE_EXCEEDED`）；禁用用户会立即使其所有密钥失效。

相关文档：[身份认证与用户](authentication-and-users.md)、[权限与数据访问规则](authorization-and-data-rules.md)、[管理插件](plugin-management.md)、[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)、[测试与验收检查](../engineering/testing-and-checks.md)。
