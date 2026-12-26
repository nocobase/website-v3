---
title: 插件装配机制
metaDescription: 深入理解 NocoBase 3 显式三端装配模型、客户端 React Provider 三层排序与路由覆盖管线、服务端插件解析与 API 路由去重覆盖、CLI 命令与构建钩子装配，以及静态注册、eject 接管与 Skills 同步工具链。
---

NocoBase 3 采用**显式静态装配**模型，不在运行时隐式扫描 `node_modules` 或业务目录。应用的客户端、服务端与命令行三个运行时各自维护独立的组合根，在启动和构建阶段确定性地合并应用自身与全部插件的贡献。

本文面向希望理解插件如何进入三端运行时、如何处理路由冲突与覆盖，以及 CLI 注册工具链如何运作的开发者。关于整体启动阶段顺序，见[启动生命周期](startup-lifecycle.md)；关于插件包目录结构与发布规范，见[插件结构](../plugins/start/plugin-structure.md)。

## 显式三端组合模型

应用与插件通过公开子路径导出和显式注册列表建立连接。安装依赖包并不会自动启用插件；只有将插件入口写入对应运行时的组合根数组，该插件才会参与相应运行时的装配。

### 组合根与包命名契约

三个运行时各自拥有独立的组合根文件、注册函数与条目形态，由 `@nocobase/app-server/plugins/source-entries` 统一定义：

| 运行时 | 应用组合根 | 注册函数 | 插件导出子路径 | 列表条目形态 |
| --- | --- | --- | --- | --- |
| Client | `client/plugins.ts` | `defineClientPlugins()` | `<package>/client` | 调用形式，如 `users()` |
| Server | `server/plugins.ts` | `defineServerPlugins()` | `<package>/server` | 值形式，如 `users` |
| CLI | `cli/plugins.ts` | `defineCliPlugins()` | `<package>/cli` | 值形式，如 `agents` |

装配与工具链遵循统一的包命名契约：

- **双前缀共享契约**：`@nocobase/app-cli` 中的 `isPluginPackageName()` 同时认可 `app-plugin-*` 与企业版多门户 `app-portal-*` 两类带 scope 的包名（`^@[a-z0-9][a-z0-9-]*\/app-(?:plugin|portal)-[a-z0-9]+(?:-[a-z0-9]+)*$`）。`pluginShortName()` 与本地导入标识符生成器 `localNameFor()` 对两类包采用同一套短名映射规则。
- **数组顺序即贡献顺序**：插件按在组合根数组中的先后顺序参与合并；移除列表项及对应导入即表示在该端停用该插件。
- **按需导出与弃用声明**：插件只需导出自己具备的运行时入口，例如纯服务端插件无需 `./client`，纯 Skills 包可以不导出任何运行时入口。插件还可在 `package.json` 的 `nocobase.deprecatedEntries` 中声明已弃用的入口，注册工具会跳过这些入口。
- **非插件包显式包装**：仅提供语言包或轻量贡献的普通包（例如 `@nocobase/audit`）也可以通过 `defineClientPlugin()` 在组合根中显式封装并注册。

### 静态导入与声明分离

组合根强制使用静态 ES 导入，而非动态目录扫描，这带来三项直接收益：

1. **构建期可分析**：Vite、TypeScript 与打包工具能够准确追踪客户端和服务端代码边界，避免把未注册插件打入产物。
2. **启动行为确定**：同一份源码或构建产物在任意环境中都按完全一致的顺序装配，不依赖文件系统遍历顺序。
3. **导入期零副作用**：`defineClientPlugin()`、`defineServerPlugin()` 与 `defineCliPlugin()` 仅返回冻结后的声明对象与工厂函数，模块顶层不应连接数据库、启动定时任务或访问 DOM。

## 客户端插件装配

客户端运行时通过 `@nocobase/app-client/runtime` 中的 `resolveAppRuntime()` 将 `defineAppRuntime()` 的应用声明与 `client/plugins.ts` 中的全部插件合成为只读的 `AppRuntimeContext`：

