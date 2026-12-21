---
title: 插件配置与系统设置
metaDescription: 使用 defineAppConfig 声明 NocoBase 3 插件配置，通过 config.public 安全公开浏览器字段，接入运行时数据库配置存储与后端适配器变体，并注册系统设置与个人设置页面。
---

在 NocoBase 3 中，应用负责配置文件与组合入口，插件负责导出带类型且无副作用的配置工厂、声明必需的配置段，并在需要管理员动态编辑时提供自有设置页面和接口。关于应用侧五层配置优先级与 CLI 运维流程，见[配置与密钥](../../app/engineering/configuration-and-secrets.md)。

## 使用 `defineAppConfig` 声明插件配置

通过独立子路径（例如 `@example/app-plugin-reading-list/config`）导出由 `@nocobase/app-server/config` 的 `defineAppConfig()` 创建的配置工厂。导入该模块时不得启动服务或立即读取 `process.env`。

### 默认值、环境变量映射、字段元数据与敏感项

`env`、`public`、`fields`、`writable`、`secret`、`apply` 和 `validate` 中的所有路径都**相对于当前配置段**编写（例如 `pageSize`，而不是 `readingList.pageSize`）。配置段名由接入应用在注册时决定。

```ts
// server/config.ts
import {
  defineAppConfig,
  envInteger,
  envString,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ReadingListConfig {
  readonly pageSize: number;
  readonly integrationKey?: string;
}

export function defineReadingListConfig(): AppConfigFactory<ReadingListConfig> {
  return defineAppConfig<ReadingListConfig>({
    defaults: { pageSize: 20 },
    env: {
      READING_LIST_PAGE_SIZE: envInteger('pageSize', {
        description: '默认每页条数，范围 1 到 100。',
      }),
      READING_LIST_INTEGRATION_KEY: envString('integrationKey', {
        secret: true,
        required: false,
      }),
    },
    fields: {
      pageSize: {
        type: 'number',
        description: '每页展示条数。',
        examples: [10, 20, 50],
      },
    },
    writable: ['pageSize'],
    apply: { pageSize: 'live' },
    liveMode: 'read-on-use',
    public: ['pageSize'],
    validate(value, context) {
      if (
        !Number.isInteger(value.pageSize) ||
        value.pageSize < 1 ||
        value.pageSize > 100
      ) {
        context.error('pageSize', 'must be an integer from 1 to 100.');
      }
      if (
        value.integrationKey !== undefined &&
        typeof value.integrationKey !== 'string'
      ) {
        context.error('integrationKey', 'must be a string.');
      }
    },
  });
}
```

`defineAppConfig()` 常用选项说明：

| 选项 | 作用 |
| --- | --- |
| `defaults` | 静态默认对象，或接收 `runtime`（含 `paths` 和路由上下文）的工厂函数 |
| `env` | 显式环境变量映射（`envString`、`envInteger`、`envBoolean`）；无代码默认值的可选映射应设 `required: false`，避免构建产物 `dist/variables.json` 强制部署时提供 |
| `fields` | 段内路径的清单提示（`type`、`types`、`description`、`enum`、`examples`、`required`、`default`、`advanced`、`references`、`secret: false`），用于文档与编辑器元数据；真正校验仍写在 `validate` 中 |
| `secret` | 段内敏感路径匹配模式（会自动合并带有 `secret: true` 的 `env` 映射）；匹配路径及其子叶子都会被脱敏，并在写入数据库存储时加密封装 |
| `public` | 允许通过 `app.config.public` 下发给浏览器的段内叶子路径白名单 |
| `writable` / `readonly` | `true` 或允许写入运行时配置存储的段内路径模式（`readonly` 用于排除例外；`bootstrap: true` 会禁止整个段写入运行时存储） |
| `apply` / `liveMode` | 决定运行时变更立即生效（`'live'`）、需重启当前实例（`'restart'`，默认），还是需重启全部实例（`'restart-all'`）。`liveMode` 可选 `'subscribe'`（默认）或 `'read-on-use'` |
| `validate` | 接收合并后的最终段值（来自不可信用户输入）。通过 `context.error()` 或 `context.warning()` 报告问题，不得发起网络请求、写盘或把敏感值拼进报错文案 |

以下两条细节最容易踩坑：

