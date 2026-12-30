---
title: 测试
metaDescription: "围绕 NocoBase 3 门户编写分层测试：App 根目录校验与定向 Vitest 运行、基于 createAppTest 的服务端路由、权限与 OpenAPI 契约测试、数据库迁移与初始化 Seed 测试、usePortalApi 客户端测试，以及生命周期、持久化与端到端验收清单。"
---

门户包自身检查通过、在宿主应用中完成注册，以及真实登录与数据流可用属于三个不同层级的验证。本页聚焦门户特有的测试与验收边界，包括 App 根目录校验命令、服务端路由与五层访问控制测试、数据库迁移与初始化 Seed 验证、客户端 `usePortalApi()` 与翻译命名空间测试，以及生命周期和端到端验收清单。通用插件测试夹具与多方言测试基础设施见[插件测试](../../plugins/delivery/testing.md)与[应用测试](../../app/testing.md)。

## 核心检查命令与定向测试

在宿主应用根目录依次运行以下命令，覆盖门户包自身质量、权限声明、OpenAPI 契约与宿主应用整包构建：

```bash
pnpm --filter @nocobase/app-portal-inventory check   # lint、format:check、typecheck、test、build
pnpm nocobase authorization check                    # 校验门户与应用的资源及动作权限声明
pnpm nocobase openapi check --all                    # 校验所有 /api/portals/<key>/* 的 OpenAPI 契约与 Schema
pnpm build                                           # 校验宿主应用与门户的完整生产构建
```

各命令分工明确：

- `pnpm --filter @nocobase/app-portal-<name> check`：执行门户包的静态检查、格式化检查、TypeScript 类型检查、单测与编译（包含 `nocobase-db-manifests` 清单生成）。
- `pnpm nocobase authorization check`：校验门户在 `portalSurface(PORTAL_ID)` 上声明的业务资源、动作依赖、记录范围与页面权限（详见[权限与边界](../permissions-and-isolation.md)）。
- `pnpm nocobase openapi check --all`：校验应用及全部门户接口的 `describeRoute` 声明、路由覆盖率、camelCase `operationId` 前缀唯一性与 Schema 规范（详见[服务端扩展](../extensions/server.md)与[HTTP API 规范](../../reference/http-api.md)）。
- `pnpm build`：验证所有门户的客户端资源、服务端导出与数据库清单均能随宿主应用完整打入 `dist/`。

保留脚手架 `vitest.config.ts` 的 Node 与 jsdom 双项目划分，按目录分别从 `@nocobase/app-testing` 的 `/server`、`/client` 或 `/cli` 子路径导入夹具：

| 目录 | 环境与测试入口 | 门户测试重点 |
| --- | --- | --- |
| `tests/database/` | Node，`@nocobase/app-testing/server` | `database/main/migrations/` 迁移正反向与多方言验证、`seedPortalInstallation` 幂等性 |
| `tests/server/` | Node，`@nocobase/app-testing/server` | `createAppTest()`（`scope: 'test'`）验证安装态、总开关、业务动作、数据策略与 OpenAPI 契约 |
| `tests/client/` | jsdom，`@nocobase/app-testing/client` | `renderWithApp()` 与 `answerApi()` 验证 `usePortalApi()`、门户访问失败识别与 `NamespaceScope` 翻译 |
| `tests/cli/` | Node，`@nocobase/app-testing/cli` | `bindAppCommand()` 与 `runAppCommand()` 验证按需新增的门户 `./cli` 命令 |
| 宿主应用 `tests/playwright/` | 真实浏览器，`@playwright/test` | 真实登录、直达子路由、刷新、基础路径、桌面侧栏与移动抽屉导航 |

在 App 根目录运行定向 Vitest 套件（数据库、服务端与 CLI 用例按顺序执行，避免状态互相干扰）：

```bash
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/client/materials-page.test.tsx --project client
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/cli/sync-stock.test.ts --project node --no-file-parallelism
```

## 门户服务端路由、权限与 OpenAPI 集成测试

### 测试依赖与夹具隔离

在门户包 `package.json` 的 `devDependencies` 中添加以下测试依赖：

- `@nocobase/app-testing`
- `@nocobase/app-plugin-authentication`
- `@nocobase/app-plugin-authorization`

在 `tests/server/routes.test.ts` 中使用 `@nocobase/app-testing/server` 的 `createAppTest()` 启动宿主应用自身的服务端工厂 `createStandaloneServer`，并传入 `scope: 'test'`。生成的门户默认处于未安装状态；设置 `scope: 'test'` 可为每个用例分配独立测试数据库，避免某个用例中的安装状态或授权配置污染后续用例。测试账号登录复用 `@nocobase/app-plugin-authentication/testing` 导出的 `signIn` 与 `DEFAULT_ADMIN_CREDENTIALS`。