```text
defineAppRuntime() + client/plugins.ts
  → createAppConfig()                        解析运行时配置与页面注入的公开配置
  → resolveAppClientContributions()          合并路由树、裁剪排除路由、排序 React Provider
  → createI18nRuntime()                      聚合应用与插件语言资源（以应用支持语言为准）
  → applyClientRouteComponentOverrides()     按优先级替换页面组件加载器
  → resolveHeaderActions() / UserMenuItems() 合并顶栏操作与账号菜单，校验 routeId 目标
  → resolveLayoutExtensions()                收集登录态布局 Provider 与侧边抽屉扩展
  → AppRuntimeContext                        供 ClientApplication 启动与渲染
```

各贡献项的合并规则如下：

| 贡献项 | 来源 | 合并与顺序规则 |
| --- | --- | --- |
| `serviceProviders` | 应用、插件 | 应用 Provider 在前，随后按插件注册顺序追加，每项携带 `{ packageName, source, options }` 上下文 |
| `reactProviders` | 应用、插件 | 先按 `root`、`application`、`extension` 三层分组，再在同层内按 `before` / `after` 拓扑排序 |
| `routes` | 应用、插件 | 合并为统一路由树，挂载至应用根路径、`/settings` 与 `/me` 三个面 |
| `locales` | 应用、插件 | 应用语言决定受支持语言集合，插件按各自 `packageName` 注册命名空间 |
| `headerActions` | 应用、插件 | 按唯一 `name` 合并并按 `order` 排序（同值保持注册顺序），再应用 `headerActionOverrides` |
| `userMenuItems` | 应用、插件 | 按唯一 `name` 合并并按 `order` 排序，支持独立 `overlay` 弹窗层，再应用 `userMenuItemOverrides` |
| `layoutExtensions` | 仅插件 | 按注册顺序收集唯一 `name` 的 `provider`（包裹登录态布局）与 `aside`（由 `AppLayoutProviders` 和 `AppAsideOutlet` 渲染） |

### React Provider 三层模型与层内拓扑排序

客户端 React Provider 由外向内固定划分为三个层级，由 `normalizeReactProviderLayer()` 与 `sortReactProviders()` 强制约束：

```text
外层  root         仅应用可用（如全局主题、错误边界等根级上下文）
  ↓
中层  application  仅应用可用，应用 Provider 默认层级
  ↓
内层  extension    仅插件可用，插件 Provider 默认层级
```

具体约束与排序算法如下：

- **层级归属强制隔离**：插件声明 `root` 或 `application` 会直接报错；应用声明 `extension` 同样报错。这确保插件上下文永远包裹在应用基础上下文之内，无法抢占根层。
- **全限定唯一 ID**：每个 Provider 的标识为 `<packageName>:<name>`，重复名称在解析阶段即失败。
- **同层 `before` / `after` 约束**：`before` 与 `after` 数组必须引用完整 `<packageName>:<name>` ID，且只能指向**同一层级**内的其他 Provider；跨层引用、重复引用或目标不存在均会在启动时抛出错误。
- **稳定拓扑排序与环检测**：`sortReactProviderLayer()` 在每层内部执行 Kahn 拓扑排序，入度为 0 的候选节点始终按原始注册索引升序出队，确保无显式约束时保持声明顺序稳定。若存在循环依赖，立即抛出包含完整环路径的错误。

### 路由树合并、页面覆盖与快捷入口校验

`resolveAppClientContributions()` 将三类路由声明函数合并到同一棵路由树中，共享统一的认证、授权、面包屑与懒加载机制：

