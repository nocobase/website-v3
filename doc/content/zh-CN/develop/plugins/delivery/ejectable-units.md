---
title: 声明可覆盖单元
metaDescription: 通过 package.json 中的 nocobase.ejectable 清单、page-kit 与 route-kit 公开导出、源码打包规则以及 plugins:check 校验，让 NocoBase 3 插件页面与接口支持 nocobase plugin eject 安全覆盖。
---

声明可覆盖单元后，消费应用可以通过 `pnpm nocobase plugin eject` 将插件中的单个页面或 API 接口源码复制到应用的 `client/overrides/` 或 `server/overrides/` 目录下单独修改，无需分叉整个插件。插件其余页面、服务、模式定义与后续升级仍由安装包持续提供。应用侧如何弹出、检查状态与合并上游更新，见[覆盖插件源码](../../app/capabilities/plugin-eject.md)。

## 为什么需要声明可覆盖单元

当应用覆盖某个插件页面或端点时，CLI 会在复制文件的首行写入来源头信息（包含上游包名、版本、文件路径、内容 SHA-256 哈希和单元名），并同步生成覆盖索引。要让该机制在插件升级后依然可靠工作，需要满足三条前提：

- 每个列出的单元文件复制到应用目录后，无需改动路径即可直接编译并运行。
- 共享的状态、Hook、Zod 模式、权限守卫和错误映射留在插件的公开导出中，覆盖副本能够自动获得插件的缺陷修复。
- **公开契约**：清单中的单元键名、接口的 HTTP 方法与路径，以及单元文件所导入的插件公开导出，都是插件的公开兼容性契约，擅自破坏会导致已覆盖该单元的应用构建或运行失败。

`@nocobase/app-plugin-users` 和 `@nocobase/app-plugin-audit` 是该规范的参考实现。

## 在 `package.json` 中声明清单

在插件 `package.json` 的 `nocobase.ejectable` 下声明所有允许应用覆盖的页面与接口：

- **`nocobase.ejectable.client`**：键为已注册的 Client 路由 `name`，值为相对于包根目录的 `client/` 下源码路径（`.ts`、`.tsx`、`.js` 或 `.jsx`，不能是 `.d.ts`）。Client 单元名须为合法 JavaScript 标识符（允许包含连字符）。多个相关路由（如新建与编辑表单）可以指向同一个页面文件。
- **`nocobase.ejectable.server`**：键为接口的 OpenAPI `operationId`，值为相对于包根目录的 `server/` 下源码路径。Server 单元名必须是合法 JavaScript 标识符（不能含连字符），因为应用生成的服务端覆盖索引会以该名称作为导入标识符。
- 同一个包内，`client` 与 `server` 两侧的单元名必须全局唯一，不能重复。

```json
{
  "name": "@nocobase/app-plugin-audit",
  "nocobase": {
    "ejectable": {
      "client": {
        "auditLogs": "client/pages/audit-logs/index.tsx",
        "auditLogsList": "client/pages/audit-logs/logs.tsx",
        "auditLogDetail": "client/pages/audit-logs/detail.tsx",
        "auditLogsSettings": "client/pages/audit-logs/settings.tsx"
      },
      "server": {
        "auditListLogs": "server/routes/logs/list.ts",
        "auditGetLog": "server/routes/logs/get.ts",
        "auditGetSettings": "server/routes/settings/get.ts",
        "auditUpdateSettings": "server/routes/settings/update.ts"
      }
    }
  }
}
```

## 页面与接口源码的编写规范

`validateEjectableManifest()` 通过语法树静态分析清单中的文件，不执行插件代码也不要求预先安装依赖。每个可覆盖单元必须遵守以下四条规范。

### 服务端：一个接口一个文件

`nocobase.ejectable.server` 中的每个文件都必须默认导出一个 `defineApiRoutes(({ container }) => new Hono()...)`，且**只注册一个端点**：

- 写出 `/api` 之后的完整路径（例如 `/users` 或 `/users/:userId`）。
- 所有中间件直接内联写在端点方法调用上（`.get()`、`.post()`、`.patch()`、`.put()`、`.delete()`），登录校验与权限守卫排在最前（仅明确公开的接口如邀请令牌查询除外）。
- 禁止调用 `.use()`，禁止使用通配符路由；路由器级的 `.onError()` 允许使用。
- `server/routes/index.ts` 仅按挂载顺序列出各端点贡献数组，固定路径段（如 `/users/options`、`/users/invitations`）排在同级参数路径（`/users/:userId`）之前。

