---
title: 插件装配机制
metaDescription: 深入解析 NocoBase 3 显式三端静态装配模型、客户端三层 React Provider 与页面覆盖、服务端配置与 /api 原地替换管线、CLI 主题裁剪与构建钩子，以及静态注册、Eject 与 Skills 同步工具链。
---

NocoBase 3 采用**显式静态装配**模型，不在运行时隐式扫描 `node_modules` 或业务目录。应用的客户端、服务端与 CLI 三个运行时各自维护独立的组合根，在构建和启动阶段确定性地合并宿主声明与全部插件贡献。

> [!TIP]
> 本页面向希望理解插件如何汇入三端运行时、冲突与覆盖如何拦截，以及 CLI 源码编排工具链如何运作的开发者。如需动手编写插件，见 [插件结构](../plugins/start/plugin-structure.md) 与 [插件配置扩展](../plugins/extensions/configuration.md)；如需查看启停阶段顺序，见 [启动生命周期](startup-lifecycle.md)；如需了解五层配置加载，见 [配置加载机制](configuration-loading.md)。

## 显式三端静态装配模型

安装依赖包并不会自动启用插件；只有将插件公开导出写入对应运行时的组合根数组，该插件才会参与相应运行时的装配。

::figure plugin-assembly-overview | NocoBase 3 显式三端静态装配与工具链闭环示意图

### 组合根与包命名契约

三个运行时各自拥有独立的组合根文件、注册函数与条目形态：

| 运行时 | 应用组合根 | 注册函数 | 插件导出子路径 | 列表条目形态 |
| --- | --- | --- | --- | --- |
| Client | `client/plugins.ts` | `defineClientPlugins()` | `<package>/client` | 调用形式，如 `users()` |
| Server | `server/plugins.ts` | `defineServerPlugins()` | `<package>/server` | 值形式，如 `users` |
| CLI | `cli/plugins.ts` | `defineCliPlugins()` | `<package>/cli` | 值形式，如 `agents` |

装配与工具链遵守四条统一契约：

- **双前缀共享规则**：同时认可带 scope 的 `app-plugin-*` 与企业版多门户 `app-portal-*` 两类包名，并共享短名与本地导入标识符推导规则。
- **数组顺序即贡献顺序**：插件严格按组合根数组先后参与合并；移除导入与列表项即表示在该端停用该插件。
- **按需导出与弃用声明**：插件只需导出具备的运行时入口（纯服务端插件无需 `./client`，纯 Skills 包可无运行时入口）；在 `package.json` 的 `nocobase.deprecatedEntries` 中声明的废弃入口会被注册工具自动跳过。
- **非插件包显式包装**：仅提供语言包或轻量扩展的普通包（如 `@nocobase/audit`）也可通过 `defineClientPlugin()` 在组合根中显式封装注册。

强制使用静态 ES 导入带来三项核心收益：**构建期可分析边界**（打包器不把未注册插件打入产物）、**跨环境启动顺序完全确定**，以及**模块导入期零副作用**（`define*Plugin()` 仅返回冻结声明对象或工厂，禁止在顶层连库、启定时器或操作 DOM）。

## 客户端插件装配

客户端运行时通过 `resolveAppRuntime()` 将 `defineAppRuntime()` 的宿主声明与 `client/plugins.ts` 中的插件合成为只读 `AppRuntimeContext`：

| 客户端贡献 | 来源 | 合并与顺序规则 |
| --- | --- | --- |
| `config` | 应用、插件 | 零模板客户端默认配置分区；跨插件替换显式声明 `{ factory, replaces }`，宿主 `client/config/` 同名分区自然覆写 |
| `serviceProviders` | 应用、插件 | 应用 Provider 在前，随后按插件注册顺序追加，携带 `{ packageName, source, options }` 上下文 |
| `reactProviders` | 应用、插件 | 先按 `root`、`application`、`extension` 三层分组，再在同层内按 `before` / `after` 稳定拓扑排序 |
| `routes` | 应用、插件 | 合并为主路由 `/`、系统设置 `/settings` 与个人设置 `/me` 三个面 |
| `routeComponentOverrides` | 应用、插件、Eject | 按“插件 → 应用 → Eject”顺序拼接，仅替换页面组件加载器与呈现方式 |
| `locales` | 应用、插件 | 以应用支持的语言集合为准，插件按各自 `packageName` 注册命名空间 |
| `headerActions` / `userMenuItems` | 应用、插件 | 按唯一 `name` 合并并按 `order` 排序（同值保序），再应用对应 `Overrides` 隐藏或替换 |
| `layoutExtensions` | 仅插件 | 按注册顺序收集唯一 `name` 的登录态布局 `provider` 与侧边抽屉 `aside` |

