---
title: CLI 扩展
metaDescription: 为 NocoBase 3 门户包按需添加 CLI 命令与生命周期钩子，掌握 app-portal-* 主题自动推导、AppCommand 编写、门户安装状态检查、成对 ./cli 导出以及完整包名注册规则。
---

因为 `isPluginPackageName` 同时认可 `app-plugin-*` 与 `app-portal-*` 两种包名格式，门户包原生支持 NocoBase 3 的 CLI 扩展体系。`@nocobase/create-portal` 生成的 `minimal` 模板默认不包含 `cli/` 目录；当门户需要运维检查、数据同步或构建与开发钩子时，按需添加即可。

本页聚焦门户包在命令主题、运行期安全与宿主注册上的专属约定。`devCommands`、`rootCommand`、`extendsTopic`、`buildHooks`、`devHooks` 以及 `AppCommand` 完整输出契约见[CLI 扩展](../../plugins/extensions/cli.md)，应用自有 `app` 命令写法见[编写应用命令](../../app/cli/app-commands.md)。

## 默认命令主题与 `cli/index.ts` 入口

`pluginTopicFor()` 会同时剥离 npm 作用域与 `app-portal-` 前缀来推导默认主题：

- `@nocobase/app-portal-inventory` 自动挂载到 `inventory` 主题下，子命令以 `pnpm nocobase inventory <command>` 形式执行。
- 推导出的主题名与包名强绑定，不能通过 `topic` 字段改名，也不可占用框架内置保留词（如 `build`、`config`、`db`、`plugin`）。
- `commands` 是以子命令名为键的键值对对象（而非数组），嵌套子命令使用冒号键名（如 `'stock:sync'` 对应 `pnpm nocobase inventory stock sync`）。

在门户根目录新增 `cli/index.ts` 并静态导出 `defineCliPlugin()` 定义：

```ts
// packages/app-portal-inventory/cli/index.ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';
import InventoryStatus from './status.js';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-portal-inventory',
  description: 'Commands for the Inventory portal.',
  commands: {
    status: InventoryStatus,
  },
});

export default cliPlugin;
```

> [!NOTE]
> 执行 `pnpm nocobase --help` 装配命令树时，CLI 会导入所有已注册包的 `cli/index.ts` 与命令类模块。请将模块顶层导入限制在 `@nocobase/app-cli`、`@oclif/core` 与 Node 内置模块，重型依赖（例如服务端服务或数据库模块）统一在 `run()` 内通过 `await import()` 懒加载。

## 编写门户命令与安装状态检查

### 继承 `AppCommand` 的轻量检查命令

门户命令继承自 `@nocobase/app-cli` 的 `AppCommand`，自动获得 `--json` 输出开关与统一 JSON 信封。在 `cli/status.ts` 中编写命令时，显式标注 `examples`、`flags` 与返回值类型以满足 `isolatedDeclarations` 要求：

```ts
// packages/app-portal-inventory/cli/status.ts
import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Flags, type Command, type Interfaces } from '@oclif/core';

export interface InventoryStatusResult {
  readonly portalId: string;
  readonly installed: boolean;
  readonly enabled: boolean;
  readonly status: string;
  readonly unavailableReason: string | null;
}

export default class InventoryStatus extends AppCommand {
  static override summary = 'Inspect installation and availability of the Inventory portal.';
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --json',
    '<%= config.bin %> <%= command.id %> --require-enabled',
  ];
  static override flags: { 'require-enabled': Interfaces.BooleanFlag<boolean> } = {
    'require-enabled': Flags.boolean({
      description: 'Fail when the portal is not installed or is currently disabled.',
      default: false,
    }),
  };

  public async run(): Promise<InventoryStatusResult> {
    const { flags } = await this.parse(InventoryStatus);

    return this.withApp(async ({ app }) => {
      await app.start();

      // 在 run() 内懒加载服务端模块，避免拖慢 --help
      const [{ portalCenterServiceToken }, { PORTAL_ID }] = await Promise.all([
        import('@nocobase/app-plugin-multi-portal/server'),
        import('../server/access.js'),
      ]);

      const portals = app.container.resolve(portalCenterServiceToken);
      const installation = await portals.installation(PORTAL_ID);
      const unavailableReason = (await portals.unavailable(PORTAL_ID)) ?? null;
      const enabled = installation.enabled !== false;

      if (flags['require-enabled'] && (!installation.installed || !enabled || unavailableReason)) {
        throw new CommandError(
          `Portal ${PORTAL_ID} is not ready (${unavailableReason ?? 'unavailable'}).`,
          {
            code: 'PORTAL_UNAVAILABLE',
            suggestions: [
              'Install and enable the portal in System settings > Portals before running this command.',
            ],
          },
        );
      }

      const result: InventoryStatusResult = {
        portalId: PORTAL_ID,
        installed: installation.installed,
        enabled,
        status: installation.status ?? (installation.installed ? 'installed' : 'uninstalled'),
        unavailableReason,
      };

      this.log(
        `${result.portalId}: status=${result.status}, enabled=${String(result.enabled)}`,
      );
      return result;
    });
  }
}
```