- **`defineAppRoutes()`**：应用主路由面，挂载在应用根路径下。
- **`defineSystemSettingsRoutes()`**：系统设置面，默认挂载在 `/settings`（`SYSTEM_SETTINGS_ROUTE_PATH`），应用可通过 `systemSettingsRoutes: false` 整体关闭。内置 `account`、`ai`、`messages`、`automation`、`data`、`application`、`system`、`other` 八个标准分类（`SYSTEM_SETTINGS_CATEGORIES`）。
- **`definePersonalSettingsRoutes()`**：个人设置面，默认挂载在 `/me`（`PERSONAL_SETTINGS_ROUTE_PATH`），应用可通过 `personalSettingsRoutes: false` 整体关闭。内置 `account` 与 `integrations` 分类（`PERSONAL_SETTINGS_CATEGORIES`）。
- **分类编排权限**：只有应用可以调用 `defineSettingsCategories()` 调整设置分类，插件仅能声明新分类或将页面挂入既有分类。

合并后的路由树与 UI 扩展依次经过三道处理：

1. **路由裁剪（`excludedRouteIds` 与 `disabled`）**：在声明路径占坑前，`excludeRoutes()` 根据包限定 ID 移除指定页面或分组及其全部子节点，自动清理变空的非分类分组，但保留共享设置分类。被排除或禁用的路由会记录到 `excludedRoutes`（标记为 `'page'` 或 `'group'`），以便后续区分“主动排除”与“拼写错误”。
2. **页面组件覆盖（`applyClientRouteComponentOverrides()`）**：覆盖源按顺序拼接为**插件 `routeComponentOverrides` → 应用 `routeComponentOverrides` → `sourceExtensions` 路由覆盖**，并自动跳过已被排除的 `routeId`。同一 `routeId` 不可被覆盖两次，不可指向缺失路由或路由分组（必须存在 `componentLoader`）。覆盖项仅替换页面组件加载器及可选的 `presentation`（支持 `'inherit'` 继承原呈现方式），保留原路径、认证与权限元数据。
3. **顶栏与菜单覆盖及快捷入口校验**：
   - 应用通过 `headerActionOverrides` 与 `userMenuItemOverrides` 按 `name` 隐藏（`hidden: true`）或替换 `component`、`order`、`badge`、`overlay`；引用未注册的 `name` 会立即报错。
   - `assertShortcutTargets()` 在启动阶段校验全部 `headerActions`、`userMenuItems` 以及路由侧边栏 `primaryAction` 和 `footerItems` 声明的 `routeId`。目标必须是真实存在的页面（不能是分组，也不能缺失）；若目标属于应用主动排除的页面，则校验放行并在最终输出列表中自动过滤掉该快捷入口。侧边栏链接还会额外校验目标页面是否具备可用标题（`link.title`、目标 `navigation.title` 或 `breadcrumb.title`）。

## 服务端插件装配

服务端由 `@nocobase/app-server/plugins` 的 `resolveAppServerPlugins()`、`@nocobase/app-server/runtime` 的 `resolveAppRuntime()` 以及 `Application` 共同完成装配。

### 服务端贡献解析与数据库任务清单

服务端每个插件通过 `defineServerPlugin()` 声明 `packageName`、绝对路径 `baseDir` 以及各项贡献，进入运行时后按如下机制解析：

| 服务端贡献 | 装配位置与时机 | 核心约束与行为 |
| --- | --- | --- |
| `configVariants` | `resolveAppRuntime()` 中调用 `registerPluginConfigVariants()` | 在 `loadSectionEnvironment()` 加载环境变量**之前**合入配置引擎，确保动态变体字段的环境变量与脱敏规则生效，详见[配置加载机制](configuration-loading.md) |
| `requiredConfigSections` | 插件定义或 Provider 类静态属性 | 静态声明依赖的配置分区，校验工具（如 `config check`）无需实例化 Provider 即可检查 |
| `serviceProviders` | `Application.addRuntimeContributions()` | 先按顺序注册全部插件的 `serviceProviders`，再注册应用自身的 `serviceProviders` |
| `routes` | `Application.registerRoutes()` | 区分 `scope: 'api'`（挂入统一 `/api` 路由器）与 `scope: 'root'`（挂入根路由器 `/`） |
| `httpMiddleware` / `apiMiddleware` | `Application.addHttpMiddleware()` / `addApiMiddleware()` | `httpMiddleware` 注册在根路由器；`apiMiddleware` 注册在 `/api` 的 `requestIdMiddleware` 与 `noSniffMiddleware` 之后、`installApiLimits` 与业务路由之前 |
| `locales` | `Application.addLocaleNamespace()` | 在数据库启动并挂载配置存储后注册，启动期仅加载默认语言，其他语言按请求懒加载 |
| `database` | `resolveAppServerPlugins()` 与 `createAppDatabaseTaskContributions()` | 解析默认连接与命名连接的迁移和种子目录 |

