---
title: 配置加载机制
metaDescription: 掌握 NocoBase 3 配置系统的核心架构：分层合并与运行形态、两阶段启动与早读约束、安全热更新与加密存储、多实例同步、浏览器双通道隔离以及自定义存储与通知扩展点。
---

NocoBase 3 的配置体系由四个协作层组成：`@nocobase/config`（底层合并、源加载与存储抽象）、`@nocobase/app-server/config`（声明规则、对账引擎、脱敏与扩展点）、`@nocobase/app-plugin-config`（默认数据库存储与多实例同步）以及 `@nocobase/app-client`（浏览器侧双通道隔离）。

> [!TIP]
> 本页面向希望理解底层机制或扩展自定义配置存储与通知适配器的开发者。如需在应用或插件中编写配置，见 [服务端配置](../app/server/configuration.md) 与 [插件配置扩展](../plugins/extensions/configuration.md)；如需部署期操作指南，见 [应用配置](../../manual/operations/configuration.md)；如需查阅内置分区、容量上限与错误码，见 [配置项参考](../reference/configuration.md)。

## 分层模型与运行形态

配置系统将“代码规则”“部署基线”“运行时覆盖”与“环境接管”解耦为清晰层级，并由代码声明预先划定每个路径的权限边界（运维只能通过环境变量或 `config.locked` 进一步收紧，不能放宽）：

::figure config-layers | NocoBase 3 配置分层与归属示意图

### 三类路径权限与两种运行形态

- **三类路径权限**（对应示意图左侧卡片）：
  - **启动项（`bootstrap: true`）**：连库前必须就绪的基础参数（`config`、`database`、`secrets`、`server`、`snowflake`），**永远只读**，只能由部署文件或环境变量提供；
  - **普通项（默认只读）**：常规部署参数，不进入运行时存储；
  - **可写项（`writable`）**：允许管理员在后台或通过 CLI 在线修改并持久化的参数。
- **两种运行形态**（对应示意图底部）：
  - **动静分离（默认 `config.store.type: database`）**：运维通过 `config.yml` 和环境变量管理基线与启动项，管理员在线修改的可写项存入数据库并跨实例同步，恢复默认或 `unset` 后自动退回下层；
  - **纯静态模式（`config.store.type: none`）**：停用运行时存储，所有后台设置页转为只读，配置全部集中在部署文件与环境变量中（适合严格 GitOps）。

### 五层合并顺序与规则

除示意图中的常规部署 4 层外，框架还提供仅供嵌入式宿主或测试使用的进程内第 5 层 `runtime`（`overrideRuntimeValues()`）。五层按从低到高顺序合并，高层覆盖低层：

| 层级 | 来源 | 作用域 |
| --- | --- | --- |
| **1. `defaults`** | 插件 `defineServerPlugin({ config })` 与宿主 `server/config/*.ts` | 代码出厂默认值与规则 |
| **2. `deployment`** | `config.{yml,yaml,toml,json}`、`APP_CONFIG_FILE` 与自定义 `loadDeployment` 源 | 静态部署基线 |
| **3. `store`** | 运行时配置存储（默认 `database`，可替换为外部配置中心） | 在线保存的可写覆盖值 |
| **4. `env`** | 各分区 `env` 中显式声明映射的环境变量 | 最高持久优先级，接管后页面只读 |
| **5. `runtime`** | 启动前调用 `app.config.overrideRuntimeValues()` 注入的内存值 | 仅当前进程生效，不落盘 |

合并遵循三条核心规则：

- **普通对象递归合并，标量与数组整体替换**：覆盖对象内的子键不会抹掉同级默认值；覆盖数组则会完整替换整个数组。
- **环境变量按显式声明生效**：只有分区 `env` 中声明映射的变量才会被读取；YAML / TOML / JSON 文件中的 `${VAR}` 始终按字面字符串处理，不会自动插值（`config check` 会告警）。
- **文件与 `.env` 自动探测**：独立进程模式下自动按 `.env < .env.local < process.env` 加载环境变量（`.env` 内部支持 `${VAR}` 展开），配置文件按 `APP_CONFIG_FILE` 或 `config.yml`、`config.yaml`、`config.toml`、`config.json` 顺序探测；嵌入宿主模式仅消费宿主显式传入的 `env` 与部署源。

## 两阶段启动与早读边界

因为默认配置存储在业务数据库中，配置加载必须与 [启动生命周期](startup-lifecycle.md) 的阶段屏障协同分为两个阶段：

