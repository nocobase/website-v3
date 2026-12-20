---
title: 覆盖插件源码
metaDescription: 使用 pnpm nocobase plugin eject 将特定 NocoBase 3 插件页面或 API 路由弹出到 client/overrides/ 与 server/overrides/，遵循生成的 overrides/index.ts 边界，借助 --status、--merged、--check、--sync 与 --remove 管理漂移并安全升级插件。
---

当插件配置项与翻译覆盖无法满足定制需求时，`pnpm nocobase plugin eject` 可将插件中指定的单个前端页面或后端接口源码复制到应用的固定覆盖目录，接管该单元的实现，同时让插件其余部分继续自动跟随升级。

如果你正在开发插件并需要声明可弹出单元，见[声明可覆盖单元](../../plugins/delivery/ejectable-units.md)。

## 选择合适的定制方式

| 需求场景 | 推荐做法 |
| --- | --- |
| 仅调整界面文案、标题或提示 | 在 `client/locales/` 或 `server/locales/` 覆盖翻译键（见[前端本地化](../client/localization.md)） |
| 调整内置行为、菜单位置或局部插槽 | 使用插件工厂选项（如 `users()`、`agents()`、`department()`）或插件提供的扩展点与插槽 |
| 修改某个插件页面的布局或某个接口的处理逻辑 | 运行 `pnpm nocobase plugin eject <plugin> <unit...>` |
| 覆盖框架路由、通配路由下的单条路径（如 `/api/auth/*`）或未开放弹出的插件路由 | 在 `server/overrides/_app/` 下手写接口覆盖模块（页面使用 `routeComponentOverrides`） |
| 沉淀跨应用复用能力或新增独立业务模块 | 编写应用路由页面或独立插件（见[插件管理](plugin-management.md)） |

不要在 `client/routes.ts` 或 `server/routes/` 中重复声明插件路由（应用启动会因路由重复而失败），也不要用临时中间件拦截改写或直接修改 `node_modules/`。

## 覆盖目录结构与生成边界

| 路径 | 归属与用途 |
| --- | --- |
| `client/overrides/<package>/...` | 从插件弹出的前端页面副本 |
| `server/overrides/<package>/...` | 从插件弹出的服务端 API 路由副本 |
| `server/overrides/_app/...` | 手写的 API 路由覆盖（针对不支持弹出的路由） |
| `client/overrides/index.ts`、`server/overrides/index.ts` | **命令自动生成的注册入口，切勿手工编辑** |

默认模板已将两个生成的索引模块接入应用运行时：

- `client/runtime.ts` 将 `client/overrides/index.js` 传入 `defineAppRuntime({ routeComponentOverrides })`。
- `server/runtime.ts` 将 `server/overrides/index.js` 传入 `defineAppRuntime({ apiRouteOverrides })`。

`plugin eject` 以磁盘上的覆盖文件作为唯一事实源，每次都会完整重新生成 `client/overrides/index.ts` 与 `server/overrides/index.ts`。

## 发现与弹出插件单元

命令既接受插件短名（如 `users`、`agents`），也接受完整包名（如 `@nocobase/app-plugin-department`）：

```bash
# 查看插件声明的所有可弹出前端页面（路由名）与后端接口（operationId）
pnpm nocobase plugin eject users --list

# 预演将要写入的文件，不实际落盘
pnpm nocobase plugin eject users settingsUsers usersListUsers --dry-run

# 弹出指定单元并重新生成 overrides/index.ts
pnpm nocobase plugin eject users settingsUsers usersListUsers
```

只有在其 `package.json` 中声明了 `nocobase.ejectable` 的插件才支持弹出；未声明时会报错 `EJECT_MANIFEST_MISSING`。命令只读取 `package.json` 和源码文件，不会执行插件代码。

执行弹出后，CLI 会自动完成以下工作：

1. 将对应源码文件复制到 `client/overrides/<package>/...` 或 `server/overrides/<package>/...`。
2. 在文件第 1 行写入溯源头注释，记录包名、版本、源文件路径、原文件 12 位 SHA-256 哈希与单元列表：
   ```ts
   // Ejected from @nocobase/app-plugin-users@3.0.0: client/pages/users/users.tsx (sha256:a1b2c3d4e5f6) units: settingsUsers
   ```
3. 将指向插件公开入口的相对导入改写为包名导入，使页面工具集和路由工具集继续跟随后续升级。
4. 若前端副本引用了应用尚未定义的 `#` 子路径别名，输出缺失导入警告。
5. 重新生成 `client/overrides/index.ts` 和（或）`server/overrides/index.ts`。

## 编辑弹出副本与手写覆盖的规则

### 修改弹出副本

