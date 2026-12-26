---
title: 路由
metaDescription: "在 NocoBase 3 中编写 Web 路由、自定义 API 与 Repository 数据接口：请求校验、executeIdempotentMutation 幂等写、ApiError、全局请求限制、安全覆盖插件路由及 OpenAPI 3.1 与 CLI 校验。"
---

NocoBase 3 服务端基于 Hono 组织 HTTP 路由，将面向浏览器的 Web 路由、自定义业务 API 和声明式 Repository 数据接口收口到统一挂载链路，自动提供请求 ID、错误格式转换、限流/超时/请求体保护、冲突检查以及 OpenAPI 3.1 静态校验。完整 HTTP 规范与错误码字典见 [HTTP API 参考](../../reference/http-api.md)。

## 路由类型与挂载链路

### Web 路由、自定义 API 与 Repository 接口

| 路由工厂（`@nocobase/app-server/router`） | 挂载位置 | 适用场景 |
| --- | --- | --- |
| `defineRootRoutes(factory)` | 根路由器 `/`（位于 `/api` 之后、SPA 兜底之前） | HTML 页面、重定向、应用清单（如 `/manifest.webmanifest`）、下载链接 |
| `defineApiRoutes(factory)` | 统一的 `/api` 子路由器 | 自定义业务 JSON 接口、流式响应、跨表编排与幂等写操作 |
| `defineRepositoryApiRoutes(options)` | `/api/{name}/{action}`（`POST`） | 基于 Collection 的标准查询、聚合、流式读取与单行写入接口 |

前端页面组件与菜单导航属于客户端路由，不在这里注册，详见 [页面与菜单](../client/pages-and-menus.md)。

### 默认模板装配、基础路径与保留前缀

在默认模板中，`server/routes/index.ts` 导出应用自有路由数组，并已包含用于移动主屏安装与 Web Push 的 `/manifest.webmanifest`（新增路由时请保留该项）：

```ts
import type { Application } from '@nocobase/app-server/application';
import type { AppRouteContribution } from '@nocobase/app-server/router';
import { orderRoutes } from './orders.js';
import { manifest } from './manifest.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderRoutes,
];

export default routes;
```

`/api` 子路由器内部按固定顺序挂载内置管线：

1. `requestIdMiddleware()`（读取或生成 `x-request-id` 并写入 `c.get('requestId')`）与 `noSniffMiddleware()`（`X-Content-Type-Options: nosniff`）；
2. 通过 `app.addApiMiddleware(...)` 登记的扩展中间件；
3. 全局请求保护，按 **限流（`rateLimit`）→ 超时（`timeout`）→ 请求体上限（`bodyLimit`）** 顺序执行；
4. 所有 `defineApiRoutes()` / `defineRepositoryApiRoutes()` 路由，以及 `/api/swagger*`、`/api/cli/manifest`、`/api/cli/llms.txt`；
5. 启动期冲突检查（`assertNoDuplicateApiRoutes`）与路由覆盖（`planApiRouteOverrides`）；
6. `/api` 兜底 `404 ROUTE_NOT_FOUND` 与统一错误处理器（`toApiError`）。

- **应用基础路径（`APP_BASE_PATH`）**：路由定义一律写不含部署前缀的相对路径（如 `/orders`、`/manifest.webmanifest`）。通过运行时挂载适配器对外提供服务时，框架会自动剥离入站前缀并重写 `301`/`302`/`303`/`307`/`308` 的相对 `Location` 响应头；注意在单元测试中直接调用 `app.fetch()` 不会经过基础路径重写适配器。
- **`/api` 保留前缀**：`/api/auth`、`/api/healthz`、`/api/swagger` 与 `/api/cli` 为框架保留路径，业务路由与 Repository 暴露名（`name`）不要占用这些前缀。

## 编写 Web 路由

### 返回 HTML 与重定向

使用 `defineRootRoutes` 返回服务端 HTML 时，通过 `hono/html` 自动转义插值内容，避免 XSS：

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineRootRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { html } from 'hono/html';

