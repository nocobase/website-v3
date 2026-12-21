---
title: 编写应用命令与接入插件命令
metaDescription: 在 cli/commands/ 编写自动发现的 AppCommand 应用命令，在 cli/plugins.ts 接入插件 CLI 贡献，遵循 commands --json 与统一 JSON 信封规范，并验证部署构建产物。
---

应用通过 `pnpm nocobase` 执行本地维护、诊断和数据导出任务。你可以在 `cli/commands/` 下编写应用自有命令，并在 `cli/plugins.ts` 中启用插件提供的命令行贡献。

请始终使用 `pnpm nocobase <topic> <command>` 而不是裸 `nocobase`，确保 pnpm 优先解析当前应用依赖的 `@nocobase/app-cli`。只有 `pnpm dev`、`pnpm build`、`pnpm start` 和质量脚本（`pnpm test`、`pnpm lint`、`pnpm typecheck`、`pnpm check`）属于 package scripts，其余命令一律经由 `pnpm nocobase` 调用。

本篇面向能访问应用目录和配置的开发者与运维人员。如需为用户或编码 Agent 提供联网执行业务的独立客户端，见[为应用提供 CLI 客户端](app-cli.md)；如需编写和发布插件的 `./cli` 入口，见[命令行扩展](../../plugins/delivery/cli-extensions.md)。

## 目录结构与自动发现

```text
cli/
├── commands/
│   └── statuses/
│       ├── export.ts       # pnpm nocobase app statuses export
│       └── _helpers.ts     # 辅助模块，不注册为命令
└── plugins.ts              # 插件 CLI 注册入口
```

`cli/commands/` 下每个默认导出 `AppCommand` 子类的文件都会按相对路径自动注册到 `app` 主题下，无需维护索引文件（例如 `cli/commands/sync-orders.ts` 对应 `pnpm nocobase app sync-orders`，`cli/commands/statuses/export.ts` 对应 `pnpm nocobase app statuses export`）。

遵循以下目录与打包约定：

- 以 `_` 开头的文件或目录以及名为 `lib` 的目录会被跳过，便于在命令旁放置辅助函数。
- 不要在 `cli/commands/` 下使用 `dist`、`build`、`coverage` 或 `generated` 作为目录名，这些目录会被 Git、格式化和检查规则忽略。
- 所有应用命令都会编译进 `dist/cli/` 并随部署产物发布，其运行时依赖必须声明在生产 `dependencies` 中。应用命令没有“仅开发模式”声明；仅依赖源码的生成脚本应放在项目脚本或插件的 `devCommands` 中。
- 查看 `--help` 和发现命令时都会导入命令模块。顶层只保留 `@nocobase/app-cli`、`@oclif/core` 和 Node 内置模块，较重依赖应在 `run()` 中通过 `await import(...)` 动态加载，切勿在模块顶层连接数据库或执行任务。

## 编写应用命令

以下示例读取[建表迁移与初始化数据](../database/migrations-and-seeds.md)中创建的 `appStatuses` 字典，并将其导出为 JSON，且拒绝覆盖已有文件。

创建 `cli/commands/statuses/export.ts`：

