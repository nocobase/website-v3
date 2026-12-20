---
title: 管理插件
metaDescription: 检查、注册、更新、注销和移除 NocoBase 3 插件，管理组合根入口、依赖策略、Skills 自动同步与界面扩展方式。
---

基于默认模板创建的 NocoBase 3 应用已经包含身份认证、用户、权限、文件和设置等核心插件。应用开发优先复用这些现成能力，仅在确认所需能力尚未提供时才新增插件。关于管理员在 **系统设置 › 系统 › 插件** 中查看插件状态，请参阅[插件管理](../../../manual/foundation/plugins.md)。

本文说明如何在应用内管理插件的启用与生命周期。如果要开发自己的插件，请从[何时编写插件](../../plugins/start/when-to-write.md)开始，通过[创建插件与目录结构](../../plugins/start/create-and-structure.md)生成脚手架，并参考[编写第一个插件](../../plugins/start/write-your-first-plugin.md)。使用团队私有插件前，请先按[构建与发布](../../plugins/delivery/build-and-publish.md)配置私有仓库读取权限。

## 配合 Coding Agent 检查插件

在实现权限、通知、定时任务或文件存储等通用能力之前，先让 Coding Agent 检查已安装依赖、实际组合根注册以及 `.agents/skills/` 中同步的 Skill。

```text
请检查当前应用声明和注册的插件能力，并梳理现有业务功能分别复用了哪些插件。

先读取 package.json、锁文件、client/plugins.ts、server/plugins.ts、cli/plugins.ts，
以及 .agents/skills/ 中同步的 Skill。不要根据包名猜测能力，也不要重复造已有插件的能力。
本次审查不要新增、升级或删除任何插件。

请说明每个功能依赖哪些插件、调用了哪些公开导出，以及是否缺少配置。
如确需调整依赖，请给出目标包名、兼容版本范围和受影响范围，形成可审阅方案，
并保留现有用户权限与业务数据。
```

## 依赖划分、组合根与状态检查

### 已启用插件与预装可选插件

NocoBase 3 在 `package.json` 中区分已启用插件和预装可选插件：

| 清单位置 | 在应用中的作用 |
| --- | --- |
| `dependencies` | 已启用的应用插件（包括纯前端插件），会随生产构建和部署打包 |
| `devDependencies` | 模板预装的可选插件，为 Coding Agent 提供对应 Skill，但在注册前不会在运行时激活 |

安装包并不等于启用插件。运行时注册以三个组合根文件为准：

| 文件 | 运行时贡献 |
| --- | --- |
| `client/plugins.ts` | 浏览器端插件、页面路由、Provider 与界面扩展 |
| `server/plugins.ts` | 服务端 ServiceProvider、HTTP 路由、迁移与业务服务 |
| `cli/plugins.ts` | 应用 CLI 命令 |

插件出现在数组中即表示在该端启用，数组顺序决定贡献顺序，请勿为了按字母排序而随意调整。插件只需注册在自身提供的运行时入口中（例如纯命令插件只写入 `cli/plugins.ts`）。

### 检查插件状态

使用 `pnpm nocobase plugin inspect` 查看应用声明的全部插件或指定插件的注册状态：

```bash
pnpm nocobase plugin inspect
pnpm nocobase plugin inspect @nocobase/app-plugin-scheduler
```

该命令会报告插件是已启用、仅预装，还是仅注册了客户端或服务端一侧（`PARTIALLY_REGISTERED`），与 **系统设置 › 系统 › 插件** 中的展示一致。

## 注册、更新与移除插件

### 注册插件

使用 `pnpm nocobase plugin register <name>` 启用预装可选插件，或安装并注册新插件。可以使用完整包名或短名称（如 `scheduler`）；存在前置依赖时按依赖顺序同时传入多个名称：

```bash
pnpm nocobase plugin register @nocobase/app-plugin-scheduler --dry-run
pnpm nocobase plugin register @nocobase/app-plugin-scheduler
pnpm nocobase plugin register agents knowledge
```

`plugin register` 会将包写入 `dependencies`（将预装在 `devDependencies` 中的插件迁移到 `dependencies` 并保留原有版本范围），将入口接入对应的组合根文件，并同步该插件的 Skill 到 `.agents/skills/`。

常用选项与注意事项：

- `--version <range>`：指定经确认兼容的版本范围，避免盲目安装与当前运行时不匹配的 `latest`。
- `--no-install`：跳过 `pnpm install` 直接注册已可解析的本地或工作区插件（如 `workspace:*`），随后需自行核对锁文件。
- `--disabled`：仅安装包而不启用运行时贡献。
- 单独运行 `pnpm add` 不会完成组合根注册，插件接入应始终通过 `plugin register` 执行。

对于托管在 `https://pkg-v3.nocobase.com/` 的商业插件，可在命令作用域内临时传入 registry 环境变量并复用已配置凭证：

```bash
env 'npm_config_@nocobase:registry=https://pkg-v3.nocobase.com/' \
  npm_config_registry=https://pkg-v3.nocobase.com/ \
  pnpm nocobase plugin register <package> --version <compatible-version>
```

### 插件策略与废弃插件

插件清单可通过 `nocobase.pluginPolicy` 声明策略（如 `preinstall-and-enable`、`preinstall` 或 `deprecated`）。对于标记为 `nocobase.pluginPolicy: "deprecated"` 的插件，除非当前应用已注册它，否则 `pnpm nocobase plugin register` 会默认拒绝注册。

