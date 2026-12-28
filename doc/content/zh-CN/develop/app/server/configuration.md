---
title: 配置
metaDescription: "由浅入深掌握 NocoBase 3 服务端配置：区分配置系统与业务数据表、在 server/config/ 中按字段聚合声明静态配置、通过 public 安全公开给浏览器、按需开启 writable 在线热更新与 sectionSettings() 设置接口。"
---

开发应用服务端时，总会遇到一批不适合写死在代码里、又算不上业务数据表的参数：外部服务的请求超时与签名密钥、模块功能开关、默认分页大小、第三方回调地址等。直接散落读取 `process.env` 既难以在上线前盘点缺失项，又容易在日志或报错中意外泄漏密钥。

NocoBase 3 的配置系统（`AppConfig`）把这类需求收口到统一声明：在 `server/config/` 中**声明一次配置分区**，即可自动获得默认值、`config.yml` 与环境变量显式映射、启动前校验（`config check`）与敏感字段自动脱敏；后续如有需要，还能一行把安全字段公开给浏览器，或开放给管理员在线修改并多实例热同步。

> [!TIP]
> 如果你只是在部署期修改 `config.yml` 与 `.env`，直接看 [使用手册 › 应用配置](../../../manual/operations/configuration.md)；若在开发可复用插件，见 [开发插件 › 配置扩展](../../plugins/extensions/configuration.md)；如需深入理解五层合并、对账引擎与加密存储原理，见 [配置加载机制](../../framework/configuration-loading.md)。

## 先选落点：什么该放进配置系统

不是所有“可调整的数据”都适合放进 `AppConfig`。动手声明前，先按数据特征确认落点：

| 数据特征 | 推荐落点 | 典型例子 |
| --- | --- | --- |
| 按环境变化、连库前就需要，或由运维在 `config.yml` / 环境变量管理 | **静态配置（只读 `AppConfig`）** | 外部服务超时、只读开关、部署期连接参数 |
| 应用级全局参数，运维可配基线，管理员偶尔在线调整且需多实例热同步 | **可写配置（`writable` `AppConfig`）** | 模块开关、默认分页条数、外部集成凭据、多组命名服务（`dynamicEntries`） |
| 高频增删、按部门 / 用户 / 项目隔离、需分页检索或外键关联的业务规则 | **业务数据表（`@nocobase/db`）** | 数据字典、审批流程模板、计费方案、多套导出模板 |
| 面向最终用户的个人习惯 | **用户偏好（`userPreferences`）** | 个人语言、配色方案、主题预设、表格列宽偏好 |

运行时配置存储面向应用级低频参数（总条目上限 `2000`，单值上限 `64 KiB`）。只要数据需要分页查询、与业务表关联，或随业务增长可能超过几百条，就应直接建业务数据表。

## 第一步：声明与读取只读静态配置

下面以一个中性应用分区 **`feature`** 为例，先完成最常用的静态只读配置（支持 `config.yml`、环境变量显式映射、启动前校验与自动脱敏，且不会产生运行期漂移）。

### 1. 在 `server/config/` 新建分区文件

新建 `server/config/feature.ts`，在 `fields` 中把每个字段的类型、默认值、环境变量和脱敏属性写在一起：

