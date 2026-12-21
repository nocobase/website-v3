---
title: 测试与验证
metaDescription: 使用 @nocobase/app-testing 分层组织插件测试，借助 @nocobase/db-testkit 执行多数据库方言集成测试，并通过 plugins:check、peers:check 与 pack:check 校验清单、依赖与发布包。
---

插件自检通过、App 注册成功与真实用户流程可用属于三个不同层级的结果。验证应沿改动影响面逐层推进：先跑插件自身的单元测试与集成测试，再验证目标 App 的运行时行为与构建，涉及发布或产品插件时还须执行清单、peer 依赖与打包校验。

## 使用 Agent

```text
请为当前插件补齐与实际功能对应的行为测试，覆盖正常流程、非法输入与权限边界。
使用生产实现和真实插件声明，区分组件、接口、数据库与 App 层级的验证。
运行插件检查与 App 构建，并清楚说明哪些用户流程已验证、哪些尚未验证。
```

## 测试目录与 Vitest 环境划分

在插件的 `devDependencies` 中声明 `@nocobase/app-testing`，统一通过其 `/server`、`/client` 或 `/cli` 入口导入测试工具（它不包含 `/database` 或 `/playwright` 导出）。夹具放在 `tests/fixtures/`，公共辅助函数放在 `tests/helpers/`，并保持 `vitest.config.ts` 中的 Node 与 jsdom 环境划分（`createNodeVitestConfig()` 运行服务端、数据库与 CLI 测试；`createReactVitestConfig()` 运行 `tests/client/**/*.test.{ts,tsx}`）。

| 目录 | 环境与测试入口 | 覆盖范围 |
| --- | --- | --- |
| `tests/database/` | Node，`@nocobase/app-testing/server` | `describeMigration()` 迁移正反向与重放；`createDatabaseTest()` 仓储与种子验证 |
| `tests/server/` | Node，`@nocobase/app-testing/server` | `createAppTest()` / `createTestApp()` 与 `createRouter()` 验证接口、服务、认证与授权 |
| `tests/client/` | jsdom，`@nocobase/app-testing/client` | `renderWithApp()` 与 `answerApi()` 验证组件、多语言、交互与请求契约 |
| `tests/cli/` | Node，`@nocobase/app-testing/cli` | `bindAppCommand()`、`runAppCommand()` 与 `bindTestAppCommand()` 验证命令输出与错误 |
| 目标 App `tests/playwright/` | 真实浏览器，`@playwright/test` | 真实登录、跨页跳转、刷新、焦点及端到端 API 流程 |

在 App 或工作区根目录运行定向测试（数据库、服务端与 CLI 测试按顺序执行）：

```bash
pnpm --filter <plugin-package> exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter <plugin-package> exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter <plugin-package> exec vitest run tests/client/page.test.tsx --project client
pnpm --filter <plugin-package> exec vitest run tests/cli/info.test.ts --project node --no-file-parallelism
```

## 直接测试生产实现

测试必须直接驱动插件的真实声明和实现，切勿在测试里重写一套路由、服务或模型：

- **服务端路由与 App 夹具**：轻量单测可直接调用 `apiRoutes.createRouter({ container })`（见[路由与 HTTP 接口](../server/routes-and-apis.md)）。涉及认证、权限、事务或完整生命周期时，在 `tests/fixtures/app/` 维护最小化夹具应用，通过真实 `createStandaloneServer` 注册生产插件并传给 `createAppTest({ createServer: createStandaloneServer })`，用真实注册接口创建测试用户并通过 `@nocobase/app-plugin-authentication/testing` 的 `signIn()` 登录。务必分别覆盖匿名（`401`）、已登录但无权限（`403` 且 `AUTHORIZATION_DENIED`）和有权限路径，并断言 `findUndeclaredApiRoutes()` 与 `findApiDocumentSchemaProblems()` 为空。
- **客户端组件与 `answerApi()`**：`renderWithApp()` 会挂载真实 Client 插件、服务、路由与 i18n 运行时（不要额外套 `MemoryRouter`）。在 `answerApi()` 中同时匹配 HTTP 方法与相对路径，对未预期路径返回失败响应，把断言写在回调外部（防止断言异常被转成 HTTP 500 吞掉），并用 `Promise.withResolvers<Response>()`（在 `finally` 的 `act()` 中释放）测试加载态，不要用固定 `sleep`：

