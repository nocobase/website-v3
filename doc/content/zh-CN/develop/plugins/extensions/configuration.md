---
title: 配置扩展
metaDescription: "掌握 NocoBase 3 插件配置全链路：用三条物理边界选对入口，通过 defineServerPlugin({ config }) 与 defineClientPlugin({ config }) 零模板声明配置，支持宿主按需覆写、replaces 接管、动态多变体及配置存储升级迁移。"
---

开发可复用插件时，通常会遇到一个现实矛盾：插件代码无法提前预知每个宿主应用的外部凭据、超时阈值或界面定制需求；但插件又不能直接去读写宿主的 `config.yml`，更不应该要求宿主每安装一个插件就手动维护一堆配置文件。

为此，NocoBase 3 把插件配置设计成“**插件自带默认声明，宿主按需覆写**”的双端对称零模板模式：

- 插件直接在 `defineServerPlugin({ config })` 中声明自己的服务端配置分区（需要纯前端代码钩子时，再对称地在 `defineClientPlugin({ config })` 中声明），**不需要往宿主仓库复制任何模板文件**；
- 宿主仅需在 `server/plugins.ts` 与 `client/plugins.ts` 注册插件即可开箱即用，自动接入 `config check`、`config env` 和 `config manifest`；
- 只有当宿主确实需要修改默认值、调整规则或替换前端回调时，才在自己的 `server/config/` 或 `client/config/` 下覆写同名分区。

应用侧的 `defineAppConfig()`、`writable`、`sectionSettings()` 与客户端双通道基础见 [服务端配置](../../app/server/configuration.md) 与 [客户端配置](../../app/client/configuration.md)。下面以官方提供的中性通用示例插件 **`@nocobase/app-plugin-config-example`（分区名 `example`）** 为例，由浅入深展示真实可运行的双端配置扩展、零模板接入、动态变体、商业版接管与升级迁移。

## 先用三条边界选对入口

给插件增加参数或定制能力前，按三条互不重叠的边界选好落点：

| 需求类型 | 唯一归属 | 宿主怎么改 / 运行时怎么读 |
| --- | --- | --- |
| **运维或管理员要改的配置**（需要 `config.yml`、环境变量、`secret`、校验或后台在线保存，无论后端还是前端用） | `defineServerPlugin({ config })`（前端要读的字段标 `public: true`） | 宿主通过 `config.yml` / `.env` / 设置页修改，或按需覆写 `server/config/<name>.ts`；服务端读 `app.config.get()`，前端读 `app.config.public.get()` |
| **纯浏览器运行期默认值或不可序列化钩子**（回调函数、类实例、客户端插件数组） | `defineClientPlugin({ config })`（可选，不需要可省略） | 宿主按需在 `client/config/<name>.ts` 覆写；前端读 `app.config.get()` |
| **装配期结构开关**（决定插件注册哪些页面路由或 Provider） | `defineClientPlugin<TOptions>()` 的 `options` 参数 | 宿主写在 `client/plugins.ts` 的 `configExample({ ... })` 中 |

（若需存储多条业务记录、支持分页检索或按部门/角色隔离，则直接在 `database/migrations/` 建业务表，不属于 `AppConfig`。）

三条底线：

- **禁止直接读写 `config.yml` 或散落读取 `process.env`**：环境变量统一在服务端 `defineAppConfig()` 的 `fields` 中声明 `env`，运行时统一通过 `app.config` 读取。
- **禁止把密钥加入 `public`**：敏感信息只留在服务端，TypeScript 类型层与启动校验都会拦截同字段同时声明 `public: true` 与 `secret: true`。
- **不要假设运行时数据库配置存储一定开启**：宿主可能配置了 `config.store.type: none`。

## 第 1 步：服务端插件自带配置（零模板）

### 编写无副作用配置工厂

把配置工厂放在独立文件 `server/config.ts` 中，并通过 `./config` 与 `./server` 导出。导入该文件不得启动连接、访问数据库或直接读取 `process.env`：

