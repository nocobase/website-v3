---
title: 配置加载机制
metaDescription: 深入理解 NocoBase 3 五层配置加载与合并模型、启动与存储挂载时序、compose/diff/reconcile 对账引擎、四层脱敏与 AES-256-GCM 加密存储、多实例同步扩展点及浏览器注入隔离机制。
---

NocoBase 3 将应用与插件的配置统一收口在 `@nocobase/config`（底层合并、源加载与存储抽象）、`@nocobase/app-server/config`（声明规则、对账引擎、脱敏与同步扩展点）、`@nocobase/app-plugin-config`（默认数据库存储与多实例同步实现）以及 `@nocobase/app-client`（浏览器侧双通道隔离）四层模块中。

本页面向希望理解运行机制或扩展自定义配置存储与通知适配器的开发者。如需在应用或插件中新增配置段，见[自定义配置](../app/configuration.md)与[插件配置扩展](../plugins/extensions/configuration.md)；如需查阅默认模板内置配置项与错误码，见[配置项参考](../reference/configuration.md)。

## 配置分层与合并模型

配置系统把“声明结构”“部署基线”“运行时覆盖”“环境强制接管”与“单进程覆写”解耦为五个层级，同时由代码声明预先划定每个路径的读写与生效权限（运维侧只能通过环境变量或 `config.locked` 进一步收紧，不能放宽）。

::figure config-layers | NocoBase 3 配置分层与归属示意图

### 五层覆盖优先级与合并语义

配置值按从低到高五个层级合并，高层覆盖低层：

```text
1. defaults    server/config/*.ts 与插件配置工厂声明的代码默认值
2. deployment  config.{yml,yaml,toml,json}、APP_CONFIG_FILE 及自定义 loadDeployment 源
3. store       运行时配置存储（如 @nocobase/app-plugin-config 提供的 database 驱动）
4. env         各配置段 env 中显式声明映射的环境变量
5. runtime     启动前通过 app.config.overrideRuntimeValues() 注入的单进程内存覆盖
```

合并遵循以下确定性规则：

- **普通对象递归合并，标量与数组整体替换**：覆盖对象内的某个子键不会抹掉同级其他默认键；覆盖数组则会完整替换整个数组。
- **按显式声明接管环境**：环境变量只作用于分区 `env` 中明确声明的路径，不会根据变量名自动推断配置路径。YAML / TOML / JSON 配置文件中的 `${VAR}` 一律按字面字符串读取，不会自动插值（`config check` 会对此给出告警）。
- **单进程 `runtime` 覆盖约束**：`overrideRuntimeValues()` 仅影响当前进程内存，不写文件也不落库，必须在 `attachStore()` 之前调用，常用于嵌入式宿主或测试框架。

### 文件探测、环境变量加载与部署模式

服务端启动时会根据部署模式以不同策略收集配置源与环境变量：

| 运行模式 | 环境变量来源 | 配置文件加载 |
| --- | --- | --- |
| **独立进程（Standalone）** | `codeRoot/.env` → `deployRoot/.env` → `deployRoot/.env.local` → `process.env`（逐层覆盖；`.env` 文件内部支持 `${VAR}` 展开） | 若设置 `APP_CONFIG_FILE` 则读取该路径（相对路径按部署根目录解析）；否则依次探测 `config.yml`、`config.yaml`、`config.toml`、`config.json` |
| **隔离开发 / 测试** | 设置 `NOCOBASE_DEV_ISOLATED=true` 时跳过本地 `.env` 与 `.env.local`，只使用显式传入环境 | 同上，或由测试构造的自定义配置源提供 |
| **宿主嵌入（Embedded）** | 仅使用宿主显式传入的 `env` 映射，不自动读取工作目录 `.env` 文件 | 由宿主通过 `loadDeployment` 或显式部署源注入 |

应用在 `server/runtime.ts` 中也可以通过 `loadDeployment` 追加额外部署配置源（与主配置文件同属 `deployment` 层，按声明顺序合并）。在源码树 `pnpm dev` 模式下，文件监听器会对 `config.*` 变更仅重启服务端进程，对 `.env` / `.env.local` 变更触发包含 Vite 的完整重启；当 `NOCOBASE_STRICT_STARTUP=true` 时，开发期监听自动关闭且启动报错立即以非零码退出。

## 启动与生命周期时序

配置在应用启动过程中分两阶段就位：先在连库前完成引导配置加载与验证，待数据库初始化并跑完迁移后再挂载运行时配置存储并触发完整对账。这一设计与[启动生命周期](startup-lifecycle.md)紧密衔接。