```ts
// server/config/feature.ts
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface FeatureConfig {
  readonly timeoutMs?: number;
  readonly enabled?: boolean;
  readonly pageSize?: number;
  readonly apiSecret?: string;
}

const feature: AppConfigFactory<FeatureConfig> = defineAppConfig<FeatureConfig>(
  {
    fields: {
      timeoutMs: {
        type: 'number',
        default: 3_000,
        env: { name: 'FEATURE_TIMEOUT_MS', integer: true },
        description:
          'Request timeout in milliseconds (100-30000). Changing it requires a restart.',
        examples: [1500, 3000, 5000],
      },
      enabled: {
        type: 'boolean',
        default: true,
        env: 'FEATURE_ENABLED',
        description: 'Enable or disable the application feature.',
      },
      pageSize: {
        type: 'number',
        default: 20,
        env: { name: 'FEATURE_PAGE_SIZE', integer: true },
        description: 'Default number of items returned per page (1-100).',
        examples: [10, 20, 50],
      },
      apiSecret: {
        type: 'string',
        secret: true, // 自动脱敏为 [redacted]，类型层禁止同时声明 public: true
        env: 'FEATURE_API_SECRET',
        description: 'Server-only shared secret sealed in the config store.',
      },
    },
    // 启动前纯函数校验（不做网络请求，不访问数据库，不在报错中拼接敏感值）
    validate(value, context) {
      if (
        value.timeoutMs !== undefined &&
        (!Number.isInteger(value.timeoutMs) ||
          value.timeoutMs < 100 ||
          value.timeoutMs > 30_000)
      ) {
        context.error(
          'timeoutMs',
          'must be an integer between 100 and 30000 milliseconds.',
        );
      }
      if (
        value.pageSize !== undefined &&
        (!Number.isInteger(value.pageSize) ||
          value.pageSize < 1 ||
          value.pageSize > 100)
      ) {
        context.error('pageSize', 'must be an integer from 1 through 100.');
      }
    },
  },
);

export default feature;
```

- 字段内 `env` 会按 `type` 自动推导环境变量解析方式，自动继承 `secret: true`，有默认值的字段默认可选；要求严格整数的数值字段传入 `{ name: '...', integer: true }` 即可在解析阶段拦截小数。
- 不要在 `config.yml` 或 `config.example.yml` 里写 `${VAR}`：YAML 不会展开环境变量，直接通过 `env` 声明映射即可。

### 2. 注册进 `server/config/index.ts`

保留模板原有的全部内置分区，将新分区挂进 `defaultAppConfigs({ ... })`（属性名对应 `config.yml` 中的顶级键名），并在 `config.example.yml` 补充带注释示例（不要填入真实密钥）：

```ts
// server/config/index.ts
import { defaultAppConfigs } from '@nocobase/app-server/config';
import feature from './feature.js';
// ... 保留模板原有导入

export default defaultAppConfigs({
  // ... 保留模板原有分区
  feature,
});
```

在 `config.yml` 中按需设置部署基线：

```yaml
# config.yml
feature:
  timeoutMs: 4500
  pageSize: 30
```

### 3. 在服务端读取

在 `ServiceProvider`、领域服务或路由中统一通过 `app.config.get()` 读取，避免在业务代码中直接读取 `process.env`：

```ts
import type { FeatureConfig } from '../config/feature.js';

const timeoutMs = app.config.get<number>('feature.timeoutMs') ?? 3_000;
const feature = app.config.get<FeatureConfig>('feature');
```

对于静态只读配置，在 `register()` 或 `boot()` 阶段均可读取；读取内置配置（例如 `app.publicOrigin`、`i18n.defaultLocale`）使用同一套接口，详见 [配置项参考](../../reference/configuration.md)。在 CLI 命令中按启动深度读取配置见 [编写应用命令](../cli/app-commands.md)。

## 第二步：安全公开给浏览器读取

当浏览器端需要读取某个服务端配置项时（例如功能开关 `enabled` 与默认每页条数 `pageSize`），只需在对应字段增量加上 `public: true`：

```ts
// server/config/feature.ts（仅展示增量变更字段）
fields: {
  timeoutMs: { /* 仅后端使用，不加 public */ },
  enabled: {
    type: 'boolean',
    default: true,
    public: true, // 随首屏 HTML 注入到浏览器的 app.config.public
    env: 'FEATURE_ENABLED',
  },
  pageSize: {
    type: 'number',
    default: 20,
    public: true,
    env: { name: 'FEATURE_PAGE_SIZE', integer: true },
  },
  apiSecret: { /* 标了 secret: true，类型层与启动校验均禁止同时声明 public */ },
}
```