```ts
// cli/commands/statuses/export.ts
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { AppCommand, CommandError, appPath } from '@nocobase/app-cli';
import { Flags, type Interfaces } from '@oclif/core';

export interface StatusExportResult {
  readonly file: string;
  readonly count: number;
  readonly written: boolean;
}

export default class ExportStatuses extends AppCommand {
  static override summary = 'Export the application status dictionary.';
  static override examples = [
    '<%= config.bin %> <%= command.id %> --dry-run --json',
    '<%= config.bin %> <%= command.id %> --output ./statuses.json --json',
  ];
  static override flags: {
    output: Interfaces.OptionFlag<string | undefined>;
    'dry-run': Interfaces.BooleanFlag<boolean>;
  } = {
    output: appPath({ description: 'Write a new JSON file at this path.' }),
    'dry-run': Flags.boolean({
      default: false,
      description: 'Read the dictionary without writing a file.',
    }),
  };

  async run(): Promise<StatusExportResult> {
    const { flags } = await this.parse(ExportStatuses);
    const { databaseManagerToken } = await import('@nocobase/db');
    const result = await this.withApp(async ({ app }) => {
      app.registerProviders();
      const database = app.container.resolve(databaseManagerToken);
      const rows = await database.repository('appStatuses').findMany({
        select: (s) => s.fields('code', 'title'),
        sort: (s) => [s.field('code').asc()],
        limit: 101,
      });
      if (rows.length > 100) {
        throw new CommandError('This example exports at most 100 statuses.', {
          code: 'EXPORT_LIMIT_EXCEEDED',
          suggestions: ['Add pagination before exporting larger dictionaries.'],
        });
      }

      const file = flags.output ?? app.paths.storage('exports/statuses.json');
      if (flags['dry-run'] || rows.length === 0) {
        return { file, count: rows.length, written: false };
      }
      try {
        await mkdir(dirname(file), { recursive: true });
      } catch (cause) {
        throw new CommandError('The output directory could not be prepared.', {
          code: 'EXPORT_WRITE_FAILED',
          cause,
        });
      }
      try {
        await writeFile(file, JSON.stringify(rows, null, 2) + '\n', {
          encoding: 'utf8',
          flag: 'wx',
        });
      } catch (cause) {
        if ((cause as NodeJS.ErrnoException).code === 'EEXIST') {
          throw new CommandError('The output file already exists.', {
            code: 'OUTPUT_EXISTS',
            exit: 2,
            suggestions: ['Choose another path with --output.'],
          });
        }
        throw new CommandError('The export file could not be written.', {
          code: 'EXPORT_WRITE_FAILED',
          cause,
        });
      }
      return { file, count: rows.length, written: true };
    });

    if (!result.written) this.setStatus('success-noop');
    this.log(result.written
      ? `Exported ${result.count} statuses to ${result.file}.`
      : `No file written: ${result.count} statuses; target ${result.file}.`);
    return result;
  }
}
```

在应用根目录运行：

```bash
pnpm nocobase app statuses export --help
pnpm nocobase app statuses export --dry-run --json
pnpm nocobase app statuses export --output ./statuses.json --json
```

以相同路径重复执行最后一条命令时，会返回 `OUTPUT_EXISTS` 与退出码 `2`，且不覆盖已有文件。

### 按需接入应用能力与路径解析

| 需求 | 入口 |
| --- | --- |
| 定位应用目录下文件 | `this.rootDir`（不加载应用运行时） |
| 读取配置、存储路径或环境 | `await this.withApp(async ({ app, env }) => ...)` |
| 获取数据库或业务服务 | 在 `withApp()` 中先调用 `app.registerProviders()`，再通过 `app.container` 解析 |
| 需要完整启动生命周期 | 仅在必要时于回调中调用 `await app.start()` |

`withApp()` 从 `server/app` 创建应用、运行回调，并在回调返回或抛错后自动关闭并销毁运行时；清理失败只产生警告，避免将已完成的工作误判为失败。非必要时不要调用 `await app.start()`，因为完整启动也会拉起后台消费者与定时任务。`app` 对象仅在回调内有效，回调应返回普通数据。

本地命令直接基于应用配置访问服务，不继承浏览器会话或用户数据范围。涉及用户身份的业务操作应显式校验身份，或通过受保护的 HTTP API 暴露，见[认证、权限与行级数据范围](../server/auth-permissions-and-data-scopes.md)。

文件路径选项统一使用 `appPath({ description, default })`。用户传入的相对路径从当前工作目录解析，声明的默认值从应用根目录解析，`run()` 始终拿到绝对路径。默认输出位于存储目录时，应通过 `app.paths.storage()` 计算以兼容外部存储部署。

## 命令发现与 JSON 信封规范

### 使用 `pnpm nocobase commands --json` 发现命令