其中，数据库任务解析与构建清单有两项关键机制：

- **多连接路径解析**：`resolveAppServerPlugins()` 会验证每个插件的 `baseDir` 为绝对路径，向上查找匹配的 `package.json` 以确定包根与版本，并要求所有数据库子路径以 `./` 开头且不含 `..`。插件既可声明平铺的默认连接 `migrations` / `seeds`，也可通过 `database.connections.<name>` 声明具名连接任务（省略路径时默认解析 `./database/<name>/migrations` 与 `./database/<name>/seeds`）。
- **`nocobase-db-manifests` 任务校验清单**：迁移与种子历史记录基于 TypeScript 源码文本的 SHA-256 校验和。带数据库任务的插件在构建编译后必须执行 `nocobase-db-manifests`，为编译后的每份任务文件写入标记，并在每个编译后的 `migrations` 与 `seeds` 目录旁生成 `.manifest.json`（记录 `sourceChecksum` 与 `artifactChecksum`）。运行时加载器导入前校验产物完整性，并以 `sourceChecksum` 对齐历史表，使源码态与编译态共享同一任务身份。

旧版 `queue.jobs` 自动发现字段已弃用并被忽略；若插件仍声明该字段，启动时会输出一次性告警，队列消费者应改为在 Provider 的 `boot()` 阶段通过 `queueServiceToken` 显式注册。

### API 路由去重与原地覆盖管线

Hono 路由器按注册先后匹配请求，若两条路由对应同一方法与路径，后者会静默失效。为此，`Application.registerRoutes()` 在挂载 `/api` 前执行完整的校验与原地覆盖管线：

```text
1. 实例化 api 路由器（挂载 requestId、noSniff、apiMiddleware、installApiLimits、api.onError）
2. 执行所有 scope: 'api' 与 scope: 'root' 路由工厂，并构建 apiRouteOverrides 路由器
3. 追加框架内置 API 路由（存在 apiDocsToken 时加入 /swagger，存在 cliToken 时加入 /cli 与 /api/cli/manifest）
4. 收集 boot() 期间注册到 apiDocsToken 的运行时转发路由 forwardedApiRoutes（如 Multi-portal 的 /api/portals/*）
5. assertNoDuplicateApiRoutes([...apiRouters, ...forwardedRouters])
     └─ 归一化参数名（/users/:id 与 /users/:userId 视为同一模式），仅检查端点而非中间件，冲突即阻断启动
6. planApiRouteOverrides({ routers: apiRouters, forwarded: forwardedRouters, overrides: overrideRouters })
     └─ 校验覆盖形状与目标合法性，生成原地替换计划
7. overrides.mount(api) → 挂载 apiNotFoundHandler → 将 /api 挂入根路由器 → 再挂载 root 路由 → 绑定 apiDocs
```

`planApiRouteOverrides()` 严格保证以下语义：

