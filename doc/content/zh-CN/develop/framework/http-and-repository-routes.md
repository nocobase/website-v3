---
title: HTTP 路由、中间件、Repository 路由与 API Client
metaDescription: 了解 NocoBase 3 的 HTTP 路由声明、中间件机制、输入校验与 ApiError、Repository 数据接口，以及浏览器与脚本端 API Client 调用方式。
---

HTTP 接口通过 `@nocobase/app-server/router` 以路由贡献的方式接入 NocoBase 3 应用。路由工厂在启动期间解析服务，中间件处理跨接口横切行为，校验器与 `ApiError` 统一输入输出边界，`defineRepositoryApiRoutes()` 将受策略约束的 Collection 操作暴露为数据接口，API Client 则统一浏览器和独立脚本的 HTTP 调用。

## 路由与请求上下文

### API 与根路径

```ts
import { Hono } from 'hono';
import { defineApiRoutes } from '@nocobase/app-server/router';

export default defineApiRoutes(() => {
  const router = new Hono();
  router.get('/example/ping', (context) => context.json({ data: { ok: true } }));
  return router;
});
```

把该声明加入应用 `server/routes/index.ts` 的路由数组，或插件的 `routes`。无额外基础路径时，示例地址为 `/api/example/ping`。这是不读取业务数据的公开探测示例。

`defineApiRoutes()` 挂载到 API 前缀；`defineRootRoutes()` 挂载到应用根路径，适合需要自己协议边界的入口。部署在子路径时还要加应用基础路径，不要在每个插件中硬编码域名和部署前缀。

### 每次请求的上下文

Hono Context 提供 `req.param()`、`req.query()`、请求体和响应方法。路径与查询参数最初是字符串；类型声明不代表外部输入已验证。

应用服务从路由工厂参数 `app` 的容器解析。用户身份由认证集成放入请求上下文，字段名和取得方式以该集成为准；不要凭空假设每个 Hono 请求都有 `user`。

### 授权与接口暴露

路由的身份检查和数据策略需要显式接入。前端隐藏菜单不保护接口。对于 Repository 风格接口，可使用 `defineRepositoryApiRoutes()` 明确列出 Collection、actions 与完整 policy；它不会自动公开全部数据表，也不会创建数据库结构。

API 重复路径和方法会在启动检查中报错。使用 `describeRoute` 等来自 `@nocobase/app-server/router` 的描述工具登记 OpenAPI，避免跨依赖副本混用元数据。插件侧路由编写见[插件路由与 API](../plugins/server/routes-and-apis.md)。

## 中间件

中间件处理多个接口共用的请求行为，例如身份解析、请求约束和响应头。它应围绕明确的路径与顺序注册，业务流程仍留在服务中。

### 声明与接入

```ts
import { defineHttpMiddleware } from '@nocobase/app-server/router';

export const responseHeaders = defineHttpMiddleware({
  name: 'example.response-headers',
  register(router) {
    router.use('/api/*', async (context, next) => {
      await next();
      context.header('X-Content-Type-Options', 'nosniff');
    });
  },
});
```

在应用组装阶段调用 `app.addHttpMiddleware(responseHeaders)`；应在应用启动和路由注册之前完成。插件也可以在允许注册贡献的阶段接入自身中间件。

注册回调收到应用根 Router，因此 `/api/*` 是相对于应用的路径。宿主负责外部基础路径适配。仅作用于一个路由模块的逻辑，可以直接在该模块返回的 Hono Router 上使用 `use()`。

### 执行顺序

中间件先执行 `await next()` 前的代码，后续处理器结束后再执行其后的代码。需要拒绝请求时直接返回响应或抛框架 API 错误，不再调用后续处理器。

身份必须先于依赖身份的授权检查。避免读取请求体后又让下游按另一种方式重复消费，尤其是流式上传；需要共享的解析结果可通过明确的上下文契约传递。

### 限制与异常

通用请求大小、超时和限流可通过 `api` 配置统一设置。进程内限流计数不是多实例全局计数，反向代理后的客户端地址也要按实际部署核对。

中间件不应把未知异常包装成成功响应。日志记录请求标识、耗时和结果，避免记录 Cookie、Authorization 或完整敏感请求体。

测试应覆盖匹配与不匹配路径、拒绝时不继续执行、异常响应和多中间件顺序。见[配置项参考](../reference/configuration.md)。

## 请求校验与响应处理

接口在业务逻辑之前验证外部输入，并用稳定的响应结构报告结果。TypeScript 类型只约束开发代码，无法代替运行时校验。

### 验证输入

