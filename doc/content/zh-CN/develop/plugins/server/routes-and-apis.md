---
title: 路由与 HTTP 接口
metaDescription: 在 NocoBase 3 插件中使用 defineApiRoutes 编写 HTTP 接口，落实驼峰路径、apiValidator、describeRoute 与 operationId 命名、scopedKeys 与 humanOnly 边界以及路由测试。
---

插件的服务端接口负责接收请求、校验身份与权限、校验输入参数，再把核心逻辑交给业务服务处理。若只需开放 Collection 的标准查询或简单写入，优先使用 [`defineRepositoryApiRoutes()`](../../framework/http-and-repository-routes.md) 并将其加入插件的 `routes`。本篇先演示自定义公告文本预览接口的完整实现，再系统说明 HTTP API、OpenAPI 文档、可弹出路由与安全边界规则。

## 使用 Agent

```text
请在当前 App 中创建 notice-api 插件，提供公告文本预览接口。
接口只处理用户本次提交的文本，不读取或保存业务数据，可以公开访问。
检查输入长度，返回统一的响应和错误，补齐 API 文档与测试，再注册到 App。
```

## 构建自定义插件接口

### 1. 准备插件与预览服务

以下命令在 App 根目录执行，下文路径相对于 `packages/app-plugin-notice-api/`。

```bash
pnpm create @nocobase/plugin@beta notice-api --with server.routes --with server.service-providers
```

在插件的 `package.json` 中将 `zod` 加入 `dependencies`（使用当前 App 已安装的兼容版本），然后在 App 根目录运行 `pnpm install`。脚手架已配置 `hono` 和运行时 peer；保留生成的 Provider 聚合文件、Server 声明与公开入口。

在 `server/tokens.ts` 定义契约和 Token，在 `server/services/notice-api.ts` 编写实现：

```ts
// server/tokens.ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface NoticePreview {
  readonly text: string;
  readonly length: number;
}

export interface NoticeApiService {
  preview(text: string): NoticePreview;
}

export const noticeApiServiceToken: ServiceToken<NoticeApiService> =
  createServiceToken<NoticeApiService>(
    '@nocobase/app-plugin-notice-api/service',
  );
```

```ts
// server/services/notice-api.ts
import type { NoticeApiService, NoticePreview } from '../tokens.js';

export class DefaultNoticeApiService implements NoticeApiService {
  public preview(text: string): NoticePreview {
    const normalized = text.trim();
    return { text: normalized, length: Array.from(normalized).length };
  }
}
```

生成的 Provider 已将 `noticeApiServiceToken` 绑定到 `DefaultNoticeApiService`。保持服务不依赖 Hono 上下文，详见[业务服务、ServiceProvider 与权限声明](services-and-permissions.md)和[服务容器与 ServiceProvider](../../framework/service-container.md)。

### 2. 定义 Zod Schema 与路由贡献

创建 `server/routes/schemas.ts`，为导出的 Schema 添加显式类型标注以满足 `isolatedDeclarations` 构建要求，同时保留 `apiValidator()` 的类型推导：

```ts
import { z } from 'zod';
import type { NoticePreview } from '../tokens.js';

export const PreviewQuery: z.ZodObject<{ text: z.ZodString }> = z.object({
  text: z.string().trim().min(1).max(200),
});

export const PreviewSchema: z.ZodType<NoticePreview> = z.object({
  text: z.string(),
  length: z.number().int().nonnegative(),
});
```

替换 `server/routes/index.ts`：

```ts
import {
  apiErrorHandler,
  apiErrorResponse,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import type { ServiceContainer } from '@nocobase/service-provider';
import { Hono } from 'hono';

import { noticeApiServiceToken } from '../tokens.js';
import { PreviewQuery, PreviewSchema } from './schemas.js';

export interface NoticeRoutesApplication {
  readonly container: ServiceContainer;
}

export const apiRoutes: AppApiRouteContribution<NoticeRoutesApplication> =
  defineApiRoutes((app) => {
    const service = app.container.resolve(noticeApiServiceToken);
    const router = new Hono();
    router.onError(apiErrorHandler);

    router.get(
      '/noticeApi/preview',
      describeRoute({
        tags: ['NoticeApi'],
        summary: 'Preview notice text',
        operationId: 'noticeApiPreviewText',
        security: [],
        responses: {
          200: dataResponse(PreviewSchema),
          500: apiErrorResponse(500),
        },
      }),
      apiValidator('query', PreviewQuery),
      (context) => {
        const { text } = context.req.valid('query');
        return context.json({ data: service.preview(text) });
      },
    );

    return router;
  });

const routes: readonly AppApiRouteContribution<NoticeRoutesApplication>[] = [
  apiRoutes,
];
export default routes;
```