```ts
// packages/app-plugin-config-example/server/config.ts
import {
  defineAppConfig,
  type AppConfigDefinition,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ExampleConfig {
  readonly timeoutMs?: number;
  readonly enabled?: boolean;
  readonly pageSize?: number;
  readonly apiSecret?: string;
  readonly defaultProvider?: string;
  readonly providers?: Readonly<Record<string, ExampleProviderConfig>>;
}

export function defineExampleConfig(
  overrides: Partial<AppConfigDefinition<ExampleConfig>> = {},
): AppConfigFactory<ExampleConfig> {
  return defineAppConfig<ExampleConfig>({
    ...overrides,
    fields: {
      timeoutMs: {
        type: 'number',
        default: 3_000,
        apply: 'restart', // 静态部署参数，修改需重启，不在后台开放编辑
        env: { name: 'EXAMPLE_TIMEOUT_MS', integer: true },
        description:
          'Request timeout in milliseconds (100-30000). Changing it requires a restart.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        writable: true,
        apply: 'live',
        public: true,
        env: 'EXAMPLE_ENABLED',
        description: 'Enable or disable the example feature.',
      },
      pageSize: {
        type: 'number',
        default: 20,
        writable: true,
        apply: 'live',
        public: true,
        env: { name: 'EXAMPLE_PAGE_SIZE', integer: true },
        description: 'Maximum number of items returned per request (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true, // 自动脱敏与加密落库，env 自动继承 secret: true 与可选
        writable: true,
        apply: 'live',
        env: 'EXAMPLE_API_SECRET',
        description: 'Server-only shared secret sealed in the store.',
      },
      defaultProvider: {
        type: 'string',
        writable: true,
        apply: 'live',
        references: 'example.providers',
        description: 'Default provider name under example.providers.',
      },
      ...overrides.fields,
    },
    validate: [validateExample, ...extraValidators],
  });
}

export const exampleConfig: AppConfigFactory<ExampleConfig> =
  defineExampleConfig();
```

### 挂入 `defineServerPlugin({ config })`

在 `server/plugin.ts` 中直接通过 `config` 声明插件自带分区（以及自带的动态变体 `configVariants`），无需建 `templates/`、无需 `tsconfig.templates.json`，也无需在 `package.json` 中额外写配置清单：

```ts
// packages/app-plugin-config-example/server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import {
  exampleConfig,
  httpProviderVariant,
  localProviderVariant,
} from './config.js';
import { ExampleServiceProvider } from './provider.js';
import { settingsRoutes } from './routes.js';

const exampleServerPlugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  baseDir: path.resolve(import.meta.dirname, '..'),
  // 宿主注册插件后自动生效，config check、config env、config manifest 自动识别
  config: {
    example: exampleConfig,
  },
  configVariants: [localProviderVariant, httpProviderVariant],
  serviceProviders: [ExampleServiceProvider],
  routes: [settingsRoutes],
  database: {
    migrations: './database/migrations',
  },
});

export default exampleServerPlugin;
```

- 服务端 `ServiceProvider` 禁止在 `register()` 读取可写分区（会触发 `CONFIG_READ_BEFORE_STORE`），统一在 `boot()` 或每次调用期通过 `this.app.config.get<ExampleConfig>('example')` 读取。`liveMode` 默认 `'read-on-use'`，无需编写订阅代码；仅内存长连接或缓存需要主动重建时，才显式声明 `liveMode: 'subscribe'` 并在 `boot()` 订阅、`shutdown()` 退订。
- `requiredConfigSections` 用于声明**依赖其他插件或框架已有分区**（例如扩展插件依赖 `example` 或 `notification` 分区）；插件通过 `config` 自带的分区会自动注册。

## 第 2 步：客户端读取与纯前端代码配置

### 读取服务端公开配置（`app.config.public`）

在插件客户端模块中扩展 `PublicAppConfig`（并在 `client/plugin.ts` 导入），使宿主与下游插件获得完整类型提示：

