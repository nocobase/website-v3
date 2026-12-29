---
title: 测试
metaDescription: "掌握 NocoBase 3 应用测试分层、pnpm check 全量门禁、Vitest 双环境配置、pnpm dev 本地调试与代理模式，以及服务端、多数据库方言、前端集成、CLI 与 Playwright 测试实战。"
---

完成业务开发后，需要同时验证功能逻辑、权限边界、数据库方言兼容性与工程契约。NocoBase 3 将全量静态门禁（`pnpm check`）、CLI 诊断命令、本地热重载调试模式以及基于 `Vitest`、`@nocobase/app-testing` 与 `Playwright` 的分层测试整合在同一套工程体系中。

## 质量门禁与测试分层

按运行环境维度在 `tests/` 下组织测试文件，不把 `*.test.ts` 散放在业务源码目录旁，也不在单个测试文件顶部添加 `@vitest-environment` 覆盖：

```text
tests/
├── database/     # 迁移、种子数据、约束与事务测试（Node）
├── server/       # HTTP 路由、服务、认证、权限与 OpenAPI 测试（Node）
├── client/       # 页面、组件、客户端服务、多语言覆盖率与进程内集成测试（application）
├── cli/          # 应用命令行命令测试（Node）
├── project/      # 根配置、包元数据、插件覆盖与构建产物校验（Node）
├── fixtures/     # 共享测试夹具（不放测试文件）
├── helpers/      # 共享测试辅助函数（不放测试文件）
├── setup/        # Vitest 环境与全局初始化脚本
└── playwright/   # 真实浏览器端到端测试（Playwright）
```

### pnpm check 全量校验与 Vitest 双环境配置

提交或发布前运行 `pnpm check`，它会按固定顺序串行执行全部工程门禁：

```text
pnpm check
  = pnpm check:packages        # 校验并运行 ./packages/** 工作区包的 check 脚本
  && pnpm nocobase openapi check # 校验 describeRoute、Schema 与 cliRoute 契约
  && pnpm lint                 # ESLint 与 scripts/lint-ui.mjs 界面规范检查
  && pnpm format:check         # Prettier 格式检查
  && pnpm typecheck            # 客户端、服务端、测试多 tsconfig 类型检查
  && pnpm test                 # Vitest 全量测试
  && pnpm build                # 完整生产构建与服务端依赖归位校验
```

注意：`pnpm nocobase authorization check` 与 `pnpm nocobase locales check` **不在** `pnpm check` 流水线中，修改权限或语言目录后需要单独执行。

根目录 `vitest.config.ts` 将测试划分为两个 Vitest Project：

| Project | 匹配范围 | 运行环境与并发策略 |
| --- | --- | --- |
| **`node`** | `tests/{server,database,cli,project}/**/*.test.{ts,tsx}` | Node 环境，测试文件**默认并行执行**；`@nocobase/app-testing` 为每个测试应用分配独立的临时目录与测试数据库 |
| **`client`** | `tests/client/**/*.test.{ts,tsx}` | 使用自定义 `./tests/setup/application-environment.ts`（`name: 'application'`、`viteEnvironment: 'ssr'`，继承自 `jsdom`），配合 `setupFiles: ['./tests/setup/client-config.ts']` 与 `server.deps.inline`，既能渲染 React 页面，也能在同一进程内直接挂载真实 Node 服务端应用做前后端联调测试 |

### 常用 CLI 诊断命令与独立截图验证

除自动化测试外，NocoBase 3 提供一组开箱即用的 CLI 诊断与视觉验证工具：