| 辅助函数 | 作用 |
| --- | --- |
| `defineApiRoutes()` | 贡献挂载在应用 `/api` 前缀下的接口路由 |
| `defineRootRoutes()` | 贡献挂载在 `/api` 之外的根路由（如第三方 Webhook） |
| `describeRoute()` | 为 `/api/swagger/docs` 声明 OpenAPI 3.1 元数据与 `operationId` |
| `apiValidator()` | 校验路径、查询、请求头或 JSON 体，自动向 OpenAPI 声明入参与 `400` 响应，并提供强类型 `context.req.valid(...)` |
| `dataResponse()` | 在 API 文档中描述 `{ data }`（配套 `listResponse()`、`emptyResponse()`） |
| `apiErrorHandler` | 在独立测试 Hono 路由时也输出应用标准错误结构 |

源码路径中切勿重复 `/api` 或部署前缀（如 `/main`），运行时会自动拼接。默认 `/main` 前缀下，`/noticeApi/preview` 对应 `/main/api/noticeApi/preview`；浏览器侧通过 `useApiClient()` 请求 `path: 'noticeApi/preview'`。

### 3. 测试生产路由贡献并注册

在 `tests/server/routes.test.ts` 中直接调用 `apiRoutes.createRouter(...)`，不要另造仅用于测试的注册辅助函数：

```ts
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it } from 'vitest';

import { NoticeApiProvider } from '../../server/providers/notice-api.js';
import { apiRoutes } from '../../server/routes/index.js';

async function createRouter() {
  const container = new ServiceContainer();
  new NoticeApiProvider({ container }).register();
  return apiRoutes.createRouter({ container });
}

describe('notice preview API', () => {
  it('previews public text without persisting it', async () => {
    const router = await createRouter();
    const response = await router.request(
      '/noticeApi/preview?text=%20Hello%20',
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: { text: 'Hello', length: 5 },
    });
    expect(findUndeclaredApiRoutes(router)).toEqual([]);
    const document = await generateApiDocument(router, {
      info: { title: 'Notice Tools', version: '1' },
    });
    expect(findApiDocumentSchemaProblems(document)).toEqual([]);
    expect(document.paths?.['/api/noticeApi/preview']?.get).toBeDefined();
  });

  it.each(['', '?text=', `?text=${'a'.repeat(201)}`])(
    'rejects invalid input %s',
    async (query) => {
      const router = await createRouter();
      const response = await router.request(`/noticeApi/preview${query}`);
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        error: { reason: 'INVALID_INPUT' },
      });
    },
  );
});
```

格式化、检查、注册，并在运行中的 App 验证接口和 `/main/api/swagger/docs`：

```bash
pnpm --filter @nocobase/app-plugin-notice-api format
pnpm --filter @nocobase/app-plugin-notice-api check
pnpm nocobase plugin register @nocobase/app-plugin-notice-api --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-notice-api --no-install
pnpm build
```

## HTTP API 设计规范

所有通过 `defineApiRoutes()` 贡献的接口均须遵循 NocoBase 的 HTTP API 契约（`defineRootRoutes()` 遵循对应外部协议）：

### 路径、方法、响应与错误