浏览器端读取公开配置与编写纯前端代码钩子的方式见 [客户端 › 配置](../client/configuration.md)。

## 第三步：按需开启在线可写与热更新

只有当配置需要管理员在后台直接保存、且集群多实例自动同步时，才需要开启可写模式。此时配置按五层优先级从低到高覆盖生效：**代码默认值 < `config.yml` < 数据库在线存储 < 环境变量 < 单进程内存覆写**（完整分层与对账机制见 [配置加载机制](../../framework/configuration-loading.md)）。

### 声明 `writable`、`apply` 与订阅热更新

在 `server/config/feature.ts` 中为允许在线编辑的字段增量加上 `writable: true` 与 `apply: 'live'`（省略 `apply` 或显式写 `apply: 'restart'` 时，修改后需重启生效）：

```ts
// server/config/feature.ts（在原声明上增量开启在线可写）
defineAppConfig<FeatureConfig>({
  // 默认 liveMode 为 'read-on-use'；仅当内存缓存了长连接/客户端实例时才声明：
  // liveMode: 'subscribe',
  fields: {
    timeoutMs: {
      /* 保持静态部署参数，不加 writable */
      apply: 'restart',
    },
    enabled: { /* ...原字段声明 */, writable: true, apply: 'live' },
    pageSize: { /* ...原字段声明 */, writable: true, apply: 'live' },
    apiSecret: {
      /* ...原字段声明（含 secret: true）*/,
      writable: true, // 自动使用应用 secrets.keys 加密落库
      apply: 'live',
    },
  },
  validate(value, context) { /* 保留原有校验 */ },
});
```

消费可写配置时遵守两条边界：

1. **禁止在 `ServiceProvider.register()` 中读取可写分区**：此时数据库配置存储尚未挂载，会触发 `CONFIG_READ_BEFORE_STORE` 告警并拿到旧值；一律在 `boot()` 或请求处理期读取。
2. **`liveMode` 默认即为 `'read-on-use'`**：只要业务在每次使用时现读 `app.config.get()`，热更新即自动生效，无需编写订阅代码。仅当服务在内存中缓存了长连接、客户端实例或定时器时，才在分区顶层显式声明 `liveMode: 'subscribe'`，并在 `boot()` 订阅、`shutdown()` 退订（回调内禁止反向调用 `update()` 或 `reload()`）：

```ts
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';
import type { FeatureConfig } from '../config/feature.js';

export class FeatureClientProvider extends ServiceProvider<Application> {
  readonly name = 'app/feature-client';
  private unsubscribe?: () => void;

  override async boot(): Promise<void> {
    this.applyRuntimeConfig(this.app.config.get<FeatureConfig>('feature'));
    this.unsubscribe = this.app.config.subscribe<FeatureConfig>(
      'feature',
      ({ current }) => {
        this.applyRuntimeConfig(current);
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private applyRuntimeConfig(_config: FeatureConfig | undefined): void {
    // 刷新内存客户端或缓存策略
  }
}
```

> [!NOTE]
> 切勿在同一个分区上同时声明 `bootstrap: true` 与 `writable`：引导期配置在连接数据库之前读取，始终只读。

### 使用 `sectionSettings()` 编写受保护设置接口

NocoBase 3 不提供把全应用所有配置堆在一起的通用 `/api/config` 写接口。需要开放编辑的配置应归属在业务自己的路由（例如 `/api/feature/settings`）与系统设置页面中，并挂好认证与管理员授权守卫（详见 [路由](routes.md) 与 [授权](authorization.md)）。

通过 `@nocobase/app-server/config` 提供的 `sectionSettings()` 助手，一次完成脱敏读取、`config.store.type: none` 只读降级、字段白名单过滤、跳过 `[redacted]` 密钥占位符、将 `null` 或基线值转为 `unset`、乐观锁 `expectedRevision` 校验以及标准 `ApiError` 映射（内部已自动调用 `app.config.toApiError()`，无需重复手写 `onError` 转换）：