```ts
import { Hono } from 'hono';
import { z } from 'zod';
import { apiValidator, defineApiRoutes } from '@nocobase/app-server/router';

const input = z.object({ title: z.string().trim().min(1).max(120) });
export default defineApiRoutes(() => {
  const router = new Hono();
  router.post('/example/normalize', apiValidator('json', input), (context) => {
    const value = context.req.valid('json');
    return context.json({ data: { title: value.title } });
  });
  return router;
});
```

示例只规范化文本，不保存数据。`apiValidator()` 接收 Standard Schema 兼容校验器；使用 `context.req.valid()` 取得已验证值。其他输入位置采用相应的参数、查询或表单校验。

范围、长度、允许字段与业务状态都要明确。格式校验通过后仍需身份、权限以及业务一致性检查；不能把用户输入的 `ownerId` 直接当作当前用户。

### 成功响应与 ApiError

自定义接口可以统一返回 `{ data, meta }`，并为分页等含义建立稳定约定。`ApiClient.request()` 保留整个响应体，不自动解包 `data`。

```ts
import { ApiError } from '@nocobase/app-server/router';

throw new ApiError({
  status: 'NOT_FOUND',
  reason: 'ORDER_NOT_FOUND',
  domain: 'orders',
  message: 'The requested order was not found.',
});
```

框架把 `ApiError` 转为包含 `error` 的标准失败响应。`status` 对应 HTTP 分类，`domain` 和 `reason` 是稳定的机器标识；面向开发者的 `message` 不能作为客户端分支条件。用户提示使用翻译后的文本，字段问题可通过 `fieldViolations` 报告。

### 流式响应与中断

已经开始发送的流不能再改为普通 JSON 错误。流协议需要自身约定结束与错误语义，并清理取消后的资源。超时响应也不自动撤销已经发生的数据库提交或外部请求。

测试覆盖合法输入、空值、边界长度、错误类型、未授权与不存在的记录。完整业务示例见[请求校验与错误处理](../app/server/validation-and-errors.md)。

## Repository 数据接口

`defineRepositoryApiRoutes()` 把指定 Collection 的 Repository 操作声明为 HTTP 接口。客户端通过 `api.repository(name)` 调用，服务端负责解析查询输入、执行策略约束、调用 Repository 并返回统一结果。应用和插件使用同一套声明方式。

公开入口是 `@nocobase/app-server/router`，当前导出名称为 `defineRepositoryApiRoutes`。数据库侧的操作语义见[数据库引擎与查询语法](database-engine.md)。

### 什么时候使用 Repository 路由

| 需求 | 选择 |
| --- | --- |
| 一个 Repository 操作即可完成的列表、详情或字段编辑 | Repository 数据接口，并配置访问策略 |
| 查询或修改涉及已存储的业务状态、多个权限范围、额外副作用 | 自定义路由与业务服务 |
| 仅在服务端内部访问数据 | 直接调用数据库 Repository |

例如，修改个人笔记的标题适合此接口；提交订单需要检查订单状态、库存和后续任务，应编写业务接口。同一资源可以同时使用两种方式，按操作选择。见[路由与接口](../app/server/routes-and-apis.md)。

### 声明并接入接口

下面提供一个允许匿名读取的公开分类目录，只返回 `id` 和 `title`。示例假设已有 `categories` Collection，包含自增数字 `id` 和字符串 `title`；数据结构和迁移方式见[数据库引擎与查询语法](database-engine.md)。

将声明保存为应用的 `server/routes/public-categories.ts`，或插件中的同类路由模块：

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export default defineRepositoryApiRoutes({
  repositories: [
    {
      name: 'publicCategories',
      collection: 'categories',
      actions: {
        findMany: { maxLimit: 50 },
        findOne: {},
        count: {},
      },
      policy: {
        read: { scope: true, fields: ['id', 'title'] },
        create: false,
        update: false,
        delete: false,
      },
    },
  ],
});
```

在应用中，把该模块的默认导出加入 `server/routes/index.ts` 现有的路由数组；在插件中，把它加入 `defineServerPlugin()` 的 `routes` 数组，再将插件注册到目标应用。保留其他已有路由。声明阶段不执行查询，运行时通过宿主容器中的 `databaseManagerToken` 取得数据库。

这个例子有意公开分类目录；涉及用户、订单等业务数据时，应先接入认证和业务授权。该函数不会自动安装认证中间件，也不会创建数据表或公开未声明的 Collection。

| 配置 | 含义 |
| --- | --- |
| `name` | HTTP 暴露名称，也是 `api.repository(name)` 使用的名称 |
| `collection` | 数据库逻辑 Collection 名称；省略时与 `name` 相同 |
| `connection` | 已配置的连接名称；省略时使用默认连接 |
| `actions` | 显式启用的操作，值是配置对象；`{}` 表示使用该操作的默认配置 |
| `policy` | 必填的完整 Repository 策略，或按请求身份生成策略的函数 |

`name` 使用以小写字母开头的 camelCase，例如 `salesOrders`。避免重复名称、插件命名空间冲突及 `auth`、`healthz`、`swagger` 等保留名称。`collection` 是逻辑集合名，不是物理表名。

### 启用操作与数量限制

| 操作 | 用途 |
| --- | --- |
| `findMany`、`findOne` | 列表、单条记录 |
| `count`、`exists` | 数量、是否存在 |
| `createOne`、`updateOne`、`deleteOne` | 单条写入、更新、删除 |
| `aggregate`、`groupBy` | 聚合、分组 |

只注册 `actions` 中出现的操作。上例没有创建、修改和删除路由；`createMany`、`updateMany`、`deleteMany` 和 `upsertOne` 当前不属于这个 HTTP 适配器的操作，即使数据库 Repository 支持它们，也不会自动开放。

`findMany.maxLimit` 同时控制默认数量和最大数量，默认是 `100`。超出上限返回 `400`，不会自动截断。请求 `limit: 0` 返回空数组；不能用它表达无限查询。此限制只适用于 `findMany`，聚合与分组应另行考虑输入和计算范围。

### 客户端与 HTTP 调用协议

React 页面通过 `useApiClient()` 取得已配置的 API Client，再传给普通函数或服务：

```ts
import type { ApiClient } from '@nocobase/app-client';

