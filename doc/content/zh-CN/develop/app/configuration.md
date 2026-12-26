---
title: 自定义配置
metaDescription: 在 NocoBase 3 应用中区分 AppConfig 与业务数据表，声明自定义配置段、服务端/客户端/CLI 读取配置、开放运行时 writable 热更新、编写受保护设置接口及开发期验证。
---

开发 NocoBase 3 应用时，经常会遇到“配置类数据”——例如第三方接口密钥、业务限流阈值、界面开关、审批规则、编号模板或数据字典。本页说明如何在应用代码中为这类数据选对存储落点、声明并读取自定义配置段，以及按需向管理员开放运行时在线编辑。

如果你只想在部署时填写 `config.yml`，见[应用配置](../../manual/operations/configuration.md)；如果想了解五层合并与对账引擎的底层实现，见[配置加载机制](../framework/configuration-loading.md)；想查阅默认模板已内置的配置项，见[配置项参考](../reference/configuration.md)。

## 先选落点：配置系统还是业务数据表

不是所有“参数”都应该放进 `AppConfig`。配置存储面向应用级低频配置（总条目上限 `2000`，单值上限 `64 KiB`），先按以下边界做判断：

| 数据特征 | 推荐落点 | 典型例子 |
| --- | --- | --- |
| 按环境变化、连库前就需要，或由运维在 `config.yml` / 环境变量管理 | **静态配置（只读 `AppConfig`）** | 外部服务地址与超时、只读功能开关、第三方只读 Webhook 密钥 |
| 全局唯一参数，运维可配基线，管理员偶尔在线调整且需多实例热同步 | **可写配置（`writable` `AppConfig`）** | 公告分页条数、外部集成凭据、业务通知阈值、命名集成连接（`dynamicEntries`） |
| 高频增删、按部门/用户/项目隔离、需关联查询或审批追踪的业务规则 | **业务数据表（`@nocobase/db`）** | 数据字典、审批流程模板、计费方案、多套导出模板、用户自定义规则 |
| 面向最终用户的个人习惯 | **用户偏好（`userPreferences`）** | 个人语言、配色方案、主题预设、表格列偏好 |

只要数据需要分页检索、与业务表外键关联，或随业务增长可能超过几百条，就应直接建业务数据表，而不是塞进 `AppConfig`。

## 静态与部署期配置

不需要管理员在页面修改的参数，放在只读 `AppConfig` 分区中最稳妥：支持 `config.yml`、环境变量显式映射、启动前校验与脱敏，且不会产生运行期漂移。

### 声明自定义配置段与注册入口

在 `server/config/` 下新建配置段文件，用 `defineAppConfig()` 声明默认值、字段元数据、环境变量映射、脱敏/公开白名单与纯函数校验器。以 `server/config/announcements.ts` 为例：

```ts
import {
  defineAppConfig,
  envBoolean,
  envInteger,
  envString,
} from '@nocobase/app-server/config';

export interface AnnouncementsConfig {
  readonly enabled: boolean;
  readonly pageSize: number;
  readonly webhookSecret?: string;
}

export default defineAppConfig<AnnouncementsConfig>({
  defaults: {
    enabled: true,
    pageSize: 20,
  },
  fields: {
    enabled: {
      type: 'boolean',
      description: 'Whether the announcements banner is enabled.',
    },
    pageSize: {
      type: 'number',
      description: 'Default announcements per page (1 to 100).',
      examples: [10, 20, 50],
    },
    webhookSecret: {
      type: 'string',
      description: 'Shared secret for verifying outbound announcement webhooks.',
    },
  },
  secret: ['webhookSecret'],
  public: ['enabled', 'pageSize'],
  env: {
    ANNOUNCEMENTS_ENABLED: envBoolean('enabled'),
    ANNOUNCEMENTS_PAGE_SIZE: envInteger('pageSize'),
    ANNOUNCEMENTS_WEBHOOK_SECRET: envString('webhookSecret', {
      secret: true,
      required: false,
    }),
  },
  validate(value, context) {
    if (!Number.isInteger(value.pageSize) || value.pageSize < 1 || value.pageSize > 100) {
      context.error('pageSize', 'Expected an integer between 1 and 100.');
    }
  },
});
```