```ts
// server/routes/users/list.ts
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
  guardUsers,
  handleUsersApiError,
  ListUsersQuery,
  ManagedUserSchema,
  requireSignIn,
  UsersPageMeta,
} from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';

const usersListUsers: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const users = container.resolve(userManagementServiceToken);
    return new Hono()
      .onError(handleUsersApiError)
      .get(
        '/users',
        requireSignIn(container, { scopedKeys: true }),
        guardUsers(container, 'view'),
        describeRoute({
          tags: ['Users'],
          summary: 'List users',
          operationId: 'usersListUsers',
          responses: {
            200: listResponse(ManagedUserSchema, UsersPageMeta),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', ListUsersQuery),
        async (context) => {
          const filters = context.req.valid('query');
          const page = await users.list(filters, context.get('userPolicies')[0]);
          return context.json({
            data: page.items,
            meta: { page: page.page, pageSize: page.pageSize, total: page.total },
          });
        },
      );
  });

export default usersListUsers;
```

### 客户端：页面文件以组合为主

数据加载、提交状态、校验逻辑和可复用区块应沉淀在公开导出的 Hook 与组件中。页面文件本身默认导出一个轻量的组合组件，将各区块装配起来，并在 Hook 中预留扩展入口（例如允许应用追加自定义表格列，或向表单 Hook 传入 `extraFields` 与 `validate`）。

### 按包名导入并复用 `page-kit` 与 `route-kit`

文件复制到应用目录后，指向插件私有模块的相对路径会立刻失效：

- **禁止私有相对导入**：通过完整包名从插件公开子路径导入共享能力，客户端通常导出 `<package>/client` 或 `<package>/client/page-kit`，服务端通常导出 `<package>/server/route-kit` 与 `<package>/server/tokens`。请求与响应模式导出为 Zod 对象，便于应用调用 `.extend()` 扩展字段。
- **仅客户端使用 `#` 别名**：客户端页面可从 `#components/*`、`#hooks/*`、`#lib/*` 导入通用 UI 组件。服务端路由文件严禁使用 `#` 别名（否则报 `server-package-import`），因为应用侧不提供服务端 `#` 别名。
- 如果文件相对导入的恰好是本包 `exports` 声明的公开入口文件，`plugin eject` 在复制时会自动改写为包名；但仍建议直接按包名编写导入，保持源码与副本一致。

### 显式声明翻译命名空间

凡是自身渲染翻译文本的页面组件，都必须显式写出插件包名作为 `useTranslation()` 命名空间：

```tsx
import { useTranslation } from '@nocobase/i18n/client';

export default function UsersPage() {
  const { t } = useTranslation('@nocobase/app-plugin-users');
  // ...
}
```

页面复制到应用的 `client/overrides/` 后，无法再从插件包目录推断默认命名空间；显式传参既保证翻译正常加载，也让应用的本地化校验能识别键归属。仅负责组合子组件或执行重定向、自身不渲染文本的页面不需要调用 `useTranslation()`。

## 源码与 `dist` 的打包规则

声明了 `nocobase.ejectable` 的插件需要在发布包中同时携带 `client/`、`server/` 源码和编译后的 `dist/`，并严格把 `database/` 源码排除在 tarball 之外。详见[插件清单与公开入口](../start/manifest-and-exports.md)和[构建与发布](build-and-publish.md)。

| `package.json` 字段 | 可覆盖插件要求 |
| --- | --- |
| `files` | 包含 `"client"`、`"server"` 和 `"dist"`（按需加上 `"shared"`、`"locales"`、`"skills"`）。排除 `"!dist/client/**/*.js"` 与 `"!dist/client/**/*.js.map"`。**始终排除 `"database"` 与 `"CHANGELOG.md"`** |
| `exports` | 开发态源码入口（`./server`、`./server/route-kit`、`./client`、`./client/page-kit`、`./package.json`） |
| `publishConfig.exports` | 每个 `./client` 与 `./client/*` 条目保留 `./dist/client/...d.ts` 作为 `types`，并将 `import` 指向 `./client/...ts` 源码；每个 `./server` 与 `./server/*` 条目的 `types` 和 `import` 均保持指向编译后的 `./dist/server/...` |
| `imports` 与 `publishConfig.imports` | 将 `#components/*`、`#hooks/*`、`#lib/*` 映射到 `./client/.../*.js`，确保插件客户端源码在工作区与已安装包中解析一致 |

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

为何允许携带 `server/` 源码而严禁携带 `database/` 源码：

