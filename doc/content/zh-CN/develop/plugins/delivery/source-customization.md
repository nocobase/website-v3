---
title: 开放源码定制
metaDescription: 通过 package.json 中的 nocobase.ejectable 清单、page-kit 与 route-kit 公开导出、源码打包规则，以及 validateEjectableManifest() 与 testEjectableRoutes() 校验，让 NocoBase 3 插件页面与接口支持 nocobase plugin eject 安全覆盖。
---

声明可覆盖单元后，消费应用可以通过 `pnpm nocobase plugin eject` 将插件中的单个页面或 API 接口源码复制到应用的 `client/overrides/` 或 `server/overrides/` 目录下按需修改，无需分叉整个插件。插件的其余页面、服务、数据模型与后续版本升级仍由安装包持续提供。

## 工作原理与兼容性契约

当消费应用执行 `pnpm nocobase plugin eject <plugin> <unit>` 时，CLI 会在复制出的文件首行写入来源头（包含上游包名、版本、源码路径、SHA-256 前 12 位哈希和单元名），并重新生成 `client/overrides/index.ts` 或 `server/overrides/index.ts`：

```bash
pnpm nocobase plugin eject <plugin> --list     # 查看插件声明的可覆盖单元
pnpm nocobase plugin eject <plugin> <unit>     # 弹出单个页面或 API 端点
pnpm nocobase plugin eject --status            # 查看已弹出副本及上游版本变化
pnpm nocobase plugin eject --check             # 校验覆盖注册一致性
```

要让弹出的源码在消费应用中开箱即用，并在插件升级后仍可平滑合并，插件必须守住三条契约：

- **即拷即跑**：清单中的每个文件复制到应用目录后，无需手工调整导入路径即可通过类型检查并运行。
- **共享能力留给公开导出**：数据加载、状态管理、Zod 模式、权限守卫与错误映射留在插件的公开子路径导出中，已弹出的副本就能自动获得插件的缺陷修复。
- **公开兼容性契约**：清单中的单元键名、接口的 HTTP 方法与路径、以及单元文件导入的公开符号都属于公开契约，破坏它们会导致已弹出该单元的应用构建或运行失败。

## 在 `package.json` 中声明 `nocobase.ejectable`

在插件 `package.json` 的 `nocobase.ejectable` 下声明允许覆盖的页面与接口：

- **`nocobase.ejectable.client`**：键为已注册的 Client 路由 `name`，值为相对于插件根目录的 `client/` 源码路径（`.ts`、`.tsx`、`.js` 或 `.jsx`，不可为 `.d.ts`）。单元名须为合法标识符（客户端允许连字符）；多个相关路由（如新建与编辑页）可指向同一源码文件。
- **`nocobase.ejectable.server`**：键为接口的 OpenAPI `operationId`，值为相对于插件根目录的 `server/` 源码路径。单元名必须是合法 JavaScript 标识符（**不可含连字符**），因为应用生成的服务端覆盖索引会以该名称作为导入变量名。
- 同一个插件内，`client` 与 `server` 两侧的单元名不能重复。

```json
{
  "name": "@my-company/app-plugin-announcements",
  "nocobase": {
    "ejectable": {
      "client": {
        "announcementsList": "client/pages/announcements/list.tsx",
        "announcementDetail": "client/pages/announcements/detail.tsx"
      },
      "server": {
        "announcementsList": "server/routes/announcements/list.ts",
        "announcementsCreate": "server/routes/announcements/create.ts"
      }
    }
  }
}
```

## 可覆盖源码编写规范

`validateEjectableManifest()` 通过 AST 静态分析清单文件，不执行插件代码也不要求提前安装依赖。每个声明为可覆盖的文件都须满足以下四条规范。

### 服务端：一个接口一个文件

`nocobase.ejectable.server` 中的每个文件必须默认导出一个 `defineApiRoutes(({ container }) => new Hono()...)`，且**只注册单个端点**：