随后把新分区挂进 `server/config/index.ts` 的 `defaultAppConfigs({ ... })`，并在 `config.example.yml` 补充带注释的示例键（注意切勿把真实密钥写进 `config.example.yml`）：

```ts
// server/config/index.ts（保留模板原有的全部内置分区）
import { defaultAppConfigs } from '@nocobase/app-server/config';
import announcements from './announcements.js';
// ... 其他内置分区导入

export default defaultAppConfigs({
  // ... 保留模板原有分区
  announcements,
});
```

声明时注意三条边界：

- 切勿在同一路径同时声明 `public` 与 `secret`（启动校验会直接报错）。
- `validate()` 必须是纯函数：不做网络请求、不写数据库、不在错误文案里拼接敏感值。
- 不要在配置文件里手工写 `${VAR}`——YAML 不会展开环境变量，直接通过 `env` 选项声明映射即可。

### 在服务端读取配置

在服务端 `ServiceProvider`、业务服务或路由中统一通过 `app.config.get<T>(path)` 读取已合并的配置，禁止直接散落读取 `process.env`：

```ts
import type { AnnouncementsConfig } from '../config/announcements.js';

const pageSize = this.app.config.get<number>('announcements.pageSize') ?? 20;
const announcements = this.app.config.get<AnnouncementsConfig>('announcements');
```

对于静态只读配置，可以在 `register()` 或 `boot()` 阶段读取；对于下面章节介绍的可写配置，则必须在 `boot()` 之后或请求处理期读取。

### 在客户端通过双通道读取配置

浏览器端只能拿到服务端显式放行的配置，且分为两条隔离的通道：

- **`app.config.get(path)`（应用界面配置）**：读取 `client/config/` 默认值（默认模板内置 `auth`、`app`、`api`、`systemSettings`、`layout` 五个段；`app-menu.ts` / `settings-menu.ts` / `header-menu.ts` / `menu-icons.ts` 属于代码级导航文件，不经由 `config.yml`）以及服务端 `server/config/client.ts` 下发的覆盖值。
- **`app.config.public.get(path)`（服务端公开配置）**：读取各服务端分区 `public` 白名单放行的路径（如上面 `announcements.enabled` 与 `announcements.pageSize`），外加运行时自动附带的 `i18n.defaultLocale`、`app.displayName` 与 `app.version`。

先在客户端补充 `PublicAppConfig` 类型扩展（例如 `client/config/public.ts`）：

```ts
declare module '@nocobase/app-client' {
  interface PublicAppConfig {
    announcements?: {
      readonly enabled?: boolean;
      readonly pageSize?: number;
    };
  }
}

export {};
```

在组件或客户端服务中按需分别调用对应通道：

```ts
import { useClientApplication } from '@nocobase/app-client';

export function useAnnouncementConfig() {
  const app = useClientApplication();
  const appTitle = app.config.get<string>('app.title');
  const enabled = app.config.public.get('announcements.enabled') ?? true;
  const pageSize = app.config.public.get('announcements.pageSize') ?? 20;
  return { appTitle, enabled, pageSize };
}
```

不要混用两条通道：开发模式下，用 `app.config.get()` 读取服务端 `public` 路径会直接抛错，用 `app.config.public.get()` 读取未在服务端 `public` 声明的路径会输出告警。详见[客户端服务与容器](client/services-and-container.md)。

### 在自定义 CLI 命令中读取配置

在 `cli/commands/` 编写自定义应用命令时，继承 `AppCommand` 并通过 `this.withApp()` 获取应用实例（详见[编写应用命令](cli/app-commands.md)）。`withApp()` 交出的是**已创建但尚未启动**的 `app`，并会在回调结束或抛错时自动清理资源。按命令需要选择三种启动深度：

