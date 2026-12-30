---
title: 编写应用命令
metaDescription: "在 cli/commands/ 编写自动发现的 AppCommand 应用命令，在 cli/plugins.ts 注册插件 CLI 贡献，遵循统一 JSON 信封与运行时守卫，并了解构建产物 dist/cli/index.js 的命令分层与测试方式。"
---

NocoBase 3 应用通过 `pnpm nocobase <topic> <command>` 执行本地维护、诊断、数据迁移与导出任务。你可以在 `cli/commands/` 下编写应用自有命令，在 `cli/plugins.ts` 中接入插件提供的 CLI 主题，并在构建后通过 `node dist/cli/index.js` 在生产环境中运行运行时命令。

请始终使用 `pnpm nocobase ...` 而不是全局裸 `nocobase`，确保 pnpm 解析当前应用依赖的 `@nocobase/app-cli`。只有 `pnpm dev`、`pnpm build`、`pnpm start` 与质量门禁脚本（`pnpm test`、`pnpm lint`、`pnpm typecheck`、`pnpm check`）属于根 `package.json` 脚本，其余运维和开发命令均通过 `pnpm nocobase` 调用。

本篇面向持有应用目录和配置的开发者与运维人员。如需为用户提供联网操作已运行应用的独立品牌客户端，见 [应用专属 CLI](app-cli.md)；如需编写并发布插件的 `./cli` 入口，见 [命令行扩展](../../plugins/extensions/cli.md)。

## 命令体系与发现规则

应用启动 `pnpm nocobase` 时，CLI 会按固定顺序装配四类命令来源：内置主题、独立 CLI 包、`cli/plugins.ts` 注册的插件命令，以及 `cli/commands/` 下的应用自有命令。

### cli/commands 自动扫描与命名边界

```text
cli/
├── commands/
│   └── statuses/
│       ├── export.ts       # pnpm nocobase app statuses export
│       └── _helpers.ts     # 以下划线开头，不注册为命令
└── plugins.ts              # 插件 CLI 注册入口
```

`cli/commands/` 下每个默认导出 `AppCommand` 子类的文件都会按相对路径自动注册到 `app` 主题下，无需维护路由索引文件（例如 `cli/commands/sync-orders.ts` 对应 `pnpm nocobase app sync-orders`，`cli/commands/statuses/export.ts` 对应 `pnpm nocobase app statuses export`）。

编写与组织命令文件时须注意以下规则：

- **没有 `index.ts` 目录折叠**：`cli/commands/orders/index.ts` 会被注册为 `pnpm nocobase app orders index`，而不是 `pnpm nocobase app orders`。希望命令名为 `app orders` 时，文件应命名为 `cli/commands/orders.ts`。
- **跳过的辅助路径**：名称以 `_` 或 `.` 开头的文件与目录，以及名为 `lib` 的目录都会被扫描器跳过，可安全存放公共工具模块。
- **避开构建保留目录名**：不要在 `cli/commands/` 下使用 `dist`、`build`、`coverage` 或 `generated` 作为目录名，这些路径会被版本控制、格式化与构建规则忽略。
- **保持顶层导入轻量**：运行 `--help` 或 `pnpm nocobase commands --json` 发现命令时会导入命令模块。模块顶层仅保留 `@nocobase/app-cli`、`@oclif/core` 和 Node 内置模块，较重依赖应在 `run()` 内用 `await import(...)` 延迟加载，切勿在模块顶层建立数据库连接或执行副作用。
- **运行时依赖放在 `dependencies`**：`cli/commands/` 下的全部应用命令都会编译进 `dist/cli/` 并随部署产物发布，因此它们的运行时依赖必须声明在根 `package.json` 的 `dependencies` 中；仅面向开发期源码的工具脚本应写在 `scripts/` 或插件的 `devCommands` 中。

### 构建产物 dist/cli/index.js 的内置与开发期命令分层

开发环境（`pnpm nocobase`）加载全部内置主题；生产构建生成的独立入口 `node dist/cli/index.js` 则只保留运行时所需的主题，并自动剔除依赖源码或开发工具链的开发期主题：