```tsx
const calls: { method: string; path: string }[] = [];
await renderWithApp(<Page />, {
  plugins: [plugin()],
  namespace: '@nocobase/app-plugin-announcements',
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
```

- **CLI 命令**：使用 `bindAppCommand()` / `runAppCommand()` 绑定生产命令类；需要启动带数据库的 App 时使用 `bindTestAppCommand()` 与 `createTestAppConfig()`（并在 `finally` 中释放）。详见[命令行扩展](cli-extensions.md)与[页面、路由与菜单](../client/pages-and-menus.md)。

## 使用 `@nocobase/db-testkit` 进行多数据库集成测试

数据库与迁移测试必须跨方言可移植，不要在插件测试中写死 SQLite 连接：

- 使用 `@nocobase/app-testing/server` 导出的 `describeMigration()` 与 `createDatabaseTest({ migrations })`（详见[数据库资源、迁移与种子](../server/database-and-migrations.md)）。二者自动读取 `NOCOBASE_TEST_DB_DIALECT`，验证真实物理表结构与元数据，并在结束后自动清理资源。
- 在 NocoBase 源码工作区中，`@nocobase/db-testkit` 通过各数据库方言包的 `integration-service.ts` 统一拉起 Docker 数据库服务。通过 `pnpm test:db` 即可针对指定数据库运行插件测试：

```bash
pnpm test:db postgres --filter @nocobase/app-plugin-scheduler -- tests/database.test.ts
pnpm test:db mysql --filter @nocobase/app-plugin-scheduler -- tests/database.test.ts
```

- 修改数据库适配器或公共契约时，按方言逐个顺序运行集成套件（切勿运行 `pnpm --filter @nocobase/db test:integration`，传入 `--test-file` 前必须保留独立的 `--`）：

```bash
pnpm --filter @nocobase/db-postgres test:integration
pnpm --filter @nocobase/db-mysql test:integration -- \
  --test-file tests/integration/schema/inspector.test.ts
```

本地交互排查失败时可按需使用 `KEEP_TEST_DB=1` 或 `--pause-on-failure`。商业数据库方言套件（`@nocobase/db-kingbase`、`@nocobase/db-dameng`、`@nocobase/db-oceanbase`）在商业仓库中以同样的包级命令执行，复用 `@nocobase/db-testkit` 中的共享契约。

## 清单、可弹出单元、peer 依赖与打包校验

除功能测试外，NocoBase 提供专项静态与打包检查，提前拦截跨包安装与发布缺陷。

### 清单与可弹出单元检查（`plugins:check`）

在产品仓库根目录运行 `pnpm plugins:check`，可一次性验证：

- `packages/plugins/` 下产品插件的 `nocobase.title` 与 `nocobase.description` 均包含非空的 `en-US` 和 `zh-CN` 文案。
- 每个插件的 `nocobase.edition` 与 `nocobase.pluginPolicy`（`preinstall-and-enable`、`preinstall-only`、`do-not-preinstall`、`deprecated`）与对应模板的 `dependencies`、`devDependencies` 及三端注册数组完全一致。
- `nocobase.ejectable` 中声明的每个页面路由名与服务端端点 `operationId` 均通过 `@nocobase/app-testing/cli` 的 `validateEjectableManifest(packageDirectory)` 校验。

涉及权限声明时，还应在 App 中运行 `pnpm nocobase authorization check`（工作区中可传 `--dir <plugin-directory>`）。详见[插件清单与公开入口](../start/manifest-and-exports.md)与[可弹出页面与接口](ejectable-units.md)。