| 启动深度 | 调用方式 | 能读到什么 |
| --- | --- | --- |
| **1. 仅静态配置（最快）** | 直接读取 `app.config.get(...)` | `defaults` + `deployment`（`config.yml`）+ `env`；不连库，**不包含** `store` 覆盖 |
| **2. 解析服务但不跑生命周期** | 先调用 `app.registerProviders()` | 容器内已注册服务；仍未连库挂载 `store` |
| **3. 完整配置与数据库存储** | 先调用 `await app.start()` | 包含数据库迁移、已挂载的运行时 `store` 覆盖与全部服务 |

```ts
import { AppCommand } from '@nocobase/app-cli';

export default class ShowAnnouncementsConfigCommand extends AppCommand {
  static override description = 'Inspect effective announcements configuration';

  override async run(): Promise<unknown> {
    return this.withApp(async ({ app }) => {
      // 需要读取包含数据库 store 在内的最终生效值时再调用 start()
      await app.start();
      const pageSize = app.config.get<number>('announcements.pageSize');
      this.log(`announcements.pageSize = ${pageSize}`);
      return { pageSize };
    });
  }
}
```

## 运行时可编辑配置

当配置需要允许管理员在线调整（且无需重新发版、自动同步到集群全部实例）时，在 `defineAppConfig()` 中声明可写规则，并在应用自己的管理接口与页面中接入即可。

### 开放 writable、生效模式与动态条目

通过 `writable`、`apply` 与 `liveMode` 明确声明哪些叶子可写入运行时配置库以及如何生效：

```ts
export default defineAppConfig<AnnouncementsConfig>({
  defaults: { enabled: true, pageSize: 20 },
  fields: {
    enabled: { type: 'boolean' },
    pageSize: { type: 'number' },
    webhookSecret: { type: 'string' },
  },
  secret: ['webhookSecret'],
  public: ['enabled', 'pageSize'],
  writable: ['enabled', 'pageSize', 'webhookSecret'],
  // 支持单值 'live' | 'restart' | 'restart-all'，或按路径细分：
  // apply: { enabled: 'live', pageSize: 'live', webhookSecret: 'live' }
  apply: 'live',
  // 默认 'read-on-use'（业务每次读取 app.config.get）；
  // 若有后台长连接/缓存需要主动感知变更，改为 'subscribe' 并注册监听器。
  liveMode: 'read-on-use',
  validate(value, context) {
    if (!Number.isInteger(value.pageSize) || value.pageSize < 1 || value.pageSize > 100) {
      context.error('pageSize', 'Expected an integer between 1 and 100.');
    }
  },
});
```

- **`writable` 必须指向叶子路径**：不要把整个对象路径声明为普通可写项（启动校验会告警）。
- **多套动态命名条目（如多个外部 Webhook 或集成）**：结合 `variants` 与 `dynamicEntries` 声明可动态增删的命名集合，按需设置 `isolated: true` 使单个历史损坏条目不阻断启动或其他条目编辑。
- **切勿同时声明 `bootstrap: true` 与 `writable`**：引导配置在连库之前读取，永远只读。

### 在 boot 中读取与 subscribe 响应热更新

运行时配置库在数据库 Provider 完成迁移后才挂载，因此：

1. **禁止在 `ServiceProvider.register()` 中读取可写分区**——此时 `store` 尚未挂载，框架会记录并报出 `CONFIG_READ_BEFORE_STORE` 告警。
2. 每次请求现读 `app.config.get()` 的模块保持默认 `liveMode: 'read-on-use'` 即可自动吃到最新值。
3. 若服务在内存中维护了客户端实例、连接池或定时参数，将 `liveMode` 设为 `'subscribe'`，在 `boot()` 中读取初始值并订阅变更，在 `shutdown()` 中退订：

```ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AnnouncementsConfig } from '../config/announcements.js';

export class AnnouncementsProvider extends ServiceProvider {
  private unsubscribe?: () => void;

  override async boot(): Promise<void> {
    const initial = this.app.config.get<AnnouncementsConfig>('announcements');
    this.applyRuntimeConfig(initial);

    this.unsubscribe = this.app.config.subscribe<AnnouncementsConfig>(
      'announcements',
      ({ current }) => {
        this.applyRuntimeConfig(current);
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private applyRuntimeConfig(_config: AnnouncementsConfig | undefined): void {
    // 刷新内存客户端或策略缓存；切勿在此回调中调用 app.config.reload() 或 update()
  }
}
```

### 为应用编写受保护的设置接口与页面

NocoBase 3 不提供把全应用所有配置堆在一起的中央设置页或 `/api/config` 通用接口。需要给管理员开放编辑的应用自定义配置，应归属在业务自己的路由（例如 `/api/announcements/settings`）与系统设置页面（`defineSystemSettingsRoutes`）中，并遵循以下标准契约：

- **鉴权与风险分级**：通过 `requirePermission`（并配合 `describeRoute` / OpenAPI 声明）保护读写接口，详见[路由](server/routes.md)与[授权](server/authorization.md)。
- **读视图返回 `revision` 与元数据**：通过 `app.config.items()` 与 `app.config.revisions().store` 向前端提供每项的 `value`（已自动脱敏）、`source`、`editable`、`readonlyReason`、`stored` 与 `baseValue`。
- **写操作使用 `planLeafPatch` + `commitNamedEntryChanges`**：自动跳过未改动的项和 `[redacted]` 密钥占位符，把 `null` 或等于部署基线的值转为 `unset`（避免 `CONFIG_STORE_EQUALS_BASE`），并始终携带 `expectedRevision` 完成乐观锁校验。
- **统一错误转换**：在路由错误处理中把配置异常交给 `(await app.config.toApiError(error)) ?? error`，让框架统一转换为含冲突版本号或只读原因的标准 `ApiError`。

```ts
import {
  commitNamedEntryChanges,
  planLeafPatch,
} from '@nocobase/app-server/config';
import { apiErrorHandler, ApiError } from '@nocobase/app-server/router';

// 在受权限保护的 PATCH /api/announcements/settings 处理器中：
try {
  const plan = planLeafPatch(app.config, 'announcements', {
    enabled: body.enabled,
    pageSize: body.pageSize,
    webhookSecret: body.webhookSecret, // 若前端回传 '[redacted]' 会被自动跳过
  });

  const result = await commitNamedEntryChanges(app.config, plan, {
    expectedRevision: body.revision,
    actor: currentUser.id,
    dryRun: body.dryRun,
  });

  return c.json({
    revision: result.revision,
    takesEffect: result.takesEffect,
    hint: result.hint,
    shadowed: result.shadowed,
  });
} catch (error) {
  const mapped = (await app.config.toApiError?.(error)) ?? error;
  return apiErrorHandler(c, mapped instanceof Error ? mapped : new ApiError({ status: 'INTERNAL', reason: 'INTERNAL_ERROR', message: 'Failed to update settings.' }));
}
```

如果修改了 `apply: 'restart'` 的字段，前端可根据响应中的 `takesEffect`（`'restart'` / `'restartAll'`）提示运维重启，或在具备重启权限与编排器时调用 `app.config.requestRestart({ scope: 'auto', reason, actor })`。

### 编辑动态命名条目与跨分区引用保护

如果自定义配置段包含一组动态命名条目（如 `integrations.webhooks.<name>`），直接复用 `@nocobase/app-server/config` 提供的 `namedEntryConfig()` 与 `findConfigReferences()`，不必手工拼装 `ConfigChange`：