### 门户安装与授权辅助函数

门户服务端集成测试有两个特有前置动作：一是按生产生命周期锁流程安装门户（`withLifecycleLock` → `installation` → `setInstallation` → `finishInstallation`），二是为测试用户授予门户总开关 `portalAccess(id)` 以及可选的业务动作权限：

```ts
// tests/server/routes.test.ts
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalAccess,
  portalFromPackage,
} from '@nocobase/app-plugin-multi-portal/shared';
import type { Application } from '@nocobase/app-server/application';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';
import { createAppTest } from '@nocobase/app-testing/server';
import type { AccessCheck } from '@nocobase/authorization/core';
import { databaseManagerToken } from '@nocobase/db';
import { expect } from 'vitest';
import { createStandaloneServer } from '../../../../server/standalone.js';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS } from '../../server/access.js';

const { id, entry } = portalFromPackage(manifest); // entry 为 /portals/<key>，API 位于 /api + entry

const test = createAppTest({
  createServer: createStandaloneServer,
  scope: 'test',
});

/** 生成的门户默认未安装；此函数按生产生命周期锁流程完成安装。 */
async function install(app: Application): Promise<void> {
  const service = app.container.resolve(portalCenterServiceToken);
  const connection = app.container.resolve(databaseManagerToken).connection();
  await service.withLifecycleLock(async () => {
    const { revision } = await service.installation(id);
    const { operationId } = await connection.transaction((tx) =>
      service.setInstallation(id, true, revision, tx),
    );
    return service.finishInstallation(operationId);
  });
}

/** 为指定用户授予门户总开关，以及可选的业务动作权限。 */
async function grantPortal(
  app: Application,
  userId: string,
  extraChecks: readonly AccessCheck[] = [],
): Promise<void> {
  const authorization = app.container.resolve(authorizationToken);
  const checks: AccessCheck[] = [portalAccess(id), ...extraChecks];
  await authorization.permissionSets.create({
    key: 'portal-member',
    grants: checks.map(({ resource, action }) => ({
      resource,
      actions: [{ action }],
    })),
  });
  await authorization.permissionSets.assign({
    id: 'portal-member-assignment',
    permissionSet: 'portal-member',
    subject: { type: 'user', id: userId },
  });
}

// 用例中可按需组合：仅授予总开关，或同时授予业务动作权限
// await grantPortal(app, member.user.id);
// await grantPortal(app, member.user.id, [MATERIALS.view]);
```

> [!NOTE]
> `createAppTest` 中的 `request()` 与 `signIn()` 返回客户端的 `fetch()` 默认以应用的 `/api` 为根路径，因此传入 `${entry}/materials` 会请求 `/api/portals/<key>/materials`，传入 `/swagger` 会读取实时 OpenAPI 文档。

### 必测用例与 OpenAPI 契约断言

每个门户的 `tests/server/routes.test.ts` 都应至少覆盖以下五类 HTTP 访问控制场景以及 OpenAPI 契约断言：

| 序号 | 场景 | 预期状态码与断言 |
| --- | --- | --- |
| 1 | 匿名调用门户接口 | `401`，`error.domain === 'portalCenter'` 且 `error.reason === 'PORTAL_AUTHENTICATION_REQUIRED'` |
| 2 | 已登录但门户尚未安装 | `404`，`error.domain === 'portalCenter'` 且 `error.reason === 'PORTAL_NOT_AVAILABLE'` |
| 3 | 已登录且已安装，但未授予门户总开关 | `403`，`error.domain === 'portalCenter'` 且 `error.reason === 'PORTAL_ACCESS_DENIED'` |
| 4 | 拥有门户总开关，但缺少对应业务动作授权 | `403`（被路由上的 `authz.guard(...)` 拦截） |
| 5 | 同时拥有总开关与业务动作授权 | `200`，且返回记录严格受行级数据范围策略（`withPolicy`）约束 |
| 6 | OpenAPI 声明与 Schema 完整性 | `findUndeclaredApiRoutes(app)` 与 `findApiDocumentSchemaProblems(document)` 均返回空数组 `[]` |

OpenAPI 契约断言示例（通过 `GET /swagger` 获取实时文档）：

```ts
test('declares every portal route and valid OpenAPI schemas', async ({
  app,
  testApp,
}) => {
  expect(findUndeclaredApiRoutes(app)).toEqual([]);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const response = await admin.fetch('/swagger');
  expect(response.status).toBe(200);
  const document = await response.json();
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
});
```

