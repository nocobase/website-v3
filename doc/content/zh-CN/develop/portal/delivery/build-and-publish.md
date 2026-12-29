---
title: 构建与发布
metaDescription: "随宿主企业版应用一体化构建、打包与升级 NocoBase 3 本地门户，掌握将共享门户发布到私有 npm 源的身份契约、peerDependencies 与 tarball 规范，以及多门户官方 Skill 同步与可选的开放源码定制。"
---

**大多数门户作为宿主企业版应用的本地工作区包随应用一并构建、部署和升级，无需发布到 npm。** 位于应用 `packages/app-portal-<name>/` 下的本地门户通过 `workspace:*` 依赖和显式双端注册接入宿主应用；执行 `pnpm build` 时，构建流程按依赖顺序编译工作区包并将产物收集到 `dist/vendor/`。

当多个企业版应用需要复用同一个业务门户、并按版本号独立升级时，可以将门户打包发布到团队私有 npm 源（如 `@my-company/app-portal-<name>`）。发布后，源码仍可保留在原开发应用的工作区中继续维护，而其他企业版应用通过私有源安装注册对应版本。交付前的分层测试见[测试](testing.md)。

## 随宿主应用本地构建、打包与升级

### 检查、构建与产出部署包

仅服务于当前宿主应用的本地门户，在应用根目录依次执行门户自检与整包构建即可（详见[应用构建](../../app/build.md)与[部署与运行](../../app/deployment.md)）：

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm build         # 输出自包含的 dist/ 产物
pnpm build --tar   # 生成可分发的部署压缩包
```

构建完成后，确认门户 `dist/` 中包含公开客户端和服务端导出、`.d.ts` 类型声明以及编译后的 `dist/database/` 迁移、Seed 与 `.manifest.json` 校验清单，再按常规方式部署应用。

### 升级语义与数据库清单约束

随宿主应用升级或回滚版本时，必须遵守以下三条规则：

- **增量迁移仅对已安装门户运行**：新版本启动时，系统只对已处于 `installed` 状态的门户应用新增的增量迁移与 Seed；随升级新增但尚未安装的门户保持未安装状态，直到管理员显式安装或宿主策略触发同步（详见[生命周期与宿主](../lifecycle-and-host.md)）。
- **始终保留全部门户源码与迁移文件**：即使某个门户当前已停用或卸载，也不要删除其包源码、迁移或 Seed 文件，否则启动期的执行历史与源码 SHA-256 校验和验证会直接失败（详见[数据库扩展](../extensions/database.md)）。
- **绝不移除 `build` 脚本中的 `nocobase-db-manifests`**：脚手架在门户 `package.json` 中生成的 `"build": "tsc -p tsconfig.json && nocobase-db-manifests"` 会把迁移与 Seed 的源标识和校验和写入 `dist/database/` 下的 `.manifest.json`。移除该步骤会导致生产构建与打包产物丢失数据库任务校验清单。

## 打包并发布共享门户到私有 npm 源

如果多个企业版应用需要共享同一个门户包，可将其作为带组织作用域的门户包发布到团队私有 npm 源（私有源搭设与 Verdaccio 本地配置步骤沿用[插件构建与发布](../../plugins/delivery/build-and-publish.md)）。门户包在打包和安装时有以下专属契约。

### 稳定身份契约（`name` 与 `nocobase.portal.key`）

门户一旦对外发布给多个消费应用，必须长期保持以下两项身份字段稳定（元数据校验规则见[门户结构](../start/portal-structure.md)）：

- **`nocobase.portal.key`**：同时决定页面前缀 `/portals/<key>`、业务接口前缀 `/api/portals/<key>` 以及接口 `operationId` 的 camelCase 前缀。发布后修改 `key` 会导致已收藏的门户 URL 与既有 API 客户端全部失效。
- **`package.json#name`**：同时作为门户 ID（`PORTAL_ID`）、授权面（`portalSurface(PORTAL_ID)`）、客户端翻译命名空间以及数据库 `portalInstallations`、角色和 API 密钥授权的主键。发布后改名会改变门户标识并导致已有授权记录脱钩。