```ts
import {
  findConfigReferences,
  namedEntryConfig,
} from '@nocobase/app-server/config';

const webhooks = namedEntryConfig(app.config, 'integrations.webhooks');

// 1. 列出所有条目及其编辑/删除/重启状态
const entries = webhooks.inspect();

// 2. 新增条目（整项写入）或更新条目（仅改差异叶子；切换 type 鉴别键时走 planCreate 整项替换）
const createPlan = webhooks.planCreate('crm', { type: 'http', url: 'https://crm.example.com/hook', secret: '...' });
await webhooks.commit(createPlan, { expectedRevision, actor: currentUser.id });

// 3. 删除前检查跨分区引用（依赖其他分区在 fields 中声明 references: 'integrations.webhooks'）
const refs = findConfigReferences(app.config, 'integrations.webhooks', 'crm');
if (refs.length > 0) {
  throw new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'ENTRY_IN_USE',
    message: `Referenced by: ${refs.map((ref) => ref.path).join(', ')}`,
  });
}

const deletePlan = webhooks.planDelete('crm');
if (!deletePlan.ok) {
  // reason 为 'notFound' | 'protected' | 'inDeployment' | 'readonly'
  // 声明在 config.yml 或代码默认值中的条目不能从 store 删除，只能重置覆盖值
  throw new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: `CANNOT_DELETE_${deletePlan.reason.toUpperCase()}`,
    message: `Cannot delete entry (${deletePlan.reason}).`,
  });
}
await webhooks.commit(deletePlan, { expectedRevision, actor: currentUser.id });
```

## 开发期校验与常见陷阱

### 校验、预览与环境变量清单命令

新增或修改 `server/config/*.ts` 后，用以下命令验证声明是否完整且无冲突：

```bash
# 校验全部配置段声明、config.yml、环境变量与数据库连接
pnpm nocobase config check --strict

# 导出当前应用完整配置元数据（分区、字段、类型、可写与生效策略）
pnpm nocobase config manifest --json

# 查看当前应用所有已声明环境变量与必填缺失项
pnpm nocobase config env --missing-required
pnpm nocobase config variables --json

# 排查单个路径各层覆盖值与最终生效来源
pnpm nocobase config get announcements.pageSize --explain
```

执行 `pnpm build` 时会自动在 `dist/` 下生成 `dist/config-manifest.json` 与 `dist/variables.json` 供部署系统消费，不会把本地 `.env` 或 `config.yml` 打进构建产物。

### 避坑清单

- **在 `register()` 读取可写分区**：触发 `CONFIG_READ_BEFORE_STORE`，且拿到的是未叠加数据库覆盖的旧值；应挪到 `boot()` 或调用期。
- **设了 `apply: 'live'` + `liveMode: 'subscribe'` 却漏写 `subscribe()`**：应用启动就绪后会产生订阅缺失告警；不需要监听回调的模块保持默认 `liveMode: 'read-on-use'` 即可。
- **用空字符串 `""` 代替 `unset` 恢复默认**：写入空字符串会在 `store` 中留下空值覆盖并压住 `config.yml`；恢复下层值必须用 `{ op: 'unset', path }`（或由 `planLeafPatch` 对 `null` / 基线值自动转换）。
- **把 `config.yml` 或 `.env` 提交进 Git**：只提交 `config.example.yml`；不要在 `config.example.yml` 里填入真实密码或密钥。
- **在代码里直接读取 `process.env`**：会绕过声明清单、`config env`、`dist/variables.json`、脱敏与类型校验，应统一通过 `defineAppConfig({ env })` 映射后从 `app.config.get()` 读取。

## 相关文档

- 运维日常配置 `config.yml` 与密钥轮换：[应用配置](../../manual/operations/configuration.md)
- 插件包如何封装配置工厂、自动接线与升级迁移：[配置扩展](../plugins/extensions/configuration.md)
- 五层加载、对账引擎、加密存储与自定义配置中心扩展：[配置加载机制](../framework/configuration-loading.md)
- 默认模板全部配置分区、环境变量与错误码：[配置项参考](../reference/configuration.md)
- 完整配置命令选项：[命令行参考](../reference/cli.md)