| 命令 | 检查内容与注意事项 |
| --- | --- |
| `pnpm nocobase openapi check [--all \| --verbose \| --json]` | 核查路由的 `describeRoute()`、命名 Schema 与 `{ runToken: [] }` 对应的 `cliRoute({ action })` |
| `pnpm nocobase authorization check [--dir \| --json]` | 静态校验页面权限、资源定义、角色预设与路由守卫是否一致 |
| `pnpm nocobase config check [--strict \| --connect \| --no-connect \| --json]` | 校验配置 Schema、环境变量解析与可选的外部连接连通性 |
| `pnpm nocobase collections doctor [--connection \| --all \| --fix \| --json]` | 诊断数据库物理表与 `database/<conn>/collections/` 元数据缓存偏差并支持自动修复 |
| `pnpm nocobase locales check [--json]` | **仅比对** `client/locales/` 与 `server/locales/` 目录下的 `*.ts` 语言文件名是否成对存在；不会校验具体翻译键是否缺失（翻译键覆盖率由 `tests/client/app-locale-coverage.test.ts` 验证） |
| `pnpm nocobase plugin eject --status \| --check` | 查看已弹出插件单元列表并核对与上游版本是否产生漂移 |
| `pnpm nocobase commands --json` | 输出当前应用发现的全部 CLI 命令清单与来源 |
| `pnpm nocobase screenshot` | 拉起一份一次性的隔离开发应用（自动设置 `NOCOBASE_DEV_ISOLATED=true`）并截取页面截图；支持 `--widths`、`--locales`、`--themes`、`--serve`、`--setup`、`--script`、`--sample-data` 与 `--guest`，用于回归验收界面布局与主题 |

## 本地开发服务器与调试模式

日常开发运行 `pnpm dev`（对应 `pnpm nocobase dev`）即可拉起前后端热重载环境；排查日志输出本身可另见 [日志](server/logging.md)。

### 全栈热重载、局域网 Origin 与远程代理模式

`pnpm dev` 默认同时启动三个协作组件：

1. **Vite 前端开发服务器**（默认 `127.0.0.1:5173`）：提供 HMR 热更新，并将 `/api` 与 `/ws` 代理到后端入口。
2. **Hono 连接代理入口**（默认 `127.0.0.1:13000`）：对浏览器保持稳定的监听端口，并将请求与 WebSocket 转发到后端工作进程，重启期间缓冲新连接避免瞬断。
3. **`tsx watch` 后端工作进程**（内部端口 `14000`）：监听 `server/` 与 `database/` 改动自动重载；默认设置 `APP_SHUTDOWN_TIMEOUT_MS=4000`（低于 `tsx watch` 的 5 秒 `SIGKILL` 阈值），保证重载前优雅释放资源。

全栈模式的常用机制与调试环境变量：

- **单实例锁**：开发服务器会写入 `storage/.dev-server.lock` 防止同一目录误启多份服务；如需并行启动第二个实例，可设置 `NOCOBASE_DEV_ALLOW_MULTIPLE=true`。
- **配置文件热重启**：修改 `.env` 或 `.env.local` 会同时重启 Vite 与服务端；修改 `config.yml`、`package.json` 或锁文件仅重启服务端。数据库表结构变动同步可通过 `NOCOBASE_COLLECTIONS_REFRESH` 控制。
- **本机与局域网 Origin 调试**：开发模式自动把 `localhost` 与 `127.0.0.1` 加入 `BETTER_AUTH_TRUSTED_ORIGINS`。如果需要在局域网其他设备预览，必须同时开放监听地址并显式声明 `APP_PUBLIC_ORIGIN`，否则认证和写请求会触发 `403 INVALID_ORIGIN`：

```bash
APP_VITE_DEV_HOST=0.0.0.0 \
APP_SERVER_HOST=0.0.0.0 \
APP_PUBLIC_ORIGIN=http://192.168.50.145:13000 \
APP_VITE_HMR_HOST=192.168.50.145 \
pnpm dev
```

- **远程代理模式（`PROXY_TARGET_URL`）**：当只需要联调前端页面而直接连接测试环境或远程服务端时，设置 `PROXY_TARGET_URL=https://staging.example.com` 后启动 `pnpm dev`。代理模式会跳过本地服务端与开发锁，将 `/api` 和 `/ws`（含 WebSocket）转发至目标环境，自动重写 `Origin`、`Referer` 及 Cookie 的 `Domain`/`Path`，并从远程 HTML 中拉取 `#nocobase-runtime-config` 注入本地页面。