```ts
// packages/app-plugin-config-example/client/public-config.ts
import type { ClientApplication } from '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    example: {
      enabled?: boolean;
      pageSize?: number;
    };
  }
}

export function readExamplePublic(app: Pick<ClientApplication, 'config'>) {
  return {
    enabled: app.config.public.get('example.enabled', true),
    pageSize: app.config.public.get('example.pageSize', 20),
  };
}
```

### 按需声明纯前端代码钩子（`defineClientPlugin({ config })`）

如果插件没有纯前端回调钩子或客户端插件数组，可以完全省略这一步。需要提供可被宿主按需覆写的纯前端默认值与回调函数时，对称地挂到 `defineClientPlugin({ config })`：

```ts
// packages/app-plugin-config-example/client/config.ts
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-client';

export interface ExampleClientItem {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly summary: string;
}

export interface ExampleClientConfig {
  readonly labelPrefix?: string;
  readonly minQueryLength?: number;
  readonly formatTitle?: (item: ExampleClientItem) => string;
}

declare module '@nocobase/app-client' {
  interface ClientAppConfig {
    example: ExampleClientConfig;
  }
}

export function defaultFormatTitle(item: ExampleClientItem): string {
  return item.title.trim();
}

export const defaultExampleClientConfig: AppConfigFactory<ExampleClientConfig> =
  defineAppConfig<ExampleClientConfig>(() => ({
    labelPrefix: 'Example',
    minQueryLength: 2,
    formatTitle: defaultFormatTitle,
  }));

export function defineExampleClientConfig(
  factory: AppConfigFactory<ExampleClientConfig> = defaultExampleClientConfig,
): AppConfigFactory<ExampleClientConfig> {
  return defineAppConfig(factory);
}
```

在 `client/plugin.ts` 中通过 `config` 注册默认配置，并将设置页挂载到「系统设置 › 应用」分类下：

```ts
// packages/app-plugin-config-example/client/plugin.ts
import {
  defineClientPlugin,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';
import { SlidersHorizontal } from 'lucide-react';
import { exampleSettingsPageAccess } from '../shared/access.js';
import { defaultExampleClientConfig } from './config.js';
import locales from './locales/index.js';
import './public-config.js';
import serviceProviders from './service-provider.js';

const exampleClientPlugin: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-config-example',
  locales,
  // 零模板默认配置，合并优先级低于宿主 client/config/index.ts 与服务端 client.*
  config: {
    example: defaultExampleClientConfig,
  },
  serviceProviders,
  routes: defineSystemSettingsRoutes([
    {
      name: 'exampleSettings',
      parent: SYSTEM_SETTINGS_CATEGORIES.application,
      path: '/example',
      auth: 'required',
      authz: exampleSettingsPageAccess,
      navigation: {
        title: 'navigation.title',
        description: 'navigation.description',
        icon: SlidersHorizontal,
        order: 250,
      },
      breadcrumb: { title: 'navigation.title' },
      componentLoader: () => import('./pages/settings-page.js'),
    },
  ]),
});

export default exampleClientPlugin;
```

## 第 3 步：零模板接入验证、宿主覆写与商业版接管

### 宿主零模板接入与真实运行效果

在宿主应用中仅需注册插件入口（宿主 `server/config/` 与 `client/config/` 目录下**无需新增任何 `example.ts` 模板文件**）：

```bash
pnpm nocobase plugin register @nocobase/app-plugin-config-example --no-install
pnpm nocobase config check --strict
pnpm nocobase config manifest --section example
pnpm nocobase config env
```

启动应用后，打开「系统设置 › 配置示例」，即可开箱体验只读静态参数、在线热更新、密文 `[redacted]` 轮换、默认提供者绑定以及右侧实时预览：

![系统设置 › 配置示例（基础设置）：宿主未创建任何配置模板文件即可完整运行，左侧展示服务端只读与热更新参数，右侧同时展示服务端公开配置与客户端配置钩子预览](/assets/develop/configuration/plugin-example-basic-zh.png)

此时运行 `pnpm nocobase config manifest --section example`，可以看到配置系统已自动识别插件的全部字段、公开通道、密文与动态变体：

