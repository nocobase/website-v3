---
title: 测试与质量门禁
metaDescription: 按 database、server、client、cli、project 与 playwright 组织 NocoBase 3 测试，使用 describeMigration、createAppTest 与 renderWithApp，并运行 pnpm check、check:packages、openapi check、authorization check 与 locales check。
---

完成功能开发后，需同时验证正常流程、权限边界、异常恢复以及项目级工程契约。NocoBase 3 将分层自动化测试（`Vitest`、`@nocobase/app-testing` 与 `Playwright`）与内置命令行质量门禁（`pnpm check`、`pnpm check:packages`、`openapi check`、`authorization check` 与 `locales check`）结合在一起。

## 测试目录与质量门禁

### 测试目录结构（`tests/`）

按运行环境维度在 `tests/` 下组织测试文件（切勿将 `*.test.ts` 放在源码目录旁，也不要在单文件顶部加 `@vitest-environment` 覆盖）：

```text
tests/
├── database/     # 迁移、Seed、约束与事务测试（Node）
├── server/       # HTTP 路由、服务、认证、权限与 OpenAPI 测试（Node）
├── client/       # 页面、组件、客户端服务与多语言测试（jsdom）
├── cli/          # 应用命令行命令测试（Node）
├── project/      # 根配置、包元数据、插件覆盖与构建产物校验（Node）
├── fixtures/     # 共享测试数据与夹具应用（不放测试文件）
├── helpers/      # 共享测试辅助函数（不放测试文件）
├── setup/        # Vitest 启动初始化文件
└── playwright/   # 真实浏览器端到端测试（Playwright）
```

`vitest.config.ts` 将 Vitest 划分为两个项目：React 预设在 jsdom 中运行 `tests/client/**/*.test.{ts,tsx}`，Node 预设顺序运行 `tests/{server,database,cli,project}/**/*.test.{ts,tsx}`。`playwright.config.ts` 单独针对运行中的应用执行 `tests/playwright/`。

`tests/project/` 守护应用级工程契约，涵盖 `config.example.yml` 一致性、插件覆盖、Tailwind 源码扫描、内部工作区包规范与构建产物校验。

### 内置质量门禁与脚本

默认模板在 `package.json` 和 `pnpm nocobase` 中内置了完整质量检查命令：

| 命令 | 检查范围 |
| --- | --- |
| `pnpm check` | 完整门禁：`pnpm check:packages && pnpm nocobase openapi check && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build` |
| `pnpm check:packages` | 检查 `packages/**` 下每个内部包是否定义非空 `check` 脚本并执行 `pnpm --filter './packages/**' check` |
| `pnpm nocobase openapi check` | 在临时 SQLite 库启动应用，校验 `describeRoute()` 覆盖、`$ref` Schema、CLI 命令分组及内置 Agent 读取声明（`--all` 包含插件） |
| `pnpm nocobase authorization check` | 静态校验授权资源注册、路由守卫、多语言标签与策略绑定 |
| `pnpm nocobase locales check` | 校验客户端与服务端声明的支持语言列表及翻译资源一致性 |
| `pnpm lint` 与 `pnpm format:check` | 运行 `oxlint --disable-nested-config --type-aware --deny-warnings`、UI 规则检查（`scripts/lint-ui.mjs`）与 Prettier 校验 |
| `pnpm typecheck` | 运行 TypeScript 7 增量项目引用类型检查（根项目、Node 与 Server） |
| `pnpm test`、`pnpm test:watch`、`pnpm test:coverage` | 运行 Vitest 测试、监听模式与覆盖率报告 |
| `pnpm test:e2e` | 针对已启动测试实例运行 Playwright 浏览器测试 |

开发过程中按改动范围精确运行受影响的测试（`pnpm exec vitest run <受影响文件>`）；跨边界改动或合并前执行完整 `pnpm check`、`pnpm nocobase authorization check` 与 `pnpm nocobase locales check`。

## 测试工具与 `@nocobase/app-testing` 套件

`@nocobase/app-testing` 提供三个与运行环境对应的入口（不存在 `/database` 或 `/playwright` 子路径，数据库夹具由 `/server` 重导出）：

