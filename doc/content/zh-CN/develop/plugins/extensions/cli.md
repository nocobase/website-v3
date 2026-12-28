---
title: CLI 扩展
metaDescription: 围绕 defineCliPlugin 为 NocoBase 3 应用扩展命令行能力，涵盖 commands、devCommands、rootCommand、extendsTopic、构建与开发钩子以及测试发布边界。
---

插件的命令行能力统一通过 `./cli` 入口导出 **`defineCliPlugin()`** 静态声明，由宿主应用在 `cli/plugins.ts` 中显式注册。CLI 是独立于 `./client` 与 `./server` 的组合入口，不需要同时存在前端或服务端代码。应用自有 `app` 命令的基础写法见[编写应用命令](../../app/cli/app-commands.md)；本页聚焦 **`defineCliPlugin()` 全部插槽与跨包扩展契约**。

## `defineCliPlugin` 入口与贡献全览

在 `cli/index.ts` 中静态导入命令类并传给 `defineCliPlugin()`（无需单独建 `cli/plugin.ts`）：

```ts
// cli/index.ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';

import ArtifactBuild from './artifact-build.js';
import PreviewNotice from './preview.js';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-notice',
  description: 'Commands for the Notice plugin.',
  topics: {
    artifact: 'Manage generated notice artifacts.',
  },
  commands: {
    preview: PreviewNotice,
  },
  devCommands: {
    'artifact:build': ArtifactBuild,
  },
  buildHooks: {
    afterServerBuild: [
      {
        label: 'Verify notice artifacts',
        command: ['node', './scripts/verify-notice.mjs'],
      },
    ],
  },
});

export default cliPlugin;
```

| 字段 | 职责说明 |
| --- | --- |
| `packageName` | 必需，带作用域包名；用于自动推导默认主题与冲突报错 |
| `topic` / `extendsTopic` | 可选，二者互斥：`topic` 只能与自动推导名一致（不可重命名）；`extendsTopic` 用于将子命令并入另一个插件的主题下 |
| `description` / `topics` | `--help` 中显示的顶级主题与嵌套子主题（如 `artifact` 对应 `artifact:build`）简介；未挂任何命令的子主题键会被拒绝 |
| `commands` / `devCommands` | `commands` 在源码与生产 `dist/` 中均可用；`devCommands` 仅在源码目录可用，构建产物自动剔除；两者不可重名 |
| `rootCommand` / `devRootCommand` | 二者互斥，直接响应 `pnpm nocobase <topic>` 本身（子命令优先匹配，建议用 flag 而非位置参数） |
| `buildHooks` / `devHooks` | 分别挂入 `pnpm build`（4 阶段）与 `pnpm dev`（`beforeDev`）的命令钩子数组 |

> [!NOTE]
> `pnpm nocobase --help` 装配命令树时会导入全部 `cli/index.ts` 与命令类模块。请将模块顶层导入限制在 `@nocobase/app-cli`、`@oclif/core` 与 Node 内置模块，重型依赖在 `run()` 内用 `await import()` 懒加载。

## 编写插件命令与输出契约

### 继承 `AppCommand` 与三种访问深度

所有插件命令继承自 `@nocobase/app-cli` 的 `AppCommand`（已内置 `--json` 开关与统一 JSON 信封，禁止重复定义 `--json`，也禁止调用 `this.exit()`、`this.logJson()`、`this.error()` 或 `console.log()`）：

```ts
// cli/preview.ts
import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Flags, type Command, type Interfaces } from '@oclif/core';

export interface NoticePreviewResult {
  readonly text: string;
  readonly length: number;
}

export default class PreviewNotice extends AppCommand {
  static override summary = 'Preview normalized notice text.';
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --text "Hello" --json',
  ];
  static override flags: { text: Interfaces.OptionFlag<string> } = {
    text: Flags.string({ description: 'Notice text to preview.', required: true }),
  };

  public async run(): Promise<NoticePreviewResult> {
    const { flags } = await this.parse(PreviewNotice);
    const text = flags.text.trim();
    if (!text || text.length > 200) {
      throw new CommandError('Text must be 1 to 200 characters.', {
        code: 'INVALID_TEXT',
        exit: 2,
      });
    }
    const result: NoticePreviewResult = { text, length: Array.from(text).length };
    this.log(`${result.text} (${result.length})`);
    return result;
  }
}
```

按需选择应用加载深度（切勿仅为了读文件或单个配置项就启动整个生命周期）：

| 需求 | 写法 |
| --- | --- |
| 仅访问应用目录文件 | `this.rootDir`（零加载开销） |
| 读取静态配置、环境变量或解析服务 | `await this.withApp(async ({ app, env }) => ...)`；需要容器服务时调 `app.registerProviders()` |
| 需要数据库迁移、配置存储或完整运行时 | 在 `withApp()` 回调中显式调用 `await app.start()` |

### 路径参数、日志与错误规范

- **路径参数用 `appPath()`**：使用 `@nocobase/app-cli` 提供的 `appPath({ description, default })` 声明路径 flag——用户输入按当前工作目录解析，默认值按应用根目录解析，命令内直接拿到绝对路径，避免手写 `process.cwd()`。
- **输出通道分离**：人读输出用 `this.log()`（`--json` 下自动静默），机器结果直接 `return result`，进度用 `this.logToStderr()`，告警用 `this.warn()`，失败抛 `CommandError(message, { code, suggestions, details, exit })`（用法错误 `exit: 2`，支持 `this.cliCommand(['db', 'apply'])` 生成适配源码与 `dist/` 的建议命令）；dry-run 或无事可做时调用 `this.setStatus('success-noop')`。
- **插件声明须满足 `isolatedDeclarations`**：显式标注 `args`、`flags`、`examples` 与返回类型，确保发布产物能干净生成 `.d.ts`。