| 层级 | 包含的内置主题 | 插件贡献来源 |
| --- | --- | --- |
| **生产构建内置（`dist/cli/index.js`）** | `backup`、`collections`、`commands`、`config`、`db`、`info`、`locales`、`openapi`、`secrets`，以及全部 `app` 应用命令 | 插件声明的 `commands` 与 `rootCommand` |
| **仅开发期可用（构建时排除）** | `authorization`、`build`、`cli`、`dev`、`dist`、`package`、`plugin`、`screenshot`、`skills`、`start` | 插件声明的 `devCommands` 与 `devRootCommand` |

命令清单本身也可机器读取：开发期运行 `pnpm nocobase commands --json`，或部署后运行 `node dist/cli/index.js commands --json`，即可查看当前入口暴露的全部命令 ID、参数与来源。完整内置命令参考见 [CLI 参考](../../reference/cli.md)。

## 编写 AppCommand 应用命令

所有应用命令继承自 `@nocobase/app-cli` 的 `AppCommand`。它基于 `@oclif/core` 封装，并内置应用根目录解析、`withApp()` 生命周期管理、统一 `--json` 信封以及标准错误格式化。

### 参数、标志、withApp 与 JSON 契约

下面的示例实现了一个导出订单状态统计的应用命令 `cli/commands/orders/summary.ts`（对应 `pnpm nocobase app orders summary`）：

```ts
// cli/commands/orders/summary.ts
import { AppCommand, CommandError, appPath } from '@nocobase/app-cli';
import { databaseManagerToken } from '@nocobase/db';
import { Flags } from '@oclif/core';

export default class OrdersSummaryCommand extends AppCommand {
  static override description = 'Export sales order counts grouped by status.';

  static override flags = {
    status: Flags.string({
      description: 'Filter orders by status.',
      options: ['draft', 'pending', 'approved', 'shipped', 'completed'],
    }),
    output: appPath({
      description: 'Write the JSON summary to a file relative to the app root.',
    }),
  };

  override async run() {
    const { flags } = await this.parse(OrdersSummaryCommand);

    const summary = await this.withApp(async ({ app }) => {
      const db = app.container.resolve(databaseManagerToken);
      const repo = db.repository('orders');
      const total = await repo.count(flags.status ? { filter: { status: flags.status } } : {});
      return {
        status: flags.status ?? 'all',
        total,
      };
    });

    if (summary.total === 0) {
      this.setStatus('success-noop');
      this.warn('No matching orders were found.');
    }

    if (flags.output) {
      const { writeFile } = await import('node:fs/promises');
      await writeFile(flags.output, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
    }

    if (!this.jsonEnabled()) {
      this.log(`Orders (${summary.status}): ${summary.total}`);
      this.log(`Run ${this.cliCommand(['orders', 'summary', '--json'])} for structured output.`);
    }

    return summary;
  }
}
```

这里用到了 `AppCommand` 的核心能力：

- **`enableJsonFlag = true` 默认开启**：每个命令天然支持 `--json` 标志，也可通过环境变量 `NOCOBASE_CONTENT_TYPE=json` 全局切换为 JSON 输出模式。开启 JSON 模式时，`AppCommand` 会把 `run()` 的返回值封装为版本 1（`COMMAND_JSON_SCHEMA_VERSION = 1`）的标准信封输出到 `stdout`，并将 `warn()` 等诊断日志导向 `stderr`：

```json
{
  "ok": true,
  "command": "app orders summary",
  "status": "success",
  "result": { "status": "all", "total": 42 },
  "warnings": []
}
```

- **`withApp(({ app, env }) => ...)`**：按当前应用配置创建应用实例，并在回调结束或抛错后自动关闭并释放数据库连接与句柄。避免绕过 `withApp()` 手动启动应用——如果运行时在 `withApp()` 之外打开且未关闭，CLI 退出前会向 `stderr` 输出告警并强制代为关闭。在回调中可根据命令需要按三种深度读取配置（详见 [服务端 › 配置](../server/configuration.md)）：
  - **仅静态配置（最快，不连库）**：直接调用 `app.config.get(...)` 读取 `defaults` + `config.yml` + `env`（不含数据库 `store` 覆盖）；
  - **仅解析已注册服务**：先调用 `app.registerProviders()` 再从容器解析服务（仍未挂载数据库 `store`）；
  - **完整配置与运行时服务**：先调用 `await app.start()`，读取包含数据库运行时 `store` 覆盖在内的最终生效配置与全部服务。