## 数据库、客户端与 CLI 测试

### 数据库迁移与安装初始化 Seed

使用 `@nocobase/app-testing/server` 导出的 `describeMigration` 与 `createDatabaseTest` 针对 `database/main/migrations/`（以及任何额外命名连接目录）编写可移植迁移测试，不要写死 SQLite 连接（目录约定见[数据库扩展](../extensions/database.md)）：

```ts
// tests/database/migrations.test.ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

const migrationsDir = path.resolve(
  import.meta.dirname,
  '../../database/main/migrations',
);

describeMigration('202611100001_inv_materials', {
  sources: [
    {
      packageName: '@nocobase/app-portal-inventory',
      directory: migrationsDir,
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('invMaterials').toHaveField('code', {
      type: 'string',
      nullable: false,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('invMaterials').not.toExist();
  },
});
```

- **多方言验证**：测试默认运行在隔离 SQLite 数据库上；面向 PostgreSQL 等目标方言发布前，通过环境变量切换方言跑通迁移正反向与业务查询：

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @nocobase/app-portal-inventory test
```

- **验证 `seedPortalInstallation` 幂等性**：在数据库测试中重复执行 `database/main/seeds/portal_<id>_installation.ts` 时，断言首次运行插入 `installed: false` 初始行，而当 `portalInstallations` 中已存在该门户记录（例如 `installed: true` 或 `enabled: false`）时重放不会重置现有状态。

### 客户端组件、`usePortalApi()` 与翻译命名空间

使用 `@nocobase/app-testing/client` 的 `renderWithApp()` 与 `answerApi()` 驱动真实的门户客户端插件、路由与多语言运行时（客户端 API 行为见[客户端扩展](../extensions/client.md)，命名空间规则见[多语言扩展](../extensions/i18n.md)）：

- **`usePortalApi()` 路径与缓存键**：断言通过 `usePortalApi()` 发出的请求自动补齐为相对 `/api` 的 `portals/<key>/...`（即 `/api/portals/<key>/...`），且 `api.portalQueryKey(...)` 生成 `['portal', key, userId, ...parts]`。由于 `usePortalApi()` 会读取当前登录用户 ID，在独立组件测试中用 `<AuthenticationProvider>` 包裹并通过 `services` 注入测试会话。
- **`isPortalAccessFailure` 区分分发器拒绝与业务错误**：验证 `401 PORTAL_AUTHENTICATION_REQUIRED`、`403 PORTAL_ACCESS_DENIED`、`404 PORTAL_NOT_AVAILABLE`（`domain: 'portalCenter'`）被识别为门户访问失败并交由 `PortalGate` 整页接管，而业务接口自身的 `403` 或自定义业务错误留在页面内处理。
- **`NamespaceScope` 翻译验证**：在 `PortalLayout` 内渲染完整门户页面时，组件通过 `<NamespaceScope>` 自动读取门户命名空间；脱离 `PortalLayout` 单测子组件时，在 `renderWithApp` 中传入 `namespace: manifest.name` 与目标 `locale`，验证翻译文案正确解析。断言写在 `answerApi()` 回调外部，避免抛错被包装成 HTTP 500。

```tsx
// tests/client/materials-page.test.tsx
import { ApiClientError } from '@nocobase/app-client';
import {
  AuthenticationProvider,
  authenticationClientToken,
} from '@nocobase/app-plugin-authentication/client';
import multiPortal from '@nocobase/app-plugin-multi-portal/client';
import {
  isPortalAccessFailure,
  usePortalApi,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import manifest from '../../package.json' with { type: 'json' };
import plugin from '../../client/index.js';

function MaterialsCard() {
  const { t } = useTranslation();
  const api = usePortalApi(manifest);
  const { data } = useQuery({
    queryKey: api.portalQueryKey('materials'),
    queryFn: ({ signal }) =>
      api.request<{ data: { name: string }[] }>({ path: 'materials', signal }),
  });
  return (
    <section>
      <h2>{t('overview')}</h2>
      <p>{data?.data[0]?.name}</p>
    </section>
  );
}

test('calls /api/portals/<key>, applies portal namespace, and classifies access failures', async () => {
  const calls: { method: string; path: string }[] = [];

  await renderWithApp(
    <AuthenticationProvider>
      <MaterialsCard />
    </AuthenticationProvider>,
    {
      plugins: [multiPortal(), plugin()],
      namespace: manifest.name,
      locale: 'zh-CN',
      services: (app) => {
        app.container.instance(authenticationClientToken, {
          getSession: async () => ({
            data: { user: { id: 'member-1', name: 'Lin' }, session: { id: 's1' } },
          }),
        });
      },
      fetch: answerApi((call) => {
        calls.push({ method: call.method, path: call.path });
        if (call.method === 'GET' && call.path === 'portals/inventory/materials') {
          return { data: [{ name: 'Copper' }] };
        }
        return new Response(null, { status: 404 });
      }),
    },
  );

  expect(await screen.findByText('Copper')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: '概览' })).toBeInTheDocument();
  expect(calls).toContainEqual({
    method: 'GET',
    path: 'portals/inventory/materials',
  });
  expect(
    isPortalAccessFailure(
      new ApiClientError('denied', {
        status: 403,
        domain: 'portalCenter',
        reason: 'PORTAL_ACCESS_DENIED',
        method: 'GET',
        url: '/api/portals/inventory/materials',
      }),
    ),
  ).toBe(true);
});
```

### CLI 命令测试

`@nocobase/create-portal` 生成的 `minimal` 骨架默认不包含 `./cli` 入口。当门户按需新增了 CLI 命令（见[CLI 扩展](../extensions/cli.md)）时，在 `tests/cli/` 中使用 `@nocobase/app-testing/cli` 的 `bindAppCommand()` 与 `runAppCommand()` 绑定生产命令类，验证 `--json` 输出信封、参数校验与退出码；需要启动完整数据库连接时搭配 `bindTestAppCommand()` 与 `createTestAppConfig()`。更多通用夹具用法见[插件测试](../../plugins/delivery/testing.md)与[应用测试](../../app/testing.md)。

## 生命周期、持久化与端到端验收清单

自动化测试之外，凡涉及安装生命周期、数据持久化或页面布局改动，应在交付前按以下三份清单完成真实运行时验收。

### 生命周期与跨门户依赖

在一次性测试应用中演练完整生命周期流转（切勿为了跑清单去卸载用户生产环境或正在使用的门户）：

- 执行「安装 → 正常访问 → 停用或卸载 → 业务接口被拒 → 重新安装」闭环，确认重新安装后既有业务数据与配置完整保留。
- 若存在跨门户 `dependencies`（见[服务端扩展](../extensions/server.md)），验证前置门户未安装时消费方安装被拒，以及消费方处于已安装状态时前置门户无法被卸载。
- 若在 `start(onStop)` 中注册了后台定时器、监听或长连接（见[生命周期与宿主](../lifecycle-and-host.md)），验证卸载与应用关闭时资源被按 LIFO 顺序彻底释放。

### 持久化与数据权限边界

针对测试数据库执行真实迁移与 Seed，绝不使用生产数据作为测试夹具：

- 验证「新建记录 → 浏览器刷新 → 重新读取」数据完整落库且页面展示一致。
- 使用普通业务角色（而非 `root` 管理员）及受限作用域 API 密钥，验证无法读取或写入越权记录与受限字段（详见[权限与边界](../permissions-and-isolation.md)）。
- 目标部署使用 PostgreSQL 等方言时，在对应方言测试库上复核迁移正反向与核心查询。

### 前端路由、布局与样式验证

在真实浏览器中核对门户前端体验（详见[客户端扩展](../extensions/client.md)）：

- **路由与刷新**：直接通过 URL 打开嵌套子路由、执行浏览器刷新，以及在非根路径（`APP_BASE_PATH`）下在门户首页与内页间跳转均无 404 或资源路径错位。
- **响应式布局与导航**：桌面端可折叠侧边栏与移动端抽屉菜单切换正常；无权访问的导航项保持隐藏，且直接输入其 URL 仍受权限拦截。
- **多语言、切换器与顶栏共享区**：多语言标题和描述显示正确，`<PortalSwitcher />` 门户切换稳定，宿主顶栏共享操作按 `headerActions` 配置渲染。
- **Tailwind 样式类扫描**：若新增页面或组件缺失样式类，检查宿主应用的 Tailwind 扫描源配置是否覆盖 `packages/app-portal-*` 目录。

测试与验收全部通过后，继续阅读[构建与发布](build-and-publish.md)。

## 相关文档

- 门户构建打包、核对归档发布与同步门户专属 Skills：[构建与发布](build-and-publish.md)
- 门户测试覆盖的权限边界与六态生命周期语义：[权限与边界](../permissions-and-isolation.md)、[生命周期与宿主](../lifecycle-and-host.md)
- 通用的插件分层测试策略与交付前核对方法：[开发插件 › 测试](../../plugins/delivery/testing.md)