- **豁免名称像密钥的普通标量**：如果字段因自身或父级名称被默认按敏感项脱敏（例如 `emailAndPassword.autoSignIn`），可在 `fields` 中对该精确路径声明 `secret: false`，让管理员能够查看其值与完整路径。显式 `secret` 规则与连接串中的凭据仍然优先保护，且 `secret: false` 不会将字段暴露给浏览器。
- **跨版本字段类型演进**：运行时存储写入会保持当前标量类型（否则报 `CONFIG_TYPE_MISMATCH`）。若某字段在版本升级中变更了类型（例如从布尔开关变为图片地址），在 `fields.<path>.types` 中列出全部可接受标量类型（例如 `{ type: 'string', types: ['string', 'boolean'] }`）。若希望无默认值的可选标量支持首次写入存储，请在 `writable` 中列出其精确路径、在 `fields` 中声明 `type` 并校验合并后的值。

### 在应用中声明必需配置段并注册工厂

当插件依赖自己的配置工厂时，在 `defineServerPlugin()` 上声明 `requiredConfigSections`（或在 `ServiceProvider` 上声明 `static readonly requiredConfigSections = ['readingList']`）：

```ts
// server/plugin.ts
import path from 'node:path';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

export default defineServerPlugin({
  packageName: '@example/app-plugin-reading-list',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['readingList'],
  serviceProviders,
  routes,
});
```

消费应用在 `server/config/reading-list.ts` 中导出该工厂，并合入 `server/config/index.ts` 的 `defaultAppConfigs({ ..., readingList })`。即使部署环境的 `config.yml` 已经写了该段的值，也必须注册配置工厂。注册 Server 插件本身不会自动安装配置工厂；未注册时，`pnpm nocobase config check --json` 会在启动前报告 `config-section-missing`。

## 安全公开配置给客户端

Client 插件没有独立的 `config` 贡献位。浏览器读取的配置严格分为两个面：

- **`client.*`（`app.config.get()`）**：应用自有的界面配置（如 `client.app.title`、`client.systemSettings.entry`、`client.personalSettings.openMode`），通过「系统设置 → 外观」编辑，客户端用 `app.config.get('app.title')` 读取。见[配置、外观与多语言](../../app/capabilities/config-appearance-and-i18n.md)。
- **服务端公开字段（`app.config.public.get()`）**：由 Server 配置段通过 `public` 白名单显式放行的叶子路径。给环境变量标 `secret: true` 只是元数据，不能替代 `public` 白名单；切勿通过 API 返回整个配置段。

在插件 Client 入口导入的模块中扩展 `PublicAppConfig`，为应用提供强类型读取：

```ts
// client/public-config.ts
import type { ClientApplication } from '@nocobase/app-client';

declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    readingList: { pageSize?: number };
  }
}

export function readingListPageSize(
  app: Pick<ClientApplication, 'config'>,
): number {
  return app.config.public.get('readingList.pageSize', 20);
}
```

`PublicAppConfig` 的字段应保持可选，因为具体部署可能未下发某个值。公开配置对浏览器完全可见，不能作为权限依据；服务端接口必须独立校验登录与授权。

## 接入运行时配置存储（`@nocobase/app-plugin-config`）

当应用注册了 `@nocobase/app-plugin-config` 且存在默认数据库连接时，运行时配置存储默认使用 `database`（设置 `config.store.type: none` 或 `APP_CONFIG_STORE=none` 可关闭）。该插件使用 `secrets.keys` 加密保存敏感项，并在内部表（`configEntries`、`configMeta`、`configNodes`）中记录配置与在线节点；切勿直接读写这些表。

### 在 `boot()` 及之后读取与订阅

数据库启动迁移与配置存储加载会在业务 Provider 执行 `boot()` 之前完成：

- 可写配置必须在 `boot()` 或更晚阶段读取，切勿在 `register()` 中读取。否则会捕获存储加载前的旧值并触发启动警告。
- 对于 `apply: 'live'` 且 `liveMode: 'subscribe'`（默认）的配置，在 `boot()` 中调用 `app.config.subscribe('readingList', listener)`，并在 `shutdown()` 中取消订阅。监听器在串行配置队列中运行，监听器内部禁止调用 `reload()`、`update()` 或 `attachStore()`。
- 对于 `liveMode: 'read-on-use'`，在业务逻辑执行时直接调用 `app.config.get()`，并编写测试证明 `update()` 后实际行为随之改变。