- **`appPath()` 标志工厂**：自动解析相对应用根目录（`this.rootDir`）的文件路径，适配从子目录或 `dist/cli/index.js` 调用的场景。
- **`cliCommand(args)`**：根据当前调用入口自动格式化提示命令（开发期渲染为 `pnpm nocobase ...`，构建产物渲染为 `node dist/cli/index.js ...`）。

### 状态码、CommandError 与运行时保护

命令失败或部分成功时，使用 `setStatus()` 与 `CommandError` 表达结构化语义，让脚本与自动化流水线可靠判别结果：

- **`setStatus(status)`**：支持 `'success'`（默认）、`'success-noop'`（执行成功但无需变更）与 `'partial-success'`（部分成功），直接写入 JSON 信封的 `status` 字段。
- **`CommandError`**：携带机器可读的 `code`、用户可读 `message`、可选 `exitCode`（默认 `1`）、`details` 以及 `suggestions`（后续建议命令），在 `--json` 模式下自动序列化为 `{ ok: false, command, error: { code, message, details, suggestions }, warnings }`。排错时可设置 `NOCOBASE_CLI_DEBUG=1` 输出完整错误链与堆栈：

```ts
throw new CommandError('ORDER_EXPORT_EMPTY', 'No orders matched the given status filter.', {
  exitCode: 2,
  details: { status: flags.status },
  suggestions: [{ command: this.cliCommand(['app', 'orders', 'summary']), summary: 'Run without status filter' }],
});
```

- **运行时硬保护与静态 Lint 守卫**：
  - 在 `AppCommand` 内直接调用 `this.exit()` 或 `this.logJson()` 会直接抛出运行时错误，防止绕过 JSON 信封或中断 `withApp()` 清理；需要中止命令时应抛出 `CommandError`，需要输出结构化数据时直接 `return` 结果对象。
  - 文本日志请在 `!this.jsonEnabled()` 分支中使用 `this.log()`，辅助诊断信息使用 `this.logToStderr()` 或 `this.warn()`。`@nocobase/dev-config` 的 ESLint 规则也会在 `cli/` 目录拦截直接写 `process.stdout` 或调用 `process.exit()` 的代码。

## 在应用中注册插件 CLI

除了 `cli/commands/` 下的应用自有命令，插件也可通过 `./cli` 子路径向应用提供维护命令、开发命令或构建钩子。

### 配置 cli/plugins.ts 与扩展已有主题

`cli/plugins.ts` 是应用显式启用插件 CLI 贡献的唯一入口。默认模板中仅注册了内置的 `@nocobase/app-plugin-agents/cli`（不要导入不存在的 `@nocobase/app-plugin-foundation/cli`）：

```ts
// cli/plugins.ts
import { defineCliPlugins } from '@nocobase/app-cli';
import agents from '@nocobase/app-plugin-agents/cli';
import approvals from '@nocobase/app-plugin-approvals/cli';

export default defineCliPlugins([agents, approvals]);
```

开源与商业仓库中导出 `./cli` 入口的典型内置插件包括：

- **社区版**：`@nocobase/app-plugin-agents/cli`、`@nocobase/app-plugin-approvals/cli`、`@nocobase/app-plugin-demo-mode/cli`、`@nocobase/app-plugin-scheduler/cli`。
- **商业版**：`@nocobase/app-plugin-approvals-pro/cli`（使用 `extendsTopic` 扩展社区版 `approvals` 主题）、`@nocobase/app-plugin-snowflake-worker/cli`（企业版 `snowflake-worker` 管理主题）。

插件通过 `defineCliPlugin()` 声明 CLI 贡献时，默认使用 `pluginTopicFor(packageName)` 推导主题名（如 `@nocobase/app-plugin-scheduler` 对应 `scheduler`），也可以通过 `extendsTopic` 把配套插件的命令并入已有主题，通过 `rootCommand` / `devRootCommand` 为主题本身提供默认命令，或通过 `commands` / `devCommands` 区分生产与开发命令。