export const publicWebRoutes = defineRootRoutes<Application>(() => {
  const router = new Hono();

  router.get('/status-card', (c) => {
    const title = c.req.query('title') ?? 'Order Service';
    return c.html(html`<!doctype html>
      <html>
        <body>
          <h1>${title}</h1>
        </body>
      </html>`);
  });

  router.get('/legacy-orders', (c) => c.redirect('/orders', 302));

  return router;
});
```

### 受保护的文件流与下载

下载私有文件时必须先执行服务端认证与业务授权，并设置 `Cache-Control: private, no-store`、`X-Content-Type-Options: nosniff` 与安全 `Content-Disposition`。不要把客户端路径直接拼接成服务器文件系统路径；附件类场景优先复用 [文件存储](file-storage.md)。

## 编写自定义 API

### 请求校验与标准响应

受保护的自定义 API 推荐按以下固定顺序编排中间件：**认证 → 业务权限守卫 → `describeRoute()` → `apiValidator()` → 处理函数**。

`apiValidator(target, schema, options?)` 支持 `param`、`query`、`json`、`header`、`form`、`cookie` 六类输入目标（可传 `{ media }` 指定媒体类型），校验失败自动返回带 `fieldViolations` 的 `400 INVALID_ARGUMENT`，并在 OpenAPI 文档中自动补充 `400` 响应（文档层自动剔除 `accept`/`authorization`/`content-type` 三个标准头）。

```ts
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
  ApiError,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import { ORDERS_VIEW } from '../../shared/access.js';

const OrderSchema = z
  .object({
    id: z.string(),
    orderNo: z.string(),
    status: z.string(),
  })
  .meta({ ref: 'Order' });

const ListOrdersQuerySchema = z.object({
  status: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const orderApiRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const database = app.container.resolve(databaseManagerToken);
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
        200: listResponse(OrderSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ListOrdersQuerySchema),
    async (c) => {
      const { status, page, pageSize } = c.req.valid('query');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const repo = database.repository('orders').withPolicy(policy);
      const filter = status ? { status } : undefined;
      const [items, total] = await Promise.all([
        repo.findMany({ filter, limit: pageSize, offset: (page - 1) * pageSize }),
        repo.count({ filter }),
      ]);
      return c.json({ data: items, meta: { page, pageSize, total } });
    },
  );

  router.get(
    '/orders/:id',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'getOrder',
      summary: 'Get an order',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: {
        200: dataResponse(OrderSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('param', z.object({ id: z.string().min(1) })),
    async (c) => {
      const { id } = c.req.valid('param');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const order = await database
        .repository('orders')
        .withPolicy(policy)
        .findOne({ filter: { id } });
      if (!order) {
        throw new ApiError({
          status: 'NOT_FOUND',
          reason: 'ORDER_NOT_FOUND',
          domain: 'orders',
          message: 'Order not found.',
        });
      }
      return c.json({ data: order });
    },
  );

  return router;
});
```

- 在响应 Schema 中，普通 `z.object(...)` 在 OpenAPI 中默认开放额外字段；如需输出 `additionalProperties: false`，请使用 `z.strictObject(...)`。需要复用的模型通过 `.meta({ ref: 'Order' })` 提升到 `components.schemas`。
- 详情、列表、空响应可分别使用 `dataResponse()`、`listResponse()`、`emptyResponse()`，错误响应复用 `apiErrorResponses` 或 `apiErrorResponse(status, description)`。

### 幂等写操作与 executeIdempotentMutation

对于创建、审批、扣款等不可因网络重试重复执行的写接口，使用 `executeIdempotentMutation()` 与同一数据库连接上的 `mutationReceipts` 表保证单事务幂等：

```ts
import {
  ApiError,
  executeIdempotentMutation,
} from '@nocobase/app-server/router';

const idempotencyKey = c.req.header('Idempotency-Key');
if (!idempotencyKey) {
  throw new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'OPERATION_KEY_REQUIRED',
    domain: 'orders',
    message: 'Idempotency-Key header is required.',
  });
}