- **保留第 1 行溯源头**：`--status`、`--check`、`--merged` 与 `--sync` 都依赖 `// Ejected from ...` 头注释，切勿删除或改写格式。
- **通过公开入口复用插件代码**：只改动业务需要的部分，继续从插件公开导出的 page-kit、Hook 与 route-kit 导入，避免复制内部实现。
- **前端页面多语言**：插件原有文案继续保留 `useTranslation('<package>')`；应用新增文案使用 `@nocobase/i18n/client` 导出的 `APP_NS`，例如 `t('orders.phone', { ns: APP_NS })`。编写组件测试调用 `renderWithApp()` 时，将 `namespace` 设为插件包名，并传入 `application: { namespace: packageMetadata.name, resources: locales }`。
- **服务端路由契约**：保持原有 HTTP 方法、路径及中间件顺序（认证与权限校验必须位于 `describeRoute()` 和 `apiValidator()` 之前），且不在副本内注册额外路由。扩充入参或响应结构时对插件 Zod Schema 调用 `.extend()`，新增数据库写操作须与原逻辑处于同一事务；服务端不支持 `#` 别名，引入应用公共模块请使用相对路径。
- **前后端联动弹出**：如果弹出的页面需要展示或提交额外字段，需一并弹出对应的服务端接口。

### 手写不可弹出路由的覆盖

遇到框架路由、通配路由下的单条路径（如 `/api/auth/*`）或未开放弹出的插件路由时：

1. 在 `server/overrides/_app/` 下为每个接口新建一个 `.ts` 文件，默认导出 `defineApiRoutes()` 贡献，声明相同的 HTTP 方法、路径及完整内联中间件。
2. 运行 `pnpm nocobase plugin eject --sync` 将其注册进 `server/overrides/index.ts`。

对于不可弹出的页面或整页替换，在 `client/runtime.ts` 中与生成的覆盖列表一并传入 `routeComponentOverrides`（见[页面、路由与导航](../client/pages-routes-and-navigation.md)）。

## 漂移检查、同步与安全升级

### `plugin eject` 常用命令速查

| 命令 | 用途 |
| --- | --- |
| `pnpm nocobase plugin eject <plugin> --list` | 列出插件全部可弹出前后端单元及当前弹出状态 |
| `pnpm nocobase plugin eject <plugin> <unit...> [--dry-run]` | 弹出指定单元并更新 `overrides/index.ts` |
| `pnpm nocobase plugin eject --status` | 对比每份副本记录的版本与 SHA-256 哈希和当前已安装插件的差异（`upstream-changed`、`source-missing`、`not-installed`、`malformed` 或 `upstream unchanged`） |
| `pnpm nocobase plugin eject <plugin> <unit...> --merged [--dry-run]` | 手工合并上游更新后，将副本头注释更新为当前已安装插件的版本与哈希 |
| `pnpm nocobase plugin eject --check` | 校验覆盖文件、`overrides/index.ts` 与已安装插件是否一致，不一致时以 `EJECT_CHECK_FAILED` 失败 |
| `pnpm nocobase plugin eject --sync [--dry-run]` | 根据磁盘副本与 `server/overrides/_app/` 重新生成 `client/overrides/index.ts` 与 `server/overrides/index.ts` |
| `pnpm nocobase plugin eject <plugin> <unit...> --remove [--dry-run]` | 移除指定单元注册；若无其他弹出单元共用该文件则删除副本，交还给插件接管 |

### 升级含弹出副本的插件

弹出副本不会随依赖升级自动修改。每次升级插件或模板后（见[生产构建与模板升级](../engineering/build-and-upgrade.md)），按顺序执行：

1. 启动应用前运行 `pnpm nocobase plugin eject --status`。
2. 对标记为 `upstream-changed` 的文件，对照第 1 行记录的 `node_modules/<package>/<source>` 查看差异，将上游更新合并进副本并保留业务定制。
3. 执行 `pnpm nocobase plugin eject <plugin> <unit...> --merged` 记录已完成合并。
4. 运行 `pnpm nocobase plugin eject --check`、`pnpm typecheck` 与测试套件确认无误。

### 启动校验与测试护栏

- **启动失败保护**：若覆盖目标已在上游改名或删除，启动会报 `overrides nothing`（需弹出新单元或用 `--remove` 清理旧副本）；若同一目标被覆盖两次会报 `is overridden twice`。
- **内置覆盖测试**：默认模板附带 `tests/project/plugin-overrides.test.ts`（执行 `--check`）和 `tests/server/plugin-route-overrides.test.ts`（对每条被覆盖的接口发送匿名请求并断言 `401`，有意公开的路由需登记在其 `publicRoutes` 中）。
- **精简插件测试**：在仅加载部分插件的服务端测试中，使用 `tests/helpers/reduced-runtime.ts` 的 `runtimeWithoutPlugins()` 构造运行时，避免未启用插件的覆盖项被一并加载。
