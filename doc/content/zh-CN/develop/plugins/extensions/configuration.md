---
title: 配置扩展
metaDescription: 在 NocoBase 3 插件中区分服务端配置工厂、客户端插件选项与插件数据表，配置 nocobase.appConfig 自动接线与 replaces，扩展宿主动态变体，并通过 @nocobase/app-plugin-config/server/migration 安全迁移可写配置。
---

在 NocoBase 3 中，配置文件与最终组合入口始终归宿主应用所有，插件通过无副作用的配置工厂、清单声明与自有设置接口参与配置体系。`defineAppConfig()`、`writable`、`apply` 与 `planLeafPatch` 等基础用法已在[自定义配置](../../app/configuration.md)中说明；本页聚焦**插件包独有的封装、自动接线、宿主变体扩展与升级迁移契约**。

## 插件中的三类配置边界

编写插件前，先区分参数属于哪一类边界，不要把所有选项都塞进同一个地方：

| 配置类型 | 归属与入口 | 适用场景 |
| --- | --- | --- |
| **服务端运行配置（`AppConfig` 分区）** | 插件导出 `defineAppConfig()` 工厂，宿主通过 `server/config/<name>.ts` 装配 | 部署环境参数、凭据、开关、可热更新全局策略、多后端选择 |
| **客户端插件工厂选项** | `create<Name>ClientPlugin(options)` 代码参数 | 前端纯编译期/装配期行为（如隐藏某个入口、替换默认跳转路径），不进入 `config.yml` |
| **插件自有业务数据表** | 插件 `database/migrations/` 建表 | 多记录实体（规则集、模板、账号映射、按角色/项目隔离的配置数据） |

插件不得在代码里直接读写 `config.yml` 或散落读取 `process.env`，也不得假定宿主必然开启了运行时数据库存储。

## 导出配置工厂与自动接线

当插件需要独立的配置分区时，采用**纯配置工厂 + `templates/server/config/*.ts` + `nocobase.appConfig`** 模式，使 `pnpm nocobase plugin register` / `unregister` 能自动完成宿主接线与清理，无需用户手工改写 `server/config/index.ts`。

### 编写无副作用配置工厂与模板

在插件内单独建立纯配置模块（如 `server/config.ts`），并在 `package.json` 的 `exports` 中暴露（通常通过 `./server` 或独立 `./config`）。导入该模块不得启动连接、访问数据库或直接读取 `process.env`：

```ts
// server/config.ts
import {
  defineAppConfig,
  envInteger,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface ReportsConfig {
  readonly defaultPageSize: number;
  readonly exportTimeoutMs: number;
}

export function defineReportsConfig(
  overrides: Partial<ReportsConfig> = {},
): AppConfigFactory<ReportsConfig> {
  return defineAppConfig<ReportsConfig>({
    defaults: {
      defaultPageSize: overrides.defaultPageSize ?? 50,
      exportTimeoutMs: overrides.exportTimeoutMs ?? 30_000,
    },
    fields: {
      defaultPageSize: {
        type: 'number',
        description: 'Default row count per report page.',
        examples: [20, 50, 100],
      },
      exportTimeoutMs: {
        type: 'number',
        description: 'Maximum export execution time in milliseconds.',
      },
    },
    writable: ['defaultPageSize'],
    apply: {
      defaultPageSize: 'live',
      exportTimeoutMs: 'restart',
    },
    public: ['defaultPageSize'],
    env: {
      REPORTS_DEFAULT_PAGE_SIZE: envInteger('defaultPageSize'),
      REPORTS_EXPORT_TIMEOUT_MS: envInteger('exportTimeoutMs'),
    },
    validate(value, context) {
      if (!Number.isInteger(value.defaultPageSize) || value.defaultPageSize < 1) {
        context.error('defaultPageSize', 'Expected a positive integer.');
      }
      if (!Number.isInteger(value.exportTimeoutMs) || value.exportTimeoutMs < 1_000) {
        context.error('exportTimeoutMs', 'Expected at least 1000 ms.');
      }
    },
  });
}

export const reportsConfig: AppConfigFactory<ReportsConfig> = defineReportsConfig();
```

再在插件包内创建薄模板文件 `templates/server/config/reports.ts`：