const { data, replayed } = await executeIdempotentMutation({
  connection: database.connection('main'),
  key: idempotencyKey,
  principal: `${app.appName}:${user.id}`,
  operation: 'orders:create',
  input: body,
  authorize: async () => {
    await c.var.authz.policy(ORDERS_CREATE);
  },
  authorizeReplay: async (result) => {
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    const visible = await database
      .repository('orders')
      .withPolicy(viewPolicy)
      .exists({ filter: { id: result.id } });
    if (!visible) {
      throw new ApiError({
        status: 'PERMISSION_DENIED',
        reason: 'REPLAY_FORBIDDEN',
        domain: 'orders',
        message: 'You can no longer view the created order.',
      });
    }
  },
  execute: async (tx) => {
    const createPolicy = await c.var.authz.policy(ORDERS_CREATE);
    return tx
      .repository('orders')
      .withPolicy(createPolicy)
      .createOne({ values: { ...body, ownerId: user.id } });
  },
});

c.header('Idempotency-Replayed', replayed ? 'true' : 'false');
return c.json({ data }, replayed ? 200 : 201);
```

关键运行时细节：

- **校验顺序与键格式**：`executeIdempotentMutation()` 会先执行 `authorize()`，再校验操作键格式 `<13位毫秒时间戳>.<UUID v4>`；格式错误返回 `400 INVALID_OPERATION_KEY`，超过 24 小时返回 `400 OPERATION_EXPIRED`，超前服务端时钟超过 60 秒返回 `400 OPERATION_CLOCK_SKEW`，同键不同入参摘要返回 `409 OPERATION_CONFLICT`。
- **首次即做 JSON 序列化往返**：`execute()` 返回值在首次执行时就会经过 `JSON.parse(JSON.stringify(data))`（例如 `Date` 会变为 ISO 字符串），确保首次响应与重放响应完全一致。
- **自动清理**：默认模板的 `SubmissionProvider` 注册了 `repositoryIdempotencyToken` 并每小时自动调用 `pruneMutationReceipts()` 清理过期回执。

## 开放 Repository 数据接口

### 集合配置、策略绑定与九类操作

当接口主要是针对单张 Collection 的标准数据操作时，可用 `defineRepositoryApiRoutes()` 快速暴露 `POST /api/{name}/{action}`，共支持 9 种操作：`findMany`、`findOne`、`count`、`exists`、`aggregate`、`groupBy`、`createOne`、`updateOne`、`deleteOne`。

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const catalogRepoRoutes = defineRepositoryApiRoutes<Application>({
  repositories: [
    {
      name: 'products',
      collection: 'products',
      connection: 'main',
      policy: {
        read: { scope: true, fields: ['id', 'sku', 'name', 'price'] },
        create: false,
        update: false,
        delete: false,
      },
      actions: {
        findMany: { maxLimit: 100 },
        findOne: {},
        count: {},
        exists: {},
        aggregate: {},
        groupBy: {},
      },
    },
  ],
});
```