执行 `pnpm nocobase commands --json` 可列出当前应用全部已注册命令（内置、应用自有与插件贡献），包含来源、摘要、位置参数、选项、示例，以及是否支持 `--json`、`--dry-run` 和 `--force`。编码 Agent 和自动化脚本会在调用前先读取该清单。

`examples` 应以安全形式（`--dry-run --json`）开头，每个选项都要填写说明，并遵循约定的安全参数：

- **`--dry-run`**：仅预览计划，不修改文件或数据库（甚至不创建缺失的 SQLite 文件），调用 `this.setStatus('success-noop')` 并在 `result` 返回计划。
- **`--force`**：破坏性命令在非交互终端下必须校验 `--force`，缺少时抛出 `new CommandError(..., { code: 'FORCE_REQUIRED', exit: 2, details: { plan }, suggestions })`。

### JSON 信封、退出码与日志规则

`AppCommand` 内置 `--json`（也可通过环境变量 `NOCOBASE_CONTENT_TYPE=json` 在整个会话中开启），所有命令在 stdout 输出统一结构的单个 JSON 文档：

```json
{
  "schemaVersion": 1,
  "ok": true,
  "command": "app statuses export",
  "status": "success-noop",
  "result": {
    "file": "/path/to/my-app/storage/exports/statuses.json",
    "count": 2,
    "written": false
  },
  "warnings": []
}
```

失败时 `ok` 为 `false`，`status` 为 `"failure"`，`error` 包含 `{ code, message, suggestions, details }`。

| 目的 | 写法 | 不带 `--json` | 带 `--json` |
| --- | --- | --- | --- |
| 面向人的结果 | `this.log(text)` | 输出到 stdout | 抑制输出 |
| 面向程序的结果 | `return result` | 不输出 | 放入 `result` |
| 进度信息 | `this.logToStderr(text)` | 输出到 stderr | 输出到 stderr |
| 警告 | `this.warn(text)` | 输出到 stderr | 放入 `warnings` 数组 |
| 失败 | `throw new CommandError(msg, opts)` | 在 stderr 输出消息与建议 | 输出 `error` 并以非零退出 |

必须严格遵守以下信封约束：

- **状态值**：默认为 `success`；预览或无事可做时调用 `this.setStatus('success-noop')`；部分完成时调用 `this.setStatus('partial-success')`。不要在 `result` 中包含凭据或超大导出正文。
- **退出码**：`0` 表示成功，`1` 表示运行时失败（`CommandError` 默认值），`2` 表示用法无效（`INVALID_USAGE`、`FORCE_REQUIRED`、`OUTPUT_EXISTS`）。
- **可执行建议**：`suggestions` 支持纯字符串或 `{ message, run: this.cliCommand(['db', 'apply']) }`。`this.cliCommand()` 会在源码目录生成 `pnpm nocobase ...`，在构建后的 `dist/` 自动切换为 `node <dist>/cli/index.js ...`。
- **禁用输出 API**：禁止调用 `console.log()`、`process.exit()`、`this.exit()`、`this.logJson()` 和 `this.error()`，它们会破坏 JSON 信封或退出码语义（共享 Lint 规则也会在 `cli/` 中拦截）。
- **日志与排障**：命令运行期间的应用日志统一写入 stderr，保证 stdout 是纯净 JSON。`CommandError` 默认隐藏 `cause` 防止凭据泄漏；需要排查时设置 `NOCOBASE_CLI_DEBUG=1` 在 stderr 查看脱敏错误链。持久化运维日志在 `withApp()` 中解析 `@nocobase/app-server/logging` 的 `loggingToken`（见[支撑工具](../../framework/support-utilities.md)）。

## 接入插件命令

插件通过 `./cli` 入口提供命令行能力，应用在 `cli/plugins.ts` 中注册。接入前先核对插件文档和 `package.json` 导出；仅注册 CLI 不会自动注册该插件在 `server/plugins.ts` 中的服务端能力（见[插件管理](../capabilities/plugin-management.md)）。

### 在 `cli/plugins.ts` 中注册