### React Provider 三层隔离与同层拓扑排序

客户端 React Provider 由外向内固定分为三层：**外层 `root`**（仅应用可用，如全局主题与错误边界）、**中层 `application`**（仅应用默认层）与**内层 `extension`**（仅插件可用，永远包裹在应用基础上下文之内，无法抢占根层）。插件声明应用层或应用声明扩展层均在启动时直接报错。

每个 Provider 使用全限定唯一 ID `<packageName>:<name>`。层内 `before` / `after` 约束只能指向同一层级的既有 ID，采用稳定 Kahn 拓扑排序（无约束时按原始注册顺序出队）；跨层引用、目标缺失或循环依赖均立即阻断启动。

### 路由三面合并、裁剪与覆盖校验

`defineAppRoutes()`（应用根路径）、`defineSystemSettingsRoutes()`（默认 `/settings`，应用可设 `systemSettingsRoutes: false` 关闭）与 `definePersonalSettingsRoutes()`（默认 `/me`，应用可设 `personalSettingsRoutes: false` 关闭）会合并到同一棵路由树，共享认证、授权与懒加载机制。仅应用可调用 `defineSettingsCategories()` 编排设置分类，插件只能声明新分类或挂入既有分类。

合并后的路由树与界面扩展依次经过三道处理（对应下方示意图左栏）：

1. **路由裁剪（`excludedRouteIds` 与 `disabled`）**：按包限定 ID 移除目标节点及其子树，自动清理变空的非分类分组（保留共享设置分类），并将移除项记入排除表，用于区分“主动排除”与“拼写错误”。
2. **页面组件覆盖（`routeComponentOverrides`）**：覆盖源按“插件 → 应用 → Eject”拼接，自动跳过已被排除的 `routeId`。同一 `routeId` 不可重复覆盖，且目标必须为真实页面（不可指向分组或缺失路由）；覆盖项仅替换组件加载器与可选 `presentation`，保留原路径与权限元数据。
3. **顶栏 / 菜单覆盖与快捷入口校验**：`headerActionOverrides` 与 `userMenuItemOverrides` 引用未注册的 `name` 时立即报错；启动期同时校验全部顶栏操作、账号菜单与侧边栏快捷入口的 `routeId`，目标必须为真实页面，指向应用主动排除的页面时则校验放行并自动过滤该快捷入口。

## 服务端插件装配

服务端由 `resolveAppServerPlugins()`、`resolveAppRuntime()` 与 `Application` 共同完成解析和装配。插件通过 `defineServerPlugin()` 声明 `packageName`、绝对路径 `baseDir` 及各项贡献：

| 服务端贡献 | 装配时机 | 核心约束与行为 |
| --- | --- | --- |
| `config` | `resolveAppRuntime()`（连库前） | 零模板默认配置分区；支持 `{ factory, replaces }` 显式替换另一插件的同名分区，宿主 `server/config/` 自然覆写；禁止声明 `config`、`database`、`secrets`、`server`、`snowflake` 等保留启动分区 |
| `configVariants` | 环境变量加载之前 | 在解析 `env` 层前合入配置引擎，确保动态变体字段的环境变量映射与脱敏规则生效，详见 [配置加载机制](configuration-loading.md) |
| `requiredConfigSections` | 插件定义或 Provider 静态属性 | 静态声明依赖分区，使 `config check` 无需实例化 Provider 即可校验 |
| `serviceProviders` | `Application.addRuntimeContributions()` | 先按顺序注册全部插件的 Provider，再注册应用自身的 Provider |
| `routes` | `Application.registerRoutes()` | 区分 `scope: 'api'`（挂入统一 `/api` 路由器）与 `scope: 'root'`（挂入根路由器 `/`） |
| `locales` | 数据库与配置存储挂载后 | 启动期仅加载默认语言，其他语言按请求懒加载 |
| `database` | 数据库任务解析阶段 | 解析默认连接与具名连接的迁移和种子目录 |