## Topic 命名、`extendsTopic` 与开发期命令

### 自动推导 Topic 与跨包扩展 `extendsTopic`

所有插件共享同一层平铺 topic 命名空间：
- **自动推导规则**：去掉 npm scope 与 `app-plugin-` 前缀（或非应用插件的 `-cli` 后缀），例如 `@nocobase/app-plugin-notice` → `notice`、`@nocobase/audit-cli` → `audit`。不同 scope 下的同名包会冲突并被装配拒绝，内置保留词（如 `build`、`config`、`db`、`plugin`）也不可占用。
- **向已有插件主题追加子命令（`extendsTopic`）**：配套或商业扩展插件（例如 `@nocobase/app-plugin-approvals-pro` 扩展 `approvals`）可在 `defineCliPlugin()` 中声明 `extendsTopic: 'approvals'` 且省略 `topic`；如果该包同时通过 `package.json#nocobase.cli.entry` 暴露，须在 `package.json` 中声明一致的 `nocobase.cli.extendsTopic: "approvals"`，否则装配会报错。当宿主未注册目标主题时，扩展会被警告跳过；子命令键冲突仍直接报错。

### `commands`、`devCommands` 与 `rootCommand`

- **`commands`**：在源码目录（`pnpm nocobase <topic> <cmd>`）和构建产物（`node dist/cli/index.js <topic> <cmd>`）中均可用；嵌套命令使用冒号键名（如 `'artifact:build'` → `nocobase notice artifact build`）。
- **`devCommands` / `devRootCommand`**：仅在源码检出时存在（例如代码生成、源码检查），构建 `dist/` 时自动排除，不向生产环境引入开发期依赖。
- 仅提供构建/开发钩子而不提供命令也是合法的；若既无命令也无钩子，装配时会发出警告。

## 构建与开发生命周期钩子

插件可通过 `buildHooks` 挂入 `pnpm build`，通过 `devHooks` 挂入 `pnpm dev`：

| 钩子对象 | 阶段名 | 执行时机 |
| --- | --- | --- |
| `buildHooks` | `beforeBuild` | 清空 `dist/` **之后**立即执行（因此钩子写入 `dist/` 的文件不会被清理） |
| `buildHooks` | `afterClientBuild` | 前端产物 `dist/client` 生成后 |
| `buildHooks` | `afterServerBuild` | 服务端产物 `dist/server` 生成后 |
| `buildHooks` | `afterBuild` | 整个应用构建结束前 |
| `devHooks` | `beforeDev` | `pnpm dev` 启动前后端并发进程之前（`dev` 常驻不结束，因此没有 `after*` 阶段） |

每条钩子为 `{ command: readonly string[], label?: string }`。`command` 直接按进程参数数组执行，**不经过 shell**——禁止写入 `&&`、管道 `|`、重定向或 `FOO=1` 前缀；需要多步顺序执行请拆为多条钩子，任一钩子非零退出会立即中止构建或启动。

## 导出、测试与注册验证

在 `package.json` 中成对配置 `./cli` 的源码与编译产物导出，并将 `@nocobase/app-cli` 与 `@oclif/core` 放入 `peerDependencies`（`@nocobase/app-testing` 放 `devDependencies`）。

在 `tests/cli/` 中使用 `@nocobase/app-testing/cli` 的 `bindAppCommand()` 与 `runAppCommand()` 验证命令输出、退出码与 JSON 信封（需要真实 App 与配置时使用 `createTestAppConfig()` 与 `bindTestAppCommand()`，注意命令测试应串行执行以免竞争 stdio）：

```ts
import { bindAppCommand, runAppCommand } from '@nocobase/app-testing/cli';
import { describe, expect, it } from 'vitest';

import cliPlugin from '../../cli/index.js';
import PreviewNotice from '../../cli/preview.js';

const Bound = bindAppCommand(PreviewNotice, {
  id: `${cliPlugin.topic}:preview`,
  rootDir: import.meta.dirname,
});

describe('notice preview', () => {
  it('returns structured JSON on success and exit 2 on invalid input', async () => {
    const ok = await runAppCommand(Bound, ['--text', ' Hello ', '--json']);
    expect(ok.exitCode ?? 0).toBe(0);
    expect(ok.json()).toMatchObject({
      ok: true,
      command: 'notice preview',
      result: { text: 'Hello', length: 5 },
    });

    const bad = await runAppCommand(Bound, ['--text', ' ', '--json']);
    expect(bad.exitCode).toBe(2);
    expect(bad.json()).toMatchObject({ ok: false, error: { code: 'INVALID_TEXT' } });
  });
});
```

在 App 根目录注册并同时验证源码态与构建产物态：

```bash
pnpm --filter @nocobase/app-plugin-notice check
pnpm nocobase plugin register @nocobase/app-plugin-notice --no-install
pnpm nocobase notice preview --text "Hello" --json
pnpm build && node dist/cli/index.js notice preview --text "Hello" --json
```

## 相关文档

- 应用自有 `app` 命令编写：[编写应用命令](../../app/cli/app-commands.md)
- 全部内置命令与 JSON 信封规范：[CLI 命令参考](../../reference/cli.md)
- 插件结构与测试：[插件结构](../start/plugin-structure.md)、[测试](../delivery/testing.md)