- **原地替换保持匹配顺序**：对于同方法同模式的常规路由，覆盖端点的全部处理函数会**直接替换原路由所在位置**，原路由条目不再挂载。因此当插件先注册 `/users/options` 再注册 `/users/:userId` 时，覆盖后者不会影响前者继续命中静态路径。
- **通配路由前置拦截**：当目标路径没有精确路由而由通配路由（如 `/auth/*`）承接时，覆盖端点会被插入到该通配路由之前，仅接管这一条具体路径。
- **覆盖路由器形状限制**：每个覆盖路由器只允许注册具体 HTTP 方法的端点及其行内中间件，禁止使用 `use()`、通配 `all()` 或挂在其他路径上的中间件。
- **安全边界与防静默失效**：以下任一情形都会直接阻断启动，拒绝无匹配的悬空覆盖（例如插件升级重命名或删除了目标路由）、禁止覆盖应用自身路由（`own: true`，应直接修改应用源码）、禁止覆盖由插件运行时分发器转发的路由（`mounted: false`），以及禁止同一端点被重复覆盖。
- **文档与自省一致**：因为覆盖在 `apiDocs.attach()` 之前即完成原地挂载，所以 `/api/swagger`（OpenAPI 文档）、`/api/cli/manifest` 以及 `inspectApiRoutes(app)` 看到的都是替换后的真实路由。此外，`/api` 始终先于 `root` 路由挂载，确保 SPA 的 `/*` 兜底页面不会拦截未知 API 路径。

## CLI 插件装配

命令行运行时由 `@nocobase/app-cli` 管理，插件通过 `defineCliPlugin()` 导出声明，并在应用的 `cli/plugins.ts` 中通过 `defineCliPlugins()` 聚合。

### 主题派生、命令与开发态裁剪

`defineCliPlugin()` 在装配时执行命名空间约束与命令形态校验：

- **自动派生顶级主题**：`pluginTopicFor()` 自动去除包名的 scope 以及 `app-plugin-` 或 `app-portal-` 前缀（非应用插件包则去除末尾 `-cli` 后缀），例如 `@nocobase/app-plugin-scheduler` 对应主题 `scheduler`，`@nocobase/audit-cli` 对应 `audit`。如果显式声明了与派生结果不一致的 `topic`，装配会直接报错。
- **扩展既有主题（`extendsTopic`）**：配套插件或商业增强包（如 `@nocobase/app-plugin-approvals-pro`）可声明 `extendsTopic: 'approvals'`，将子命令并入基础插件的主题下，避免抢占新顶级命名空间。`extendsTopic` 与 `topic` 互斥。
- **双轨命令与构建裁剪**：
  - `commands`：源码工作区与编译后的 `dist/cli/index.js` 中均可执行的运行时命令。
  - `devCommands`：仅在源码工作区保留的开发态命令（如代码生成、校验或编译工具），在应用构建时自动从 `dist/` 裁剪。
  - `rootCommand` 与 `devRootCommand`（二者互斥）：对应直接执行 `nocobase <topic>` 时的根命令，其中 `devRootCommand` 同样仅保留在源码环境。
- **命令校验与嵌套主题**：命令类采用鸭子类型校验（检查静态 `run` 方法），避免不同版本 `@oclif/core` 的 `instanceof` 冲突；嵌套命令使用冒号分隔（如 `'artifact:build'` 映射为 `nocobase <topic> artifact build`），可选的 `topics` 摘要字典会校验其下确实存在对应子命令。

### 构建与开发流水线钩子

CLI 插件除了贡献交互命令，还可以向应用构建与开发流水线注册命令钩子：

| 流水线 | 字段 | 可用阶段 | 触发语义 |
| --- | --- | --- | --- |
| `pnpm build` | `buildHooks` | `beforeBuild`、`afterClientBuild`、`afterServerBuild`、`afterBuild` | 按产物就绪节点触发；`beforeBuild` 在清空 `dist` **之后**执行，钩子可直接向 `dist` 写入产物 |
| `pnpm dev` | `devHooks` | `beforeDev` | 开发模式并发拉起常驻前后端进程且永不结束，因此仅存在启动前单一阶段 |

每条 `AppCliHook` 以 `command: string[]` 数组和可选的 `label` 声明。执行器直接生成子进程而不经过 Shell，因此带空格参数无需额外转义，跨平台行为一致；同时也刻意不支持 `&&`、管道或环境变量前缀，需要多步执行时应声明多条钩子或封装为独立命令。

## 静态注册、Eject 接管与 Skills 同步工具链

由于 NocoBase 3 坚持显式组合根，框架配套提供了完整的 CLI 源码编排工具链，在不破坏开发者手写代码的前提下自动化维护注册关系、源码覆盖与 AI 辅助文档。

