---
title: API 参考与 HTTP API 规范
metaDescription: 查阅 NocoBase 3 公开导入入口、HTTP API URL 与响应信封规范、错误状态码映射、Zod 校验、OpenAPI describeRoute 声明、凭证范围控制、Idempotency-Key 幂等契约及核心运行时接口。
---

本页汇总 NocoBase 3 的 HTTP API 设计规范以及服务容器、HTTP、配置与数据库的常用公开运行时 API。完整参数、重载和辅助类型以所安装版本的类型声明为准。按机制学习见[框架概览与运行时](../framework/overview-and-runtime.md)和[数据库引擎](../framework/database-engine.md)；应用开发流程见[HTTP 路由与 API](../app/server/routes-and-apis.md)和[请求校验与错误处理](../app/server/validation-and-errors.md)。

## 公开导入入口

| 入口 | 常用导出 | 用途 |
| --- | --- | --- |
| `@nocobase/app-client` | `createApp`、`defineClientPlugin`、`defineAppRoutes`、`useService`、`useApiClient`、`useSubmission` | 客户端组装、路由、服务、请求与防重复提交 |
| `@nocobase/app-server` | `defineServerPlugin`、`defineServerPlugins` | 服务端插件声明 |
| `@nocobase/app-server/router` | `defineApiRoutes`、`defineRepositoryApiRoutes`、`defineRootRoutes`、`defineHttpMiddleware`、`describeRoute`、`cliRoute`、`apiValidator`、`ApiError`、`apiErrorHandler`、`dataResponse`、`listResponse`、`emptyResponse`、`apiErrorResponse`、`apiErrorResponses`、`executeIdempotentMutation`、`apiDocsToken`、`cliToken` | HTTP 接口、校验、错误、OpenAPI 声明、CLI 提示与幂等写入 |
| `@nocobase/app-server/config` | `defineAppConfig`、`defaultAppConfigs`、`envString`、`envInteger`、`envBoolean`、`envStrings` | 服务端配置分区定义与环境变量映射 |
| `@nocobase/service-provider` | `ServiceProvider`、`ServiceContainer`、`createServiceToken` | 前后端服务容器与提供者生命周期 |
| `@nocobase/api-client` | `createApiClient`、`ApiClientError` | 独立 Fetch HTTP 与远程 Repository 客户端 |
| `@nocobase/db` | `createDatabaseManager`、`databaseManagerToken`、`isUniqueConstraintViolation`、`repositoryErrorStatuses` | 数据库管理、Repository 与错误分类 |

包的源码目录与 npm 导出入口不一定一致。始终从 `package.json` 声明的公开入口导入，不要导入依赖内部的私有 `src/` 或构建文件。各包用途见[核心包与官方插件索引](packages-and-plugins.md)。

## HTTP API 设计与 URL 规范