### 通过插件自有路由读写运行时设置

只有 `client` 与 `i18n` 两个公共配置段共享 `@nocobase/app-plugin-config` 提供的**系统设置 → 外观**页面。其他插件的运行时设置必须由插件自有路由、页面与权限承担，通过 `app.config` 完成读写：

| `app.config` 方法 | 用途 |
| --- | --- |
| `items()`、`namedEntries()`、`status()`、`revisions()` | 读取脱敏后的配置项、来源、可写/锁定状态、待重启路径与当前存储版本 |
| `update(changes, { expectedRevision, dryRun, actor })` | 校验、持久化、应用实时值、向其他实例发通知并写入不含值内容的审计事件 |
| `toApiError(error)` | 将 `update()` 或 `requestRestart()` 抛出的错误转为标准 `/api` 错误（非配置错误返回 `undefined`） |
| `requestRestart({ scope, force, actor })` | 通过已注册的 `restartOrchestratorToken` 请求单实例或全集群重启 |

```ts
// server/routes/settings/update.ts
import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { actionAccess } from '@nocobase/authorization/core';
import { Hono } from 'hono';
import { z } from 'zod';

const UpdateBody = z.strictObject({
  revision: z.string(),
  pageSize: z.number().int().min(1).max(100),
});

export default defineApiRoutes<AppPluginApplication>(({ config, container }) => {
  const authentication = container.resolve(authenticationToken);
  const authorization = container.resolve(authorizationToken);
  const path = 'readingList.pageSize';

  return new Hono<AuthorizationEnv>()
    .onError(async (error, context) =>
      apiErrorHandler((await config.toApiError!(error)) ?? error, context),
    )
    .patch(
      '/readingList/settings',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      authorization.guard(actionAccess('readingList.settings', 'manage')),
      describeAudit(false),
      describeRoute({
        tags: ['Reading list'],
        summary: 'Update reading list settings',
        operationId: 'readingListUpdateSettings',
        responses: {
          200: dataResponse(z.object({ takesEffect: z.string(), hint: z.string() })),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', UpdateBody),
      async (context) => {
        const { revision, pageSize } = context.req.valid('json');
        const { takesEffect, hint } = await config.update!(
          [{ op: 'set', path, value: pageSize }],
          {
            expectedRevision: revision,
            actor: context.get('authz').identity.principal.id,
          },
        );
        return context.json({ data: { takesEffect, hint } });
      },
    );
});
```

编写设置路由时务必遵守以下约束：

- **固定路径与乐观锁**：绝不从请求体直接接受任意配置路径。读取表单时一并返回 `config.status!().revision`，保存时作为 `expectedRevision` 回传；遇到 `409 CONFIG_REVISION_CONFLICT` 后刷新页面状态再由管理员确认合并。
- **可写状态、环境变量遮蔽与敏感项**：仅当 `item.storeWritable` 为 `true` 时开放编辑，否则展示 `item.readonlyReason`。敏感值读取结果为 `[redacted]`，原样传回 `[redacted]` 表示保持现有密文不变。使用 `{ op: 'unset', path }` 清除存储覆盖以回退到部署值或默认值。
- **生效反馈与演练**：传入 `dryRun: true` 可在不落盘、不写审计的前提下校验并预览生效方式。仅当 `takesEffect === 'now'` 时提示已立即生效；对 `'restart'`、`'restartAll'` 和 `'shadowed'`（被环境变量或运行时覆盖遮蔽）展示 `hint`。
- **会话与审计规范**：写操作要求交互登录会话 `requireSignInSession()`，并添加 `describeAudit(false)` 避免与配置服务自身的无值审计记录重复；配置读取 `GET` 路由默认声明 `'x-agent-read-opt-out'` 说明所暴露的管理数据边界。
- **动态命名条目**：当设置页管理动态提供方映射（如 `delivery.providers.*`）时，使用 `@nocobase/app-server/config` 导出的 `namedEntryConfig()`、`planLeafPatch()` 与 `commitNamedEntryChanges()`。切换已有条目的判别字段（如 `type`）时，必须通过 `{ op: 'set', path: entryPath, value: fullEntry }` 整条替换，以便按新变体重算敏感字段加密状态。