- **动态策略与业务授权**：除静态 `policy` 外，也可传入 `principal(context)` + `policy: (principal) => RepositoryPolicy`（`principal` 返回空值时直接返回 `403 PRINCIPAL_REQUIRED`），或在挂载前置认证中间件后配合 `authz.database.authorizeRepository()` 动态注入角色策略（详见 [授权](authorization.md#通用-repository-接口授权)）。策略中不可使用 `ref()`。
- **安全与大小约束**：所有 Repository 接口强制要求 `Content-Type: application/json`（否则 `415 UNSUPPORTED_MEDIA_TYPE`），内置单请求 **1 MiB** 请求体上限（`413 BODY_TOO_LARGE`），禁止在请求体传入 `idempotencyKey`（应使用请求头 `Idempotency-Key`），且 `computedFields` 会针对 Collection 列做校验。

### 流式读取、返回差异与幂等回执

- **默认分页上限**：`findMany` 的 `maxLimit` 默认为 **`100`**；请求省略 `limit` 时默认按 `maxLimit` 返回。
- **NDJSON 流式读取**：对 `POST /api/{name}/findMany` 发送 `Accept: application/x-ndjson` 会切换为流式 NDJSON 响应，逐行输出 `{"type":"record","data":...}`、结束帧 `{"type":"end"}` 或错误帧 `{"type":"error","error":...}`。
- **`findOne` 的 HTTP 与客户端返回差异**：未命中记录时，HTTP 接口返回 `200` 与 `{ "data": null }`；通过 `@nocobase/api-client` 的 `api.repository('products').findOne(...)` 调用时，客户端会自动把 `null` 映射为 `undefined`。
- **写操作回执**：启用 `repositoryIdempotencyToken` 后，写操作响应始终附带 `Idempotency-Replayed: true | false` 响应头，重放时同时校验策略摘要与当前读权限（越权返回 `403 REPLAY_FORBIDDEN`）；当 `deleteOne` 绑定了非全表范围的 `read` 策略时，返回 `{ "data": { "deleted": true } }`。

## 错误处理、全局限制与路由覆盖

### ApiError 与统一错误转换

业务层或路由层抛出 `ApiError`（必须提供 `status`、`reason`、`domain`、`message`，可选 `httpStatus`、`localizedMessage`、`fieldViolations`、`metadata`），`/api` 错误处理器会自动输出统一结构与 `requestId`：

- `recognizeApiError()` 会自动识别 `ApiError`、Hono `HTTPException`、非内部错误的 `@nocobase/db` `RepositoryError`（保留 `fieldViolations` 与 `metadata`）以及带 4xx `status` 的异常（如 `AuthorizationDeniedError`）。
- 未被识别的未知异常会在 `/api` 顶层统一收敛为不泄露堆栈与内部信息的 `500 INTERNAL_ERROR`。

### 请求体上限、超时与限流配置

默认模板的 `server/config/api.ts` 调用 `defineApiConfig()` 声明全局 `/api` 保护项（默认全部关闭，变更均需重启生效）：

```yaml
api:
  bodyLimit: 2mb
  timeout: 30s
  rateLimit:
    max: 300
    window: 1m
```

- 环境变量 `API_BODY_LIMIT` 与 `API_TIMEOUT` 分别覆盖 `api.bodyLimit` 和 `api.timeout`（`api.rateLimit` 无内置环境变量）。
- **`bodyLimit`**：超限返回 `413`（`status: 'INVALID_ARGUMENT'`、`reason: 'BODY_TOO_LARGE'`）。
- **`timeout`**：超时返回 **`503 UNAVAILABLE`**（`reason: 'REQUEST_TIMEOUT'`），而不是 `504`。注意它不会打断已开始发送的流式响应，也**无法取消仍在后台执行的异步 handler**（耗时操作应显式检查超时或交给 [后台任务](jobs.md)）。`/api/healthz` 豁免超时限制。
- **`rateLimit`**：按客户端 IP 执行**进程内固定窗口限流**（最多追踪 100,000 个 IP，无法获取 IP 时跳过，豁免 `/api/healthz`），超限返回 `429 RESOURCE_EXHAUSTED`（`reason: 'RATE_LIMITED'`，附 `Retry-After` 响应头）。多实例部署下各节点独立计数，需要全局限流请在网关层配置。

### 路径冲突检查与安全覆盖插件路由

应用启动时会对 `/api` 下所有挂载与转发路由执行冲突检查（路径参数名会被归一化，例如 `/orders/:id` 与 `/orders/:orderId` 视为冲突；`ALL` 与任意方法冲突），发现重复直接阻断启动。

需要定制官方插件暴露的 API 接口时，优先使用弹出工具：

```bash
pnpm nocobase plugin eject <plugin> --list
pnpm nocobase plugin eject <plugin> <unit>
```

手工在 `server/overrides/_app/` 增删覆盖文件后，必须运行 `pnpm nocobase plugin eject --sync` 重新生成 `server/overrides/index.ts` 才会生效。路由覆盖遵循严格规则：必须在单条路由上内联中间件，禁止使用 `router.use()` 或 `router.all()`，不可覆盖应用自有路由或转发型分发器路由，也不可对同一路由覆盖两次。详见 [插件弹出与源码覆盖](../../plugins/delivery/source-customization.md)。

## OpenAPI 文档与 CLI 校验

### describeRoute、安全声明与 Agent 准入

`describeRoute()` 必须从 `@nocobase/app-server/router` 导入，它不仅用于生成 OpenAPI 3.1，其 `security` 字段还参与**运行期凭证校验**：

- 框架在执行 `auth.required()` / `auth.optional()` 时会读取**目标端点自身**的 `describeRoute({ security })`（挂载在 `router.use(...)` 上的描述不会被读取），判断当前签发凭证（如 Agent `runToken`）是否被允许访问该路由。
- 路由级 `security` 会覆盖全局默认安全声明；对业务接口直接使用 `@nocobase/app-plugin-authentication/server` 导出的 `credentialRouteSecurity`（已包含 `cookieAuth`、`bearerAuth`、`apiKeyAuth` 与 `runToken`），并配套 `auth.required({ scopedKeys: true })`。
- **两条 `openapi check` 强制规则**：
  1. 凡接受 `{ runToken: [] }` 的接口，必须同时声明 `...cliRoute({ action: '<resource>/<action>' })`（或 `requiresAny`），否则校验直接失败；
  2. 每个应用自有的 `GET` 接口（即使设了 `hide: true`），必须要么开放 `{ runToken: [] }` + `cliRoute`，要么填写非空的 `'x-agent-read-opt-out': '<原因>'`。

### Swagger 文档、导出与自动化检查

应用运行时可通过 `/api/swagger`（交互文档）与 `/api/swagger/docs`（JSON 文档）查看接口清单；如需按权限控制文档可见性或挂载自定义片段，可解析 `apiDocsToken`（`addAccess`、`addFragment`、`addApiRouter`、`invalidate`）。

改动路由或 Schema 后执行静态检查与导出：

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all
pnpm nocobase openapi export --output openapi.json
```

在自动化测试中，直接调用统一的 `findApiDocumentProblems(app, { applicationOnly: true })` 即可一次性检查未声明路由、Agent 只读准入、`runToken` 动作绑定、缺失或重复 `operationId`/`tags`/`summary`、CLI 分组一致性与 Schema `$ref` 有效性：

```ts
import { findApiDocumentProblems } from '@nocobase/app-server/router';
import { expect, it } from 'vitest';

it('passes OpenAPI and CLI contract checks', async () => {
  const problems = await findApiDocumentProblems(app, {
    applicationOnly: true,
  });
  expect(problems).toEqual([]);
});
```

## 验证与测试

在隔离测试环境中重点验证（见 [测试](../testing.md)）：

- **静态契约**：`pnpm nocobase openapi check` 与 `pnpm nocobase authorization check` 均返回零错误。
- **访问边界**：匿名请求返回 `401`、缺业务权限返回 `403`、作用域 API 密钥与 Agent `runToken` 仅能调用显式放行且授权范围内的接口。
- **输入与幂等**：非法参数返回 `400` 与预期 `fieldViolations`；相同 `Idempotency-Key` 与相同入参返回 `Idempotency-Replayed: true`，改参数返回 `409 OPERATION_CONFLICT`。
- **Repository 与限制**：核对 `findOne` 未命中时的 HTTP `{ data: null }`、NDJSON 流式读取，以及超过 `bodyLimit`/`timeout`/`rateLimit` 时的 `413`/`503`/`429` 状态码。