`/api` 下的所有路由（无论归属应用还是插件）均遵循 Google API 设计指南（[aip.dev](https://google.aip.dev)），并有一处统一调整：自定义方法使用斜杠分隔（`/orders/{orderId}/cancel`），而不是冒号（`/orders/{orderId}:cancel`）。通过 `defineRootRoutes()` 注册的根路由遵循各自外部协议（如 Webhook），不受本规范约束。

### URL 结构与命名空间

- **路径段使用小驼峰（`camelCase`）。** 使用 `/apiKeys`、`/permissionSets`，避免 `/api-keys` 或 `/api_keys`。集合名使用复数名词。
- **插件命名空间：** 插件路由以其命名空间开头——去掉包名中的 `app-plugin-` 前缀并转为 `camelCase`，按主资源语义取单数或复数（如 `/scheduler/schedules`、`/notificationInApp/...`）。当主资源名与插件名一致时只写一段（`/users`、`/users/{userId}/disable`，而非 `/users/users`）。应用自身路由不带插件命名空间（`/orders`）。
- **分发器与托管路由：** 挂载在宿主插件分发器后的路由沿用宿主命名空间与错误域（如 `/authorization/defaultAccess`、`/authorization/sharingRules`、`/authorization/restrictionRules`）。分发型插件最多可额外拥有一个 `/{dispatchNamespace}/{hostedKey}/...` 分发命名空间（如多门户的 `/portals/{portalKey}/...`），并通过 `apiDocsToken.addApiRouter()` 注册以纳入文档和检查。
- **保留前缀：** `/swagger`、`/auth`、`/healthz` 分别保留给自动生成的 API 文档、Better Auth 和健康检查。
- **路由顺序与冲突：** 固定路径段必须在路径参数之前注册（`/orders/archived` 放在 `/orders/:orderId` 之前），并在创建时拒绝与固定兄弟路径冲突的用户自定义 ID（返回 `400 INVALID_ARGUMENT`）。方法与路径重复注册会在应用启动时直接失败（不同参数名不视为不同路由）。客户端需对包含 `/` 或 `:` 的 ID 进行 URL 编码。

### 标准方法与自定义方法

| 操作 | 方法 | 路径 | 成功响应 |
| --- | --- | --- | --- |
| 列表查询 | `GET` | `/orders` | `200 { data: [], meta }` |
| 获取单条 | `GET` | `/orders/{orderId}` | `200 { data }` |
| 创建 | `POST` | `/orders` | `201 { data }` |
| 局部更新 | `PATCH` | `/orders/{orderId}` | `200 { data }` |
| 替换单例配置 | `PUT` | `/orders/{orderId}/config` | `200 { data }` |
| 删除 | `DELETE` | `/orders/{orderId}` | `204`（无响应体） |
| 单条资源自定义方法 | `POST` | `/orders/{orderId}/cancel` | `200 { data }`、`202` 或 `204` |
| 集合级自定义方法 | `POST` | `/orders/archiveCompleted` | `200 { data }`、`202` 或 `204` |

- `GET` 绝不产生状态变更，也不得顺带清理过期数据或改写会话 Cookie；清理任务应放在写入逻辑或定时任务中。
- `DELETE` 不携带请求体；确认参数通过查询参数传递（如 `DELETE /users/5?confirm=true`）。后台继续执行的删除可返回 `202`。
- 仅在标准 CRUD 无法表达语义时使用自定义方法（如 `deploy`、`enable`、`disable`、`send`、`cancel`）。使用 `camelCase` 动词或动宾短语（`/markRead`、`/batchDelete`），不得使用标准动词（`/getDetails`、`/listAll`）、介词（`/sendToUser`）或 `Async` 后缀（`/deployAsync`）；成对操作使用成对动词（`enable` / `disable`）。同一操作在全系统内只保留一个标准 URL。

### 响应信封、分页、排序与筛选

所有成功 JSON 响应均返回 `{ data }`；列表响应均返回 `{ data: [...], meta }`。禁止返回裸数组或裸对象，也不得在 `data` 同级并列放置业务负载。

- **分页：** 列表接口二选一：
  - **游标分页**（信息流与外部调用方）：请求参数 `pageSize`、`pageToken`；`meta` 返回 `nextPageToken`（末页省略）。
  - **页码分页**（管理后台表格）：请求参数 `page`、`pageSize`；`meta` 返回 `page`、`pageSize`、`total`。
  - `pageSize` 默认 `20`，上限 `100`（如确需更大上限需在源码注释原因）。
  - 有界配置列表（角色、服务商、模板、目录等）可不分页，但仍须返回 `{ data, meta }` 且至少包含 `meta.total`。
- **搜索、排序与筛选：** 搜索使用 `q`，排序使用 `orderBy`。同一字段多值筛选应在单次请求中接收（例如 `GET /orders?status=open,closed`，按 OR 语义），并通过 `apiValidator()` 校验枚举值与数量上限。
- **数据格式：** ID 一律使用字符串（Snowflake ID 超出 `Number.MAX_SAFE_INTEGER`），时间使用 RFC 3339 字符串（`2026-10-04T08:00:00.000Z`），布尔值使用 JSON `true` / `false`，字段名使用 `camelCase`。

### 错误信封与状态码映射

通过 `@nocobase/app-server/router` 抛出 `ApiError`，由框架统一渲染，不要手写错误 JSON。路由自身的 `onError` 仅用于将领域错误转换为 `ApiError`，其余一律交给 `apiErrorHandler(error, context)` 处理。

```ts
import { ApiError } from '@nocobase/app-server/router';

throw new ApiError({
  status: 'NOT_FOUND',
  reason: 'ORDER_NOT_FOUND',
  domain: 'orders',
  message: `Order ${orderId} was not found.`,
});
```

所有失败的 `/api` 响应均返回统一信封，其中 `requestId` 与响应头 `x-request-id` 一致：

```json
{
  "error": {
    "code": 404,
    "status": "NOT_FOUND",
    "reason": "ORDER_NOT_FOUND",
    "domain": "orders",
    "message": "Order 42 was not found.",
    "requestId": "7f1c9a3e-..."
  }
}
```

| `status` | HTTP | 适用场景 |
| --- | --- | --- |
| `INVALID_ARGUMENT` | `400` | 请求格式错误或字段非法（附带 `fieldViolations: [{ field, description }]`） |
| `FAILED_PRECONDITION` | `400` | 请求本身合法，但当前资源状态不允许该操作 |
| `UNAUTHENTICATED` | `401` | 缺少或无效的会话与 API Key |
| `PERMISSION_DENIED` | `403` | 已认证但无权执行该操作 |
| `NOT_FOUND` | `404` | 有权访问，但 URL 指定的资源不存在 |
| `ALREADY_EXISTS` | `409` | 创建已存在的资源（例如唯一约束冲突） |
| `ABORTED` | `409` | 并发修改冲突（如乐观锁版本过期） |
| `RESOURCE_EXHAUSTED` | `429` | 触发限流或配额上限 |
| `INTERNAL` | `500` | 未预期的服务端内部错误（不要主动抛出） |
| `UNAVAILABLE` | `503` | 上游依赖不可用或请求超时，稍后可重试 |

- **状态码例外：** 仅 `413`（请求体超过路由或 `api.bodyLimit` 限制）和 `415`（不支持的请求 `Content-Type`）允许在 `INVALID_ARGUMENT` 中通过 `httpStatus` 覆写 HTTP 状态码。NocoBase API 不返回 `422`（改用 `400 INVALID_ARGUMENT` 或 `400 FAILED_PRECONDITION`），也不返回 `502`（改用 `503 UNAVAILABLE`）。
- **信封字段：** `reason` 为 `UPPER_SNAKE_CASE` 稳定错误码，在 `domain` 内唯一（客户端按 `reason` 分支处理，绝不解析 `message`）。`domain` 为定义该原因的插件命名空间、应用名称或框架 `app`；透传其他插件的错误时保留源插件的 `domain`。可选字段包括已翻译的 `localizedMessage`（`{ locale, message }`）、字段明细 `fieldViolations` 以及机器可读的 `metadata`。
- **检查顺序：** 认证与授权中间件必须位于存在性检查和 `apiValidator()` **之前**，确保无权限调用方直接得到 `403`，避免泄露 ID 是否存在或接口入参结构。URL 中的目标资源不存在返回 `404 NOT_FOUND`；请求体或查询参数引用的关联资源不存在返回 `400 INVALID_ARGUMENT` 及 `fieldViolations`。
- **框架兜底处理：** 未捕获异常自动转为不透明 `500 INTERNAL`（`INTERNAL_ERROR`）；未知 `/api` 路径返回 `404 ROUTE_NOT_FOUND`；`@nocobase/db` 的 Repository 错误按 `repositoryErrorStatuses` 自动映射（`400`、`403`、`404`、`409`，内部策略错误为 `500`），路由直接向上抛出即可。

### 请求限制与规范例外

可在 `config.yml` 的 `api` 分区配置全局 `/api` 限制（`api.bodyLimit` → `413 BODY_TOO_LARGE`、`api.timeout` → `503 REQUEST_TIMEOUT`、`api.rateLimit` → `429 RATE_LIMITED` 并返回 `Retry-After`）。单路由体积限制可结合 Hono `bodyLimit` 与 `apiErrorHandler`。

以下 `/api` 路由保留各自协议形态：

- **Repository 数据端点**（`defineRepositoryApiRoutes`）：`POST /api/{name}/{action}`（如 `findMany`、`createOne`），因筛选树需通过请求体传递而统一使用 `POST`，错误仍遵循标准信封。
- **文件上传端点**：`POST /api/{name}/uploadOne` 与 `POST /api/{name}/uploadMany` 接收 `multipart/form-data`，错误遵循标准信封。
- **Better Auth 路由**：`/api/auth/*` 沿用 Better Auth 协议。
- **健康检查**：`GET /api/healthz` 保留探针格式。
- **流式响应**：`text/event-stream` 与 `application/x-ndjson` 建立流后保持各自帧格式，建流前的错误仍按标准错误信封返回。

## 输入校验、OpenAPI 与 CLI 提示

所有路径参数、查询参数和 JSON 请求体都应使用 Zod 通过 `@nocobase/app-server/router` 的 `apiValidator(target, schema)` 校验，并在处理函数中仅读取 `context.req.valid(...)`（不要直接调用 `context.req.json()` 或 `context.req.query()`）：

- JSON 请求体：使用 `z.strictObject(...)`，未知字段会返回 `400 INVALID_INPUT` 及 `fieldViolations`。
- 查询参数与路径参数：使用 `z.object(...)`。
- 禁止使用 `z.any()`；仅对真正自由格式的数据使用 `z.unknown()` 并注释说明原因。

所有手写 `/api` 路由都必须使用 `@nocobase/app-server/router` 导出的 `describeRoute()` 进行声明（不要直接从 `hono-openapi` 导入，以免注册表隔离导致文档缺失）：

```ts
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:orderId/cancel',
  auth.required(),
  ordersAccess('cancel'),
  describeRoute({
    tags: ['Orders'],
    summary: 'Cancel an order',
    operationId: 'cancelOrder',
    ...cliRoute({
      command: 'order cancel',
      flags: { orderId: { name: 'order' }, reason: { contentFile: true } },
      confirm: 'Cancel the order?',
      action: 'shop.orders/cancel',
    }),
    responses: {
      '200': dataResponse(OrderSchema, 'The cancelled order.'),
      ...apiErrorResponses,
      '400': apiErrorResponse(400, 'The order is already cancelled (`ORDER_NOT_OPEN`).'),
      '404': apiErrorResponse(404),
    },
  }),
  apiValidator('param', OrderParams),
  apiValidator('json', CancelOrderInput),
  async (context) => {
    const { orderId } = context.req.valid('param');
    const input = context.req.valid('json');
    return context.json({ data: await orders.cancel(orderId, input) });
  },
);
```

- **`tags` / `summary` / `operationId`：** `tags` 使用大驼峰插件名或资源名。`operationId` 全局唯一且为 `camelCase`：插件路由为 `<pluginNamespace><Verb><Resource>`（如 `schedulerListOccurrences`），应用自身路由省略命名空间（如 `cancelOrder`），分发托管路由以托管键开头（如 `salesListOrders`）。
- **响应辅助函数：** 使用 `dataResponse(schema)`、`listResponse(itemSchema, metaSchema?)`、`emptyResponse()`、`apiErrorResponse(status, description?)` 和 `apiErrorResponses`（`401`、`403`、`500`）。使用 `apiValidator()` 的路由会自动声明输入校验 `400`。
- **隐藏路由（`describeRoute({ hide: true })`）：** 仅允许用于应用外壳/引导接口、纯浏览器 OAuth/会话握手、文档端点本身、非 HTTP 传输（如 WebSocket 升级）或未配置时的 `503` 兜底路由。
- **OpenAPI 端点与检查：**
  - `GET <APP_BASE_PATH>/api/swagger` 返回 OpenAPI 3.1 JSON 文档。
  - `GET <APP_BASE_PATH>/api/swagger/docs` 提供 Swagger UI（随 `@nocobase/app-server` 内置，不加载外部 CDN）。
  - 访问受 `apiDocsToken` 检查保护（需登录会话或 `x-api-key` 请求头）；未认证返回 `401 API_DOCS_UNAUTHENTICATED`，未注册访问检查的应用返回 `404 ROUTE_NOT_FOUND`。
  - 可用 `pnpm nocobase openapi check` 检查路由声明、Schema 与 Agent 访问策略，用 `pnpm nocobase openapi export --output openapi.json` 离线导出文档。
- **CLI 提示（`cliRoute()`）：** 用于定制 `GET <APP_BASE_PATH>/api/cli/manifest` 发布的业务命令（`command`、`args`、`flags`、`bodyFile`、`columns`、`confirm`、`action`、`requiresAll`、`requiresAny`，或 `cliRoute(false)` 排除）。见[应用命令行客户端](../app/ai-and-cli/app-cli.md)。

## 凭证范围控制（`scopedKeys`、`humanOnly`）与 `Idempotency-Key`

### 作用域密钥、Agent `runToken` 与 `humanOnly`

- **`auth.required({ scopedKeys: true })`：** 显式允许作用域 API Key 与内置 Agent 的 `runToken` 凭证访问合规路由。
- **向内置 Agent 开放只读能力：** 面向业务列表与详情的应用自有 `GET` 路由默认开放 Agent 只读访问时，需配置 `auth.required({ scopedKeys: true })`，并在 `describeRoute.security` 中同时保留既有方案与 `{ runToken: [] }`（因为操作级 `security` 会覆盖文档默认配置）：

  ```ts
  security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }]
  ```

  写操作（`POST`、`PATCH`、`PUT`、`DELETE`）默认对 Agent 凭证关闭（返回 `403 CREDENTIAL_NOT_ACCEPTED`）。应用自有 `GET` 路由若刻意不对 Agent 开放（包括隐藏的 `GET`），须在 `describeRoute()` 中声明非空的 `'x-agent-read-opt-out'` 原因说明。`pnpm nocobase openapi check` 会校验每条应用自有 `GET` 路由是否具备 `runToken` 或 `'x-agent-read-opt-out'`。
- **`humanOnly`：** 在 `@nocobase/authorization` 的操作定义上声明本地化的 `humanOnly` 原因后，将排除**所有** API Key（包括“与我相同”密钥）及内置 Agent，仅允许人工登录会话调用，适用于创建账号、分配角色、修改凭证等敏感操作。见[认证、权限与数据范围](../app/server/auth-permissions-and-data-scopes.md)。

### `Idempotency-Key` 与防重复提交

默认应用模板注册了 `SubmissionProvider`，要求标准 Repository 写端点（`createOne`、`updateOne`、`deleteOne`）以及内置管理写接口（用户、角色、默认访问规则等）携带 `Idempotency-Key` 请求头：

- **请求头格式：** `<13 位 Unix 毫秒时间戳>.<UUID v4>`，重试窗口为 24 小时，允许客户端时钟超前服务端最多 1 分钟。
- **客户端接入：** 使用 `@nocobase/app-client` 的 `useSubmission({ scope })`，协调按钮点击、回车提交与失败重试，共享同一操作键与请求体 SHA-256 摘要；多步写入使用 `deriveSubmissionKey(groupKey, stepLabel)`。
- **服务端契约：** 回执保存在同一托管数据库连接的内部 `mutationReceipts` 表中，与业务写入在同一事务内提交。重放请求在重新验证当前认证、权限与结果可见性后返回原响应，并附加响应头 `Idempotency-Replayed: true`。自定义有副作用的写路由可通过 `@nocobase/app-server/router` 的 `executeIdempotentMutation()` 接入。
- **常见幂等错误码：** `OPERATION_EXPIRED`（超出重试窗口）、`OPERATION_CONFLICT`（相同键但请求内容变化）、`REPLAY_FORBIDDEN`（重放时策略或行可见性已变化）、`IDEMPOTENCY_UNAVAILABLE`（服务端未接入回执表）。

## 服务容器与依赖注入

客户端与服务端使用同一套服务容器概念，各自在自己的运行时中维护独立实例。

| API | 作用与返回值 |
| --- | --- |
| `createServiceToken<T>(name)` | 创建带类型的服务标识 |
| `container.instance(token, value)` | 注册已有实例，返回 `void` |
| `container.singleton(token, factory)` | 注册同步工厂，首次解析时创建并缓存 |
| `container.resolve(token)` | 返回服务实例；未注册或循环依赖时抛出错误 |
| `container.has(token)` | 检查令牌是否已注册 |
| `container.resolveIfCreated(token)` | 仅读取已创建实例，未创建时返回 `undefined` |
| `ServiceProvider.register()` | 同步注册服务 |
| `boot()`、`start()`、`ready()`、`shutdown()` | 异步提供者生命周期钩子 |

```ts
import { createServiceToken, ServiceContainer } from '@nocobase/service-provider';

interface GreetingService {
  greet(name: string): string;
}

const greetingToken = createServiceToken<GreetingService>('example.greeting');
const services = new ServiceContainer();
services.singleton(greetingToken, () => ({
  greet: (name) => `Hello, ${name}`,
}));

const message = services.resolve(greetingToken).greet('NocoBase');
```

同一容器内不能重复绑定相同令牌；用相同字符串重新创建令牌不会得到同一个标识，消费方必须导入提供者导出的令牌。单例工厂必须是同步函数，异步初始化应放在生命周期钩子中。

在应用内，React 组件通过 `useService(token)` 解析服务，服务端通常通过 `app.container.resolve(token)` 解析。React Provider 负责组件树上下文，与 `ServiceProvider` 概念不同。见[服务容器](../framework/service-container.md)。

## 客户端请求

在应用 React 组件中调用 `useApiClient()` 获取已配置的客户端；独立调用方可使用 `@nocobase/api-client` 的 `createApiClient({ baseURL })`（需声明为直接依赖）。

| API | 返回值 / 约束 |
| --- | --- |
| `api.request<T>(options)` | `Promise<T>`，返回解析后的完整响应体 |
| `api.stream(options)` | `Promise<ReadableStream<Uint8Array>>` |
| `api.repository(name)` | 对应服务端 Repository 端点的远程客户端 |
| `ApiClientError` | 结构化 HTTP 失败错误，包含状态码、`reason`、`domain`、`fieldViolations` 与 `requestId` |

请求选项包括 `path`、`method`、`query`、`headers`、`signal`、`credentials`。JSON 请求体使用 `json`，其他请求体使用 `body`，二者不可同时设置。默认方法为 `GET`，默认 `credentials` 为 `include`。

```ts
import type { ApiClient } from '@nocobase/app-client';

type Announcement = { id: string; title: string };

export async function loadAnnouncements(api: ApiClient) {
  const response = await api.request<{ data: Announcement[]; meta: { total: number } }>({
    path: '/announcements',
    method: 'GET',
    query: { pageSize: 20 },
  });
  return response.data;
}
```

`request()` 会保留 `{ data, meta }` 信封，TypeScript 泛型不会在运行时校验响应结构。远程 `repository()` 调用需要服务端通过 `defineRepositoryApiRoutes()` 显式暴露端点；创建数据表本身不会自动开放 HTTP 访问。

## 服务端 HTTP 与配置 API

| API | 用途 |
| --- | --- |
| `defineApiRoutes(createRouter)` | 在 `/api` 前缀下声明 Hono 路由 |
| [`defineRepositoryApiRoutes({ repositories, principal? })`](../framework/http-and-repository-routes.md) | 显式声明暴露的 Collection、操作与权限策略的 Repository 端点 |
| `defineRootRoutes(createRouter)` | 在应用根路径（`/api` 之外）声明路由 |
| `defineHttpMiddleware({ name, register })` | 注册命名 HTTP 中间件 |
| `defineAppConfig({ defaults, env, fields, writable, apply, public, validate })` | 定义服务端配置分区、元数据与规则 |
| `defaultAppConfigs({ section: factory })` | 聚合服务端配置分区 |
| `config.get<T>(key)` | 读取生效配置值，可能返回 `undefined` |
| `config.update(changes, options)` | 将可写运行时配置写入当前启用的配置存储 |
| `config.reload()` | 重新加载配置源 |

详见[HTTP 与 Repository 路由](../framework/http-and-repository-routes.md)、[插件服务端 API](../plugins/server/routes-and-apis.md)与[配置项参考](configuration.md)。

## 数据库管理与 Repository 契约

在应用内通过容器解析 `databaseManagerToken`；仅在独立工具或测试中自行创建与销毁 `DatabaseManager`。

| API | 返回值 / 用途 |
| --- | --- |
| `createDatabaseManager(config)` | 创建数据库管理器 |
| `db.connection(name?)` | 获取连接（默认取 `database.default`） |
| `db.connect(name?)` | 异步建立连接并返回连接对象 |
| `db.builder(name?)` | 获取 `CollectionBuilder`（`db.builder()` 是方法，`connection.builder` 是属性） |
| `db.query(name?)` | 获取 `QueryAdapter` |
| `db.collections(name?)` | 获取 Collection 发现与诊断接口 |
| `db.repository(collection, connection?)` | 获取逻辑 Collection 对应的 `Repository` |
| `db.transaction(callback, name?)` | 在事务连接上执行回调并返回结果 |
| `db.destroy()` | 释放所有数据库资源 |

### Repository 返回值

| 方法 | 返回值 / 关键行为 |
| --- | --- |
| `findMany(options?)` | 惰性 `RepositoryQuery`，可 `await` 为数组或异步迭代（不可混用或重复消费） |
| `findOne(options)` | 返回单条记录或 `undefined`，不证明筛选条件唯一 |
| `count(options?)`、`exists(options?)` | 计数或存在性判断 |
| `createOne({ values, ... })` | 单条写入结果，读取 `.record` |
| `updateOne({ filter, values, ... })` | 单条更新结果，目标缺失或匹配多条时报错 |
| `upsertOne({ filter, create, update, ... })` | 单条插入或更新结果，要求唯一标识筛选条件 |
| `deleteOne({ filter, ... })` | 单条删除结果，需要返回记录时需显式指定 `select` |
| `createMany`、`updateMany`、`deleteMany` | 批量操作结果，返回受影响数量及可选记录；批量更新/删除需提供筛选条件或显式 `all: true` |

事务内必须从回调传入的事务连接获取 Repository（`connection.repository(...)`），外层连接上的 Repository 不会自动加入事务。Repository 不会自动推断当前 HTTP 用户，必须从授权上下文生成策略并调用 `.withPolicy(policy)` 执行行级与字段级限制。见[查询数据与 Repository](../app/database/querying-and-repositories.md)。

## `@nocobase/db` 完整参考章节

- [Database API 目录](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/README.md)
- [公开导出清单](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/exports.md)
- [DatabaseManager](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/database-manager.md)
- [连接与方言契约](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/connection.md)
- [迁移与种子数据](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/migration-and-seed.md)
- [Collection、字段、关系与元数据](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/collection-and-schema.md)
- [查询（Query）](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/query.md)
- [Repository](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/repository.md)
- [权限策略](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/permissions.md)
- [事务](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/transactions.md)
- [错误与值转换](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/errors-and-values.md)
- [数据库事件](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/events.md)
- [测试工具](https://github.com/nocobase/nocobase/tree/a51c513864821cc986b781a26195f98ccc72e23c/packages/libs/db/docs/api-reference/testing.md)
