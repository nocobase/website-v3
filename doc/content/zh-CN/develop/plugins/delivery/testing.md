---
title: 测试
metaDescription: 使用 @nocobase/app-testing 分层编写 NocoBase 3 插件的数据库、服务端、客户端与 CLI 测试，结合多方言切换、可弹出清单校验与目标 App 构建验收完成交付。
---

插件自身单测通过、在 App 中完成注册以及真实用户流程可用属于三个独立层级。验证应沿改动影响面逐层推进：先跑插件自身的单元与集成测试，再验证目标 App 的运行时行为与整包构建；需要对外发布时，再补齐打包清单与消费端安装验证。

## 测试目录与 `@nocobase/app-testing` 入口

在插件的 `devDependencies` 中声明 `@nocobase/app-testing`，按测试目录分别从其 `/server`、`/client` 或 `/cli` 子路径导入夹具（它不提供 `/database` 或 `/playwright` 导出）。测试夹具放在 `tests/fixtures/`，公共辅助函数放在 `tests/helpers/`，保留脚手架生成的 `vitest.config.ts` 环境划分（`createNodeVitestConfig()` 跑 Node 套件，`createReactVitestConfig()` 跑 `tests/client/**/*.test.{ts,tsx}`）。

| 目录 | 环境与测试入口 | 覆盖范围 |
| --- | --- | --- |
| `tests/database/` | Node，`@nocobase/app-testing/server` | `describeMigration()` 迁移正反向与重放、`createDatabaseTest()` 仓储与 Seed 验证 |
| `tests/server/` | Node，`@nocobase/app-testing/server` | `createRouter()`、`testEjectableRoutes()`、`createAppTest()` / `createTestApp()` 验证接口、服务与权限 |
| `tests/client/` | jsdom，`@nocobase/app-testing/client` | `renderWithApp()` 与 `answerApi()` 验证组件、多语言、交互与请求契约 |
| `tests/cli/` | Node，`@nocobase/app-testing/cli` | `bindAppCommand()`、`runAppCommand()`、`bindTestAppCommand()` 与 `validateEjectableManifest()` |
| 目标 App `tests/playwright/` | 真实浏览器，`@playwright/test` | 真实登录、跨页跳转、刷新、焦点与端到端页面流程 |

在 App 根目录运行定向测试（数据库、服务端与 CLI 用例建议按顺序执行，避免状态互相干扰）：

```bash
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/client/page.test.tsx --project client
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/cli/info.test.ts --project node --no-file-parallelism
```

## 直接测试生产实现

测试必须直接驱动插件真实的声明与实现，不要在测试中重写一套简化版路由、服务或模型。

### 数据库与多方言迁移测试

使用 `@nocobase/app-testing/server` 的 `describeMigration()` 与 `createDatabaseTest({ migrations })` 针对真实数据库执行验证，不要在插件测试中写死 SQLite 连接：

```ts
// tests/database/migrations.test.ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

const migrationsDir = path.resolve(import.meta.dirname, '../../database/migrations');

describeMigration('202611040020_announcements_create_table', {
  sources: [
    {
      packageName: '@my-company/app-plugin-announcements',
      directory: migrationsDir,
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('announcements').toHaveField('title', {
      type: 'string',
      nullable: false,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('announcements').not.toExist();
  },
});
```

默认在隔离的 SQLite 库上运行；需要验证 PostgreSQL、MySQL 等目标方言时，直接通过环境变量切换：

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @my-company/app-plugin-announcements test
```

更多迁移与 Seed 测试写法见[数据库迁移](../../app/database/migrations.md)与[初始数据与示例数据](../../app/database/seeds.md)。

### 服务端路由、权限与 OpenAPI 检查

- **轻量路由单测**：直接调用生产贡献的 `apiRoutes.createRouter({ container })` 发送真实 `Request`，验证参数校验、状态码与错误响应。
- **完整应用集成测试**：涉及认证、权限、事务或插件间协作时，在 `tests/fixtures/app/` 维护最小夹具应用，通过真实 `createStandaloneServer` 注册生产插件并传给 `createAppTest({ createServer: createStandaloneServer })`，使用 `@nocobase/app-plugin-authentication/testing` 的 `signIn()` 登录，分别验证**匿名访问（`401`）**、**已登录无权限（`403`）**与**有权限放行**三条路径。
- **OpenAPI 与可弹出路由检查**：在集成测试中断言 `findUndeclaredApiRoutes()` 与 `findApiDocumentSchemaProblems()` 为空；若插件声明了 `nocobase.ejectable`，配合 `validateEjectableManifest()` 与 `testEjectableRoutes()` 验证清单与单端点匿名安全策略（详见[开放源码定制](source-customization.md)）。

### 客户端组件与 `answerApi()`

`renderWithApp()` 会挂载真实的 Client 插件、服务容器、路由与多语言运行时（无需再手工包裹 `MemoryRouter`）。编写请求 Mock 时注意三条实践：

- 在 `answerApi()` 中同时匹配 `call.method` 与相对 `call.path`，对未预期请求返回 404 或失败响应。
- 将 `expect(...)` 断言写在回调外部，避免断言抛错被转成 HTTP 500 吞掉。
- 需要测加载态与防重复提交时，用 `Promise.withResolvers<Response>()` 挂起请求并在 `finally` 的 `act()` 中释放，不要用固定 `sleep`。

```tsx
// tests/client/announcements-page.test.tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import plugin from '../../client/index.js';
import AnnouncementsPage from '../../client/pages/announcements.js';