### 严格启动、轮询监听与安全停止进程

- **严格启动（`NOCOBASE_STRICT_STARTUP=true`）**：关闭 `.env` 监听器、`tsx watch`、连接代理以及配置/依赖监听器，一旦启动过程抛出异常立即以 `process.exit(1)` 退出，适合在脚本或 CI 冒烟测试中快速暴露启动失败。
- **轮询文件监听（`CHOKIDAR_USEPOLLING=true` 或 `1`）**：在容器卷挂载或网络文件系统中 `inotify` 失效时，需**手动显式开启**（不会自动降级），可配合 `CHOKIDAR_INTERVAL`（默认 `300` ms）调整轮询间隔；开启该模式时框架会自动设置 `AGENT_ANNOTATIONS_ENABLED='false'` 降低监视开销。
- **安全停止开发进程**：前台运行时按 `Ctrl+C` 优雅退出；后台运行时先核对目标精确 PID 再发送 `SIGTERM`，**切勿**使用 `pkill -f` 或 `killall` 宽泛匹配，以免误杀同机其他终端或工作树中的开发服务。

## 服务端、数据库与多方言测试

`@nocobase/app-testing/server` 统一再导出了 `@nocobase/db-testing/vitest` 的数据库辅助工具，服务端与数据库测试只需导入这一个包即可。

### 使用 createAppTest 与 createDatabaseTest

- **`createAppTest()`**：用于测试完整应用（路由、认证、授权、服务容器与数据库）。它为每个测试注入独立的 `fetch`、`database`、`expectCollection` 等上下文；支持通过 `scope: 'test' | 'file'` 控制按单条用例还是按文件复用实例：

```ts
// tests/server/orders.test.ts
import { createAppTest } from '@nocobase/app-testing/server';
import { describe, expect } from 'vitest';
import { createServer } from '../../server/app.js';

const test = createAppTest({
  rootDir: process.cwd(),
  createServer,
});

describe('orders API', () => {
  test('rejects anonymous requests with 401', async ({ fetch }) => {
    const res = await fetch('/api/orders');
    expect(res.status).toBe(401);
  });
});
```

- **`createDatabaseTest()`**：用于不启动 HTTP 层的纯数据库或 Repository 测试。支持 `isolation: 'schema'`（默认，每条用例在干净库上重新运行迁移与种子，且遇到 `test.concurrent` 时自动分配独立数据库防止互串）与 `isolation: 'none'`（整文件共享一个 `DatabaseManager`）。底层通过 `createTestDatabase({ template: true })` 缓存已迁移好的 SQLite 模板库，显著缩短重复建库耗时。

### 测试迁移、种子数据与弹出路由

- **迁移可逆性与结构验证**：使用 `describeMigration()` 与 `verifyMigration()` 验证迁移的 `up()` / `down()` 与目标表结构快照（见 [建表与迁移](database/migrations.md)）。
- **种子与测试数据集**：运行服务端或浏览器测试时，可通过 `APP_TEST_DATA=quality` 或 `APP_TEST_DATA=perf` 加载对应规模的夹具数据（见 [种子数据](database/seeds.md)）。
- **弹出路由回归**：对使用 `nocobase plugin eject` 接管的插件 API 路由，使用 `requestOverriddenApiRoutesAnonymously()` 确认匿名访问不会意外绕过鉴权，并使用 `testEjectableRoutes()` 验证覆盖路由与声明清单一致（见 [源码定制](../plugins/delivery/source-customization.md)）。

### 多数据库方言与能力门控

所有使用 `@nocobase/app-testing/server` 或 `@nocobase/db-testing` 的测试默认运行在 SQLite 上，通过设置环境变量 `NOCOBASE_TEST_DB_DIALECT`（例如 `postgres`、`mysql`、`mariadb`）和对应连接串即可把同一套测试切换到真实服务端数据库运行。

当某项用例依赖特定数据库方言能力时，调用 `testDatabaseCapabilities()` 结合 `test.skipIf(...)` 做声明式门控，避免硬编码方言名判断：