### 多实例同步、变更通知与重启协调

每个实例通过 `config.node.id`（`APP_CONFIG_NODE_ID`，留空时自动生成）标识自身并定期上报心跳。某个实例更新存储版本后：

- **变更通知**：`@nocobase/app-server/config` 从 `configNotifierRegistryToken` 解析 `configNotifierToken`。内置 `inProcess` 适配器仅通知当前进程，因此多实例部署在 `pnpm nocobase config status` 中会出现 `CONFIG_NOTIFIER_LOCAL`。集群插件应在 `register()` 中调用 `registry.register(name, factory, { sharing: 'shared' })` 注册跨进程适配器（仅通知版本变更，不携带配置值），由部署通过 `config.notifier.adapter` 选用。
- **轮询兜底**：各实例默认每 `config.sync.pollIntervalMs` 毫秒（`APP_CONFIG_SYNC_POLL_MS`，默认 `30000`，设为 `0` 关闭）轮询一次存储版本。
- **协调重启**：Host 或集群插件从 `@nocobase/app-server/config` 注册 `restartOrchestratorToken`，支持 `app.config.requestRestart({ scope: 'auto' })` 按需重启实例。未注册编排器时调用返回 `CONFIG_RESTART_UNAVAILABLE`，界面应提示管理员手动重启。
- **外部存储后端**：其他插件也可在 `register()` 中向 `configStoreRegistryToken` 注册外部存储后端（若不支持密文封装需声明 `supportsSecrets: false`），并由 `config.store.type` 选用。

### 迁移重命名或删除的可写字段

管理员保存的运行时覆盖按完整应用路径（如 `readingList.pageSize`）持久化。一旦插件重命名或删除某个 `writable` 字段却没有迁移已有记录，旧覆盖会失效并在 `pnpm nocobase config check` 中报 `CONFIG_STORE_ORPHAN`。

应在同一个变更中附带数据库迁移，在 `peerDependencies` 中声明 `@nocobase/app-plugin-config`，从 `@nocobase/app-plugin-config/server/migration` 导入辅助函数，并保留迁移默认事务（切勿设置 `transaction: false`）：

```ts
// database/migrations/202701150001_rename_reading_list_page_size.ts
import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
} from '@nocobase/app-plugin-config/server/migration';
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202701150001_rename_reading_list_page_size',

  async up(context) {
    if (
      (await renameConfigStoreEntry(
        context,
        'readingList.pageSize',
        'readingList.defaultPageSize',
      )) === 'skipped'
    ) {
      await removeConfigStoreEntry(context, 'readingList.pageSize');
    }
    await removeConfigStoreEntry(context, 'readingList.legacyMode');
  },

  async down(context) {
    await renameConfigStoreEntry(
      context,
      'readingList.defaultPageSize',
      'readingList.pageSize',
    );
  },
});

export default migration;
```

- `renameConfigStoreEntry()` 返回 `'renamed'`、`'skipped'`（目标路径已有值且未传 `{ overwrite: true }`）或 `'missing'`（无旧记录或存储表尚未创建）。密文条目会以旧路径解密并按新路径重新封装，需要 `secrets.keys`；切勿把明文字段迁移到敏感路径，否则启动会以 `CONFIG_STORE_UNSEALABLE` 忽略该值。
- `removeConfigStoreEntry()` 可直接删除废弃路径（包括无需解密即可删除的密文条目）。
- `seedConfigStoreEntries(context, entries, { overwrite })` 用于把插件旧表中的普通非 `null` 设置迁入数据库存储，不可用于敏感路径。

迁移测试与校验和机制见[数据库资源、迁移与种子](../server/database-and-migrations.md)。

## 接入后端适配器插件与配置变体

### 严格的 `default` 与 `backends` 结构

应用拥有的 `concurrency`、`jobs` 与 `queue` 配置段只接受 `default` 和 `backends`。内置本地适配器名称固定（Concurrency 为 `mutex`、Jobs 为 `memory`、Queue 为 `inMemory`），所有命名后端统一放在 `backends` 下：

```yaml
concurrency:
  default: local
  backends:
    local:
      adapter: mutex
jobs:
  default: distributed
  backends:
    local:
      adapter: memory
    distributed:
      adapter: redis
      connection:
        host: redis.internal
        port: 6379
queue:
  default: local
  backends:
    local:
      adapter: inMemory
```