- **路径**：每段均使用小驼峰（`/apiKeys`，绝不用 `/api-keys` 或 `/api_keys`）。所有路径以插件命名空间开头（包名去掉 `app-plugin-` 后的小驼峰，如 `/scheduler/schedules`，主资源与插件同名时只写一次，如 `/users/{userId}/disable`）。`/auth`、`/healthz`、`/swagger` 为保留前缀。固定路径段必须注册在动态参数之前（如 `/orders/archived` 放在 `/orders/:orderId` 之前），并在创建时用 `400 INVALID_ARGUMENT` 拒绝与同级固定段冲突的自定义 ID。
- **方法**：列表 `GET`（`200 { data, meta }`）、单条 `GET`（`200 { data }`）、创建 `POST`（`201 { data }`）、局部更新 `PATCH`（`200 { data }`）、覆盖单例配置 `PUT`（`200 { data }`）、删除 `DELETE` 无请求体（`204`，异步时可 `202`）、自定义动作 `POST /{resource}/{id}/{verb}`（`200 { data }`、`202` 或 `204`）。`GET` 严禁产生状态变更、清理过期行或修改会话。
- **响应**：单条返回 `{ data }`，列表返回 `{ data: [...], meta }`（分页使用 `page`/`pageSize` 或 `pageSize`/`pageToken`，`pageSize` 默认 `20`、上限 `100`；有限配置列表也必须返回 `{ data, meta: { total } }`）。ID 为字符串，时间为 RFC 3339（`z.iso.datetime()`），字段名采用小驼峰。
- **错误**：一律抛出 `@nocobase/app-server/router` 的 `ApiError`，指定标准 `status`（`INVALID_ARGUMENT`、`FAILED_PRECONDITION`、`UNAUTHENTICATED`、`PERMISSION_DENIED`、`NOT_FOUND`、`ALREADY_EXISTS`、`ABORTED`、`RESOURCE_EXHAUSTED`、`UNAVAILABLE`）、插件 `domain` 内唯一且稳定的大写蛇形 `reason`，以及可选的 `localizedMessage`、`fieldViolations` 与 `metadata`。请求体过大或媒体类型不支持时在 `INVALID_ARGUMENT` 上指定 `httpStatus: 413` / `415`。不要手拼错误 JSON，也不要拦截 Repository 错误，其余异常交给 `apiErrorHandler`。详见[请求校验与错误处理](../../app/server/validation-and-errors.md)。

### 使用 `apiValidator()` 校验输入

使用 `@nocobase/app-server/router` 的 `apiValidator(target, schema)` 校验所有 `param`、`query`、`header` 和 `json` 输入，处理函数中仅通过 `context.req.valid(...)` 读取结果。

- JSON 请求体一律使用 `z.strictObject(...)`，未知字段会在进入处理函数前被拒并返回 `400 INVALID_ARGUMENT`（`reason: 'INVALID_INPUT'` 及 `fieldViolations`）；`query` 与 `param` 使用 `z.object(...)`。
- 禁止使用 `z.any()`；仅在确为自由结构的负载上使用 `z.unknown()` 并附注释说明。
- `apiValidator()` 会自动在 OpenAPI 文档中声明请求输入与 `400` 校验错误响应，已取代旧版 `parseApiInput()`。
- 上传或需要限制体积的接口使用 `hono/body-limit` 的 `bodyLimit`，超限时返回 `ApiError`（`status: 'INVALID_ARGUMENT'`、`reason: 'BODY_TOO_LARGE'`、`httpStatus: 413`）。

### 使用 `describeRoute()` 与 `operationId` 声明 OpenAPI

应用会从所有 `/api` 路由汇总生成 OpenAPI 3.1 文档，并在 `<APP_BASE_PATH>/api/swagger`（JSON）与 `<APP_BASE_PATH>/api/swagger/docs`（Swagger UI）提供访问。务必从 `@nocobase/app-server/router` 导入 `describeRoute`、`apiValidator` 及响应辅助函数，禁止直接依赖 `hono-openapi`（`pnpm peers:check` 会拒绝依赖 `hono-openapi` 的插件）。