1. **阶段一（连库前，引导配置就绪）**：加载 `deployment` 层并自动注册 `bootstrap` 分区 `config` → 消解插件 `config`（含 `replaces`）与宿主 `server/config` 覆写并合入 `configVariants` → 按声明解析 `env` 层 → 执行引导校验（仅 `bootstrap` 分区错误阻断启动）→ 执行全部 `ServiceProvider.register()`。
2. **阶段二（建表后，存储挂载与全量对账）**：数据库 Provider 率先 `boot()` 并完成迁移（确保 `configEntries` / `configMeta` / `configNodes` 就绪）→ 在 `afterFirst` 插槽挂载运行时配置存储、读取全量快照并执行全量校验 → 输出早读告警（若 `register()` 误读可写分区）→ 依次执行其余 Provider 的 `boot()`、装配路由并完成订阅体检。

开发者在消费配置时务必记住两条红线：

1. **禁止在 `ServiceProvider.register()` 中读取可写分区**：此时数据库存储尚未挂载，不仅会拿到未叠加在线覆盖的旧值，还会在挂载阶段触发 `CONFIG_READ_BEFORE_STORE` 告警；可写配置一律在 `boot()` 或请求处理期读取。
2. **`liveMode` 默认为 `'read-on-use'`**：只要业务在每次使用时现读 `app.config.get()`，热更新即自动生效，无需编写订阅代码。仅当服务在内存中缓存了长连接、客户端实例或定时器时，才显式声明 `liveMode: 'subscribe'` 并在 `boot()` 订阅、`shutdown()` 退订；启动体检仅对显式声明 `'subscribe'` 却未注册监听器的分区发出漏订阅告警。

## 热更新、存储安全与多实例同步

### 三步对账与防崩溃保护

所有运行时写入与远端重载均通过串行队列经由 **Compose → Diff → Reconcile** 流水线原子完成：

1. **Compose（合成候选视图）**：叠加五层数据生成候选视图。若存储中存在已废弃路径或因密钥变化无法解密的条目，引擎不会阻断启动，而是记录 `CONFIG_STORE_ORPHAN` / `CONFIG_STORE_UNSEALABLE` 告警并安全回退到下层值。
2. **Diff（按生效策略分桶）**：结合各路径的 `apply` 声明，将变更划分为立即生效的 `applied`、需重启当前节点的 `pendingRestart` 与需集群全量重启的 `pendingRestartAll`（`bootstrap` 项、启动后环境变量漂移或对象/标量结构变更均强制归入待重启）。
3. **Reconcile（原子切换与通知）**：原子替换当前生效快照后，仅向发生变化的命名空间触发 `subscribe()` 监听（监听器内禁止反向调用 `update()` 或 `reload()`，防止重入死锁）。

为避免在线修改引发运行中崩溃，引擎内置两项关键保护：

- **过渡态双检**：写入前不仅校验最终目标视图，还会校验“已立刻生效的 `live` 变更 + 尚未重启生效的旧 `restart` 值”组成的过渡态，防止半生效状态不合法。
- **损坏动态条目隔离**：当命名条目组开启 `dynamicEntries.isolated: true`（如多组认证器或发信器）时，已存在的单条损坏记录会降级为告警，既不拖垮整机启动，也不阻断管理员修复其他正常条目；同时任何新提交的无效写入仍会被严格拒绝。

### 自动脱敏与加密存储

- **纵深脱敏**：在接口返回、CLI 输出和校验报错中，系统自动脱敏三类敏感信息——显式声明 `secret: true` 的字段、命中敏感词的路径（如 `password`、`secret`、`token`、`apiKey`，自动豁免 `publicKey`、`*Tokens` 及显式 `secret: false` 的路径）以及数据库/URL 连接串凭据，同时拦截校验器报错文本中的敏感值泄漏。
- **数据库加密与乐观锁**：`@nocobase/app-plugin-config` 通过三张内部表持久化运行时配置：

| 表名 | 职责 |
| --- | --- |
| `configEntries` | 按点分路径保存叶子覆盖值（明文存 `value`，密文存 `sealedValue`）及修改者 |
| `configMeta` | 单行维护全局递增 `revision`，事务内加锁串行化写入 |
| `configNodes` | 记录多实例心跳、已应用 `storeRevision`、静态配置哈希与待重启项 |

敏感路径入库前使用应用主密钥（`secrets.keys`）按 **AES-256-GCM 绑定完整配置路径** 加密，防止跨路径密文移植；所有写入均要求携带 `expectedRevision` 乐观锁，并发冲突直接返回 `CONFIG_REVISION_CONFLICT`。容量硬上限与完整错误码见 [配置项参考](../reference/configuration.md)。

### 多实例同步与重启协调