type Category = { id: number; title: string };

export async function loadCategories(api: ApiClient) {
  return await api.repository<Category>('publicCategories').findMany({
    select: (selection) => selection.fields('id', 'title'),
    limit: 20,
  });
}
```

这里的 `publicCategories` 对应暴露名称，数据库 Collection 仍叫 `categories`。该调用发送以下请求；部署有应用基础路径时，还需包含该路径：

```http
POST /api/publicCategories/findMany
Content-Type: application/json

{
  "select": {
    "kind": "select",
    "version": 1,
    "root": { "kind": "selection", "fields": ["id", "title"], "includes": [] }
  },
  "limit": 20
}
```

所有操作都使用 `POST /api/{name}/{action}`，包括查询。成功响应为 `{ data: result }`：

- `await findMany()` 直接返回记录数组，远程 Repository 已解开 `data` 包装；普通 `api.request()` 返回完整响应体。
- `findOne()` 未找到记录时，HTTP 返回 `{ data: null }`，远程客户端转换为 `undefined`。
- `createOne()`、`updateOne()` 返回变更结果，从 `.record` 取得记录。
- `deleteOne()` 返回 JSON 删除结果，而不是 `204` 空响应。

远程查询也支持查询输入构造器，客户端会先转换成可传输的 JSON；不能直接在 HTTP JSON 中传函数。`findMany()` 可使用异步迭代读取 NDJSON 流，同一个查询对象只消费一次，不能混用 `await` 与迭代。查询输入与构造器见[数据库引擎与查询语法](database-engine.md)。

### 策略、身份与业务授权

`policy` 必须明确声明 `read`、`create`、`update`、`delete` 四项。设为 `false` 拒绝该类操作；设为 `true` 表示允许该类操作的全部能力；规则对象用于限制数据范围、字段和关联。`actions` 控制路由是否存在，`policy` 控制存在的路由可以操作什么。

规则中的 `fields` 是字段白名单；省略不表示全部字段。关联操作也需要显式规则。读取策略同样约束写入后返回的记录。客户端提交的 `filter` 不能扩大服务端 `scope`，请求体也不能提交 `policy` 或 `scope`。

个人笔记可使用按身份生成的策略。下面假设 `notes` 已有 `id`、`title`、`ownerId` 字段，`ownerId` 是用户标识字符串：

```ts
import {
  defineRepositoryApiRoutes,
  type DefineRepositoryApiRoutesOptions,
} from '@nocobase/app-server/router';

type Principal = { userId: string };
type ResolvePrincipal = NonNullable<
  DefineRepositoryApiRoutesOptions<Principal>['principal']
>;