### Peer 依赖检查（`peers:check`）

工作区内的 `workspace:^` 链接会掩盖重复依赖问题，发布后包管理器若安装出第二份身份敏感运行时包，会导致运行时容器找不到服务或 React Context 失效。运行 `pnpm peers:check`（由 `scripts/check-peer-deps.mjs` 执行）强制检查两条规则：

- **身份敏感包必须声明在 `peerDependencies`，严禁放在 `dependencies`**：包括 `@nocobase/service-provider`、`@nocobase/db`、`@nocobase/app-server`、`@nocobase/audit`、`@nocobase/app-client`、`@nocobase/app-cli`、`@nocobase/i18n`、`@tanstack/react-query`、`@nocobase/queue`、`@nocobase/message-broker`、`@nocobase/jobs`、`@nocobase/lifecycle`、`@nocobase/concurrency`，以及任何兄弟插件 `@nocobase/app-plugin-*`。
- **宿主专属包不得出现在任何依赖字段中**：`hono-openapi` 仅由 `@nocobase/app-server` 持有，插件必须从 `@nocobase/app-server/router` 导入 `describeRoute`、`apiValidator` 与响应辅助函数。

### 打包与导出检查（`pack:check`）

运行 `pnpm pack:check`（由 `scripts/pack-check.mjs` 执行）或使用 `pnpm --filter <plugin> pack` 检查发布压缩包：

- `name`、`version`、非 `private`、`publishConfig` 与非空 `files` 字段均合规。
- 打包后的 `package.json` 中不存在未解析的 `workspace:` 或 `catalog:` 协议。
- 每个公开导出都有对应的 `.js` 与 `.d.ts` 文件，并通过 `publint` 与 `@arethetypeswrong/cli` 检查。
- `CHANGELOG.md` 未被列入 `files`（仅保留在仓库中，不打入发布包）。
- **禁止运行时源码目录遮蔽产物**：`database/` 源码严禁与 `dist/` 一同发布（迁移与种子必须通过 `baseDir` 从 `dist/` 解析）；普通插件禁止将 `server/` 与 `dist/` 同包发布，仅当清单声明了 `nocobase.ejectable` 时才允许附带 `server/` 源码供 `nocobase plugin eject` 使用，但 `database/` 依然严格禁止。

## 保持测试精炼与交付前核对

遵循以下工程习惯保持测试高效可靠：

- 在能证明行为的最低成本层级测试（文案与状态用组件/单测，接口契约用路由/应用测试，跨页流转与真实登录用 Playwright）。
- 尽量按测试套件复用迁移和夹具启动，绝不用固定延时证明某事“未发生”。
- 删除路由、选项或导出时同步删改对应测试，不为已移除能力或文档措辞编写冗余测试。
- 确认目标用例真实执行，不把空套件的 `--passWithNoTests` 通过当成覆盖。

交付前从 App 根目录运行定向检查与整体构建：

```bash
pnpm --filter @nocobase/app-plugin-notice-api check
pnpm build
```

| 改动范围 | 交付前补充核对 |
| --- | --- |
| 客户端页面 | 登录后访问、直达 URL、刷新、前进后退、亮暗主题与语言切换 |
| 服务端接口 | 真实部署前缀、认证授权（`401`/`403`/放行）、错误格式与 `/api/swagger/docs` |
| 迁移与种子 | 空库安装、旧数据升级、回滚重放以及编译产物 `.manifest.json` 校验清单 |
| CLI 命令 | 注册后的 App 命令以及构建后生产 CLI 的实际执行 |
| 公开导出或发布 | 经由公开入口消费、`pack:check` / `peers:check` 以及在独立 App 中安装验证 |

准确汇报实际执行的命令、结果及未验证边界。`pnpm nocobase plugin inspect` 只读取静态注册信息，不能替代行为测试。下一步见[构建与发布](build-and-publish.md)。