以[命令行扩展](../../plugins/delivery/cli-extensions.md)中的教程包 `@nocobase/app-plugin-notice-cli` 为例，先预览再注册：

```bash
pnpm nocobase plugin register @nocobase/app-plugin-notice-cli --no-install --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-notice-cli --no-install
```

核对 `cli/plugins.ts`，保留 Foundation、Scheduler、Agents 等已有项：

```ts
// cli/plugins.ts
import { defineCliPlugins, type AppCliPlugins } from '@nocobase/app-cli';
import foundation from '@nocobase/app-plugin-foundation/cli';
import scheduler from '@nocobase/app-plugin-scheduler/cli';
import noticeCli from '@nocobase/app-plugin-notice-cli/cli';

const cliPlugins: AppCliPlugins = defineCliPlugins([
  scheduler,
  foundation,
  noticeCli,
]);

export default cliPlugins;
```

插件主题通常取包名去掉 npm scope 与 `app-plugin-` 前缀后的部分（如 `notice-cli` 或 `cli-example`）。重名主题会产生冲突，不能依靠注册顺序覆盖。通过主题名调用插件命令：

```bash
pnpm nocobase notice-cli preview --help
pnpm nocobase notice-cli preview --text " Hello " --json
pnpm nocobase cli-example greet world --json
```

### 运行命令、开发命令与构建钩子

| 插件 CLI 贡献 | 用途 | 在构建产物 `dist/` 中 |
| --- | --- | --- |
| `commands` | 运行时诊断与维护 | 保留 |
| `devCommands` | 源码检查与代码生成 | 不注册 |
| `buildHooks` | `beforeBuild`、`afterClientBuild`、`afterServerBuild`、`afterBuild` 任务 | 在 `pnpm build` 期间执行 |
| `devHooks` | `beforeDev` 启动前任务 | 在 `pnpm dev` 前执行 |

始终通过项目的 `pnpm build` 和 `pnpm dev` 触发已收集的插件钩子，无需手写脚本复制钩子逻辑。钩子的 `command` 是可执行程序与参数数组，不经过 shell 解析。

如果只需取消暴露某个插件的 CLI 命令，从 `cli/plugins.ts` 移除其导入与数组项并重新构建即可。

## 测试与部署产物验证

将命令测试放在 `tests/cli/`，使用 `@nocobase/app-testing/cli`：

- 仅涉及参数、文件或桩服务的命令使用 `bindAppCommand()` 与 `runAppCommand()`。
- 需要真实应用与隔离测试数据库的命令使用 `createTestAppConfig()` 与 `bindTestAppCommand()`（务必在 `finally` 中调用 `config.dispose()`）。
- 同时断言 `exitCode ?? 0`、`run.json()`、数据库记录和生成文件，并顺序执行捕获进程输出的 CLI 测试。见[测试与质量门禁](../engineering/testing-and-checks.md)。

同时验证源码环境与构建后的部署入口：

```bash
pnpm lint
pnpm typecheck
pnpm nocobase commands --json
pnpm build
node dist/cli/index.js commands --json
node dist/cli/index.js app statuses export --dry-run --json
```

在构建后的 `dist/` 中，`node dist/cli/index.js` 只注册运行时内置命令（`config`、`db`、`collections`、`locales`、`info`）、`cli/commands/` 下的应用命令及插件 `commands`，自动排除 `devCommands` 与源码期命令（`dev`、`build`、`start`、`dist`、`plugin`、`package`、`skills`）。

参考实现：[应用命令开发指引](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/app/app-skills/skills/nocobase-app-development/references/commands.md)、[默认模板的 CLI 注册](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/templates/app-template-default/cli/plugins.ts)、[CLI Example 声明](https://github.com/nocobase/nocobase/blob/7fb8311d89fb59468d9fac3d6263c3379c8c6083/packages/examples/app-plugin-cli-example/cli/index.ts)、[总览与运行时](../../framework/overview-and-runtime.md)和[命令行参考](../../reference/cli.md)。
