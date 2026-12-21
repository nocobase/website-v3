---
title: 构建与发布
metaDescription: 随 App 一体化构建交付本地 NocoBase 3 插件，或按严格的 peerDependencies、tarball 打包与 nocobase.ejectable 规则发布至团队私有源与商业源。
---

**本地插件可以一直在 App 内构建和交付，无需先发布到 npm。** 位于 `packages/` 下的本地插件通过 `workspace:*` 依赖和运行时注册接入应用。在 App 根目录运行 `pnpm build` 时，构建流程会按依赖顺序编译本地工作区包，并将交付所需的编译产物收集到 `dist/vendor/`。

当多个 App 或团队需要共享同一插件、并独立选择版本与升级节奏时，再将插件发布到 npm 源。发布后，源码仍可保留在原 App 的工作区中继续通过 `workspace:*` 维护，而其他 App 安装发布版本。

注意与可编辑 UI 源码的边界：插件负责分发运行时服务、API 与持续维护的组件；可编辑的 UI 源码资产属于 UI Library（通过 `shadcn add` 分发），不放在插件自有的 `registry/` 目录中，插件也不发布 `registry.config.json`、`nocobase.registry.items` 或 `public/r` 产物。详见[组件、样式与主题 Token](../client/components-and-tokens.md)。

## 本地构建与随应用交付

仅在当前 App 中使用的插件，在 App 根目录执行插件检查与整包构建即可：

```bash
pnpm --filter @nocobase/app-plugin-announcements check
pnpm build
```

核对插件 `dist/` 中的公开导出、类型声明、编译后的数据库迁移/种子及 `.manifest.json` 校验清单，并在运行中的 App 验证业务流程后按常规方式部署，见[部署](../../../manual/operations/deployment/overview.md)。

## 打包规则：`peerDependencies`、tarball 与 `nocobase.ejectable`

无论发布到公共源、团队私有源还是商业源，发布前都应满足 `pnpm peers:check` 与 `pnpm pack:check` 校验的三项契约。

### `peerDependencies` 规则

- **身份敏感包与客户端值导入必须放在 `peerDependencies`，严禁放在 `dependencies`**：包括 `@nocobase/service-provider`、`@nocobase/db`、`@nocobase/app-server`、`@nocobase/audit`、`@nocobase/app-client`、`@nocobase/app-cli`、`@nocobase/i18n`、`@tanstack/react-query`、`@nocobase/queue`、`@nocobase/message-broker`、`@nocobase/jobs`、`@nocobase/lifecycle`、`@nocobase/concurrency`、`react`、客户端运行辅助包，以及兄弟插件 `@nocobase/app-plugin-*`。被装出两份副本会导致 `ServiceToken` 身份或 React Context 在运行时分裂。
- **宿主专属包不得出现在任何依赖字段中**：不要在 `dependencies`、`peerDependencies` 或 `devDependencies` 中声明 `hono-openapi`，应统一从 `@nocobase/app-server/router` 导入 `describeRoute`、`apiValidator` 与响应辅助函数。
- **确保 `workspace:` 与 `catalog:` 干净解析**：`pnpm pack` 和 `pnpm publish` 会把 `workspace:^` 解析为工作区包的实际版本范围。发布稳定版前务必确认解析出的 peer 版本范围属于目标发布线（避免稳定版意外依赖 `-beta.*` 运行时），并确认打包后的 `package.json` 不残留任何 `workspace:` 或 `catalog:` 协议。

### Tarball 内容与 `nocobase.ejectable` 源码打包规则

| 插件类型 | `package.json` 中的 `files` | `publishConfig.exports` |
| --- | --- | --- |
| 普通编译插件 | `dist`（提供 Skills 时加 `skills`）；排除 `server/`、`database/` 与 `CHANGELOG.md` | `./client`、`./server`、`./cli` 的 `types` 与 `import` 均指向 `dist/` |
| 可弹出插件（`nocobase.ejectable`） | 包含 `dist`、`client`、`server`（以及按需的 `skills`），排除 `dist/client/**/*.js`，并**始终排除 `database/` 与 `CHANGELOG.md`** | 每个 `./client*` 项保留 `dist/` 下的 `types` 并将 `import` 指向 `.ts` 源码；`./server` 保持指向 `dist/` 编译产物 |