```ts
// templates/server/config/reports.ts
import { reportsConfig } from '@acme/app-plugin-reports/server';

export default reportsConfig;
```

同时增加 `tsconfig.templates.json` 并纳入插件的 `typecheck` 脚本，确保模板文件不会随版本演进而失配：

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": { "noEmit": true },
  "include": ["templates/**/*.ts"]
}
```

### 配置 nocobase.appConfig、templates 与 replaces

在插件的 `package.json` 中把 `templates` 加入发布 `files`，并在 `nocobase.appConfig` 声明分区名与目标文件路径：

```json
{
  "name": "@acme/app-plugin-reports",
  "files": ["client", "server", "shared", "dist", "templates", "README.md"],
  "nocobase": {
    "appConfig": {
      "namespace": "reports",
      "configFile": "server/config/reports.ts"
    }
  }
}
```

规则与行为如下：

- `namespace` 必须是 camelCase 分区名（正则 `/^[a-z][A-Za-z0-9]*$/u`），对应 `config.yml` 顶级键与 `server/config/index.ts` 中的属性名。
- `configFile` 必须是 `server/config/` 下的 kebab-case `.ts` 文件（不能是 `server/config/index.ts`），其源模板固定位于 `templates/<configFile>`。
- **商业扩展替换社区插件分区（`replaces`）**：如果当前插件接管另一个插件的同一配置分区（例如商业扩展替换社区版分区），声明 `"replaces": "@acme/app-plugin-reports"`。执行 `pnpm nocobase plugin register` 时，CLI 会自动接管该配置段而不会误报分区冲突。
- **自动接线与清理**：`pnpm nocobase plugin register` 会把模板复制到应用 `server/config/<name>.ts` 并向 `server/config/index.ts` 的 `defaultAppConfigs({ ... })` 追加导入与条目；`pnpm nocobase plugin unregister` 仅在文件未被用户改写时自动移除（保留用户自定义配置）。

### 声明 requiredConfigSections 兜底校验

即使配置了 `nocobase.appConfig`，插件仍应在 `defineServerPlugin()`（或 `ServiceProvider` 静态属性）上声明 `requiredConfigSections`：

```ts
import path from 'node:path';
import { defineServerPlugin } from '@nocobase/app-server/plugins';
import { ReportsProvider } from './provider.js';