```ts
// server/routes/feature-settings.ts
import type { Application } from '@nocobase/app-server/application';
import { sectionSettings } from '@nocobase/app-server/config';
import { apiValidator, defineApiRoutes } from '@nocobase/app-server/router';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { Hono } from 'hono';
import { z } from 'zod';

const READ_FIELDS = ['timeoutMs', 'enabled', 'pageSize', 'apiSecret'] as const;
const WRITE_FIELDS = ['enabled', 'pageSize', 'apiSecret'] as const;

const PatchInput = z.object({
  revision: z.string().min(1),
  enabled: z.boolean().optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
  apiSecret: z.string().nullable().optional(),
});

// FEATURE_SETTINGS_READ / FEATURE_SETTINGS_MANAGE 为应用在授权模块声明的功能权限动作
export const featureSettingsRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const readFacade = sectionSettings(app.config, 'feature', {
    fields: READ_FIELDS,
  });
  const writeFacade = sectionSettings(app.config, 'feature', {
    fields: WRITE_FIELDS,
  });

  const router = new Hono();

  router.get(
    '/feature/settings',
    auth.required(),
    authz.guard(FEATURE_SETTINGS_READ),
    async (c) => {
      const canManage = await c.var.authz.can(FEATURE_SETTINGS_MANAGE);
      return c.json({ data: readFacade.read({ canUpdate: canManage }) });
    },
  );

  router.patch(
    '/feature/settings',
    auth.required(),
    authz.guard(FEATURE_SETTINGS_MANAGE),
    apiValidator('json', PatchInput),
    async (c) => {
      const { revision, ...values } = c.req.valid('json');
      const result = await writeFacade.update(values, {
        expectedRevision: revision,
        actor: c.var.authz.identity.principal.id,
      });
      return c.json({
        data: {
          ...readFacade.read({ canUpdate: true }),
          takesEffect: result.takesEffect,
          hint: result.hint,
        },
      });
    },
  );

  return router;
});
```

最后把 `featureSettingsRoutes` 追加到 `server/routes/index.ts` 的导出数组即可对外提供 `/api/feature/settings`。在后台挂载到「系统设置 › 功能配置」并保存后，界面会自动呈现每个字段的生效来源（`deployment`、`defaults`、`store`）、重启标记、密文占位符 `[redacted]` 与实时生效提示：

![系统设置 › 功能配置：左侧展示静态重启参数（来源 deployment）、在线可写开关与每页条数（来源 store）、脱敏接口密钥（[redacted]），右侧同时读取 app.config.public 与 client/config/feature.ts 钩子](/assets/develop/configuration/app-server-feature-settings-zh.png)

- 修改了 `apply: 'restart'` 字段时，前端可根据响应中的 `takesEffect`（`'restart'` / `'restartAll'`）提示运维重启，或在具备重启权限与编排器时调用 `app.config.requestRestart({ scope: 'auto', reason, actor })`。
- 需要更细粒度写入编排时，可直接使用底层的 `planLeafPatch()`、`commitNamedEntryChanges()` 与 `app.config.toApiError()`。

### 管理动态命名条目（如多组 `providers.*`）

如果配置段包含一组可动态增删的命名条目（例如多套外部服务连接），在 `defineAppConfig()` 中配合 `dynamicEntries`、`variants` 与 `references` 声明，并在接口中复用 `namedEntryConfig()` 与 `findConfigReferences()`。完整声明与运行效果见 [开发插件 › 配置扩展](../../plugins/extensions/configuration.md)。

## 开发期校验与 CLI 排查

新增或修改 `server/config/*.ts` 后，可直接用内置 CLI 校验声明、检查公开项、查看环境变量和逐层溯源。

### 1. 校验配置声明与公开清单