这两条规则的原因：

- 声明了 `nocobase.ejectable` 的插件将 `server/` 源码与 `dist/` 一同发布，供 `nocobase plugin eject` 复制端点源码以及 Agent 阅读。运行时已不再按文件路径扫描 `server/` 目录，因此 `server/` 源码不会遮蔽 `dist/server/` 的编译产物。
- **`database/` 源码任何时候都必须排除在 tarball 之外**，即使对可弹出插件也不例外。迁移与种子按 `baseDir` 相对路径加载，发布包只能携带 `dist/database/` 中编译后的迁移、种子和 `.manifest.json`。
- `CHANGELOG.md` 保留在源码仓库中，不写入 `files`，避免发布包体积不断膨胀。

完整校验规则见[可弹出页面与接口](ejectable-units.md)和[测试与验证](testing-and-verification.md)（`validateEjectableManifest()`、`pnpm plugins:check`、`pnpm peers:check`、`pnpm pack:check`）。

## 发布到团队私有 npm 源

下面继续以[编写第一个插件](../start/write-your-first-plugin.md)中的公告栏插件为例，将其以 `@my-company/app-plugin-announcements@0.1.0` 发布到私有源，并在另一个 App 中安装使用。

### 使用 Agent

```text
请把当前 App 的公告栏插件准备为 @my-company/app-plugin-announcements，
检查并构建后发布 0.1.0 到 https://npm.example.com/。
再在另一个 App 中安装、注册并验证这个版本。
```

源登录凭据应通过包管理器登录或 CI 密钥配置提供，切勿写进提示词或插件源码。

### 1. 准备私有源（可选本地 Verdaccio）