export const reportsServerPlugin = defineServerPlugin({
  packageName: '@acme/app-plugin-reports',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['reports'],
  serviceProviders: [ReportsProvider],
});
```

这样如果宿主手动编辑 `server/config/index.ts` 意外漏掉了该分区，`pnpm nocobase config check` 会在启动前直接精准报错。凡声明了非默认模板内置 `requiredConfigSections` 的插件，应同步提供 `nocobase.appConfig` 与 `templates/server/config/*.ts`，保证 `plugin register` 能够自动接线。

## 服务端读取与客户端公开配置契约

服务端插件在 `ServiceProvider.boot()` 或业务服务中通过 `this.app.config.get<ReportsConfig>('reports')` 读取自身分区，切勿在 `register()` 读取 `writable` 分区（会触发 `CONFIG_READ_BEFORE_STORE`）。

若插件通过 `defineAppConfig({ public: ['defaultPageSize'] })` 向浏览器暴露了配置项，应在插件客户端入口（例如 `client/index.ts`）随包附带 `PublicAppConfig` 模块声明合并，使宿主与下游插件无需手动补类型即可获得完整类型推导：

```ts
// client/index.ts
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    reports?: {
      readonly defaultPageSize?: number;
    };
  }
}
```

客户端插件内部统一通过 `app.config.public.get('reports.defaultPageSize')` 读取服务端公开值，不得自行请求未受保护接口搬运配置，也不得把服务端配置塞进 `client.*`。

## 插件设置页面与防御式路由

插件需要向管理员提供在线编辑体验时，由插件自身提供设置页面与设置接口，不依赖任何中央总表。

### 区分系统设置与个人设置入口

在插件客户端路由中按职责注册到对应区域（详见[客户端扩展](client.md)）：

- **应用级可写配置**：使用 `defineSystemSettingsRoutes()` 注册到系统设置菜单，面向具备对应管理权限的管理员。
- **个人偏好配置**：使用 `definePersonalSettingsRoutes()` 注册到个人设置，读写用户偏好而非 `AppConfig`。

### 在插件路由中读写可写配置

插件可能会运行在关闭了运行时存储（`config.store.type: none`）或未注册 `@nocobase/app-plugin-config` 的宿主应用中，因此插件设置路由必须具备**防御式退化能力**：

1. **读接口检查可选方法**：读取 `app.config.revisions?.().store`、`app.config.status?.()` 与 `app.config.items?.()`；当 `status?.store.name === 'none'` 或 `app.config.update` 不存在时，仍正常返回当前生效值与 `storeEnabled: false`、`editable: false`，让前端清晰渲染只读态而非抛出 500。
2. **写接口统一用 `planLeafPatch` / `namedEntryConfig` + `toApiError`**：
   - 使用 `planLeafPatch(app.config, 'reports', patch)` 与 `commitNamedEntryChanges(app.config, plan, { expectedRevision, actor, dryRun })`，自动处理 `[redacted]` 占位跳过、`null`/基线回退为 `unset` 与修订号并发检查。
   - 删除动态条目之前调用 `findConfigReferences(app.config, group, name)` 拦截被其他分区引用的条目。
   - 捕获异常后转发 `(await app.config.toApiError?.(error)) ?? error`，兼容无 `ConfigCapabilityProvider` 的最小测试环境。
3. **不回显明文密钥**：读接口直接返回 `app.config.items()` 已脱敏的值，切勿调用 `layers({ redacted: false })` 并把结果发往客户端。

## 扩展多后端与宿主动态变体

### 后端选择模式（default 与 backends）

如果插件支持多个可插拔底层驱动（如不同存储、队列或外部平台适配器），推荐采用与内置模块一致的 `default` + `backends`（或命名映射）结构，并在 `ServiceProvider.register()` 中暴露注册表 Token 供其他插件注册驱动实现：

```yaml
reports:
  default: local
  backends:
    local:
      driver: fs
      dir: storage/reports
    s3:
      driver: s3
      bucket: acme-reports
```

基础插件只校验自身已知的驱动字段；第三方驱动插件通过下面的变体机制补充各自驱动的字段规则与校验逻辑。

### 使用 defineConfigVariant 扩展宿主条目

如果插件需要为**其他插件或框架已有的动态命名条目组**新增一种变体类型（例如为 `auth.authenticators.*` 增加飞书登录，或为 `notification.channels.*` 增加飞书私信通道），不要修改宿主分区源码，而是使用 `defineConfigVariant()` 声明变体，并挂在 `defineServerPlugin({ configVariants: [...] })` 上：

```ts
import path from 'node:path';
import { defineConfigVariant } from '@nocobase/app-server/config';
import { defineServerPlugin } from '@nocobase/app-server/plugins';

export const feishuChannelVariant = defineConfigVariant({
  section: 'notification',
  group: 'channels.*',
  variant: 'feishu',
  fields: {
    enabled: { type: 'boolean', default: true, writable: true },
    authenticator: {
      type: 'string',
      required: true,
      writable: true,
      // 声明跨分区引用：当管理员尝试删除对应认证器时，findConfigReferences 会自动发现此依赖
      references: 'auth.authenticators',
      description: 'The Feishu authenticator whose app sends messages.',
    },
    appSecret: {
      type: 'string',
      secret: true,
      writable: true,
    },
  },
  validate(entry, context) {
    if (!entry.authenticator) {
      context.error('authenticator', 'Select an existing Feishu authenticator.');
    }
  },
});

export const feishuServerPlugin = defineServerPlugin({
  packageName: '@acme/app-plugin-feishu',
  baseDir: path.resolve(import.meta.dirname, '..'),
  configVariants: [feishuChannelVariant],
  serviceProviders: [/* ... */],
});
```

`resolveAppRuntime()` 会在合并分区规则后自动调用 `registerPluginConfigVariants()` 合并全部插件变体。变体内的 `writable`、`secret`、`aliases`、`references` 与 `validate` 均局部作用于该 `variant`（鉴别键值匹配时生效），不会污染宿主分区或其他变体。

## 升级迁移可写配置与存量密钥

一旦插件把配置字段开放为 `writable`，管理员保存到数据库 `configEntries` 的覆盖值就会在应用升级时留存。如果后续版本重命名或删除了可写字段，或者把旧插件表里的配置迁入 `AppConfig` 存储，务必在插件的数据库迁移中使用 `@nocobase/app-plugin-config/server/migration` 提供的辅助函数（注意子路径为 `/server/migration`，而非 `/server`）。

这些辅助函数直接操作存储表并在事务内锁定 `configMeta.revision`，不依赖运行时配置声明加载；若应用尚未创建配置存储表，则返回 `'missing'` 安全跳过。

### 重命名与移除可写路径

```ts
import {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
} from '@nocobase/app-plugin-config/server/migration';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '20260401000000-migrate-reports-config',
  async up(context) {
    // 1. 重命名可写路径：若为密文，会使用应用 secrets.keys 以旧路径解封再以新路径重封
    //    默认不覆盖已存在于新路径的值（返回 'skipped'）；传 { overwrite: true } 可强制覆盖
    await renameConfigStoreEntry(
      context,
      'reports.pageSize',
      'reports.defaultPageSize',
    );

    // 2. 移除已废弃的可写路径（密文无需解封即可直接删除）
    await removeConfigStoreEntry(context, 'reports.legacyMode');
  },
  irreversible: true,
});
```

### 从插件表回填到配置存储（支持密文）

如果旧版本插件把设置存在自己的数据表中，升级改用运行时配置存储时，调用 `seedConfigStoreEntries()` 把历史数据一次性迁入配置存储：

```ts
import { seedConfigStoreEntries } from '@nocobase/app-plugin-config/server/migration';
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '20260402000000-seed-reports-config-store',
  async up(context) {
    const legacy = await loadLegacySettings(context);
    if (!legacy) return;

    await seedConfigStoreEntries(context, [
      {
        path: 'reports.defaultPageSize',
        value: legacy.pageSize,
        updatedBy: legacy.updatedBy,
      },
      {
        path: 'reports.webhookSecret',
        value: legacy.webhookSecret,
        // 迁移执行时没有配置声明，所有敏感路径必须显式标记 secret: true 才会加密入库
        secret: true,
        updatedBy: legacy.updatedBy,
      },
    ]);
  },
  irreversible: true,
});
```

使用 `seedConfigStoreEntries()` 时留意三条规则：

- 任何敏感路径必须显式传入 `secret: true`，函数会通过 `secretsServiceToken` 结合该完整路径 `aad: [path]` 加密后写入 `sealedValue`；若未配置有效 `secrets.keys`，迁移会以 `CONFIG_SECRET_REQUIRES_SEALED_STORE` 失败并保留现场。
- `value` 不可为 `null` 或 `undefined`（无覆盖值时直接省略该条目即可）。
- 默认幂等安全（已存在路径返回 `'skipped'`，不覆盖管理员后来保存的值）；同一批条目不可包含重复 `path`。

## 验证与测试

插件发布前，按以下清单验证配置声明与接线：

1. **插件自检与模板类型检查**：运行 `pnpm --filter <pkg> check`，并确保插件 `typecheck` 覆盖 `tsconfig.templates.json`。
2. **宿主集成验证**：在测试应用中执行 `pnpm nocobase plugin register <pkg>` 后运行：

```bash
pnpm nocobase config check --strict
pnpm nocobase config manifest --json
pnpm nocobase config env
```

3. **降级与迁移单测**：在 Vitest 测试中分别验证 ① `config.store.type: none` 时设置路由平滑降级只读，② `writable` 热更新与 `subscribe` 生效，③ 重命名/回填迁移对明文与密文均正确推进 `revision`。

## 相关文档

- 应用侧自定义配置、读取与受保护设置路由编写：[自定义配置](../../app/configuration.md)
- 五层合并、对账引擎、加密存储与自定义配置中心扩展：[配置加载机制](../../framework/configuration-loading.md)
- 默认模板全部配置段、环境变量与错误码：[配置项参考](../../reference/configuration.md)
- 插件服务端与数据库迁移扩展：[服务端扩展](server.md)、[数据库扩展](database.md)