```bash
pnpm nocobase config check --strict
```

示例输出（可以看到 `feature.enabled`、`feature.pageSize` 已安全列入 `config.public`，而 `feature.timeoutMs` 与 `feature.apiSecret` 留在服务端）：

```text
Checked /path/to/app/config.yml
Published to the browser (config.public):
  auth.emailAndPassword.enabled = true
  feature.enabled = true
  feature.pageSize = 30
No problems found.
```

### 2. 排查单个路径的逐层覆盖（`--explain`）

例如在代码默认值 `20`、`config.yml` 为 `30`、后台已保存为 `25` 的基础上，临时传入 `FEATURE_PAGE_SIZE=15` 验证优先级：

```bash
FEATURE_PAGE_SIZE=15 pnpm nocobase config get feature.pageSize --explain
```

示例输出完整呈现 4 层来源、最终生效值以及因环境变量接管而只读（`lockedByEnv`）的原因：

```text
feature.pageSize = 15 (FEATURE_PAGE_SIZE)
feature.pageSize:
  defaults: 20
  deployment (config.yml): 30
  store: 25
  env (FEATURE_PAGE_SIZE): 15
  effective: 15 from FEATURE_PAGE_SIZE (lockedByEnv)
  policy: editable=false, apply=live, recommendedTarget=env
Revisions: file=d7b78bebd9c5083c, store=5
```

### 3. 查看已声明环境变量与配置清单

```bash
# 查看应用声明的所有环境变量（标 [secret] 的变量自动脱敏）
pnpm nocobase config env

# 导出单个分区的完整配置元数据（writable、public、secret、apply、liveMode 等）
pnpm nocobase config manifest --section feature
```

`config env` 中与 `feature` 相关的输出片段：

```text
○ FEATURE_API_SECRET   feature.apiSecret — Server-only shared secret sealed in the config store.  [secret]
○ FEATURE_ENABLED      feature.enabled — Enable or disable the application feature.
○ FEATURE_PAGE_SIZE    feature.pageSize — Default number of items returned per page (1-100).
○ FEATURE_TIMEOUT_MS   feature.timeoutMs — Request timeout in milliseconds (100-30000). Changing it requires a restart.
```

执行 `pnpm build` 时会自动在 `dist/` 下生成 `dist/config-manifest.json` 与 `dist/variables.json` 供部署系统消费，不会把本地 `.env` 或 `config.yml` 打进构建产物。

### 避坑要点

- **恢复默认请传 `null` 而非空字符串 `""`**：空字符串会在 `store` 中留下覆盖值并压住 `config.yml`；传 `null` 或与部署基线相同的值时，`sectionSettings()` / `planLeafPatch()` 会自动转为 `unset`。
- **绝不把 `config.yml` 或 `.env` 提交进 Git**：只提交 `config.example.yml`，且不要在示例文件中写入真实密码或密钥。
- **所有环境变量必须经 `defineAppConfig()` 声明**：绕过 `app.config.get()` 直接读取 `process.env` 会脱离 `config env`、`dist/variables.json`、脱敏与类型校验。

## 相关文档

- 浏览器端双通道读取与纯前端代码配置：[客户端 › 配置](../client/configuration.md)
- 运维侧 `config.yml` 配置与主密钥轮换：[使用手册 › 应用配置](../../../manual/operations/configuration.md)
- 插件双端零模板配置、动态变体与升级迁移：[开发插件 › 配置扩展](../../plugins/extensions/configuration.md)
- 门户配置边界与卸载保留语义：[开发门户 › 配置扩展](../../portal/extensions/configuration.md)
- 五层加载、对账引擎、加密存储与多实例同步：[配置加载机制](../../framework/configuration-loading.md)
- 默认模板内置配置分区、环境变量与错误码：[配置项参考](../../reference/configuration.md)
- 完整 CLI 选项：[CLI 命令参考](../../reference/cli.md)