### resolveAppRuntime 与配置预载

在 `Application` 实例化之前，`resolveAppRuntime()` 按以下顺序完成配置预载：

```text
1. createAppConfig()               创建 AppConfig 实例，挂载主配置文件与自定义部署源
2. config.loadAll()                读取 deployment 层快照
3. 注册内置规则与 config 分区        内置 drive/caching/backup/database 规则；自动注册 bootstrap 分区 config
4. 合并 defaultConfigs 与声明规则    合入 server/config/index.ts 中的全部分区默认值、env、fields、writable 与校验器
5. registerPluginConfigVariants()  合入服务端插件通过 configVariants 声明的动态条目变体（如飞书认证器/通知渠道）
6. loadSectionEnvironment()        按已注册分区的 env 映射解析环境变量，写入 env 层
7. 推导 store.type 兜底             若未注册 @nocobase/app-plugin-config 或不存在默认数据库连接，将默认 database 降级为 none
8. prepareRuntimeDatabaseDrivers() （可选）校验并准备已启用数据库方言的运行时驱动
```

`config` 分区由运行时通过 `defineConfigStoreSettings` 自动注册且标记为 `bootstrap: true`，无需也不应在 `server/config/index.ts` 中手工重复声明。

### 分阶段校验、存储挂载与早读告警

进入 `Application.startServiceProviders()` 后，配置与各 `ServiceProvider` 按如下顺序协作：

```text
1. validateConfig({ storeIndependent: true })
   └─ 仅校验不依赖存储的规则；只有 bootstrap: true 分区的 error 会阻断启动
2. registerProviders()
   └─ 调用所有 Provider 的 register()；此时 store 尚未挂载
   └─ 若任何代码在此阶段读取了含 writable 规则的分区，记录为 earlyReads
3. 启动 @nocobase/app-server/database（首个 boot）
   └─ 建立默认数据库连接并执行数据库迁移（确保 configEntries/configMeta/configNodes 表存在）
4. afterFirst 回调：attachConfigStore() + registerLocales()
   └─ 创建选中的 ConfigStore，读取全量存储快照，执行全量校验并计算初始生效视图
   └─ 检查 earlyReads：若存在早读可写分区，发出 CONFIG_READ_BEFORE_STORE 告警
5. boot 其余 Provider → 注册路由 → startAll() → readyAll()
6. subscriptionIssues() 体检
   └─ 若某分区声明了 apply: 'live' 且 liveMode: 'subscribe'，但未注册任何 subscribe() 监听器，记录告警
```

因此，依赖可写配置的服务必须在 `boot()` 阶段或请求处理期读取 `app.config`，切勿在 `register()` 中提前缓存可写配置值。

## 热更新与对账引擎

所有运行时修改、远端版本重载与文件预览都经过 `AppConfig` 内部的对账引擎处理，保证并发安全与状态一致。

### compose、diff 与 reconcile 流水线

对账流水线由三步组成：

1. **Compose（合成候选视图）**：基于 `defaults`、`deployment`、最新 `store` 快照、`env` 与 `runtime` 合成候选配置对象 `desired`。对存储中缺失合法路径声明、落在引导分区或非叶节点的历史条目，跳过合并并产生 `CONFIG_STORE_ORPHAN` 告警；对无法解密的条目产生 `CONFIG_STORE_UNSEALABLE` 告警并自动退回下层值。
2. **Diff（计算生效差异）**：对比当前生效视图 `current` 与目标视图 `desired`，结合每个路径的 `apply` 策略与启动时环境变量快照，将变更划分到三类桶中：
   - `applied`：可立即热更新的路径；
   - `pendingRestart`：需重启当前实例后生效的路径；
   - `pendingRestartAll`：需集群全部实例重启后生效的路径。
3. **Reconcile（原子切换与通知）**：通过内部异步队列 `enqueue()` 串行执行所有写与重载；高频并发 `reload()` 会自动合并，最多保留一次尾部重跑。更新 `current` 快照后，仅向发生实际变化的命名空间触发 `subscribe(namespace, listener)` 回调。引擎借助 `AsyncLocalStorage` 标记回调上下文，禁止在 `subscribe` 监听器内部反向调用 `reload()`、`update()` 或 `attachStore()`，避免死锁与重入循环。

### 生效模式、过渡双检与动态条目隔离

对账引擎针对边界情况内置了四项保护机制：