编写后端适配器插件（例如 `@nocobase/app-plugin-concurrency-redis`、`@nocobase/app-plugin-jobs-redis` 或 `@nocobase/app-plugin-queue-redis`）时：

1. 直接导入宿主或能力拥有方导出的原始 `ServiceToken`（例如 `@nocobase/app-plugin-concurrency/server` 的 `concurrencyServiceToken`，或 `@nocobase/app-server/jobs` 的 `jobExecutorServiceToken`），切勿自行新建同名 Token，并将拥有方包声明在 `peerDependencies`。
2. 在 `ServiceProvider.register()` 中调用 `registerImplementation('redis', ...)` 注册实现。
3. 当部署选中了未注册插件的后端时必须显式报错，绝不静默降级回本地实现。
4. 为自定义提供方使用独立的驱动名称，避免与内置变体（例如 `caching.providers.*` 的 `memory`）的字段和别名规则冲突。

### 使用 `defineConfigVariant` 扩展命名变体组

当宿主配置段已声明 `variants` 与 `dynamicEntries`（例如 `delivery` 声明了 `variants: { 'providers.*': { by: 'type', fields: {} } }` 和 `dynamicEntries: { 'providers.*': { keyPattern: '^[a-z][a-z0-9-]*$' } }`）时，适配器插件在 `defineServerPlugin()` 中通过 `defineConfigVariant()` 与 `configVariants` 静态声明变体：

```ts
import { defineConfigVariant } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

const relay = defineConfigVariant({
  section: 'delivery',
  group: 'providers.*',
  variant: 'relay',
  fields: {
    'server.host': { type: 'string', required: true, writable: true },
    'server.pin': { type: 'string', required: true, secret: true, writable: true },
    mode: { type: 'string', enum: ['test', 'live'], writable: true },
  },
  validate(entry, context) {
    if (entry.mode === 'live' && !entry.server) {
      context.error('server.host', 'A live relay needs a server.');
    }
  },
});

export default defineServerPlugin({
  packageName: '@example/app-plugin-relay',
  baseDir: import.meta.dirname,
  requiredConfigSections: ['delivery'],
  configVariants: [relay],
});
```

运行时会在加载环境变量映射和打开存储之前收集静态 `configVariants`。新建变体插件不要在 `register()` 或 `boot()` 中调用 `defineSections()`。组不存在、重定义判别字段或变体字段冲突都会导致配置校验失败。

## 注册系统设置与个人设置页面

插件通过 Client 的 `routes` 字段注册设置页：应用级管理页面使用 `defineSystemSettingsRoutes()`（挂载在 `/settings` 下），用户自助页面使用 `definePersonalSettingsRoutes()`（挂载在 `/me` 下）。通用路由规范见[页面、路由与菜单](../client/pages-and-menus.md)。

### 使用 `defineSystemSettingsRoutes` 注册系统设置

`defineSystemSettingsRoutes()` 中的 `path` 相对于 `/settings`（分类名不会出现在 URL 中），顶层页面通过 `@nocobase/app-client/plugins` 的 `SYSTEM_SETTINGS_CATEGORIES` 指定所属分类：

| 常量（`SYSTEM_SETTINGS_CATEGORIES`） | 排序 | 归属内容 |
| --- | --- | --- |
| `account` | 100 | 用户、角色与权限、认证、API 密钥 |
| `ai` | 200 | Agent、模型、运行时、Skills、MCP、用量、知识索引（默认折叠子菜单） |
| `messages` | 300 | 通知、邮箱 |
| `automation` | 400 | 工作流、审批、定时任务 |
| `data` | 500 | 文件存储、数据库 |
| `application` | 600 | 应用名称、Logo、主题、布局、默认语言 |
| `system` | 700 | 插件、配置、集群、日志、部署 |
| `other` | 900 | 未匹配其他分类的兜底分组，不可隐藏 |

```ts
// client/routes.ts
import {
  defineSystemSettingsRoutes,
  pageAccess,
  SYSTEM_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';
import { BookOpen } from 'lucide-react';

export default defineSystemSettingsRoutes([
  {
    parent: SYSTEM_SETTINGS_CATEGORIES.system,
    name: 'readingListSettings',
    path: '/reading-list', // 挂载在 /settings/reading-list
    authz: pageAccess('settings.readingList'),
    navigation: {
      title: 'settings.title',
      description: 'settings.description',
      icon: BookOpen,
    },
    breadcrumb: { title: 'settings.title' },
    componentLoader: () => import('./pages/reading-list-settings.js'),
  },
]);
```