> [!NOTE]
> 全局 HTTP 中间件与 API 中间件属于应用侧能力，由宿主在 `Application` 上通过 `addHttpMiddleware()` 与 `addApiMiddleware()` 注册，不属于 `defineServerPlugin()` 的插件声明字段。

### 数据库多连接路径与 `nocobase-db-manifests`

服务端插件解析会强制校验 `baseDir` 为绝对路径，并要求所有数据库子路径以 `./` 开头且不含 `..`。插件既可声明平铺的默认连接 `migrations` / `seeds`，也可通过 `database.connections.<name>` 声明具名连接任务（省略路径时默认解析 `./database/<name>/{migrations,seeds}`）。

因为迁移与种子历史基于 TypeScript 源码文本的 SHA-256 校验和，带数据库任务的插件在编译后必须执行 `nocobase-db-manifests`，在编译后的 `migrations` 与 `seeds` 目录旁生成 `.manifest.json`（同时记录 `sourceChecksum` 与 `artifactChecksum`）。运行时加载器在导入前先校验产物完整性，再以 `sourceChecksum` 对齐历史表，确保源码态与编译态共享同一任务身份。

### `/api` 路由去重与原地覆盖管线

Hono 路由器按注册先后匹配请求，同名路由后注册者会静默失效。为此，`Application.registerRoutes()` 在挂载 `/api` 前执行完整的去重与原地覆盖管线；以下示意图将前文客户端装配防线与服务端 `/api` 覆盖管线左右对照：

::figure plugin-override-pipelines | 客户端与服务端冲突防护与覆盖管线示意图

`assertNoDuplicateApiRoutes()` 与 `planApiRouteOverrides()` 共同保证四项核心语义：

- **参数名归一化去重**：汇总全部 `scope: 'api'` 路由、内置 `/swagger` `/cli` 路由及 `boot()` 注册的运行期转发路由 `forwardedApiRoutes`；将 `/users/:id` 与 `/users/:userId` 归一化为同一模式（仅检查端点不检查中间件），发现冲突立即阻断启动。
- **原地替换保序与通配前置拦截**：覆盖常规路由时，新端点直接**替换原路由所在位置**（例如覆盖 `/users/:userId` 不会干扰排在前面的静态路由 `/users/options`）；目标由通配路由（如 `/auth/*`）承接时，则将覆盖端点插入通配路由之前，仅接管该具体路径。
- **严格防静默失效边界**：以下任一情况都会直接阻断启动——无目标匹配的悬空覆盖（如插件升级重命名了原路径）、覆盖应用自身路由（应直接改应用源码）、覆盖运行期转发路由、重复覆盖同一端点，或在覆盖路由器中使用 `use()` 与通配 `all()`。
- **挂载顺序与文档自省一致**：先挂载替换后的 `/api` 与 `apiNotFoundHandler`，再挂载 `root` 级路由（防止 SPA `/*` 吞掉未知 API 路径），最后调用 `apiDocs.attach()`，保证 `/api/swagger`、`/api/cli/manifest` 与 `inspectApiRoutes(app)` 看到的都是真实生效路由。

## CLI 装配与构建钩子

命令行插件通过 `defineCliPlugin()` 声明并在 `cli/plugins.ts` 中由 `defineCliPlugins()` 聚合，装配时执行三类约束：

- **主题派生与扩展**：自动去掉包名 scope 与 `app-plugin-` / `app-portal-` 前缀（非应用插件去掉末尾 `-cli`）作为顶级主题，显式声明的 `topic` 若与派生结果不一致直接报错。增强型插件可声明 `extendsTopic`（与 `topic` 互斥），将子命令并入基础插件主题下，避免抢占新顶级命名空间。
- **双轨命令与开发态裁剪**：`commands` 与 `rootCommand` 在源码工作区和构建产物 `dist/cli/index.js` 中均可用；`devCommands` 与 `devRootCommand`（与 `rootCommand` 互斥）仅保留在源码工作区，应用构建时自动从 `dist/` 裁剪。命令类采用鸭子类型校验避免跨版本 `instanceof` 冲突，并支持冒号分隔的嵌套子命令。
- **构建与开发流水线钩子**：