- **轻量广播 + 轮询兜底**：节点提交写入后，只通过通知器广播 `{ revision, nodeId }` 轻量事件（**不携带任何配置值**），其余节点收到后调用 `reload()` 拉取最新快照；默认内置本地 `inProcess` 通知器并配合 30 秒轮询兜底（`config.sync.pollIntervalMs`）。集群部署可接入共享通知适配器实现秒级同步。
- **漂移检测与重启编排**：各节点定期上报心跳以及排除节点标识后的 `deployment` / `env` 哈希，运维可通过 `pnpm nocobase config status` 一眼发现静态文件或环境变量漂移；具备重启编排器时，`app.config.requestRestart({ scope: 'auto' })` 会根据在线节点状态自动选择滚动重启或全量重启。

## 浏览器隔离与自定义扩展点

### 浏览器运行时注入与双通道隔离

服务端响应 SPA 首屏 HTML 时，会将受控的运行期配置经 XSS 转义后写入 `<script id="nocobase-runtime-config" type="application/json">`（不向 `window` 挂载全局对象），并严格隔离为两条通道：

- **`config` 通道（外壳配置）**：承载 `server/config/client.ts` 的外观与布局覆盖，以及运行时推导的 `app.basePath`、`api.baseURL`——这使得**同一份 `dist/` 构建产物可在任意 `APP_BASE_PATH` 下直接部署运行，无需重新构建**。浏览器端通过 `app.config.get()` 按 `插件 client config < 宿主 client/config/ < 服务端 client.*` 合并读取（支持 `ClientAppConfig` 类型安全）。
- **`public` 通道（服务端公开白名单）**：仅包含服务端字段内显式标 `public: true`（或顶层 `public` 列表）放行的安全路径，以及 `i18n.defaultLocale`、`app.displayName`、`app.version`；与 `secret: true` 在编译期与运行期双重互斥。浏览器端只能通过 `app.config.public.get(path, defaultValue?)` 读取，误用 `app.config.get()` 读取公开路径在开发模式会直接抛错。

完整的首屏注入 JSON 与前端用法见 [客户端配置](../app/client/configuration.md)。

### 自定义存储、通知器与重启编排器

当应用对接外部配置中心（如 Nacos、Consul）或托管平台的重启编排能力时，无需改动上层规则、脱敏与对账引擎，只需在服务端插件的 `ServiceProvider.register()` 中通过以下容器 Token 注册实现：

| 容器 Token | 扩展职责 | 对应配置键 |
| --- | --- | --- |
| `configStoreRegistryToken` | 注册自定义 `ConfigStore` 后端工厂（`read` / `write` / `supportsSecrets` / `shutdown`） | `config.store.type` |
| `configNotifierRegistryToken` | 注册跨实例变更通知适配器（声明 `{ sharing: 'shared' }`） | `config.notifier.adapter` |
| `restartOrchestratorToken` | 接入进程管理器或 Kubernetes 重启编排 | 由 `app.config.requestRestart()` 调用 |
| `configNodeStatusReaderToken` | 随激活存储自动绑定，供 `config status` 离线查询节点状态 | 随 `config.store.type` 绑定 |

注册自定义存储与共享通知器的最小骨架如下：

```ts
import {
  configNotifierRegistryToken,
  configStoreRegistryToken,
} from '@nocobase/app-server/config';
import { ServiceProvider } from '@nocobase/service-provider';

export class ExternalConfigProvider extends ServiceProvider {
  override register(): void {
    this.app.container.resolve(configStoreRegistryToken).register(
      'nacos',
      ({ settings }) => createNacosStore(settings.store), // 实现 ConfigStore
      { requiresDatabase: false },
    );

    this.app.container.resolve(configNotifierRegistryToken).register(
      'nacos',
      ({ namespace, config }) => createNacosNotifier(namespace, config),
      { sharing: 'shared' },
    );
  }
}
```

随后在 `config.yml` 中将 `config.store.type` 与 `config.notifier.adapter` 设为 `'nacos'` 即可切换生效。

## 相关文档

- 应用侧声明与读取配置：[服务端 › 配置](../app/server/configuration.md)、[客户端 › 配置](../app/client/configuration.md)
- 插件零模板配置、动态变体与迁移：[开发插件 › 配置扩展](../plugins/extensions/configuration.md)
- 运维部署 `config.yml` 与主密钥轮换：[使用手册 › 应用配置](../../manual/operations/configuration.md)
- 默认模板 29 个内置分区、容量上限与错误码：[配置项参考](../reference/configuration.md)
- 服务端分段启动与阶段屏障：[启动生命周期](startup-lifecycle.md)
- 插件三端配置与贡献装配：[插件装配机制](plugin-assembly.md)
- 托管模式下在线配置预检发布：[App Host 托管架构](app-host.md)