```json
{
  "schemaVersion": 1,
  "sections": {
    "example": {
      "bootstrap": false,
      "writable": ["providers.*.type", "enabled", "pageSize", "apiSecret", "defaultProvider"],
      "liveMode": "read-on-use",
      "secret": ["apiSecret"],
      "public": ["enabled", "pageSize"],
      "variants": {
        "providers.*": {
          "by": "type",
          "fields": {
            "local": ["enabled", "prefix"],
            "http": ["enabled", "endpoint", "apiKey"]
          }
        }
      },
      "dynamicEntries": {
        "providers.*": {
          "keyPattern": "^[a-z][a-z0-9-]*$",
          "reserved": ["default"],
          "isolated": true
        }
      }
    }
  }
}
```

`pnpm nocobase config env` 中也会自动列出插件声明的全部环境变量：

```text
○ EXAMPLE_API_SECRET   example.apiSecret — Server-only shared secret sealed in the store.  [secret]
○ EXAMPLE_ENABLED      example.enabled — Enable or disable the example feature.
○ EXAMPLE_PAGE_SIZE    example.pageSize — Maximum number of items returned per request (1-100).
○ EXAMPLE_TIMEOUT_MS   example.timeoutMs — Request timeout in milliseconds (100-30000). Changing it requires a restart.
```

### 宿主按需覆写与合并优先级

只有当宿主确实需要定制默认值、规则或前端钩子时，才在宿主对应目录手动创建同名分区文件并挂入 `index.ts`：

- **覆写客户端代码钩子（宿主 `client/config/example.ts`）**：导出 `defineExampleClientConfig(() => ({ formatTitle: (item) => \`[\${item.id}] \${item.title}\` }))`，未覆写字段自动保留插件默认值。
- **覆写服务端分区（宿主 `server/config/example.ts`）**：
  - 导出无 `.rules` 的轻量工厂 `defineAppConfig(() => ({ pageSize: 50 }))` 时，仅深度覆写默认值并完整保留插件自带的 `fields`、`env`、`public`、`secret`、`writable` 与 `validate`；
  - 导出带 `.rules` 的完整工厂 `defineExampleConfig({ ... })` 时，由宿主完整接管该分区规则与校验器（不会重复执行校验）。

合并优先级（从低到高）：
- **服务端**：`插件 config < 宿主 server/config/ < config.yml < 数据库在线存储 < 环境变量 < 单进程内存覆写`
- **客户端**：`插件 config < 宿主 client/config/ < 服务端 client.*（外壳已声明项）`

### 冲突保护与商业版接管（`replaces`）

两个普通插件声明同一个分区名会直接启动报错。如果衍生插件或商业版插件需要接管基础插件的同名分区（例如增加商业版字段与校验），在 `defineServerPlugin({ config })`（客户端对称使用 `defineClientPlugin({ config })`）中用 `replaces` 显式声明即可，无需操作宿主文件：

```ts
// packages/app-plugin-config-example-pro/server/plugin.ts
export default defineServerPlugin({
  packageName: '@acme/app-plugin-config-example-pro',
  baseDir: path.resolve(import.meta.dirname, '..'),
  config: {
    example: {
      factory: defineExampleProConfig(),
      replaces: '@nocobase/app-plugin-config-example',
    },
  },
  serviceProviders,
  routes,
});
```

无论基础插件与扩展插件谁先注册，接管方都会确定性胜出；卸载扩展插件后自动退回基础插件自带分区，宿主自有覆写始终拥有最高优先级。

## 插件设置页与接口约束

插件向管理员开放后台在线编辑时，复用 [服务端配置](../../app/server/configuration.md) 中的 `sectionSettings()`（自动完成脱敏、`config.store.type: none` 只读降级、字段白名单、跳过 `[redacted]`、乐观锁校验与 `ApiError` 映射），并遵守三条插件边界：