```ts
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:orderId/cancel',
  authentication.required({ scopedKeys: true }),
  authz.guard(actionAccess('orders', 'cancel')),
  describeRoute({
    tags: ['Orders'],
    summary: 'Cancel an order',
    operationId: 'ordersCancelOrder',
    responses: {
      '200': dataResponse(OrderSchema, 'The cancelled order.'),
      ...apiErrorResponses, // 401、403、500；apiValidator 会自动补充 400
      '400': apiErrorResponse(400, 'Order is already cancelled (`ORDER_NOT_OPEN`).'),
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

每条手写路由须遵守以下规则：

- **`operationId` 命名规范**：采用 `<namespace><Verb><Resource>` 小驼峰形式并在全应用内唯一（如 `ordersCancelOrder`、`schedulerListOccurrences`、`usersListUsers`）。它既是 OpenAPI、CLI 和 MCP 工具生成的稳定标识，也是该接口在 `package.json` `nocobase.ejectable.server` 中登记时的唯一键名。
- **中间件顺序**：认证与权限中间件最先执行，其次是 `describeRoute()`，再是 `apiValidator()`，最后是处理函数。
- **响应与 Schema**：使用 `dataResponse()`、`listResponse()`、`emptyResponse()`（`204`）、`apiErrorResponses`（`401`、`403`、`500`）和 `apiErrorResponse()`。多路由复用的 Schema 用 `.meta({ ref: '<PluginName><Thing>' })` 命名，响应 Schema 用 `z.ZodType<ViewType>` 与服务返回类型绑定。
- **公开与隐藏路由**：仅对明确公开访问的路由声明 `security: []`。`describeRoute({ hide: true })`（须附单行注释）仅允许用于框架构建与静态资源、浏览器 OAuth 回调、文档路由、WebSocket 升级等非 HTTP 传输，或未配置时的 `503` 兜底路由；管理与设置接口必须正常文档化。
- **CLI 与 MCP 分组**：使用 `...cliRoute({ command: 'order cancel' })` 保持同标签命令前缀统一，或用 `...cliRoute(false)` 排除出命令行。
- **运行时分发器**：若插件使用通配分发器在请求期转发至子路由，通过 `container.resolve(apiDocsToken).addApiRouter({ owner, prefix, scope, router })` 注册子路由，避免被文档遗漏。

## 安全边界、`scopedKeys` 与 `humanOnly`

挂载范围不等于安全策略：`/api` 不会自动鉴权，前端页面的 `auth` 或 `authz` 也绝不能保护后端接口。每个路由贡献必须在明确的路径或隔离子路由器上自行安装并测试安全中间件，避免在贡献级路由器上写 `router.use('*', ...)` 影响其他插件路由。

### 认证、授权与执行顺序

1. 通过 `@nocobase/app-plugin-authentication`（声明在 `peerDependencies`）的 `authenticationToken` 校验调用方身份。
2. 在 `apiValidator()` 之前安装 `authz.guard(actionAccess(...))`，确保无权限调用者在输入校验、资源存在性判断及任何写入或文件上传前即收到 `403`。
3. 在处理函数或服务内应用数据策略（`ctx.policy(...)` / `ctx.policies(...)`），详见[业务服务、ServiceProvider 与权限声明](services-and-permissions.md)和[认证、权限与数据范围](../../app/server/auth-permissions-and-data-scopes.md)。
4. 对公开 Webhook 或回调接口，必须显式校验签名、时间戳、防重放、请求体大小上限与幂等性，并测试缺失、非法、合法和重复投递。

### 作用域 API Key（`scopedKeys`）与 `humanOnly` 操作

- **显式接入作用域 API Key（`scopedKeys: true`）**：携带细粒度对象或操作范围的 API Key 仅在显式声明 `authentication.required({ scopedKeys: true })` 的端点上被允许。对适合自动化与 Agent 调用的数据和业务端点按需开启，使请求在 Key 范围约束下安全执行。
- **保护 `humanOnly` 接口**：分配角色、重置密码、管理认证方式、修改核心安全设置等高敏操作应在权限资源定义中标记 `humanOnly`（附本地化原因），且**绝不能**启用 `scopedKeys: true`。对严格要求交互式浏览器会话的操作，应额外使用 `requireSignInSession()`。

### 可弹出服务端路由

当应用可以通过 `nocobase plugin eject` 接管并修改插件接口时，遵循以下约定：

- **一端点一文件**：`server/routes/` 下每个文件默认导出 `defineApiRoutes(({ container }) => ...)` 并只注册一个端点，写完整 `/api` 下的路径，所有中间件内联（认证与权限优先，不用 `router.use()`，不用通配符；允许路由器级 `router.onError(apiErrorHandler)`）。
- **`server/routes/index.ts` 仅按挂载顺序列出文件**（固定段置于 `/:id` 之前）。
- **仅使用包名导入**：禁止在可弹出路由文件中使用相对导入，插件内部工具和 Schema 通过公开子路径（如 `@my/plugin/server/route-kit`）导入，导出 `z.ZodObject` 方便应用 `.extend()`，并在 `package.json` 的 `nocobase.ejectable.server` 中以 `operationId` 为键登记文件路径。

详见[可弹出页面与接口](../delivery/ejectable-units.md)、[后台任务与服务端多语言](background-jobs-and-i18n.md)和[测试与验证](../delivery/testing-and-verification.md)。
