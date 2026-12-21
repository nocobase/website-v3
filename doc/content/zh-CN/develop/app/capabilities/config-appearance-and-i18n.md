---
title: 动态配置、外观与多语言
metaDescription: 在 NocoBase 3 应用中集成 @nocobase/app-plugin-config（数据库配置存储、app.config.update、外观设置）、@nocobase/app-plugin-i18n 与 @nocobase/app-plugin-foundation。
---

三个预装的应用支撑插件共同提供 NocoBase 3 的动态配置、外观品牌、多语言切换与插件状态诊断能力：

- **`@nocobase/app-plugin-config`**：提供数据库配置存储、多实例配置同步、敏感字段加密密封、可写路径迁移辅助函数，以及 **外观** 设置页（`/settings/appearance`）。
- **`@nocobase/app-plugin-i18n`**：提供运行时语言切换、浏览器与服务端语言偏好同步，以及客户端和服务端统一的命名空间翻译机制。
- **`@nocobase/app-plugin-foundation`**：提供只读的 **系统设置 › 系统 › 插件** 诊断页面（`GET /api/foundation/plugins`），采用与 `pnpm nocobase plugin inspect` 一致的状态分类逻辑。

管理员在界面中配置外观与查看插件状态的说明请参阅[外观设置](../../../manual/foundation/appearance.md)和[插件管理](../../../manual/foundation/plugins.md)；静态配置文件与密钥环总览见[配置与密钥](../engineering/configuration-and-secrets.md)。

## 动态配置与外观设置（`@nocobase/app-plugin-config`）

### 数据库配置存储与 CLI 检查

当 `server/plugins.ts` 注册了 `@nocobase/app-plugin-config/server` 且应用存在默认数据库连接时，动态存储默认启用 `database`（设置 `config.store.type: none` 或 `APP_CONFIG_STORE=none` 可关闭）。写入任何标记为 `secret` 的配置前，必须在所有实例上配置一致的 `secrets.keys`，使其自动加密密封并支持密钥轮换（`pnpm nocobase secrets rotate`）。

使用 CLI 检查配置来源、状态与预览写入：

```bash
pnpm nocobase config check
pnpm nocobase config status --json
pnpm nocobase config get apiKeys.personalMaxDays --explain --json
pnpm nocobase config set apiKeys.idleDisableDays=60 --target store --dry-run
```

切勿直接读写 `configEntries`、`configMeta` 或 `configNodes` 数据表。

### 在插件或业务路由中开放运行时配置

`@nocobase/app-plugin-config` 提供的是运行时存储能力，而非通用配置表单生成器。各插件或功能通过 `defineAppConfig` 声明可写配置项，拥有自己的设置页与权限资源，并在路由中调用 `app.config` 方法：

| `app.config` 方法 | 用途 |
| --- | --- |
| `items()`、`namedEntries()`、`status()`、`revisions()` | 读取脱敏后的生效配置、值来源、待重启状态与当前存储版本号 |
| `update(changes, { expectedRevision, dryRun, actor })` | 校验、落库、热生效、通知其他实例并记录不含明文值的审计事件 |
| `toApiError(error)` | 将配置存储异常（如 `409 CONFIG_REVISION_CONFLICT`）转为标准 `/api` 错误 |
| `requestRestart({ scope, force, actor })` | 在注册了 `restartOrchestratorToken` 时触发多实例协同重启 |

```ts
router.patch(
  '/readingList/settings',
  authentication.required(),
  requireSignInSession(),
  authorization.middleware(),
  allow('manage'),
  describeAudit(false), // config.update() 会自动写入不含明文值的审计事件
  apiValidator('json', z.strictObject({ revision: z.string(), pageSize: z.number().int() })),
  async (context) => {
    const { revision, pageSize } = context.req.valid('json');
    const { takesEffect, hint } = await config.update!(
      [{ op: 'set', path: 'readingList.pageSize', value: pageSize }],
      {
        expectedRevision: revision,
        actor: context.get('authz').identity.principal.id,
      },
    );
    return context.json({ data: { revision: config.status!().revision, takesEffect, hint } });
  },
);
```

动态设置路由关键规范：

- 将请求体映射到固定配置路径，严禁接受客户端传入的任意配置路径。
- 读写时传递 `expectedRevision` 防止并发覆盖（冲突返回 `409 CONFIG_REVISION_CONFLICT`）；仅当 `storeWritable: true` 时开放编辑；仅当 `takesEffect === 'now'` 时才向用户提示已立即生效。
- 命名条目集合（如 `delivery.providers.<name>`）使用 `@nocobase/app-server/config` 导出的 `namedEntryConfig`、`planLeafPatch` 与 `commitNamedEntryChanges` 规划提交。
- 多实例部署如需消除轮询延迟（`config.sync.pollIntervalMs` 默认 `30000` 毫秒），可在 Provider 中向 `configNotifierRegistryToken` 注册共享通知适配器并通过 `config.notifier.adapter` 指定。
- 版本升级中重命名或删除 `writable` 配置项时，需在同一变更中编写迁移，从 `@nocobase/app-plugin-config/server/migration` 导入 `renameConfigStoreEntry`、`removeConfigStoreEntry` 或 `seedConfigStoreEntries`，避免产生 `CONFIG_STORE_ORPHAN` 警告。

### 外观设置（`/settings/appearance`）

`@nocobase/app-plugin-config` 直接提供 `/settings/appearance` 页面与 `/api/config/appearance` 接口，管理 `client`（应用名称、Logo、浏览器图标、外观主题）与 `i18n`（默认语言）两段配置。页面需要 `settings.appearance` 页面权限以及 `config.appearance` 的 `read` / `manage` 操作权限。品牌图片通过 `POST /api/config/appearance/assets` 上传（支持 2 MB 以内的 PNG、JPEG、WebP、SVG 或 ICO，存储在默认磁盘），并通过 `GET /api/config/appearance/assets/<name>` 公开访问。