| 入口 | 核心工具 | 验证对象 |
| --- | --- | --- |
| `@nocobase/app-testing/server` | `createDatabaseTest()`、`createTestDatabase()`、`describeMigration()` | 隔离数据库上的仓储操作、约束、事务及迁移 `up` 与 `down` 循环 |
| `@nocobase/app-testing/server` | `createAppTest()`、`createTestApp()` | 进程内启动完整服务端应用与隔离数据库，验证真实认证、路由与 Provider |
| `@nocobase/app-testing/client` | `renderWithApp()`、`answerApi()` | 在真实客户端应用上下文、路由与多语言环境中渲染并交互测试 React 组件 |
| `@nocobase/app-testing/cli` | `bindAppCommand()`、`createTestAppConfig()`、`bindTestAppCommand()`、`runAppCommand()` | 验证应用命令参数、JSON 信封、文件写入与真实数据库调用 |

所有数据库、服务端及依赖数据库的 CLI 测试夹具都读取 `NOCOBASE_TEST_DB_DIALECT`（未设置默认 SQLite），测试代码不得直接导入 `@nocobase/db-*` 或编写 `PRAGMA` 等方言专用 SQL：

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm test --project node tests/database/catalog-data.test.ts
```

## 使用 Vitest 与 `@nocobase/app-testing` 编写测试

以下摘录来自商品管理测试示例，完整源码见[示例源码与运行](#示例源码与运行)。

### 数据库测试：`createDatabaseTest` 与 `describeMigration`

不需要启动完整应用时，使用 `createDatabaseTest()` 验证仓储、约束与事务。默认 `isolation: 'schema'` 会在每个用例前重置结构并执行声明的迁移和 Seed。

```ts
import path from 'node:path';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import metadata from '../../package.json' with { type: 'json' };

const test = createDatabaseTest({
  migrations: [{
    packageName: metadata.name,
    directory: path.resolve(import.meta.dirname, '../../database/main/migrations'),
  }],
});

