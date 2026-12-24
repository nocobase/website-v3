---
title: HTTP 路由与接口
metaDescription: 在 NocoBase 3 中注册服务端 Web 路由、OpenAPI 声明式自定义 API 与 Repository 数据接口，使用 apiValidator()、describeRoute()、executeIdempotentMutation 与 openapi check 和 export。
---

应用可以直接返回 HTML、重定向和文件，也可以提供供页面、脚本和 Agent 调用的 JSON 接口。下面以 Product Catalog 示例演示这些用法；[完整源码与启动方式](#示例源码与运行)见文末。

## 选择路由类型

### Web 路由与 API 路由

| 需求 | 声明方式 | 示例路径 |
| --- | --- | --- |
| HTML 页面、重定向、文件下载或协议回调 | `defineRootRoutes()` | `/catalog` |
| 自定义查询、创建记录、执行业务操作 | `defineApiRoutes()` | `/api/products` |
| 将单个集合的标准 Repository 操作开放为 HTTP 接口 | `defineRepositoryApiRoutes()` | `/api/publicCategories/findMany` |

`defineRootRoutes()` 中的 root 指应用根路径，不一定是域名根路径。Web 路由自行决定内容类型和状态码，不进入 OpenAPI 文档；API 路由使用统一的输入校验、JSON `{ data }` 与 `{ data, meta }` 响应包装、标准 `ApiError` 错误格式及 OpenAPI 声明。路由类型本身不决定是否公开，两种路由都必须按业务需求显式配置认证和授权。

本例的商品目录公开展示已发布商品；分类接口允许匿名读取；商品管理接口和 CSV 下载需要登录并取得相应权限。

### 服务端路由与前端页面路由

这里的 Web 路由由服务端处理 HTTP 请求，直接返回 HTML 或其他响应。React 页面路由在客户端组织页面、布局和导航，见[页面、路由与导航](../client/pages-routes-and-navigation.md)。新增服务端路由不会自动增加侧边栏菜单。

应用内的列表、表单和抽屉通常通过前端页面路由调用 API；独立的 HTML 页面、旧地址跳转、Webhook 和文件下载适合使用服务端 Web 路由。

## 声明与注册路由

### 路由文件与注册入口

在 `server/routes/` 声明路由，再加入 `server/routes/index.ts`。仅创建文件不会暴露路由，且路由声明模块在导入时不得连接数据库或执行工厂函数。

```ts
import type { Application } from '@nocobase/app-server/application';
import type { AppRouteContribution } from '@nocobase/app-server/router';
import catalogWeb from './catalog-web.js';
import products from './products.js';
import categories from './categories.js';

const routes: readonly AppRouteContribution<Application>[] = [
  catalogWeb,
  products,
  categories,
];
export default routes;
```

将这些声明追加到现有数组并保留应用原有路由。默认模板的 `server/runtime.ts` 已接入该入口，通常无需修改运行时。路由工厂在启动时执行，请求处理器在每次请求时执行。

查看源码：[路由注册](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/routes/index.ts)。

### 应用基础路径、URL 规范与 API 前缀

声明中既不写 `/api`，也不写部署基础路径。例如应用挂载在 `/shop` 时：

| 声明 | 代码中的路径 | 实际访问路径 |
| --- | --- | --- |
| `defineRootRoutes()` | `/catalog` | `/shop/catalog` |
| `defineApiRoutes()` | `/products` | `/shop/api/products` |
| Repository 名称 `publicCategories`，操作 `findMany` | 由适配器生成 | `/shop/api/publicCategories/findMany` |

编写 `/api` 路径时遵循以下约定：

- 路径分段使用 `camelCase`，集合资源用复数名词（如 `/orders`、`/apiKeys`，不用 `/api-keys`）。
- 优先使用标准 HTTP 方法（`GET` 列表与详情、`POST` 创建、`PATCH` 部分更新、`PUT` 单例替换、`DELETE` 无请求体删除）；自定义操作用斜杠加动词表示（`POST /orders/:orderId/cancel`，不用冒号 `:cancel`）。`GET` 不得产生状态变更。
- `/swagger`、`/auth` 和 `/healthz` 为保留前缀，分别用于 API 文档、Better Auth 与健康检查。
- 固定分段必须注册在参数分段之前（例如先注册 `/orders/archived`，再注册 `/orders/:orderId`），因为 Hono 按注册顺序匹配。
- 不要硬编码 `/shop` 或 `/main`；服务端生成的 HTML 链接使用 `app.publicBasePath`，前端通过 `useApiClient()` 发起相对路径请求。

## 编写 Web 路由

### 返回 HTML 页面

`defineRootRoutes()` 接收一个返回 Hono 路由器的工厂。`c.html()` 返回 HTML，`hono/html` 模板会自动转义插入的普通字符串，避免拼接外部数据导致注入风险。

以下是 `server/routes/catalog-web.ts` 的核心写法（省略导航和样式）：

```ts
import { Hono } from 'hono';
import { html } from 'hono/html';
import type { Application } from '@nocobase/app-server/application';
import { defineRootRoutes } from '@nocobase/app-server/router';
import { catalogServiceToken } from '../providers/catalog.js';
import { publicProductPolicy } from '../providers/catalog-service.js';

export default defineRootRoutes<Application>((app) => {
  const router = new Hono();
  const service = app.container.resolve(catalogServiceToken);

  router.get('/catalog', async (c) => {
    const { data } = await service.list(publicProductPolicy, {
      q: '', page: 1, pageSize: 50,
    });
    return c.html(html`<ul>${data.map((product) =>
      html`<li>${product.name}</li>`,
    )}</ul>`);
  });
  return router;
});
```

`publicProductPolicy` 仅允许读取 `published: true` 的商品及指定字段，并禁止写入。访问 `<应用入口>/catalog`，初始数据中仅显示 **Canvas Backpack** 和 **Desk Lamp**，未发布的 **Travel Mug** 保持隐藏。

![服务端返回的商品目录，仅显示两件已发布商品，并提供应用、API 文档和 CSV 下载入口](https://static-docs.nocobase.com/v3/core/developing-apps/apis-and-services/catalog-web.png)

查看源码：[Web 路由](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/routes/catalog-web.ts)、[公开读取策略与查询服务](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/providers/catalog-service.ts)。

### 重定向到其他地址

在同一 Web 路由中使用 `c.redirect()`：

```ts
router.get('/old-catalog', (c) => c.redirect('/catalog', 302));
```

访问 `/shop/old-catalog` 会返回 `302` 及 `Location: /shop/catalog`。运行时会自动为 `/` 开头的应用内重定向补齐应用基础路径，外部绝对 URL 保持不变。不要将未经检查的用户输入直接作为跳转目标。可用 `curl -i "$APP_URL/old-catalog"` 检查响应头。

### 返回文件与提供下载

下载路由同样可以通过 `defineRootRoutes()` 实现，并在前面挂载认证和授权中间件：

```ts
router.get('/catalog/export.csv', async (c) => {
  const policy = await productPolicy(c, 'view');
  const records = await service.repository(policy).findMany({
    limit: 500,
    sort: (s) => s.field('name').asc(),
  });
  // 完整示例将允许的字段转换为 CSV，并处理引号、换行和公式前缀。
  const csv = toCsv(records);
  c.header('Content-Type', 'text/csv; charset=utf-8');
  c.header('Content-Disposition', 'attachment; filename="products.csv"');
  c.header('Cache-Control', 'private, no-store');
  return c.body(csv);
});
```

`toCsv` 是[示例的 CSV 转换函数](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/routes/catalog-web.ts)。未登录下载返回 `401`，无查看权限返回 `403`。大数据量导出应分批读取或流式输出，不能移除上限后全量载入内存。

## 编写自定义 API

自定义 API 位于 `server/routes/` 的 `defineApiRoutes()` 工厂中。在工厂内解析服务、认证与授权依赖，将业务规则保留在 `server/providers/` 中：

```ts
import { Hono } from 'hono';
import type { Application } from '@nocobase/app-server/application';
import { defineApiRoutes } from '@nocobase/app-server/router';
import { catalogServiceToken } from '../providers/catalog.js';
import {
  catalogErrorHandler, type CatalogEnv,
} from './catalog-access.js';

export default defineApiRoutes<Application>((app) => {
  const router = new Hono<CatalogEnv>();
  const service = app.container.resolve(catalogServiceToken);
  router.onError(catalogErrorHandler);
  // 在此处挂载按路径隔离的认证、授权与具体处理器。
  return new Hono().route('/', router);
});
```

查看源码：[商品 API 源码](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/routes/products.ts)。

### 使用 `apiValidator()` 校验输入并返回列表与详情

使用 `@nocobase/app-server/router` 提供的 `apiValidator(target, schema)` 校验所有路径参数、查询参数、请求头与 JSON 请求体，并只从 `c.req.valid(...)` 读取校验后的结果（不要直接调用 `c.req.json()` 或 `c.req.query()`）。`apiValidator()` 在处理器运行前将非法输入拦截为 `400 INVALID_ARGUMENT`（`reason: 'INVALID_INPUT'` 并附带 `fieldViolations`），同时把输入结构注册到 OpenAPI 文档中。

| 输入目标 | 推荐 Zod 结构 | 未声明字段行为 |
| --- | --- | --- |
| `json` | `z.strictObject(...)` | 返回 `400` 并指出多余字段 |
| `query` | `z.object(...)`（严格校验可用 `z.strictObject(...)`） | `z.object()` 自动忽略代理或客户端附加参数 |
| `param` | `z.object(...)` | 按路径声明分段校验 |

```ts
const Query = z.object({
  q: z.string().max(100).default(''),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

router.get('/products',
  describeRoute({
    tags: ['Products'],
    summary: 'List products',
    operationId: 'listProducts',
    responses: { 200: listResponse(Product), ...apiErrorResponses },
  }),
  apiValidator('query', Query),
  async (c) => c.json(await service.list(
    await productPolicy(c, 'view'), c.req.valid('query'),
  )),
);
```

列表与总数 `meta.total` 必须使用同一授权策略与筛选条件，避免总数泄露范围外记录。列表和统计接口应保持固定的数据库查询次数（禁止按行循环查询或无上限 `Promise.all`），并限制 `pageSize` 上限（默认 20，标准上限 100）。

Hono 使用 `:id` 声明路径参数，OpenAPI 中展示为 `{id}`：

```ts
router.get('/products/:id',
  describeRoute({
    tags: ['Products'],
    summary: 'Get a product',
    operationId: 'getProduct',
    responses: { 200: dataResponse(Product), ...apiErrorResponses },
  }),
  apiValidator('param', z.object({ id: z.uuid() })),
  async (c) => c.json({ data: await service.get(
    await productPolicy(c, 'view'), c.req.valid('param').id,
  ) }),
);
```

单条响应始终包装为 `{ data }`，列表包装为 `{ data, meta }`（不直接返回裸数组）。ID 统一用字符串（`z.string()` 或 `z.uuid()`），时间用 RFC 3339 字符串（`z.iso.datetime()`），布尔值用 `true` / `false`。记录不存在与不在读取范围内统一返回 `404`。

### 创建记录并用 `executeIdempotentMutation()` 保护写操作

JSON 请求体使用 `z.strictObject(...)`，确保拼写错误或由服务端控制的字段（如 `published`）返回 `400`：

```ts
const Values = z.strictObject({
  name: z.string().trim().min(1).max(100),
  priceCents: z.number().int().min(0).max(100000000),
});
```

标准 Repository 写接口默认要求 `Idempotency-Key`（`<13 位 Unix 毫秒>.<UUID v4>`）。对于需要防止网络重试导致重复执行的自定义 `POST`、`PATCH` 或 `DELETE` 路由，使用 `@nocobase/app-server/router` 的 `executeIdempotentMutation()` 包裹业务事务：

```ts
import { executeIdempotentMutation } from '@nocobase/app-server/router';

const { data, replayed } = await executeIdempotentMutation({
  connection: database.connection('main'),
  key: idempotencyKey,
  principal: `user:${c.get('auth')!.user.id}`,
  operation: `products:publish:${id}`,
  input: {},
  authorize: async () => {
    await productPolicy(c, 'publish');
  },
  authorizeReplay: async (product) => {
    await service.get(await productPolicy(c, 'view'), product.id);
  },
  execute: async (transaction) => {
    const policy = await productPolicy(c, 'publish');
    return service.publish(policy, id, transaction);
  },
});

if (replayed) {
  c.header('Idempotency-Replayed', 'true');
}
return c.json({ data });
```

在 Swagger UI 或 `curl` 手动调试时，可以生成一个新的操作键：

```bash
node -e 'console.log(`${Date.now()}.${require("node:crypto").randomUUID()}`)'
```

首次执行在单事务内提交业务变更与幂等回执；相同操作键与相同输入重试时会直接返回原结果并附带 `Idempotency-Replayed: true`，不重复触发业务副作用；相同键但不同输入返回 `409 OPERATION_CONFLICT`。有意发起新操作时使用新键（例如使用新键再次发布已发布商品返回 `409 PRODUCT_ALREADY_PUBLISHED`）。普通自定义路由不会仅因携带请求头就自动获得幂等保护，完整回执契约见[事务与并发控制](../database/transactions-and-concurrency.md)。

查看源码：[Provider 与 token](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/providers/catalog.ts)、[商品服务](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/providers/catalog-service.ts)、[发布路由](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/routes/products.ts)。另见[服务容器](../../framework/service-container.md)和[请求校验与错误处理](validation-and-errors.md)。

## 使用 Repository 数据接口

### 配置集合与开放操作

`defineRepositoryApiRoutes()` 适合为单个集合开放标准数据操作，不负责建表或生成页面。通过迁移创建 `catalogCategories` 后声明如下：

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export default defineRepositoryApiRoutes({
  repositories: [{
    name: 'publicCategories',
    collection: 'catalogCategories',
    actions: { findMany: { maxLimit: 50 }, findOne: {}, count: {} },
    policy: {
      read: { scope: true, fields: ['id', 'title'] },
      create: false, update: false, delete: false,
    },
  }],
});
```

`name` 是 camelCase 格式的 HTTP 资源名，`collection` 是数据库集合名。仅 `actions` 中列出的操作会注册，所有操作（包括查询）均使用 `POST`（例如 `POST /api/publicCategories/findMany`），以便在请求体中传递过滤条件树。

`actions` 控制开放哪些操作，`policy` 控制允许的记录范围、字段与写入能力，两者都需要配置。若需要按用户或业务角色动态授权，可在认证后结合 `authz.database.authorizeRepository()` 绑定业务操作，详见[认证、权限与行级数据范围](auth-permissions-and-data-scopes.md)与[HTTP 与仓储路由](../../framework/http-and-repository-routes.md)。

查看源码：[分类接口](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/routes/categories.ts)、[数据迁移](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/database/main/migrations/202610310001_create_catalog.ts)。

### 使用 API Client 与 HTTP 调用

在 React 组件中通过 `useApiClient()` 取得客户端后传入业务函数：

```ts
import type { ApiClient } from '@nocobase/app-client';

type Category = { id: string; title: string };
export async function loadCategories(api: ApiClient) {
  return api.repository<Category>('publicCategories').findMany({ limit: 20 });
}
```

远程 Repository 会自动解开 `{ data }` 返回数组；直接发 HTTP 请求则保留外层包装：

```bash
curl "$APP_URL/api/publicCategories/findMany" \
  -H 'Content-Type: application/json' \
  -d '{"limit":20}'
```

```json
{ "data": [
  { "id": "office", "title": "Office" },
  { "id": "travel", "title": "Travel" }
] }
```

未显式排序时不要依赖数组顺序。`count()` 返回数字，`findOne()` 返回单条记录或 `undefined`。客户端源码见 [loadCategories](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/client/catalog-api.ts)，前端请求与表单见[数据请求与表单](../client/data-requests-and-forms.md)。

## 保护路由、处理错误与避免路径冲突

### 接入认证与业务授权

挂在 `/api` 下不代表已认证。每个路由模块必须显式保护自己拥有的路径或独立子路由器，不能依赖其他模块的注册顺序，也不要在顶层共享路由器上挂全局 `router.use('*', ...)`。

```ts
const auth = app.container.resolve(authenticationToken);
const authz = app.container.resolve(authorizationToken);
for (const path of ['/products', '/products/*']) {
  router.use(path, auth.required({ scopedKeys: false }), authz.middleware());
}
```

认证和权限校验必须放在 `describeRoute()` 与 `apiValidator()` 之前，确保无权调用者先收到 `403`，不会探测输入结构或触发写入。关于 `scopedKeys`、`humanOnly` 以及内置 Agent 的 `runToken` 规则，详见[认证、权限与行级数据范围](auth-permissions-and-data-scopes.md)。

查看源码：[操作权限声明](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/catalog-resource.ts)、[请求授权](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/server/routes/catalog-access.ts)、[初始角色](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/database/main/seeds/202610310001_catalog_roles.ts)。

### 处理非法输入、业务错误与请求限流

使用 `@nocobase/app-server/router` 的 `ApiError` 与 `apiErrorHandler()` 统一返回错误响应，不要在各个处理器手写错误 JSON：

```ts
new ApiError({
  status: 'NOT_FOUND',
  reason: 'PRODUCT_NOT_FOUND',
  domain: 'catalog',
  message: 'Product not found.',
});
```

| 场景 | 响应 |
| --- | --- |
| 未登录请求商品 API 或下载 | `401`（`UNAUTHENTICATED`） |
| 已登录但没有操作权限 | `403`（`PERMISSION_DENIED`） |
| 非法输入 | `400`（`INVALID_ARGUMENT`，附带 `fieldViolations`） |
| 商品不存在或不在允许范围内 | `404 PRODUCT_NOT_FOUND` |
| 使用新操作键再次发布已发布商品 | `409 PRODUCT_ALREADY_PUBLISHED` |

调用方应根据状态码和 `reason` 分支处理，而不是解析 `message` 文本。全局层可在 `config.yml` 的 `api` 分区中按需启用 `bodyLimit`、`timeout` 和 `rateLimit`，单个上传路由也可用 Hono 的 `bodyLimit` 对超限请求返回 `413`（`BODY_TOO_LARGE`）。

### 避免路径冲突并安全覆盖插件路由

同一 HTTP 方法和路径只能有一个处理器。重复 API 路由（包括仅参数名不同的路径，如 `/orders/:id` 与 `/orders/:orderId`）会在应用启动时直接报错。Web 路由需避开 `/api`、静态资源与前端页面路径。

如需替换框架或插件自带接口，不要在 `server/routes/` 中重复注册同路径路由，而应使用插件接管（eject）或在 `server/overrides/_app/` 中编写覆盖实现，详见[插件能力接管（eject）](../capabilities/plugin-eject.md)。

## OpenAPI 文档、`describeRoute()` 与 CLI 校验

### `describeRoute()` 与 `operationId` 约定

每个手写 `/api` 路由都必须使用从 `@nocobase/app-server/router` 导入的 `describeRoute()` 声明自身（切勿直接从 `hono-openapi` 导入），并放在认证与授权中间件之后、`apiValidator()` 之前。

- **`operationId`**：全应用唯一，使用 `camelCase`。应用自有路由不带命名空间前缀（如 `listProducts`、`getProduct`、`cancelOrder`）；插件路由带插件命名空间前缀（如 `schedulerListOccurrences`）；挂在分发命名空间下的路由以宿主键开头（如 `salesListOrders`）。
- **`tags` 与 `summary`**：`tags` 使用 PascalCase 资源或插件名（如 `['Products']`），`summary` 使用英文动词短语（如 `'List products'`）。
- **`responses`**：使用 `dataResponse(schema)`、`listResponse(itemSchema, metaSchema?)`、`emptyResponse()`（用于 `204`）、`apiErrorResponse(status, description?)` 和 `...apiErrorResponses`（覆盖带认证和权限检查路由的 `401`、`403`、`500`）。不要手工为输入校验添加 `400`，`apiValidator()` 会自动补充；仅在存在 `FAILED_PRECONDITION` 等非校验类 `400` 时显式声明。
- **`security` 与 `hide`**：公开的 `/api` 路由声明 `security: []`；其余路由默认继承 `cookieAuth` 和 `apiKeyAuth`，若需允许内置 Agent 读取则显式列出 `{ runToken: [] }`。`describeRoute({ hide: true })`（附单行原因注释）仅允许用于前端壳资源、浏览器 OAuth 与 Cookie 握手、文档路由、WebSocket 升级或未配置插件的 503 兜底路由。
- **共享 Schema**：将共享 Schema 放在 `server/routes/schemas.ts`，通过 `.meta({ ref: 'Product' })` 生成命名组件，并用服务视图类型约束响应 Schema（`const Product: z.ZodType<ProductView> = z.object(...)`），防止文档与实际响应漂移。
- **接入应用 CLI**：已声明的 OpenAPI 操作会自动生成 `/api/cli/manifest` 供应用 CLI 使用；将 `cliRoute(...)` 展开到 `describeRoute()` 中即可自定义命令名、参数或使用 `cliRoute(false)` 隐藏命令。见[为应用提供 CLI 客户端](../ai-and-cli/app-cli.md)。

Repository 数据接口会根据集合定义、开放操作和策略自动生成 OpenAPI 描述（额外附加的只读计算字段可通过 `computedFields` 声明）。

### 交互式 Swagger 文档、`openapi check` 与 `openapi export`

登录应用后访问 `<应用入口>/api/swagger/docs#/Products` 可直接调试接口；JSON 文档位于 `<应用入口>/api/swagger`，需携带有效登录会话或 `x-api-key` 请求头，未认证请求返回 `401 API_DOCS_UNAUTHENTICATED`，文档不会对匿名公开。

![交互 API 文档中的 Products 分组，包含列表、创建、详情与发布接口](https://static-docs.nocobase.com/v3/core/developing-apps/apis-and-services/catalog-api.png)

新增或修改路由后，通过命令行校验和导出 OpenAPI 3.1 文档：

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all --json
pnpm nocobase openapi export --output openapi.json
```

- **`pnpm nocobase openapi check`**：在临时 SQLite 数据库上启动应用，校验每个 `/api` 路由是否具备 `describeRoute()`、`$ref` 引用是否完整、CLI 命令分组是否一致，以及内置 Agent 读取声明（`runToken` 或 `'x-agent-read-opt-out'`）是否完备。发现问题会以非零状态退出并给出修复建议；该检查已包含在 `pnpm check` 中。加 `--all` 可一并校验插件与框架路由，加 `--verbose` 可输出应用日志。
- **`pnpm nocobase openapi export`**：无需运行服务端或 API Key，离线导出完整 OpenAPI JSON（输出到标准输出或 `--output <file>`）。若要与运行中实例的 `/api/swagger` 比对，需传入一致的 `APP_SERVER_PORT` 与 `APP_BASE_PATH`，因为默认会话 Cookie 名称依赖这两项。

在自动化测试中调用 `app.start()` 后，也可使用 `@nocobase/app-server/router` 导出的 `findUndeclaredApiRoutes(app)` 和 `findApiDocumentSchemaProblems(document)` 断言两者为空。

## 验证路由与接口

### 检查响应、访问边界与自动化测试

1. 匿名访问 `/catalog` 确认只展示已发布商品；访问 `/old-catalog` 确认跳转保留了应用基础路径。
2. 匿名调用分类 `findMany`，确认返回标题且不含 `internalNote`。
3. 以有管理权限的账号登录，在 Swagger UI 中携带 `Idempotency-Key` 创建商品（`201`）、发布商品（`200`）、同键重放（返回 `Idempotency-Replayed: true`），再用新键重复发布（`409`）。
4. 下载 CSV，核对文件名、内容和权限范围。
5. 换用普通账号验证无角色返回 `403`、只读账号不能创建或发布、受限范围同时作用于列表、总数、详情和下载、非法输入不落库，以及权限撤销后立即生效。

运行示例测试与 OpenAPI 检查：

```bash
pnpm nocobase openapi check
pnpm exec vitest run tests/server/catalog.test.ts tests/database/catalog.test.ts tests/server/authorization-assignment-safety.test.ts
```

完整测试布局与质量门禁见[测试与质量门禁](../engineering/testing-and-checks.md)。

## 示例源码与运行

[Product Catalog 完整源码](https://github.com/nocobase/docs-examples-v3/tree/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog)包含三类路由、商品服务、迁移、英文演示数据、权限配置与测试（详见示例 [README](https://github.com/nocobase/docs-examples-v3/blob/0639e6a2a6cba857bf967757083e9f8d7aa6b9fe/apps/product-catalog/README.md)）。

```bash
git clone https://github.com/nocobase/docs-examples-v3.git
cd docs-examples-v3
git checkout 0639e6a2a6cba857bf967757083e9f8d7aa6b9fe
cd apps/product-catalog
npm pkg set packageManager=pnpm@11.11.0
pnpm install --frozen-lockfile
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
APP_SAMPLE_DATA=true pnpm dev
```

首次启动前在本地 `config.yml` 的 `users.initialAdmin` 中配置初始管理员，然后打开启动日志中应用入口下的 `/catalog` 或 `/api/swagger/docs`。