## 多语言与运行时切换（`@nocobase/app-plugin-i18n`）

### 命名空间与语言列表规则

NocoBase 3 国际化遵循一条核心原则：**命名空间即包名，当前作用域跟随渲染树传递**。

- 应用自有页面自动使用应用命名空间；插件自有页面自动使用该插件的命名空间。
- 若插件导出的组件会被渲染在应用路由下，必须显式传入插件包名：`useTranslation('@nocobase/app-plugin-scheduler')`。仅当插件明确需要复用应用文案时才使用 `@nocobase/i18n` 的 `APP_NS`。
- 界面可选语言完全由应用 `client/locales/index.ts` 与 `server/locales/index.ts` 声明的动态加载器决定（插件自带翻译不会单方面增加可选语言）。`i18n.defaultLocale`（或 `APP_DEFAULT_LOCALE`）只控制默认语言。
- 需改写插件默认文案时，在应用语言文件中以插件包名为键添加 `overrides`，切勿修改插件源码。

### 客户端切换与服务端翻译

```tsx
import { useAppLocale } from '@nocobase/app-plugin-i18n/client';

const { locale, locales, setLocale, switching } = useAppLocale();
```

调用 `setLocale(next)` 会加载命名空间资源、更新页面语言与书写方向、持久化用户偏好（启用 Users 插件时自动存入 `userPreferences` 的 `i18n.locale`），并同步调用 `PUT /api/i18n/locale`（`GET /api/i18n/locales` 返回可选语言；两接口分别可弹出为 `i18nListLocales` 和 `i18nSetSessionLocale`）。启动时借助 `useSyncServerLocale()` 协调浏览器与服务端会话语言。

在服务端：

- **HTTP 请求内**：使用 `@nocobase/i18n/server` 的 `getRequestTranslator(context, NS)`，或抛出 `AppI18nError` 并经 `serializeI18nError` 转换为包含 `reason`、`localizedMessage` 与 `metadata` 的 `ApiError`。
- **请求外（后台任务、邮件、通知）**：解析 `i18nToken`（`@nocobase/app-server/i18n`），确定接收人语言（启用 Users 时调用 `resolveUserLocale`），先执行 `await i18n.ensureLocaleLoaded(locale)`，再调用 `i18n.getFixedT(NS, locale)`（注意命名空间在前）。

完整资源目录与测试方法见[客户端多语言](../client/localization.md)与[服务端多语言](../server/localization.md)。

## 插件状态诊断页（`@nocobase/app-plugin-foundation`）

在 Authentication 与 Authorization 之后注册 `@nocobase/app-plugin-foundation/client`（`foundation()`）和 `@nocobase/app-plugin-foundation/server`，即可获得 **系统设置 › 系统 › 插件**（`GET /api/foundation/plugins`，由 `foundation.plugins` 的 `read` 权限控制；旧地址 `/settings/foundation` 与 `/settings/capabilities` 自动重定向至此）。

该页面与 `pnpm nocobase plugin inspect` 共用 `classifyPluginRegistration`，精确区分 `registered`、`skillsOnly`、`unregistered`、`preinstalled`、`PARTIALLY_REGISTERED`、`REGISTERED_DEV_DEPENDENCY`、`DEPENDENCY_MISSING`、缺失前置依赖、商业版要求（`nocobase.edition`）和 `deprecated` 提示，并提供可复制 CLI 命令。自定义视图可通过 `@nocobase/app-plugin-foundation/client` 的 `usePlugins()` 读取同一数据，或运行 `pnpm nocobase plugin eject foundation plugins` 弹出定制（见[插件弹出与源码覆盖](plugin-eject.md)）。

## 使用场景与 Coding Agent 提示词

### 示例：新增可动态修改的模块配置与多语言文案

```text
请使用 @nocobase/app-plugin-config 和 @nocobase/app-plugin-i18n 为阅读列表模块增加可写配置
readingList.pageSize 及对应设置界面。
通过 defineAppConfig 声明可写字段，在 GET/PATCH 路由中使用 app.config.items()、带
expectedRevision 的 app.config.update()、requireSignInSession()、describeAudit(false)
以及 readingList.settings（read/manage）权限校验。
在 client/locales/ 与 server/locales/ 中补齐 en-US、zh-CN、ja-JP 语义化翻译键（不要用
整句英文作键），运行 pnpm typecheck、pnpm nocobase locales check 与 pnpm nocobase config check，
并验证 CONFIG_REVISION_CONFLICT 与普通用户 403 拒绝。
```

## 开发约束与验证

- **保护动态配置写入与密钥**：写接口必须使用 `requireSignInSession()`；存敏感字段前先配置 `SECRETS_KEYS`；用 `pnpm nocobase config check` 排查 `CONFIG_STORE_UNSEALABLE` 或 `CONFIG_STORE_ORPHAN`。
- **验证真实多语言覆盖**：运行 `pnpm typecheck`、`pnpm nocobase locales check`，并用 `TestI18nProvider` + `createTestI18nRuntime` 测试组件（业务判断必须基于 `error.reason`，切勿匹配翻译文本）。
- **保持插件诊断页只读定位**：插件诊断页展示声明与注册状态，不执行安装也不替代业务验收测试。

相关文档：[管理插件](plugin-management.md)、[配置与密钥](../engineering/configuration-and-secrets.md)、[客户端多语言](../client/localization.md)、[服务端多语言](../server/localization.md)、[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)、[测试与验收检查](../engineering/testing-and-checks.md)。