- 受保护的设置页应显式声明 `authz: pageAccess('settings.<key>')`；省略 `authz` 时默认仅允许无受限管理员访问（`'unrestricted'`）。
- 包含多个视图的设置模块应声明 `kind: 'module'` 分组，并把各视图写成带标签页的子路由。插件需要新增业务配置大类时，声明带 `category: true`（需要折叠时加 `submenu: true`）的根分组，并将 `navigation.order` 排在内置分类之间。
- `path` 中不要硬编码 `/main` 或其他部署基路径。

### 使用 `definePersonalSettingsRoutes` 注册个人设置

面向每位已登录用户管理个人偏好、个人 API 密钥或绑定账号的页面，使用 `definePersonalSettingsRoutes()` 挂载到 `/me`：

```ts
import {
  definePersonalSettingsRoutes,
  PERSONAL_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';

export default definePersonalSettingsRoutes([
  {
    parent: PERSONAL_SETTINGS_CATEGORIES.integrations,
    name: 'myMailAccounts',
    path: '/mail-accounts', // 挂载在 /me/mail-accounts
    navigation: { title: 'me.mailAccounts' },
    breadcrumb: { title: 'me.mailAccounts' },
    componentLoader: () => import('./pages/me/mail-accounts.js'),
  },
]);
```

内置个人分类为 `PERSONAL_SETTINGS_CATEGORIES.account`（100）和 `PERSONAL_SETTINGS_CATEGORIES.integrations`（200）。省略 `authz` 时，个人设置页默认向所有已登录用户开放（`auth: 'required'`、`authz: 'skip'`）且不进入角色页面权限树；对应服务端接口必须始终按当前会话用户隔离读写，绝不信任请求参数中的用户 ID。

### 保护设置接口与权限资源

客户端 `authz` 仅控制菜单展示与页面加载。必须在服务端 Provider 的 `boot()` 中注册独立的设置权限资源，并在每个接口上独立守卫：

```ts
import { label } from '@nocobase/i18n';

authz.resources.define({
  id: 'readingList.settings',
  surface: 'settings',
  title: label('readingList.title'),
  usedOn: ['settings.readingList'],
  actions: {
    read: { title: label('readingList.read'), defaultFor: ['settings.readingList'] },
    manage: {
      title: label('readingList.manage'),
      requires: ['read'],
      humanOnly: label('readingList.manageHumanOnly'),
    },
  },
});
```

页面组件应维护一份已保存基线与一份可编辑草稿，用 `useCan()` 控制写操作按钮，防范未保存时误离开，并对真实 `createRouter()` 覆盖匿名（`401`）、只读拒写（`403`）、授权写入与非法入参测试。关于可覆盖的设置页面与接口，见[声明可覆盖单元](ejectable-units.md)和[路由与 HTTP API](../server/routes-and-apis.md)。

## 使用 `config manifest` 与 `config check` 验证

在消费应用根目录核对声明元数据并校验最终生效配置：

```bash
# 查看段规则、knownPaths、变体与 namedEntries
pnpm nocobase config manifest --section readingList

# 校验配置文件、环境变量、存储覆盖与 requiredConfigSections
pnpm nocobase config check --json
pnpm nocobase config check --no-connect --strict

# 追溯单个键的生效来源、锁定状态与优先级
pnpm nocobase config get readingList.pageSize --explain --json

# 演练写入并在被环境变量遮蔽时以失败退出
pnpm nocobase config set readingList.pageSize=30 --target auto --dry-run --fail-on-shadowed

# 检查在线节点版本、通知器状态与待重启路径
pnpm nocobase config status --json
```

`pnpm build` 会把同样的数据写入 `dist/config-manifest.json` 和 `dist/variables.json`（不含任何敏感值）。同时应在插件自动化测试中覆盖环境变量高于文件优先级、`app.config.publicValues()` 不包含敏感字段、非法值被校验拒绝，以及 `app.config.update()` 后的实时行为变化。见[测试与验证](testing-and-verification.md)。