| 流水线 | 字段 | 可用阶段 | 触发语义 |
| --- | --- | --- | --- |
| `pnpm build` | `buildHooks` | `beforeBuild`、`afterClientBuild`、`afterServerBuild`、`afterBuild` | 按产物就绪节点触发；`beforeBuild` 在清空 `dist` **之后**执行，钩子可直接写入 `dist` |
| `pnpm dev` | `devHooks` | `beforeDev` | 开发模式并发拉起常驻前后端进程，仅存在启动前单一阶段 |

每条钩子以 `command: string[]` 数组声明并直接创建子进程（不经 Shell），避免空格转义与跨平台差异，同时刻意不支持 `&&`、管道或行内环境变量前缀。

## 源码编排工具链：注册、Eject 与 Skills 同步

围绕显式组合根，CLI 提供三套自动化源码编排机制，在不破坏手写代码的前提下维护注册、源码接管与 AI 辅助规范：

- **`plugin register` / `unregister` 的 AST 窄文本拼接**：命令采用 `plan/apply` 两阶段设计（支持 `--dry-run` 预览与失败快照回滚），通过 AST 字节偏移对 `client/plugins.ts`、`server/plugins.ts`、`cli/plugins.ts` 做局部字符串拼接，完整保留手写注释、空行与原有顺序，并核对 `exports` 与 `nocobase.deprecatedEntries` 防止写出无效导入。配置分区优先通过 `defineServerPlugin({ config })` / `defineClientPlugin({ config })` 零模板直注；对于仍声明 `nocobase.appConfig` 的旧式模板插件，注册时自动复制并接入 `server/config/`，注销时自动检查文件是否已被定制、引用或共享，存在风险即保留文件防止误删。
- **`plugin eject` 源码接管与全量再生**：将插件声明的可接管单元复制到 `client/overrides/<package>/...` 或 `server/overrides/<package>/...`（应用手写的非插件路由覆盖放在保留目录 `server/overrides/_app/`），首行自动写入版本与 SHA-256 追踪头：

  ```ts
  // Ejected from @nocobase/app-plugin-users@1.0.0: client/pages/users/users.tsx (sha256:a1b2c3d4e5f6) units: users
  ```

  `client/overrides/index.ts` 与 `server/overrides/index.ts` 不做局部修补，始终按磁盘副本全量重新生成并接入 `routeComponentOverrides` / `apiRouteOverrides`；升级插件后运行 `pnpm nocobase plugin eject --status` 即可识别上游变更（详见 [开放源码定制](../plugins/delivery/source-customization.md)）。
- **`skills sync` 技能同步与镜像**：读取应用直接依赖与三端已注册插件的 `skills/nocobase-*` 目录，同步到 `.agents/skills/` 并在 `.agents/.skills-sync.json` 记录归属（不触碰 `.agents/rules/` 与应用自有文件），同时在 `.claude/skills/` 创建相对符号链接，使不同 AI 编程代理读取同一份最新规范。

## 相关文档

- 阶段屏障与三端启动顺序：[启动生命周期](startup-lifecycle.md)
- 容器状态机与 Token 跨包对齐：[依赖注入容器](dependency-injection.md)
- 五层配置合并、插件零模板配置与变体：[配置加载机制](configuration-loading.md)
- 插件配置声明、跨插件替换与迁移：[开发插件 › 配置扩展](../plugins/extensions/configuration.md)
- 插件包目录布局、导出面与元信息规范：[插件结构](../plugins/start/plugin-structure.md)
- 使用 `plugin eject` 接管插件页面与服务端路由：[开放源码定制](../plugins/delivery/source-customization.md)
- 核心包列表与内置插件总览：[核心包与插件索引](../reference/packages-and-plugins.md)