### 门户运行期安全约定

与始终随应用启用的普通插件不同，门户拥有独立的安装与启停生命周期（详见[生命周期与宿主](../lifecycle-and-host.md)）。编写操作门户业务数据表或运行期资源的 CLI 命令时，务必遵守以下三条约定：

- **禁止假定门户在每个数据库上都已安装**：任何读写门户业务表或触发同步任务的命令，执行业务查询前都应先通过 `portalCenterServiceToken` 校验门户状态。纯检查类命令使用 `portals.installation(PORTAL_ID)` 观察安装记录（注意数据库尚未运行初始化种子时会抛出 `MODULE_NOT_INITIALIZED`）；执行数据读写或运维任务的命令应先调用 `await portals.requireInstalled(PORTAL_ID)` 并核查 `installation.enabled !== false`（或 `await portals.unavailable(PORTAL_ID)`），不满足条件时抛出清晰的 `CommandError`，避免对尚未迁移的业务表发起查询。
- **按需选择最小启动深度**：仅检查应用目录文件时使用 `this.rootDir`（零加载开销）；仅读取静态配置时在 `withApp()` 中不调用 `app.start()`；需要校验门户安装状态、访问业务数据表或读取数据库配置存储时再调用 `await app.start()`。
- **严守 `AppCommand` 输出通道**：不要重复声明 `--json`，也不要直接调用 `this.exit()`、`this.logJson()`、`this.error()` 或 `console.log()`；人读文本通过 `this.log()` 输出，结构化结果通过 `return result` 返回。

## 导出、宿主注册与验证

### 声明成对 `./cli` 导出与 `peerDependencies`

在门户 `package.json` 的 `exports` 与 `publishConfig.exports` 中同时补充 `"./cli"` 入口，并在 `peerDependencies` 中声明 `@nocobase/app-cli` 与 `@oclif/core`：

```json
{
  "exports": {
    "./cli": {
      "types": "./cli/index.ts",
      "import": "./cli/index.ts"
    }
  },
  "publishConfig": {
    "exports": {
      "./cli": {
        "types": "./dist/cli/index.d.ts",
        "import": "./dist/cli/index.js"
      }
    }
  },
  "peerDependencies": {
    "@nocobase/app-cli": "workspace:^",
    "@oclif/core": "^4.0.0"
  }
}
```

如果该门户是宿主应用自持的本地工作区包，依赖版本沿用工作区中的实际版本（例如工作区包使用 `workspace:*`），请勿在独立应用中复制 NocoBase 源码仓库专用的 `catalog:` 协议。

### 使用完整包名注册到宿主 `cli/plugins.ts`

> [!IMPORTANT]
> 对门户包执行 `plugin register` 或 `plugin unregister` 时，必须传入**完整带作用域包名**（例如 `@nocobase/app-portal-inventory`）。短名称（如 `inventory`）会自动展开为 `@nocobase/app-plugin-inventory`，无法匹配 `app-portal-*`。

在宿主应用根目录执行注册，CLI 会自动把 `@nocobase/app-portal-inventory/cli` 写入 `cli/plugins.ts`，随后同时验证源码态与构建产物态：

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase inventory status --json
pnpm build && node dist/cli/index.js inventory status --json
```

如需从宿主应用移除该门户的 CLI 注册，同样传入完整包名执行 `pnpm nocobase plugin unregister @nocobase/app-portal-inventory`。

## 相关文档

- 完整插件 CLI 能力（`devCommands`、`rootCommand`、`extendsTopic`、`buildHooks`、`devHooks`）：[开发插件 › CLI 扩展](../../plugins/extensions/cli.md)
- 门户命令测试（`bindAppCommand` 与 `runAppCommand`）与整体验收：[测试](../delivery/testing.md)
- 内置命令清单与 JSON 输出信封规范：[CLI 命令参考](../../reference/cli.md)
- 门户包目录结构、成对导出与依赖分类：[门户结构](../start/portal-structure.md)