export function createNoteRoutes(resolvePrincipal: ResolvePrincipal) {
  return defineRepositoryApiRoutes<Principal>({
    principal: resolvePrincipal,
    repositories: [
      {
        name: 'myNotes',
        collection: 'notes',
        actions: { findMany: {}, createOne: {}, updateOne: {} },
        policy: ({ userId }) => ({
          read: { scope: { ownerId: userId }, fields: ['id', 'title'] },
          create: {
            scope: { ownerId: userId },
            fields: ['title'],
            defaults: { ownerId: userId },
          },
          update: { scope: { ownerId: userId }, fields: ['title'] },
          delete: false,
        }),
      },
    ],
  });
}
```

接入时，调用 `createNoteRoutes(resolvePrincipal)` 并注册返回的路由声明。`resolvePrincipal` 由应用认证集成提供，从已验证的会话或身份上下文取得 `userId`；不要从请求体或未经验证的请求头读取它。此函数不会自行完成登录验证。

使用动态策略时必须提供 `principal` 解析器；解析结果为 `null` 或 `undefined` 时拒绝请求，返回 `403`。上例只允许读写当前用户的笔记，创建时由服务端填充 `ownerId`，调用方只能提供 `title`。

需要管理员配置的角色、业务操作与数据范围时，再接入权限插件的 `authz.database.authorizeRepository()`。它按暴露名称和操作映射追加请求策略，与此处策略取交集；不会放宽原有字段或范围限制。认证应先执行，并覆盖所有需要保护的操作。插件接入见页末的完整示例。

### 校验、错误与 OpenAPI 文档

适配器要求 JSON 请求体，限制为 1 MiB，并按操作校验允许的输入选项；字段、查询 AST 与变更结构由 Repository 校验。业务所需的文本长度、状态检查、跨记录约束仍要显式实现，复杂操作应使用自定义处理器。

错误使用统一 `{ error: ... }` 结构：非法输入通常为 `400`，策略拒绝为 `403`，记录未找到为 `404`，版本或单条操作基数冲突为 `409`；非 JSON 内容为 `415`，请求体过大为 `413`。具体业务处理应结合 `status` 与 `reason`。

已启用的 Repository 接口会根据 Collection 和操作生成 OpenAPI 描述。可选的 `computedFields` 只描述响应中额外的只读字段，不会计算字段或修改响应。API 描述不能代替每次请求的权限检查。

## API Client

API Client 统一处理应用的 HTTP 地址、凭证和请求格式。应用组件优先取得运行时已经配置的客户端，避免在每个页面重新拼接服务端地址。

### 获取与调用

React 组件或 Hook 中使用 `useApiClient()`；普通服务通过参数注入，或从 `apiClientToken` 解析。示例假设服务端提供 `/orders` 并返回 `{ data: [...] }`：

```ts
import type { ApiClient } from '@nocobase/app-client';

type Order = { id: string; title: string };
export async function loadOrders(api: ApiClient, signal?: AbortSignal) {
  const response = await api.request<{ data: Order[] }>({
    method: 'GET',
    path: '/orders',
    query: { limit: 20 },
    signal,
  });
  return response.data;
}
```

`path` 相对于客户端配置的 API 地址。默认请求方法是 GET，默认 `credentials` 为 `include`；跨域时仍受浏览器 Cookie 与 CORS 策略限制。

### 请求与返回约定

| 需求 | 方式 |
| --- | --- |
| 查询参数 | `query`，使用标量或支持的数组值 |
| JSON 请求体 | `json` |
| FormData 等请求体 | `body`，与 `json` 互斥 |
| 取消 | `signal` |
| 完整响应体 | `request<T>()` |
| 字节流 | `stream()` |
| Repository 协议 | `repository(name)` |

泛型描述预期响应，不做运行时数据校验。服务端错误通过 `ApiClientError` 处理；页面应区分拒绝、无权限、取消和可重试失败，而不是全部显示“网络错误”。

### 远程 Repository、状态与重试

远程 Repository 通过 `api.repository(name)` 提供查询输入构造器，但需要服务端通过 `defineRepositoryApiRoutes()` 显式开放对应资源和 actions。它与直接操作数据库的 Repository 运行在不同位置，授权由服务端执行。不要将数据库服务、凭据或私有连接模块导入客户端。

API Client 不代替页面的请求状态管理。避免较早请求覆盖较新搜索结果；使用取消、请求标识或合适的数据请求状态库。修改类请求只在确定幂等语义后重试，超时不证明服务端未执行。

独立脚本可直接依赖 `@nocobase/api-client` 并用 `createApiClient({ baseURL })` 创建客户端。应用中的类型与入口也由 `@nocobase/app-client` 重新导出。相关契约见 [API 与 HTTP 约定](../reference/api-and-http-conventions.md)。

## 接口与实现

- [路由与中间件声明](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/routes.ts)
- [服务端路由总览](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/README.md)
- [路由生命周期](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/application/index.ts)
- [API 限制](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/api-limits.ts)
- [API 错误契约](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/api-error.ts)
- [校验与 OpenAPI](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/openapi/index.ts)
- [Repository 路由声明与实现](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/src/router/repository-routes.ts)
- [Repository 路由契约测试](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-server/tests/repository-routes.test.ts)
- [API Client 与远程 Repository 客户端](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/libs/api-client/README.md)
- [客户端 Hooks](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/app/app-client/src/hooks.ts)
- [权限插件集成示例](https://github.com/nocobase/nocobase/blob/015404ecd0dbed33cc46831f73907329c577d375/packages/plugins/app-plugin-authorization/skills/nocobase-app-plugin-authorization/references/repository-routes.md)