当你在应用中安装了一个提供 `./cli` 的自定义插件（例如 `@nocobase/app-plugin-orders-cli`）时，只需在 `cli/plugins.ts` 中导入其默认导出并加入 `defineCliPlugins([...])` 数组，即可通过 `pnpm nocobase orders-cli <command>` 调用，且 `commands` 中声明的运行时命令会自动随 `pnpm build` 编译进 `dist/cli/plugins.json`。

### 独立 CLI 包与构建、开发钩子

除 `cli/plugins.ts` 注册的插件外，`@nocobase/app-cli` 还支持两类扩展机制：

- **独立 CLI 包自动发现**：在应用依赖中声明的独立 `@nocobase/*-cli` 包可由 CLI 运行时按包清单自动发现并挂载对应主题，无需额外登记。
- **构建与开发生命周期钩子**：插件 CLI 定义可附带 `buildHooks`（`beforeBuild`、`afterClientBuild`、`afterServerBuild`、`afterBuild`）与 `devHooks`（`beforeDev`）。例如 `@nocobase/app-plugin-agents/cli` 通过 `afterServerBuild` 钩子在 `pnpm build` 期间自动构建可分发的通用应用 CLI 客户端产物。钩子细节见 [构建](../build.md) 与 [命令行扩展](../../plugins/extensions/cli.md)。

## 单元测试与应用命令验证

应用命令的测试放在 `tests/cli/` 下，使用 `@nocobase/app-testing/cli` 提供的 `createTestAppConfig()`、`bindTestAppCommand()` 与 `runAppCommand()` 在隔离的临时配置与测试数据库中执行，无需手动拼装运行时配置：

```ts
// tests/cli/orders-summary.test.ts
import {
  bindTestAppCommand,
  createTestAppConfig,
  runAppCommand,
} from '@nocobase/app-testing/cli';
import { afterEach, describe, expect, it } from 'vitest';
import OrdersSummaryCommand from '../../cli/commands/orders/summary.js';

describe('app orders summary', () => {
  const cleanups: Array<() => Promise<void>> = [];

  afterEach(async () => {
    while (cleanups.length > 0) {
      await cleanups.pop()?.();
    }
  });

  it('returns structured JSON summary on an isolated database', async () => {
    const config = await createTestAppConfig({ rootDir: process.cwd() });
    cleanups.push(config.cleanup);

    const Command = bindTestAppCommand(OrdersSummaryCommand, { config });
    const result = await runAppCommand(Command, ['--json']);

    expect(result.exitCode).toBe(0);
    const envelope = JSON.parse(result.stdout);
    expect(envelope.ok).toBe(true);
    expect(envelope.status).toBe('success-noop');
    expect(envelope.result).toEqual({ status: 'all', total: 0 });
  });
});
```

`bindTestAppCommand()` 会自动绑定测试配置路径、`storageDir` 与 `stderr` 日志流，使命令通过 `withApp()` 打开的正是隔离的测试数据库。

提交前可通过以下命令完成端到端验证：

```bash
pnpm nocobase commands --json                  # 确认命令已被正确发现并归属 app 主题
pnpm nocobase app orders summary --json        # 验证开发环境运行与 JSON 信封
pnpm test tests/cli/orders-summary.test.ts     # 运行单元测试
pnpm build && node dist/cli/index.js app orders summary --json  # 验证编译后的生产 CLI 产物
```

更多测试工具见 [测试](../testing.md)。

## 相关文档

- 基于 OpenAPI 接口自动生成面向业务用户的应用专属 CLI：[应用专属 CLI](app-cli.md)
- 全部内置 `pnpm nocobase` 命令清单与 `--json` 输出信封规范：[CLI 命令参考](../../reference/cli.md)
- 在插件中扩展 CLI 主题、开发态命令与构建钩子：[开发插件 › CLI 扩展](../../plugins/extensions/cli.md)
- CLI、服务端与数据库的隔离测试环境与组织方式：[测试](../testing.md)