- 写出 `/api` 之后的完整路径（例如 `/announcements` 或 `/announcements/:id`）。
- 所有中间件直接内联在端点方法上（`.get()`、`.post()`、`.patch()`、`.put()`、`.delete()`），认证与授权守卫排在最前（有意公开的端点除外）。
- **禁止调用 `.use()`**，禁止通配符路由；路由器级的 `.onError()` 允许使用。
- `server/routes/index.ts` 只按挂载顺序列出端点贡献数组，固定路径段（如 `/announcements/options`）排在同级参数路径（`/announcements/:id`）之前。

```ts
// server/routes/announcements/list.ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  AnnouncementSchema,
  guardAnnouncements,
  handleAnnouncementApiError,
  ListAnnouncementsQuery,
  requireSignIn,
} from '@my-company/app-plugin-announcements/server/route-kit';
import { announcementServiceToken } from '@my-company/app-plugin-announcements/server/tokens';

const announcementsList: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const service = container.resolve(announcementServiceToken);
    return new Hono()
      .onError(handleAnnouncementApiError)
      .get(
        '/announcements',
        requireSignIn(container, { scopedKeys: true }),
        guardAnnouncements(container, 'view'),
        describeRoute({
          tags: ['Announcements'],
          summary: 'List announcements',
          operationId: 'announcementsList',
          responses: {
            200: listResponse(AnnouncementSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', ListAnnouncementsQuery),
        async (context) => {
          const query = context.req.valid('query');
          const result = await service.list(query);
          return context.json({
            data: result.items,
            meta: { total: result.total },
          });
        },
      );
  });

export default announcementsList;
```

### 客户端：页面只做轻量组合

数据请求、表单提交状态、校验逻辑与可复用区块沉淀到公开导出的 Hook 和组件中；页面文件本身只负责装配这些模块并默认导出页面组件，并在 Hook 上预留扩展点（例如追加列或传入 `extraFields` / `validate`）。

### 按包名导入并复用 `page-kit` 与 `route-kit`

文件复制到应用目录后，指向插件私有模块的相对路径会立刻失效：

- **禁止私有相对导入**：通过完整包名从插件公开子路径导入共享能力，客户端通常导出 `<package>/client` 或 `<package>/client/page-kit`，服务端导出 `<package>/server/route-kit` 与 `<package>/server/tokens`。将请求与响应模式导出为 Zod 对象，便于应用调用 `.extend()` 扩展字段。
- **仅客户端可使用 `#` 别名**：客户端页面可导入应用通用的 `#components/*`、`#hooks/*`、`#lib/*`。服务端路由文件严禁使用 `#` 别名（校验会报 `server-package-import`），因为应用侧不提供服务端 `#` 别名。
- 若文件相对导入的恰好是本包 `exports` 声明的公开入口，`plugin eject` 在复制时会自动改写为包名；但仍建议直接按包名编写，保持源码与弹出副本一致。

### 显式声明翻译命名空间

凡自行渲染翻译文案的页面组件，必须显式传入插件包名作为 `useTranslation()` 命名空间：

```tsx
import { useTranslation } from '@nocobase/i18n/client';

export default function AnnouncementsListPage() {
  const { t } = useTranslation('@my-company/app-plugin-announcements');
  // ...
}
```

页面复制到应用的 `client/overrides/` 后无法再从目录路径推断默认命名空间；显式传参能确保翻译正常加载且被应用的本地化校验识别。仅组合子组件或执行重定向、自身不渲染文案的页面无需调用 `useTranslation()`。

### 不适合开放覆盖的路由边界

业务页面与常规 `/api` 业务端点都建议纳入 `nocobase.ejectable`。只有底层的 WebSocket 升级路由、运行时动态分发器、原生 OAuth/OIDC 协议回调或静态构建产物端点不应列入 `nocobase.ejectable.server`。

## 源码与 `dist` 的打包规则

声明了 `nocobase.ejectable` 的插件在打包发布时，需同时携带 `client/`、`server/` 源码与编译后的 `dist/`，但**始终将 `database/` 源码排除在外**：