团队已有私有 npm 源时，直接使用其 HTTPS 地址与账号并跳至第 2 步；否则可在本地用 [Verdaccio](https://www.verdaccio.org/docs/docker/) 在 `http://localhost:4873/` 搭建测试源。

在独立目录创建 `config.yaml`：

```yaml
storage: /verdaccio/storage

auth:
  htpasswd:
    file: /verdaccio/storage/htpasswd
    max_users: 1000

packages:
  '@my-company/*':
    access: $authenticated
    publish: publisher
    unpublish: publisher
```

以持久化卷启动容器并创建 `publisher` 发布账号：

```bash
docker run -d --name team-npm --restart unless-stopped \
  -p 127.0.0.1:4873:4873 \
  -v "$PWD/config.yaml:/verdaccio/conf/config.yaml:ro" \
  -v team-npm-storage:/verdaccio/storage \
  verdaccio/verdaccio:6

npm adduser --registry http://localhost:4873/ --auth-type=legacy
```

创建完所需账号后，将 `max_users` 设为 `-1` 并执行 `docker restart team-npm` 关闭自助注册。面向团队共享时，请通过 HTTPS 暴露服务并将下文中的 `http://localhost:4873/` 替换为实际 HTTPS 地址。

### 2. 配置 `.npmrc` 并登录

在**维护插件的 App 根目录**的 `.npmrc` 中追加组织 scope 的源配置（保留已有的 `@nocobase` 配置）：

```ini
@my-company:registry=http://localhost:4873/
```

在其他开发机上使用具有发布权限的账号登录：

```bash
npm login --registry http://localhost:4873/ --auth-type=legacy
npm whoami --registry http://localhost:4873/
```

### 3. 准备插件清单

保留目录 `packages/app-plugin-announcements/`，将包名统一更新为 `@my-company/app-plugin-announcements`：

| 位置 | 调整内容 |
| --- | --- |
| 插件 `package.json` | 将 `name` 改为 `@my-company/app-plugin-announcements`，`version` 设为 `0.1.0`，移除 `private: true` |
| Client 与 Server 声明 | 将 `packageName` 改为同一个包名 |
| 插件测试、Skills 与 README | 同步包名与翻译命名空间 |
| App `package.json` | 修改本地依赖键名，继续保留 `workspace:*` |
| App 插件注册文件 | 更新 `client/plugins.ts`、`server/plugins.ts` 与 `cli/plugins.ts` 中的导入路径 |

在 App 根目录运行 `pnpm install`。新建面向共享的插件时可在创建阶段直接传入完整包名，见[创建插件与目录结构](../start/create-and-structure.md)。

核对插件 `package.json` 中的 `publishConfig`、`exports`、`imports`、`files` 与依赖：

- 在**已有**的 `publishConfig` 对象中追加 `"registry": "http://localhost:4873/"`（切勿覆盖掉 `publishConfig.exports` 与 `publishConfig.imports`）。
- 若访问控制由 Verdaccio ACL 管理，可移除脚手架默认的 `"access": "public"`。
- 若依赖其他工作区包，应先发布被依赖的包；打包只会把 `workspace:*` 转为版本范围，不会内联其他包代码。
- 确保插件能脱离原 App 独立工作，不引用原 App 私有文件。

### 4. 检查、打包并核对 tarball

在 App 根目录执行：

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm --filter @my-company/app-plugin-announcements pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-plugin-announcements-0.1.0.tgz
tar -xOf artifacts/my-company-app-plugin-announcements-0.1.0.tgz package/package.json
```

确认：

- `./client`、`./server`、`./cli` 等公开入口指向归档内真实存在的文件（仅声明 `nocobase.ejectable` 时才随包发布 `client/` 与 `server/` 源码）。
- 包内不含 `database/` 源码（仅含编译后的 `dist/database/` 与 `.manifest.json`）。
- 打包后的 `package.json` 无未解析的 `workspace:` 或 `catalog:` 协议，且归档不含应用配置、密钥或 `CHANGELOG.md`。不要把生成的 `.tgz` 提交到 Git。

### 5. 发布并在另一个 App 中安装验证

在发布分支提交代码后，在 App 根目录先预览再发布：

```bash
pnpm --filter @my-company/app-plugin-announcements publish --dry-run
pnpm --filter @my-company/app-plugin-announcements publish
npm view @my-company/app-plugin-announcements@0.1.0 version --registry http://localhost:4873/
```

进入**另一个由 create-app 创建的 App 根目录**：

1. 在该 App 根目录 `.npmrc` 中添加 `@my-company:registry=http://localhost:4873/`（保留默认源与 `@nocobase` 配置），并以只读账号登录（`npm login`）。
2. 如遇 pnpm 发布冷却期拦截团队新包，在 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 中追加自有 scope：

```yaml
minimumReleaseAgeExclude:
  - '@my-company/*'
```

3. 预览、安装、注册并验证该版本（此处不要传 `--no-install`，以便从私有源拉取包）：

```bash
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0
pnpm dev
# 在另一个终端执行：
pnpm build
```

发布后续版本时递增 `version`、更新变更记录并发布新版本，绝不覆盖已发布版本。消费方通过 `pnpm nocobase plugin update` 升级后重新构建部署应用，详见[插件管理](../../app/capabilities/plugin-management.md)。

## 发布到商业私有源

NocoBase 商业插件（`nocobase.edition` 设为 `"pro"` 或 `"enterprise"`）统一发布到 NocoBase 商业私有源（`https://pkg-v3.nocobase.com/`），并从该源安装。商业发布须与开源发布严格隔离：

- **独立凭据**：商业源发布使用专用商业凭据（例如 CI 中的 `PRO_NPM_TOKEN`），不得隐式复用公共 npm 凭据，也不得将令牌写入仓库内的 `.npmrc` 或源码。
- **禁止泄露商业产物**：执行商业发布的 CI 工作流绝不能将商业源码树、插件 tarball 或发布候选树作为公开构建产物上传。
- **使用方配置**：消费端 App 为 `https://pkg-v3.nocobase.com/` 配置作用域或命令级凭据后，`pnpm nocobase plugin register` 与 `pnpm install` 即可拉取授权范围内、且与宿主运行时及 peer 版本兼容的商业插件和数据库驱动。
- **版本线与清单校验**：发布商业插件前务必核对 `nocobase.edition`、`nocobase.pluginPolicy`，通过 `pnpm plugins:check`、`pnpm peers:check` 与 `pnpm pack:check`，并确认所有 `workspace:^` peer 范围均解析到目标框架发布线。详见[插件清单与公开入口](../start/manifest-and-exports.md)。