> [!TIP]
> 若门户最初在本地按 `@nocobase/app-portal-<name>` 创建，务必在**首次对外发布前**切换为自有组织作用域包名（如 `@my-company/app-portal-inventory`），显式写明 `nocobase.portal.key`，并同步更新 `packageName`、宿主 `client/plugins.ts`、`server/plugins.ts`、翻译命名空间及测试引用。

### `peerDependencies` 与依赖边界

共享门户在消费端企业版应用进程内加载，必须严格遵守宿主单实例依赖边界：

- **宿主共享包与全部客户端值导入必须放在 `peerDependencies`，严禁放在 `dependencies`**：包括 `@nocobase/app-plugin-multi-portal`、`@nocobase/app-plugin-authorization`、`@nocobase/authorization`、`@nocobase/app-server`、`@nocobase/app-client`、`@nocobase/db`、`@nocobase/i18n`、`@nocobase/service-provider`、`react`、`react-router`、`@tanstack/react-query`、`lucide-react`、新增 `./cli` 时引入的 `@nocobase/app-cli` 与 `@oclif/core`，以及运行时导入的其他插件或前置门户包。装出两份副本会导致 `ServiceToken` 身份或 React Context 在运行期分裂。
- **非单实例服务端库留在 `dependencies`**：`hono`、`zod` 及门户自有服务端业务库保留在 `dependencies` 中；不要在任何依赖字段声明宿主专属包 `hono-openapi`（统一从 `@nocobase/app-server/router` 导入）。
- **绝不发布未解析的 `workspace:` 或 `catalog:` 协议**：`pnpm pack` 与 `pnpm publish` 会把 `workspace:^` 解析为实际版本范围；检查打包后的 `package.json`，确认不含任何 `workspace:` 或 `catalog:` 残留，且版本范围匹配目标企业版应用运行线。
- **不导入原宿主应用的私有文件**：门户页面内的 `#components/*`、`#hooks/*`、`#lib/*` 通过自身的 `imports` 与 `publishConfig.imports` 解析，确保脱离原开发应用后可独立安装运行。

### Tarball 内容、`files` 与 `publishConfig.exports`

| 门户类型 | `package.json` 中的 `files` | `publishConfig.exports` |
| --- | --- | --- |
| 普通编译门户 | `dist`（提供门户 Skill 时加 `skills`，提供 `nocobase.appConfig` 时加 `templates`）；**始终排除 `database/` 与 `CHANGELOG.md`** | `./client`、`./server`（以及可选 `./cli`）的 `types` 与 `import` 均指向 `dist/` |
| 可弹出门户（`nocobase.ejectable`） | 包含 `dist`、`client`、`server`（按需加 `shared`、`skills`、`templates`），排除 `dist/client/**/*.js` 与 `.map`，**始终排除 `database/` 与 `CHANGELOG.md`** | 每个 `./client*` 条目保留 `dist/` 下的 `types` 并将 `import` 指向 `.ts` 源码；`./server*` 指向 `dist/` 编译产物 |

- **`database/` 源码在任何情况下都必须排除在 tarball 之外**，确保消费应用只从 `dist/database/` 加载编译后的迁移、Seed 与 `.manifest.json`。
- 发布前移除 `private: true`、设置 `version`，并在**已有**的 `publishConfig` 对象内追加 `"registry": "https://npm.example.com/"`（切勿覆盖掉既有的 `publishConfig.exports` 与 `publishConfig.imports`）。

### 打包核验、发布与在其他企业版应用中安装

在维护门户的应用根目录配置 `.npmrc` 并登录后，依次执行校验、打本地 tarball 检查与发布：

```bash
pnpm --filter @my-company/app-portal-inventory check
pnpm --filter @my-company/app-portal-inventory pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-portal-inventory-0.1.0.tgz
tar -xOf artifacts/my-company-app-portal-inventory-0.1.0.tgz package/package.json
pnpm --filter @my-company/app-portal-inventory publish --dry-run
pnpm --filter @my-company/app-portal-inventory publish
```

确认归档内不含 `database/` 源码、`CHANGELOG.md`、密钥或未解析的 `workspace:` / `catalog:` 协议，且切勿把 `.tgz` 提交到 Git。

在**另一个已注册 `@nocobase/app-plugin-multi-portal` 的企业版应用根目录**配置作用域 `.npmrc`（必要时在 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 中加入 `'@my-company/*'`），然后按完整带作用域包名注册并验证：