| `package.json` 字段 | 可覆盖插件要求 |
| --- | --- |
| `files` | 包含 `"client"`、`"server"` 与 `"dist"`（按需加上 `"shared"`、`"skills"`），排除 `"!dist/client/**/*.js"` 与 `"!dist/client/**/*.js.map"`；**始终排除 `"database"` 与 `"CHANGELOG.md"`** |
| `exports` | 开发态源码入口（`./server`、`./server/route-kit`、`./client`、`./client/page-kit`、`./package.json`） |
| `publishConfig.exports` | 每个 `./client*` 条目保留 `./dist/client/...d.ts` 作为 `types` 并将 `import` 指向 `./client/...ts` 源码；每个 `./server*` 条目的 `types` 与 `import` 均指向编译后的 `./dist/server/...` |
| `imports` 与 `publishConfig.imports` | 将 `#components/*`、`#hooks/*`、`#lib/*` 映射到 `./client/.../*.js`，保证工作区与已安装包解析一致 |

```json
{
  "files": [
    "client",
    "server",
    "shared",
    "dist",
    "!dist/client/**/*.js",
    "!dist/client/**/*.js.map",
    "README.md",
    "skills"
  ],
  "publishConfig": {
    "access": "public",
    "exports": {
      "./server": {
        "types": "./dist/server/index.d.ts",
        "import": "./dist/server/index.js"
      },
      "./server/route-kit": {
        "types": "./dist/server/route-kit.d.ts",
        "import": "./dist/server/route-kit.js"
      },
      "./client": {
        "types": "./dist/client/index.d.ts",
        "import": "./client/index.ts"
      },
      "./client/page-kit": {
        "types": "./dist/client/page-kit.d.ts",
        "import": "./client/page-kit.ts"
      },
      "./package.json": "./package.json"
    }
  }
}
```

> **为何可携带 `server/` 源码却必须排除 `database/` 源码**：服务端运行期不再按文件路径自动扫描 `server/`，携带的 `server/` 仅用于 `nocobase plugin eject` 复制，不会遮蔽 `dist/server/`；而数据库迁移与 Seed 按 `baseDir` 相对路径加载，必须确保发布包只携带编译后的 `dist/database/` 与 `.manifest.json`。

## 自动化验证

在插件测试中组合使用 `validateEjectableManifest()` 与 `testEjectableRoutes()`，同时守护静态清单规范与单端点匿名安全策略：

```ts
// tests/server/ejectable.test.ts
import path from 'node:path';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { testEjectableRoutes } from '@nocobase/app-testing/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { describe, expect, it } from 'vitest';
import packageMetadata from '../../package.json' with { type: 'json' };
import plugin from '../../server/plugin.js';

describe('ejectable units', () => {
  it('passes static ejectable manifest validation', async () => {
    const problems = await validateEjectableManifest(
      path.resolve(import.meta.dirname, '../..'),
    );
    expect(problems).toEqual([]);
  });

  // 逐个单独挂载可弹出端点，验证匿名请求不会绕过鉴权并命中业务服务
  testEjectableRoutes({
    units: packageMetadata.nocobase.ejectable.server,
    load: (file) => import(/* @vite-ignore */ `../../${file}`),
    mounted: plugin.routes,
    authentication: authenticationToken,
    authorization: authorizationToken,
  });
});
```

`validateEjectableManifest()` 返回的结构化错误码如下：

| 错误码 | 含义 |
| --- | --- |
| `manifest-missing` / `manifest-invalid` | 缺少 `nocobase.ejectable`、分组非法、单元名格式不合规或跨端重复、文件路径越界 |
| `file-missing` / `file-unreadable` | 清单列出的文件不存在或存在语法错误 |
| `relative-import` | 文件包含非公开入口的相对路径导入 |
| `server-package-import` | 服务端可覆盖文件导入了 `#` 别名 |
| `server-use` | 服务端可覆盖文件调用了 `.use()`，而非将中间件内联在单一端点上 |

## 相关文档

- 应用侧弹出路由与覆盖规则：[路由](../../app/server/routes.md)、[页面、路由与菜单](../../app/client/pages-and-menus.md)、[CLI 参考](../../reference/cli.md)
- 插件测试与打包发布：[测试](testing.md)、[构建与发布](build-and-publish.md)