- **强制待重启判定**：以下情形一律归入 `pendingRestart` / `pendingRestartAll`，不会尝试原地热更：规则声明为 `restart` 或 `restart-all`、属于 `bootstrap: true` 分区、启动后环境变量发生漂移，或路径发生“映射对象 ↔ 标量”的结构类型变化。
- **过渡双检（`validateTransition`）**：写入新值前，引擎不仅校验完整的 `desired` 视图，还会校验“已立刻热更的变更 + 尚未生效的旧待重启值”拼成的过渡态 `nextCurrent`，防止某个 `live` 修改依赖尚未重启生效的 `restart` 参数而导致运行中崩溃。
- **动态条目整项替换（`expandEntryChanges`）**：当修改动态命名条目（如 `mailers.<name>`、`auth.authenticators.<name>`）的鉴别字段（如 `type`）时，必须通过 `{ op: 'set', path: '<group>.<name>', value: fullEntry }` 提交完整条目。引擎会自动展开为叶子写入、清理旧变体遗留的存储叶子、重新评估加密需求，并校验 `config.locked` 锁定策略。
- **损坏条目隔离（`dynamicEntries.isolated: true`）**：若某个动态条目集合启用了 `isolated: true`（例如多个认证器或发信器共存），已存在且已损坏的单个条目校验失败会被降级为告警，避免拖垮整机启动或阻断管理员修复其他正常条目；但任何新提交的无效写入仍会被严格拒绝。

## 脱敏保护与运行时存储安全

配置系统假定任何凭据都有可能被意外拼入日志、报错文本或复制配置项中，因此在展示层与持久化层同时做了纵深防护。

### 四层脱敏模型与路径折叠

在 `items()`、`layers()`（默认 `redacted: true`）、CLI 输出与校验报错中，系统依次执行四层脱敏：

1. **显式声明层**：分区规则 `secret` 列表、带 `secret: true` 的 `env` 映射，以及 `defineConfigVariant` 中标记 `secret: true` 的变体字段。
2. **名称启发式层（`isSecretPath()`）**：路径段命中 `password`、`secret`、`token`、`apiKey`、`privateKey` 等敏感词时自动视为敏感。以下情况自动豁免：`publicKey`、`primaryKey`、`foreignKey`、`sortKey`、`partitionKey`、AI 计量类 `*Tokens`（如 `maxTokens`）、合法的动态条目根路径，以及在 `fields` 中显式声明 `secret: false` 的精确路径。
3. **连接串凭据层（`redactConnection()`）**：自动识别并脱敏 URL 凭据（`user:pass@host`）、`jdbc:` 连接串、查询参数中的凭据、SQL Server 分号键值对、ADO / ODBC 与 `libpq` 连接串。
4. **敏感副本追踪层（`secretCopies`）**：凡长度 `>= 4` 的敏感值被复制到其他非敏感路径时，展示层同样脱敏为 `[redacted]`；`validateCandidate()` 还会扫描自定义校验器返回的报错文本，防止开发者无意中将敏感值拼进错误消息。

对于整个映射被标为敏感的节点，`publicPath()` 会把深层键名折叠到最近的公开父路径，避免把本身可能包含凭据的子键名暴露在响应或错误明细中。需要注意：`requiresSealing()` 仅基于第 1–3 层判断是否加密入库，刻意排除 `secretCopies`，避免误把引用普通字符串的字段锁死在加密路径上。

### 数据库存储加密、乐观锁与写限制

`@nocobase/app-plugin-config` 的默认数据库存储基于三张内部表运作：

| 表名 | 职责 |
| --- | --- |
| `configEntries` | 按点分路径保存单条叶子覆盖值（明文存 `value`，密文存 `sealedValue`）及 `updatedAt` / `updatedBy` |
| `configMeta` | 单行（`id = 'store'`）记录全局递增 `revision`，事务内对该行加锁以串行化所有并发写入 |
| `configNodes` | 多实例心跳、当前 `storeRevision`、`deploymentRevision` / `envRevision` 哈希、待重启路径与最近错误 |

读写遵循以下安全与容量边界：