- **系统设置 vs 个人设置**：应用级可写配置通过 `defineSystemSettingsRoutes()` 挂入系统设置（见 [客户端扩展](client.md)），并在服务端 `boot()` 通过 `authz.resources.define()` 注册权限；个人习惯通过 `definePersonalSettingsRoutes()` 写入用户偏好而非 `AppConfig`。
- **反馈与审计**：前端提交统一通过 `useToaster()` 反馈结果（失败时搭配 `errorToastOptions(error)`）；写入路由标注 `describeAudit(false)`（`@nocobase/audit`）避免与配置服务自身的脱敏审计重复，读取路由可在 `describeRoute()` 声明 `'x-agent-read-opt-out'`。
- **严禁泄漏明文密钥**：响应数据始终只来自脱敏后的 `settings.read()` / `config.items()`，切勿把 `layers({ redacted: false })` 发往客户端。

## 动态命名条目与跨插件变体扩展

### 插件内动态条目组与跨字段引用保护

当插件需要管理多组同构或异构命名条目（例如 `@nocobase/app-plugin-config-example` 中的 `example.providers.*`，支持 `local` 与 `http` 两类变体）时，结合 `dynamicEntries`、`variants`、`defineConfigVariant()` 与 `references` 声明，路由中配合 `namedEntryConfig()` 与 `findConfigReferences()` 使用：

```ts
// packages/app-plugin-config-example/server/config.ts
import {
  defineConfigVariant,
  type NormalizedConfigVariant,
} from '@nocobase/app-server/config';

export const localProviderVariant: NormalizedConfigVariant =
  defineConfigVariant({
    section: 'example',
    group: 'providers.*',
    variant: 'local',
    fields: {
      enabled: { type: 'boolean', writable: true },
      prefix: {
        type: 'string',
        writable: true,
        description: 'Optional key prefix used by the local provider.',
        examples: ['app_', 'demo_'],
      },
    },
  });

export const httpProviderVariant: NormalizedConfigVariant = defineConfigVariant(
  {
    section: 'example',
    group: 'providers.*',
    variant: 'http',
    fields: {
      enabled: { type: 'boolean', writable: true },
      endpoint: {
        type: 'string',
        required: true,
        writable: true,
        description: 'Remote HTTP provider endpoint URL.',
      },
      apiKey: {
        type: 'string',
        secret: true,
        writable: true,
        description: 'API key sent to the remote HTTP provider.',
      },
    },
    validate(entry, context) {
      if (
        typeof entry.endpoint !== 'string' ||
        !/^https?:\/\/\S+$/u.test(entry.endpoint.trim())
      ) {
        context.error('endpoint', 'must be an http:// or https:// URL.');
      }
    },
  },
);
```

在 `defineExampleConfig()` 中启用 `dynamicEntries`、`variants` 与 `defaultProvider.references: 'example.providers'` 后，管理员即可在「命名提供者」标签页在线新增、切换不同变体表单并受引用保护地删除条目：

![系统设置 › 配置示例（命名提供者）：在线创建 local（primary）与 http（remote，已设密钥）两类异构命名提供者，并通过 findConfigReferences() 防止误删正在使用的默认提供者](/assets/develop/configuration/plugin-example-providers-zh.png)