- 共享的 `pack:check` 规则仅在插件声明 `nocobase.ejectable` 时允许 `server/` 与 `dist/` 共存，因为服务端运行时不再按文件系统路径自动扫描 `server/` 目录，随包发布的 `server/` 源码只供 `nocobase plugin eject` 复制和 Agent 查阅，不会遮蔽 `dist/server/`。
- 数据库迁移与种子仍然按 `baseDir` 相对路径加载，且编译产物依赖 `nocobase-db-manifests` 生成的 `.manifest.json` 校验清单。将 `database/` 源码排除在 tarball 之外，可确保生产安装始终只从 `dist/database/` 加载编译后的迁移和种子。

## 传输层与分发器豁免边界

业务页面与普通 `/api` 业务端点都应列入 `nocobase.ejectable`。只有框架级传输协议、运行时分发器、静态模块产物或原生认证回调不纳入 `nocobase.ejectable.server`：

- **WebSocket 升级端点**：例如 `@nocobase/app-plugin-deployment` 的守护进程 WebSocket 升级路由（`server/routes/daemons.ts`），普通 HTTP 请求返回 `426`，真实连接升级由应用 WebSocket 注册表处理。
- **运行时 API 分发器**：例如 `@nocobase/app-plugin-multi-portal` 位于 `/api/portals/<key>` 的运行时分发器（`server/portal-api/dispatcher.ts`），负责统一校验门户权限并将请求分发到各门户自己的 `definePortalApiRoutes`。
- **协议回调与模块构建产物路由**：原生认证 OIDC 回调、浏览器 SSO 入口重定向（如 `@nocobase/app-plugin-platform-sso`）以及预构建模块静态资源路由（如 `@nocobase/app-plugin-approvals-pro`）。

在 NocoBase 产品仓库中，这些基础设施贡献在 `scripts/check-plugin-policies.mjs` 中有显式豁免名单；普通业务 API 路由一律不得豁免。

## 使用测试、`plugins:check` 与 `pack:check` 验证

### 清单静态校验与路由隔离测试

在插件测试中调用 `@nocobase/app-testing/cli` 的 `validateEjectableManifest()`：

```ts
// tests/plugin.test.ts
import path from 'node:path';
import { validateEjectableManifest } from '@nocobase/app-testing/cli';
import { describe, expect, it } from 'vitest';

describe('ejectable manifest', () => {
  it('passes static ejectable validation', async () => {
    expect(
      await validateEjectableManifest(path.resolve(import.meta.dirname, '..')),
    ).toEqual([]);
  });
});
```

`validateEjectableManifest()` 返回结构化错误码：

| 错误码 | 含义 |
| --- | --- |
| `manifest-missing` / `manifest-invalid` | 缺少 `nocobase.ejectable`、分组名非法、单元名格式不合法或跨端重复、文件路径不合规 |
| `file-missing` / `file-unreadable` | 清单中列出的文件不存在或存在语法错误 |
| `relative-import` | 文件包含非公开入口的相对路径导入 |
| `server-package-import` | 服务端可覆盖文件导入了 `#` 别名 |
| `server-use` | 服务端可覆盖文件调用了 `.use()`，而非将中间件内联在单一端点上 |

同时为每个服务端端点文件编写独立挂载测试，验证匿名访问结果（受保护接口返回 `401`，有意公开的接口返回预期响应）。见[路由与 HTTP API](../server/routes-and-apis.md)。

### 仓库策略检查与打包检查

发布前在工作区根目录运行：

```bash
pnpm plugins:check
pnpm pack:check
```

- `pnpm plugins:check` 执行 `validateEjectableManifest()`，校验每个已注册 Client 页面名称均出现在 `nocobase.ejectable.client` 中，且每个非豁免的已注册 API 路由在 `nocobase.ejectable.server` 中都有对应的源码条目。
- `pnpm pack:check` 执行真实打包并检查 `files` 规范（仅在声明 `nocobase.ejectable` 时放行 `server/`，始终拒绝 `database/` 源码和 `CHANGELOG.md`）、`exports` 与 `publishConfig.exports` 键集合一致、不存在未解析的 `workspace:` 或 `catalog:` 协议，以及 `publint` 和 `@arethetypeswrong/cli` 校验。

## 下一步

- 了解应用侧如何复制、校验与合并可覆盖单元的上游更新：[覆盖插件源码](../../app/capabilities/plugin-eject.md)。
- 查看完整的测试与发布门禁：[测试与验证](testing-and-verification.md)和[构建与发布](build-and-publish.md)。