test('renders empty state in Chinese', async () => {
  const calls: { method: string; path: string }[] = [];

  await renderWithApp(<AnnouncementsPage />, {
    plugins: [plugin()],
    namespace: '@my-company/app-plugin-announcements',
    locale: 'zh-CN',
    fetch: answerApi((call) => {
      calls.push({ method: call.method, path: call.path });
      if (call.method === 'GET' && call.path === 'announcements') {
        return { data: [], meta: { total: 0 } };
      }
      return new Response(null, { status: 404 });
    }),
  });

  expect(await screen.findByText('暂无公告。')).toBeInTheDocument();
  expect(calls).toEqual([{ method: 'GET', path: 'announcements' }]);
});
```

### CLI 命令测试

使用 `@nocobase/app-testing/cli` 的 `bindAppCommand()` / `runAppCommand()` 绑定生产命令类并验证 `--json` 输出与退出码；命令需要打开带数据库的完整 App 时，搭配 `createTestAppConfig()` 与 `bindTestAppCommand()`（并在 `finally` 中释放配置目录与临时库）。详见[CLI 扩展](../extensions/cli.md)。

## 保持测试精炼与交付前核对

- **在最低成本层级证明行为**：文案、交互与空/错/加载态放在组件单测；校验、权限与数据边界放在路由或应用集成测试；跨页跳转、浏览器刷新与真实登录放在目标 App 的 Playwright 测试。
- **不依赖真实等待**：轮询间隔、退避时间与缓存 TTL 通过配置注入短值或假时钟，切勿用延时证明某事“未发生”。
- **删除能力同步清理测试**：移除路由、选项或导出时同步删改对应测试，不为文档措辞或已移除能力保留冗余用例。
- **确认用例真实执行**：不要把空套件的 `--passWithNoTests` 当作测试通过。

提交或交付前，在 App 根目录依次执行插件自检、权限检查与整包构建：

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm nocobase authorization check   # 若插件声明了权限资源与动作
pnpm nocobase openapi check         # 校验路由 OpenAPI 声明
pnpm build
```

| 改动范围 | 交付前补充核对 |
| --- | --- |
| 客户端页面 | 登录后访问、直达 URL、刷新、前进后退、亮暗主题与语言切换 |
| 服务端接口 | 真实部署前缀、匿名/无权/有权响应、错误结构与 `/api/swagger/docs` |
| 迁移与种子 | 空库安装、存量升级、回滚重放以及编译产物 `dist/database/` 与 `.manifest.json` |
| CLI 命令 | 注册后的开发态命令与构建后生产 CLI 的实际执行 |
| 公开导出或对外发布 | 通过 `pnpm pack` 核对导出映射、依赖分类与 tarball 内容，并在独立 App 中安装验证 |

> `pnpm nocobase plugin inspect` 只读取静态注册信息，不能替代测试与运行时验证。下一步见[构建与发布](build-and-publish.md)。

## 相关文档

- 核对 tarball 导出产物并发布到团队私有 npm 源：[构建与发布](build-and-publish.md)
- 插件包目录结构、成对导出与依赖分类规则：[插件结构](../start/plugin-structure.md)
- 校验 `nocobase.ejectable` 清单与弹出页面及路由兼容性：[开放源码定制](source-customization.md)
- 宿主应用侧 Vitest 隔离测试与 Playwright 端到端测试基础：[测试](../../app/testing.md)