> [!TIP]
> 在真实内置产品插件中，例如「系统设置 › 邮箱」的多服务商管理同样基于这套 `dynamicEntries` 与 `variants` 机制实现：
>
> ![内建多变体实践：系统设置 › 邮箱通过同一套动态分组与变体校验管理多种邮件服务商](https://static-docs.nocobase.com/v3/manual/foundation/mail-settings-zh.webp)

### 跨插件扩展宿主动态分组（`configVariants`）

为框架或其他插件已有的动态分组（如 `example.providers.*`、`auth.authenticators.*`、`notification.channels.*`）追加变体时，不要复制宿主配置段，直接导出变体并挂在 `defineServerPlugin({ configVariants })` 上：

```ts
// packages/app-plugin-config-example-webhook/server/plugin.ts
import path from 'node:path';
import { defineConfigVariant } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

export const webhookProviderVariant = defineConfigVariant({
  section: 'example',
  group: 'providers.*',
  variant: 'webhook',
  fields: {
    enabled: { type: 'boolean', default: true, writable: true },
    url: { type: 'string', required: true, writable: true },
    signingSecret: { type: 'string', secret: true, writable: true },
  },
});

export default defineServerPlugin({
  packageName: '@acme/app-plugin-config-example-webhook',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['example'],
  configVariants: [webhookProviderVariant],
  serviceProviders: [],
});
```

`resolveAppRuntime()` 会在加载环境变量与打开配置存储前自动合并所有插件的 `configVariants`。扩展登录方式可直接复用 `@nocobase/app-plugin-authentication/server` 的 `defineAuthenticatorVariant()`。

## 可写配置与密文的升级迁移

管理员在线保存的可写值按完整路径（如 `example.pageSize`）持久化在 `configEntries` 表中。后续版本重命名或移除可写路径，或把旧业务表的存量配置迁入运行时存储时，通过 `@nocobase/app-plugin-config/server/migration` 提供的迁移助手完成（将 `@nocobase/app-plugin-config` 声明在 `peerDependencies`）。

**务必保留迁移默认事务（不要设 `transaction: false`）**，确保数据与 `configMeta.revision` 原子提交；尚未建表的新库会安全返回 `'missing'`：

```ts
// packages/app-plugin-config-example/database/migrations/202702010001_migrate_example_store.ts
import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
  seedConfigStoreEntries,
} from '@nocobase/app-plugin-config/server/migration';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202702010001_migrate_example_store',
  async up(context) {
    // 1. 重命名旧路径（密文自动按旧路径解封再按新路径重封；新路径已有值时返回 'skipped'）
    if (
      (await renameConfigStoreEntry(
        context,
        'example.limit',
        'example.pageSize',
      )) === 'skipped'
    ) {
      await removeConfigStoreEntry(context, 'example.limit');
    }

    // 2. 移除已废弃路径
    await removeConfigStoreEntry(context, 'example.legacyFlag');

    // 3. 如从旧业务表迁入存量配置，敏感路径必须显式标 secret: true
    await seedConfigStoreEntries(context, [
      { path: 'example.apiSecret', value: legacySecret, secret: true, updatedBy: 'migration' },
    ]);
  },
  irreversible: true,
});

export default migration;
```

- 切勿将明文路径直接重命名为密文路径（启动时会报 `CONFIG_STORE_UNSEALABLE`）；`seedConfigStoreEntries()` 省略空值（`null` / `undefined`），默认幂等（已存在时跳过，传 `{ overwrite: true }` 才覆盖），在 `secrets.keys` 未就绪时遇到 `secret: true` 会以 `CONFIG_SECRET_REQUIRES_SEALED_STORE` 中止迁移。

## 验证清单

插件发布前建议覆盖三类测试：

1. **服务端零模板与存储测试**：验证宿主未建模板时 `config check` / `manifest` / `env` 自动生效、「环境变量 > 运行时存储 > 配置文件 > 默认值」优先级、`publicValues()` 不含密钥、`sectionSettings()` 在 `config.store.type: none` 下的只读降级、多变体与 `findConfigReferences()` 删除保护，以及配置存储迁移。
2. **客户端合并与类型安全测试**：验证 `插件 config < 宿主 client/config/ < 服务端 client.*` 优先级、`formatTitle` 钩子覆写、`ClientAppConfig` 路径补全与 `app.config.public` 隔离。
3. **冲突与接管测试**：验证同名分区无 `replaces` 时启动报错、声明 `replaces` 时与注册顺序无关地正确接管、以及宿主 `server/config/` 始终拥有最高覆写权。

## 相关文档

- 应用侧服务端与客户端配置指南：[服务端 › 配置](../../app/server/configuration.md)、[客户端 › 配置](../../app/client/configuration.md)
- 插件服务端与客户端扩展入口：[服务端扩展](server.md)、[客户端扩展](client.md)
- 五层加载模型、对账引擎与默认模板内置配置分区速查：[配置加载机制](../../framework/configuration-loading.md)、[配置项参考](../../reference/configuration.md)
- 企业版门户配置差异与卸载保留语义：[开发门户 › 配置扩展](../../portal/extensions/configuration.md)