- **AES-256-GCM 密文绑定路径**：满足 `requiresSealing()` 的路径在入库前通过 `secretsServiceToken` 加密，固定使用 `purpose: '@nocobase/app-plugin-config/entry'` 并将完整路径作为 `aad: [path]`（附加认证数据），防止跨路径密文移植。若 `secrets.keys` 未就绪而试图写入或读取密文，抛出 `CONFIG_SECRET_REQUIRES_SEALED_STORE`；单行解密失败（`keyMismatch`、`corrupted` 或误存明文 `plaintext`）不会阻断启动，而是记录 `CONFIG_STORE_UNSEALABLE` 并回退下层值。
- **CAS 乐观锁**：所有 `app.config.update()` 必须携带 `expectedRevision`。若期间有其他实例或迁移推进了 `configMeta.revision`，请求立即失败并抛出 `CONFIG_REVISION_CONFLICT`（携带最新版本号）。
- **路径与容量硬上限**：单存储最多 `2000` 条记录（`maxConfigStoreEntries`，超限抛 `CONFIG_STORE_FULL`）；单条 JSON 序列化后不超过 `64 KiB`（65,536 字节，超限抛 `CONFIG_VALUE_TOO_LARGE`）；路径匹配 `/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){0,15}$/u` 且不超过 `300` 字符；默认仅允许写入 JSON 叶子值，整对象写入仅对声明了 `dynamicEntries` 的条目展开生效。

## 多实例同步与框架扩展点

多实例部署下，单节点写入数据库存储后，其余节点需要感知版本推进、完成对账并汇报状态；当应用部署在托管平台或使用外部配置中心（如 Nacos、Consul）时，还可以通过容器扩展点替换底层存储、通知通道与重启编排器。

### ConfigSyncService、节点状态与重启协调

`@nocobase/app-plugin-config` 注册的两个核心服务负责运行时协同：

- **`ConfigSyncService`（多实例同步）**：
  - 每次 `update()` 提交成功后，通过 `configNotifierToken` 发布不含任何配置值的轻量事件 `{ revision, nodeId }`；订阅节点忽略自身 `nodeId`，收到远端新版本后调用 `app.config.reload()`。
  - 默认通知器为 `inProcess`（`sharing: 'local'`）；当集群中存在多个在线节点且仍使用本地通知器时，`config status` 与状态检查会发出 `CONFIG_NOTIFIER_LOCAL` 告警。
  - 定时轮询作为兜底通道，间隔由 `config.sync.pollIntervalMs` 控制（默认 `30000` 毫秒，`0` 关闭）。
  - 节点每 60 秒向 `configNodes` 刷新一次心跳，超过 3 分钟（`configNodeOfflineAfterMs`）未续期记为离线，超过 24 小时的过期节点行会被自动清理。节点同时上报 `deploymentRevision` 与 `envRevision`（均排除 `config.node` 节点自身标识），用于检测多实例静态文件或环境变量漂移。
- **`ConfigCapabilityProvider`（路由能力挂载）**：
  - 向 `app.config` 注入 `toApiError()`（将配置与存储错误统一映射为标准 `ApiError`）与 `requestRestart()`。
  - `requestRestart({ scope: 'auto' })` 会忽略离线节点，若任一在线节点存在 `pendingRestartAll` 则提升为 `'all'`，否则采用 `'rolling'`，并自动记录不含配置值的 `config.restart` 审计事件。若未注册重启编排器，抛出 `CONFIG_RESTART_UNAVAILABLE`。

### 注册自定义存储、通知器与重启编排器

`@nocobase/app-server/config` 暴露了四个核心容器 Token，插件可在 `ServiceProvider.register()` 阶段接入自定义后端：

| Token | 接口职责 | 配置选择键 |
| --- | --- | --- |
| `configStoreRegistryToken` | 注册自定义 `ConfigStore` 后端工厂；支持 `requiresDatabase`、`createNodeStatusReader` 与存储自身的 `supportsSecrets` / `shutdown()` | `config.store.type` |
| `configNotifierRegistryToken` | 注册跨实例事件通知适配器（如 Redis Pub/Sub、Nacos 监听），需声明 `{ sharing: 'shared' }` | `config.notifier.adapter` |
| `restartOrchestratorToken` | 接入进程管理器、Kubernetes 或托管宿主重启编排器 | 由 `app.config.requestRestart()` 调用 |
| `configNodeStatusReaderToken` | 由激活的存储自动绑定，供 `pnpm nocobase config status` 离线读取集群节点状态 | 随激活的 `config.store.type` 绑定 |

下面示例展示如何在一个服务端插件的 `ServiceProvider.register()` 中同时注册外部配置中心（以 Nacos 为例）的自定义存储与共享通知器：