test('rolls back every product write when the transaction fails', async ({
  connection,
}) => {
  await expect(
    connection.transaction(async (transaction) => {
      await transaction.repository('catalogProducts').createOne({
        values: {
          id: 'rollback',
          name: 'Uncommitted',
          priceCents: 100,
          published: false,
        },
      });
      throw new Error('Simulated downstream failure');
    }),
  ).rejects.toThrow('Simulated downstream failure');
  expect(await connection.repository('catalogProducts').count()).toBe(0);
});
```

使用 `describeMigration()` 在真实数据库上测试迁移：它依次应用前置迁移、运行 `up`、回滚 `down` 并重新应用 `up`（`up` 断言执行两次），并通过 `expectCollection()` 断言元数据与物理表一致：

```ts
describeMigration('202610310001_create_catalog', {
  sources: [
    {
      packageName: 'testing-acceptance',
      directory: path.resolve(
        import.meta.dirname,
        '../../database/main/migrations',
      ),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('catalogProducts').toHaveField('published', {
      nullable: false,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('catalogProducts').not.toExist();
    await expectCollection('catalogCategories').not.toExist();
  },
});
```

```bash
pnpm test --project node tests/database/catalog.test.ts tests/database/catalog-data.test.ts
```

源码：[数据操作测试](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/database/catalog-data.test.ts)和[迁移测试](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/database/catalog.test.ts)。数据库测试连接配置见[数据库测试环境说明](https://github.com/nocobase/nocobase/blob/6cc8acf0c9062e99c759ed0a9ca1d038c4145705/packages/app/app-skills/skills/nocobase-app-development/references/testing/database/repository.md)。

### 服务端测试：`createAppTest`、权限与 OpenAPI 断言

`createAppTest()` 在进程内启动完整服务端应用和隔离数据库（默认隔离 `main`，多连接需在 `connections` 中全部列出），向用例注入 `request`、`testApp`、`app` 和 `connection`。默认同文件共享实例，需逐用例隔离时传入 `scope: 'test'`。

```ts
import { createAppTest } from '@nocobase/app-testing/server';
import { DEFAULT_ADMIN_CREDENTIALS, signIn } from '@nocobase/app-plugin-authentication/testing';
import { expect } from 'vitest';
import { createStandaloneServer } from '../../server/standalone.js';

const test = createAppTest({
  createServer: createStandaloneServer,
  server: { basePath: '/shop' },
  config: {
    app: { publicOrigin: 'http://localhost' },
    auth: {
      secret: 'catalog-test-secret-at-least-32-characters',
      trustedOrigins: ['http://localhost'],
      emailAndPassword: { disableSignUp: false },
    },
  },
});

test('creates a draft without duplicating retries', async ({ testApp, connection, request }) => {
  expect((await request('/products')).status).toBe(401);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const values = { name: 'Catalog test lamp', priceCents: 3500 };
  const operation = key();
  const created = await admin.fetch('/products', post(values, operation));
  expect(created.status).toBe(201);
  const { data } = await created.json();
  expect(data).toMatchObject({ ...values, published: false });
  const repeated = await admin.fetch('/products', post(values, operation));
  expect(repeated.headers.get('Idempotency-Replayed')).toBe('true');
  expect(await connection.repository('catalogProducts').count({
    filter: { name: values.name },
  })).toBe(1);
});
```

在同一个已启动应用中，还可使用 `@nocobase/app-server/router` 的 `findUndeclaredApiRoutes` 和 `findApiDocumentSchemaProblems` 断言 OpenAPI 声明完整：

```ts
import {
  apiDocsToken,
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';

test('declares its routes in the API document', async ({ testApp }) => {
  expect(findUndeclaredApiRoutes(testApp.application)).toEqual([]);
  const document = await testApp.application.container
    .resolve(apiDocsToken)
    .getDocument();
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
});
```

务必保留并运行模板自带的 `tests/server/authorization-assignment-safety.test.ts`，防止业务权限意外泄露到全局或 `member` 默认角色，同时用匿名（`401`）、无权（`403`）、受限范围与授权账号覆盖接口。列表与统计接口应在不同数据规模下断言固定的查询次数上限，而非依赖耗时断言。

源码：[完整服务端测试](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/server/catalog.test.ts)。

### 客户端测试：`renderWithApp` 与 `answerApi`

使用 `@nocobase/app-testing/client` 的 `renderWithApp()` 在带真实应用服务、路由和翻译能力的环境中渲染组件（切勿 mock `@nocobase/i18n/client`，以免掩盖拼写错误的翻译键或命名空间），并用 `fetch: answerApi(handler)` 精确控制接口响应：

```tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';

const requests = vi.fn((call: ApiCall) =>
  call.method === 'POST' && call.path === 'products'
    ? respond()
    : new Response(null, { status: 404 }),
);

await renderWithApp(<ProductForm onCreated={onCreated} />, {
  namespace: metadata.name,
  namespaces: { [metadata.name]: locales },
  locale: 'en-US',
  fetch: answerApi(requests),
});
```

覆盖提交中（防重复提交）、成功反馈与清空、失败后保留输入及重试等状态。

```bash
pnpm test --project client tests/client/product-form.test.tsx
```

源码：[完整客户端测试](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/client/product-form.test.tsx)。

![创建商品草稿后的页面。](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-draft.png)

![保存失败时保留输入并提示重试。](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-failure.png)

![请求等待中，按钮禁用。](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-pending.png)

### CLI 测试：`bindTestAppCommand` 与 `runAppCommand`

纯文件或参数命令使用 `bindAppCommand()` 与 `runAppCommand()`；依赖数据库的应用命令使用 `createTestAppConfig()` 与 `bindTestAppCommand()`（务必在 `finally` 中调用 `config.dispose()`，并用 `consoleLogStream: 'stderr'` 避免日志污染 JSON stdout）：

```ts
const Command = bindTestAppCommand(ExportProducts, {
  rootDir, config, id: 'app:products:export', createApp,
  loadRuntime: () => resolveStandaloneAppRuntime(runtime, {
    rootDir,
    configPath: config.path,
    consoleLogStream: 'stderr',
    env: { APP_STORAGE_DIR: path.join(config.directory, 'storage') },
  }),
});

const run = await runAppCommand(Command, ['--output', file, '--json']);
expect(run.exitCode ?? 0).toBe(0);
expect(run.json()).toMatchObject({
  ok: true,
  result: { count: 1, written: true },
});
```

```bash
pnpm test --project node tests/cli/export.test.ts
```

源码：[完整命令测试](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/cli/export.test.ts)、[导出命令实现](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/cli/commands/products/export.ts)与[文件命令完整示例](https://github.com/nocobase/nocobase/blob/6cc8acf0c9062e99c759ed0a9ca1d038c4145705/packages/app/app-skills/skills/nocobase-app-development/references/testing/cli/files.md)。

## UI 测试与验收验证

| 方式 | 适用场景 | 验证产出 |
| --- | --- | --- |
| Playwright | 稳定业务主路径的重复回归测试 | 自动化用例、HTML 报告与失败 Trace |
| Agent 自主验证 | 开发期间针对改动实时检查界面、修复问题并复测 | 访问页面、角色、操作步骤、修复与复测记录 |
| 人工验证 | 真实业务角色体验、术语合理性与验收签字 | 按角色场景表、预期与实际结果、用户反馈 |

### 使用 Playwright 执行浏览器端到端测试

Playwright 针对已启动的独立测试实例执行真实浏览器操作（首次运行先执行 `pnpm exec playwright install chromium`）：

```bash
APP_URL='http://<host>:13320/main' pnpm test:e2e tests/playwright/products.test.ts
pnpm test:e2e --reporter=html --trace=retain-on-failure
```

优先通过角色、标签与可见名称定位元素，并通过 `page.reload()` 确认数据持久化：

```ts
await page.getByLabel('Product name', { exact: true }).fill(name);
await page.getByLabel('Price in cents', { exact: true }).fill('2400');
await page.getByRole('button', { name: 'Create draft', exact: true }).click();
await expect(page.getByText('Draft created.', { exact: true })).toBeVisible();
await page.reload();
const row = page.getByRole('row').filter({ hasText: name });
await expect(row).toContainText('Draft');
await row.getByRole('button', { name: 'Publish', exact: true }).click();
await expect(row).toContainText('Published');
await page.reload();
await expect(row).toContainText('Published');
```

![发布后刷新，商品仍为 Published。](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-published.png)

![只读账号可以查看商品，没有创建和发布操作。](https://static-docs.nocobase.com/v3/core/testing-acceptance/testing-products-viewer.png)

源码：[完整浏览器测试](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/tests/playwright/products.test.ts)。另见 [Playwright 报告](https://playwright.dev/docs/test-reporters)与 [Trace Viewer](https://playwright.dev/docs/trace-viewer-intro)。

### Agent 自主验证与人工验收

- **Agent 自主验证**：遵循应用开发 Skill 的[前端工作流](https://github.com/nocobase/nocobase/blob/139e754fd526313ec36b8a31c5f99ee45a06467f/packages/app/app-skills/skills/nocobase-app-development/references/frontend/ui-workflow.md)，在真实浏览器中使用实际角色会话检查界面改动、刷新持久化、控制台错误、网络请求与服务端日志，并在交付时清晰记录已验证项和阻塞项。
- **人工验收**：使用实际业务角色（不只用管理员）走通核心流程，重点核对表单校验提示、取消与返回处理、连点与慢请求防重、失败后重试恢复、目标分辨率布局及键盘可访问性。

## 保持测试套件快速、隔离且可靠

- **在成本最低的有效层级验证**：加载态、错误态、文案、语言和角色组合优先放在组件测试（`renderWithApp`）中；Playwright 聚焦真实浏览器导航、焦点与跨页持久化。
- **复用迁移模板**：多用例需要同一迁移结构时，给 `createTestDatabase()` 传入 `template: true`，一次迁移并按用例复制，避免每条用例重跑全量迁移。
- **禁止真实时间等待**：通过可配置的短周期、假时钟（`vi.useFakeTimers()`、Playwright `page.clock`）或受控 Promise 门控替代固定 `sleep`。
- **自动化验证开启严格启动**：自动化启动 `pnpm dev` 或 `pnpm start` 时设置 `NOCOBASE_STRICT_STARTUP=true`，确保启动失败立即以非零状态退出，不被热重载监听掩盖。
- **隔离辅助 Vite 缓存**：测试或辅助脚本启动额外 Vite 服务时，必须配置独立临时 `cacheDir` 并在关闭后清理，避免破坏正在运行的开发服务器 `.vite` 缓存。
- **测行为而非测实现细节**：删除或重构功能时同步删除或改写对应测试，不要为已删除功能保留空桩断言。

## 示例源码与运行

[商品管理示例 App](https://github.com/nocobase/docs-examples-v3/tree/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance) 包含上述全部测试维度与初始化脚本（详见 [README](https://github.com/nocobase/docs-examples-v3/blob/3e886903c7965530dd6ca50c7840d6ae991f2799/apps/testing-acceptance/README.md)）：

```bash
git clone https://github.com/nocobase/docs-examples-v3.git
cd docs-examples-v3
git checkout 3e886903c7965530dd6ca50c7840d6ae991f2799
cd apps/testing-acceptance
npm pkg set packageManager=pnpm@11.11.0
pnpm install --frozen-lockfile
pnpm run setup
pnpm dev
```

打开启动日志中的完整地址进入 **Products**，使用保存在 `storage/demo.json` 中的编辑员或只读账号登录验证。