```bash
pnpm nocobase plugin register @my-company/app-portal-inventory --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-portal-inventory --version 0.1.0
pnpm dev
# 在另一个终端验证生产构建
pnpm build
```

> [!IMPORTANT]
> 对门户包执行 `plugin register`、`plugin update`、`plugin unregister` 或 `plugin eject` 时，**必须传入完整带作用域包名**（例如 `@my-company/app-portal-inventory`）。短名称会被自动展开为 `@nocobase/app-plugin-<name>`，无法匹配 `app-portal-*`。同时确认该门户在 `client/plugins.ts` 与 `server/plugins.ts` 中排在 `@nocobase/app-plugin-multi-portal` 之后，启动后再通过 **系统设置 › 门户** 或宿主同步完成安装。

私有 npm 源（含 Verdaccio）的完整搭建流程见[插件构建与发布](../../plugins/delivery/build-and-publish.md)，消费端升级命令（`pnpm nocobase plugin update`）见[CLI 参考](../../reference/cli.md)。

## 门户 Skills 与可选的开放源码定制

### 同步官方多门户开发 Skill

`@nocobase/app-plugin-multi-portal` 自带面向应用开发者的官方多门户开发 Skill（`nocobase-app-plugin-multi-portal-development`）。在任意企业版应用根目录执行以下命令，将其同步到 `.agents/skills/` 和 `.claude/skills/`：

```bash
pnpm nocobase skills sync --package @nocobase/app-plugin-multi-portal
```

- 该 Skill 是通用插件开发 Skill（`nocobase-app-plugin-development`）的门户专项补充，两者应配合阅读，而非互相替代。
- `.agents/skills/` 与 `.claude/skills/` 下均为同步生成产物，**请勿手工编辑同步副本**；升级 `@nocobase/app-plugin-multi-portal` 后重新运行上述同步命令即可更新到最新版本。

### 共享门户专属 Skill 与源码弹出（可选）

对于在多个企业版应用间复用的共享门户包，还可以按需提供以下两项插件交付能力：

- **门户专属 Skill**：`skills sync` 原生支持 `app-portal-*` 包，目录命名须遵循 `<scope>-app-portal-<name>` 前缀约定，例如 `skills/my-company-app-portal-inventory/SKILL.md`（或带后缀 `skills/my-company-app-portal-inventory-<suffix>/SKILL.md`）。将 `"skills"` 加入 `package.json#files` 后，消费应用执行 `pnpm nocobase skills sync` 即可同步（详见[插件 Skills](../../plugins/delivery/plugin-skills.md)）。
- **可选的 `nocobase.ejectable` 开放源码定制**：若共享门户允许消费应用接管其单个页面或业务接口，可在门户 `package.json` 中声明 `nocobase.ejectable` 并按上表规则随包发布 `client/` 与 `server/` 源码（同时继续排除 `database/`）。消费端通过完整包名执行弹出并校验：

```bash
pnpm nocobase plugin eject @my-company/app-portal-inventory --list
pnpm nocobase plugin eject @my-company/app-portal-inventory <unit>
pnpm nocobase plugin eject --check
```

请注意区分弹出**业务门户自身**的页面与接口（`@my-company/app-portal-<name>`），以及弹出**宿主多门户中心插件** `@nocobase/app-plugin-multi-portal` 的页面与管理接口（`pnpm nocobase plugin eject multi-portal --list`，详见[生命周期与宿主](../lifecycle-and-host.md)）。通用弹出规范见[开放源码定制](../../plugins/delivery/source-customization.md)。

## 相关文档

- 发布前运行门户自动化测试与生命周期验收清单：[测试](testing.md)
- 门户包目录布局、`nocobase` 清单元数据与依赖边界：[门户结构](../start/portal-structure.md)
- 编写随包分发的插件 Skills 与可选的开放源码定制契约：[插件 Skills](../../plugins/delivery/plugin-skills.md)、[开放源码定制](../../plugins/delivery/source-customization.md)
- 将企业版多门户应用打包为多租户租户应用版本：[使用手册 › 开发租户应用](../../../manual/platform/multi-tenant/tenant-app.md)