```ts
import { testDatabaseCapabilities } from '@nocobase/app-testing/server';

const caps = testDatabaseCapabilities();
test.skipIf(!caps.supportsReturning)('returns inserted columns via RETURNING', async () => {
  // ...
});
```

如果是维护数据库方言本身或开发底层连接适配器，可进一步参考 `@nocobase/db-testkit` 与 [数据库连接与方言](database/connections-and-dialects.md)。

## 前端组件与 CLI 命令测试

### 使用 renderWithApp 进行 Mock 与进程内真实集成测试

`@nocobase/app-testing/client` 提供 `renderWithApp()` 与 `answerApi()`，支持两种模式：

1. **纯前端 Mock 模式**：传入 `fetch: answerApi(...)` 拦截 `/api/*` 请求，快速验证表单校验、按钮权限显隐与 `toasts()` 提示内容。
2. **进程内真实服务端集成模式**：得益于 `application-environment.ts` 环境，可直接把 `createTestApp()` 创建的真实服务端实例通过 `server: testApp` 与登录态 `cookie` 传入 `renderWithApp()`，在不启动浏览器或真实端口的情况下跑通完整 React 页面到真实数据库的全链路：

```tsx
// tests/client/orders-page.test.tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('OrdersPage', () => {
  it('loads orders and displays toast feedback', async () => {
    const view = await renderWithApp({
      initialPath: '/orders',
      fetch: answerApi({
        'GET /api/orders': () => ({ data: [], meta: { total: 0 } }),
      }),
    });

    expect(await screen.findByText(/orders/i)).toBeTruthy();
    expect(view.toasts()).toHaveLength(0);
  });
});
```

### 使用 bindTestAppCommand 测试应用命令

CLI 测试放在 `tests/cli/` 下，导入 `@nocobase/app-testing/cli` 的 `createTestAppConfig()`、`bindTestAppCommand()` 与 `runAppCommand()`。`bindTestAppCommand()` 已自动绑定临时 `configPath`、`storageDir` 与 `consoleLogStream: 'stderr'`，**无需**在测试里手动调用 `loadRuntime()` 或覆盖日志流。完整示例见 [编写应用命令](cli/app-commands.md)。

## Playwright 端到端测试与常见陷阱

真实浏览器端到端测试放在 `tests/playwright/*.test.ts`，由根目录 `playwright.config.ts` 驱动（默认 `workers: 1`、`timeout: 120_000` ms），适合验证跨页面登录跳转、文件上传下载、WebSocket 实时刷新以及视觉回归。

编写和运行测试时容易踩到以下陷阱：

- **`passWithNoTests` 静默通过**：Vitest 配置或命令行使用 `--pass-with-no-tests` 时，如果输错单个测试文件路径导致匹配到 0 个用例，命令仍会以退出码 `0` 结束。定位运行单个测试时务必核对输出中的实际执行用例数。
- **最小化装配守卫**：模板中的 `tests/server/app-server.test.ts` 会以最小化插件集启动应用，核查核心路由不会在未注册 `authorizationToken` 等可选服务时崩溃；自定义路由或提供者若依赖可选插件服务，须先检查 `app.container.has(token)`。
- **构建产物一致性校验**：`tests/project/` 中包含对 `config.example.yml`、插件覆盖与产物结构的契约测试；修改配置项或构建脚本后，应运行 `pnpm check` 或至少重跑 `tests/project/` 与 [构建](build.md) 校验。

## 相关文档

- 校验生产 `dist/` 产物、原生依赖归位与模板升级兼容性：[构建](build.md)
- 编写升降级闭环迁移测试（`describeMigration`）与种子幂等验证：[数据库迁移](database/migrations.md)、[初始数据与示例数据](database/seeds.md)
- 测试自定义接口、四档认证守卫与角色数据范围边界：[路由](server/routes.md)、[授权](server/authorization.md)
- 独立插件的分层测试策略与发布前核对清单：[开发插件 › 测试](../plugins/delivery/testing.md)