### 窄文本拼接与配置段自动接线

`pnpm nocobase plugin register`、`unregister`、`remove` 与 `inspect` 均采用“先规划、后落盘”（plan/apply）两阶段设计，使 `--dry-run` 能够精确预览将修改的文件，并在失败时支持快照回滚：

- **窄文本拼接编辑组合根**：`@nocobase/app-server/plugins/source-entries` 使用 `@babel/parser` 解析 `client/plugins.ts`、`server/plugins.ts` 与 `cli/plugins.ts` 的 AST 字节偏移，只对新增或移除的 `import` 语句与数组元素做精准的局部字符串拼接（应用装有 Prettier 时调用应用自身的 Prettier 格式化），完整保留开发者手写的注释、空行与其余插件顺序。
- **按导出面精准写入**：注册前会读取目标插件的 `package.json`，核对 `exports` 中的 `./client`、`./server`、`./cli` 以及 `nocobase.deprecatedEntries`，跳过缺失或已弃用的运行时入口，防止写出无法解析的导入语句。
- **自动接线 `nocobase.appConfig`**：若插件在 `package.json` 的 `nocobase.appConfig` 中声明了配置分区（`namespace`、`configFile` 与可选的 `replaces`），`planConfigRegistration()` 会自动将插件配置模板复制到 `server/config/<configFile>` 并注册进 `server/config/index.ts`。注销时，`planConfigUnregistration()` 会检查文件是否被应用定制（`customized`）、是否仍被其他源码引用（`referenced`）或被其他插件共享（`shared`），若存在风险则保留文件并中止自动删除，避免误删配置代码。

### 源码 Eject 接管与 Skills 同步

对于需要深度定制插件页面或 API 逻辑的场景，CLI 提供声明式的 Eject 接管与 Skills 同步闭环：

- **Eject 副本与版本哈希头**：`pnpm nocobase plugin eject` 将插件声明的可接管单元复制到应用的 `client/overrides/<package>/...` 或 `server/overrides/<package>/...`（应用手写的非插件 Eject 路由覆盖统一放在保留目录 `server/overrides/_app/`）。每份 Eject 副本首行都会写入来源追踪头：

  ```ts
  // Ejected from @nocobase/app-plugin-users@1.0.0: client/pages/users/users.tsx (sha256:a1b2c3d4e5f6) units: users
  ```

- **全量再生注册表**：`client/overrides/index.ts` 与 `server/overrides/index.ts` 不做局部修补，而是始终根据磁盘上现有的覆盖副本全量重新生成，并分别接入 `client/runtime.ts` 的 `routeComponentOverrides` 与 `server/runtime.ts` 的 `apiRouteOverrides`。插件升级后，运行 `pnpm nocobase plugin eject --status` 即可对比记录的 SHA-256 哈希识别上游变更，详细操作流程见[源码定制与 Eject](../plugins/delivery/source-customization.md)。
- **Skills 同步与镜像**：`pnpm nocobase skills sync` 读取应用的直接依赖与三端组合根中已注册的插件，将各包 `skills/` 目录下以 `nocobase-` 为前缀的技能目录同步到 `.agents/skills/`，并在 `.agents/.skills-sync.json` 中记录归属关系（不触碰 `.agents/rules/` 及应用自有的非同步指导文件）。同时，命令会在 `.claude/skills/` 中为每个同步目录创建相对符号链接，使不同 AI 编程代理读取到同一份最新技能规范。

## 相关文档

- 客户端、服务端与 CLI 启动顺序及生命周期钩子：[启动生命周期](startup-lifecycle.md)
- 配置分层、插件 `configVariants` 与启动校验机制：[配置加载机制](configuration-loading.md)
- 插件包目录布局、导出面与元信息规范：[插件结构](../plugins/start/plugin-structure.md)
- 使用 `plugin eject` 接管插件页面与服务端路由：[源码定制与 Eject](../plugins/delivery/source-customization.md)
- 核心包列表与内置插件总览：[核心包与插件列表](../reference/packages-and-plugins.md)