```ts
import type { ConfigChange, ConfigStore, ConfigStoreSnapshot } from '@nocobase/config';
import {
  configNotifierRegistryToken,
  configStoreRegistryToken,
  type ConfigChangeListener,
} from '@nocobase/app-server/config';
import { ServiceProvider } from '@nocobase/service-provider';

export class NacosConfigProvider extends ServiceProvider {
  override register(): void {
    const stores = this.app.container.resolve(configStoreRegistryToken);
    stores.register(
      'nacos',
      ({ settings }) => {
        const client = createNacosClient(settings.store);
        return {
          name: 'nacos',
          shared: true,
          // 若外部配置中心不承担密文存储，可声明 supportsSecrets: false；
          // 若已使用 secretsServiceToken 在写入前加密，则设为 true。
          supportsSecrets: true,
          async read(): Promise<ConfigStoreSnapshot> {
            return client.readSnapshot();
          },
          async write(changes: readonly ConfigChange[], options) {
            return client.compareAndSwap(changes, options);
          },
          async shutdown() {
            await client.close();
          },
        } satisfies ConfigStore;
      },
      { requiresDatabase: false },
    );

    const notifiers = this.app.container.resolve(configNotifierRegistryToken);
    notifiers.register(
      'nacos',
      ({ namespace, config }) => {
        const subscriber = createNacosListener(namespace, config);
        return {
          publish: (event) => subscriber.publish(event),
          subscribe: (listener: ConfigChangeListener) => subscriber.subscribe(listener),
          shutdown: () => subscriber.close(),
        };
      },
      { sharing: 'shared' },
    );
  }
}
```

在 `config.yml` 中将 `config.store.type: nacos` 与 `config.notifier.adapter: nacos` 指向已注册名称即可生效。自定义存储无需修改上层的声明规则、脱敏保护、对账引擎或各模块设置路由。

## 浏览器注入与客户端隔离

服务端与浏览器运行在不同的安全边界下。NocoBase 3 严格限制服务端配置向浏览器泄漏，且不依赖构建期静态环境变量烘焙部署地址。

### HTML 运行时配置注入与首屏预渲染

SPA 服务端处理器在返回入口 HTML 时，动态将以下内容写入 `<script id="nocobase-runtime-config" type="application/json">`（经过 XSS 安全转义，不向 `window` 挂载全局对象）：

```json
{
  "version": 1,
  "config": {
    "app": { "basePath": "/main", "title": "Acme Workspace" },
    "api": { "baseURL": "/main/api" },
    "systemSettings": { "entry": "sidebar" },
    "layout": { "sidebarVariant": "sidebar" }
  },
  "public": {
    "i18n": { "defaultLocale": "zh-CN" },
    "app": { "displayName": "Acme Workspace", "version": "1.0.0" },
    "auth": { "emailAndPassword": { "disableSignUp": false } }
  }
}
```

- **`config` 负载**：来自 `server/config/client.ts`（整体暴露）以及运行时解析的 `app.basePath` 与 `api.baseURL`，使同一份 `dist/` 产物可在任意 `APP_BASE_PATH` 下直接运行而无需重新构建。服务端还会同步在 HTML `<head>` 中预渲染 `client.app.title`、`favicon` 与 `og:image`。
- **`public` 负载**：仅包含其他服务端配置段在 `defineAppConfig({ public: [...] })` 中显式白名单列出的叶子路径，加上运行时自动补入的 `i18n.defaultLocale`、`app.displayName` 与 `app.version`。若声明中某个路径同时命中 `public` 与 `secret`，启动校验将直接以配置错误拒绝。

### 客户端双通道与开发期强校验

浏览器端 `@nocobase/app-client` 解析该 `<script>` 节点后，将两类数据隔离在两个独立访问器中：

- **`app.config.get(path)`**：合并应用 `client/config/` 默认值与服务端注入的 `config`（对应 `client.*`）。在开发模式下，如果尝试用 `app.config.get()` 读取属于服务端 `public` 命名空间的路径，会直接抛错提醒误用。
- **`app.config.public.get(path)`**：只读访问服务端 `public` 负载，并可通过声明合并扩展 `PublicAppConfig` 接口获得完整类型提示。在开发模式下，如果读取的路径未在任何服务端分区的 `public` 白名单中声明，会输出警告提示补齐服务端声明。

## 相关文档

- 应用侧处理自定义配置数据：[自定义配置](../app/configuration.md)
- 插件侧声明配置工厂、变体与升级迁移：[配置扩展](../plugins/extensions/configuration.md)
- 日常部署 `config.yml` 配置与密钥轮换：[应用配置](../../manual/operations/configuration.md)
- 默认模板全部配置分区、环境变量与错误码：[配置项参考](../reference/configuration.md)
- 服务端与客户端整体启动顺序：[启动生命周期](startup-lifecycle.md)