- 新建审批流请注册 `@nocobase/app-plugin-approvals`（见[审批与流程协调](approvals-and-coordination.md)）。
- 部门与组织范围请使用 `@nocobase/app-plugin-department`（见[部门与组织架构](departments.md)）。
- 仅在明确需要维护历史兼容注册时，才显式传入 `--allow-deprecated`。

### 更新插件

在已声明的版本范围内预览并应用插件更新：

```bash
pnpm nocobase plugin update @nocobase/app-plugin-scheduler --dry-run
pnpm nocobase plugin update @nocobase/app-plugin-scheduler
```

插件名是位置参数，不是 `--plugin`。省略名称会更新所有已注册插件，因此仅调整单个能力时务必指定包名。更新成功后会自动重新同步所有已注册插件的 Skill。插件更新遵循声明的语义化版本范围，不会替代[构建与升级](../engineering/build-and-upgrade.md)。更新后需检查迁移、配置与公开 API 变更，验证受影响功能并重新构建。

### 区分注销与彻底移除

根据是否需要保留包用于开发，选择合适命令：

- **停止运行时启用但保留包与 Skill**：`pnpm nocobase plugin unregister <name>` 会移除组合根注册，并将包保留在 `devDependencies` 中。
- **彻底卸载插件**：`pnpm nocobase plugin remove <name>` 会移除组合根注册、卸载依赖、更新锁文件并清理已同步的 Skill。
- **移除任意直接依赖的 `@nocobase/*` 包**：`pnpm nocobase package remove <full-package-name>` 会更新 `package.json`、锁文件和 Skill 归属记录，并对 `@nocobase/app-plugin-*` 自动委派到插件移除流程。

```bash
pnpm nocobase plugin unregister @nocobase/app-plugin-scheduler --dry-run
pnpm nocobase plugin unregister @nocobase/app-plugin-scheduler

pnpm nocobase plugin remove @nocobase/app-plugin-scheduler --dry-run
pnpm nocobase plugin remove @nocobase/app-plugin-scheduler
```

执行注销或移除前，请先检索应用代码中的导入、路由、服务、配置与测试并完成迁移或清理。`unregister` 和 `remove` 都不会删除历史业务数据表，也不能代替数据库回滚，数据留存或清理迁移需单独设计。

## 自动同步 Skills

执行 `pnpm nocobase plugin register`、`plugin update`、`plugin remove` 或 `package remove` 时，CLI 会自动从直接依赖的 `@nocobase/*`、`@scope/app-plugin-*` 以及已注册插件中同步 Skill 到 `.agents/skills/`，并在 `.claude/skills/` 中创建对应的符号链接镜像。

- `.agents/skills/` 中存在某个插件的 Skill 并不代表该插件已在运行时启用，务必以 `client/plugins.ts`、`server/plugins.ts` 和 `cli/plugins.ts` 为准。
- `.agents/skills/` 与 `.claude/skills/` 均属于生成产物且被 Git 忽略，每次同步会整体覆盖包所属目录，切勿直接编辑其中文件。
- 应用自定义开发规则应放在受版本控制的 `.agents/rules/` 中，并在 `AGENTS.md` 中链接。
- 若手动修改或中断安装导致 Skill 不同步，可执行手动修复：

```bash
pnpm nocobase skills sync
```

## 扩展与定制插件界面

按影响最小的方式优先选择官方扩展入口：

| 定制需求 | 推荐方式 |
| --- | --- |
| 调整配置或界面文案 | 使用公开注册选项或在应用语言包中覆盖翻译（`overrides['@nocobase/app-plugin-...']`） |
| 复用插件内置组件 | 导入插件公开导出，在应用页面中组合 |
| 需要可编辑源码的 UI 区块 | 从 [NocoBase UI Library](https://ui.nocobase.com/) 安装组件或区块到应用源码中维护 |
| 定制可弹出的插件页面或 API 路由 | 使用 `pnpm nocobase plugin eject` 拷贝并接管对应单元（见[插件弹出与源码覆盖](plugin-eject.md)） |
| 在同路径替换不可弹出的插件页面 | 在 `client/runtime.ts` 中通过 `routeComponentOverrides` 注册懒加载替换组件，或通过 `excludedRouteIds` 移除 |
| 调整顶栏操作或账号菜单项 | 使用 `headerActionOverrides` 和 `userMenuItemOverrides`，并在 `client/config/header-menu.ts` 中编排 |
| 新增应用业务页面 | 直接在 `client/routes.ts` 中声明路由 |

请勿修改 `node_modules/` 或 `.agents/skills/` 中的内容。此外，`client/pages/auth/` 下的登录、注册与重置密码页面本身属于应用源码，只是调用了 `@nocobase/app-plugin-authentication` 的公开能力。

## 验证结果

每次完成插件注册、更新或移除后，执行以下验证：

1. 检查 `package.json`、锁文件、三个组合根文件以及 `pnpm nocobase plugin inspect` 的输出。
2. 如插件包含数据表迁移，先执行 `pnpm nocobase db apply`。
3. 运行类型检查、自动化测试与构建（见[测试与验收检查](../engineering/testing-and-checks.md)）。
4. 在运行中的应用里分别验证正常路径与普通用户权限边界。

继续阅读[开发总览](../../index.md)或[插件弹出与源码覆盖](plugin-eject.md)。
