---
title: 构建与发布
metaDescription: 随 App 一体化构建交付本地 NocoBase 3 插件，掌握 peerDependencies、tarball 与 nocobase.ejectable 打包规范，并将共享插件发布到团队私有 npm 源。
---

**本地插件可以一直在 App 内构建和交付，无需先发布到 npm。** 位于 `packages/` 下的本地插件通过 `workspace:*` 依赖和显式运行时注册接入应用；在 App 根目录执行 `pnpm build` 时，构建流程会按依赖顺序编译工作区插件，并将运行时产物收集到 `dist/vendor/`。

当多个 App 或团队需要共享同一插件、并独立管理版本与升级节奏时，再将其发布到团队私有或公共 npm 源。发布后，源码仍可留在原 App 工作区继续通过 `workspace:*` 维护，而其他 App 安装发布版本。

> 注意与可编辑 UI 源码的边界：插件负责分发运行时服务、API 与持续维护的组件；面向应用直接拷贝修改的 UI 源码属于 UI Library（通过 `shadcn add` 分发），不放在插件自有的 `registry/` 目录中。详见[客户端扩展](../extensions/client.md)。

## 本地构建与随应用交付

仅服务于当前 App 的本地插件，在 App 根目录执行插件检查与整包构建即可：

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm build
```

确认插件 `dist/` 中包含预期的公开导出、`.d.ts` 类型声明、编译后的迁移/种子与 `.manifest.json`，在运行中的 App 验证核心流程后按常规方式部署（见[构建与产物验证](../../app/build.md)与[部署与运维](../../app/deployment.md)）。

## 发布前打包规范

向任何 npm 源（公共源或团队私有源）发布插件前，必须满足以下三项打包契约。

### `peerDependencies` 与依赖边界

- **身份敏感包与全部客户端值导入必须放在 `peerDependencies`，严禁放在 `dependencies`**：包括 `@nocobase/service-provider`、`@nocobase/db`、`@nocobase/app-server`、`@nocobase/audit`、`@nocobase/app-client`、`@nocobase/app-cli`、`@nocobase/i18n`、`@tanstack/react-query`、`@nocobase/queue`、`@nocobase/message-broker`、`@nocobase/jobs`、`@nocobase/lifecycle`、`@nocobase/concurrency`、`react`、客户端辅助库，以及兄弟插件 `@nocobase/app-plugin-*`。被装出两份副本会导致 `ServiceToken` 身份或 React Context 在运行时分裂。
- **不声明宿主专属包**：不要在任何依赖字段中声明 `hono-openapi`，统一从 `@nocobase/app-server/router` 导入 `describeRoute`、`apiValidator` 与响应辅助函数。
- **确保 `workspace:` 干净解析**：`pnpm pack` 与 `pnpm publish` 会把 `workspace:^` 解析为工作区包的实际版本范围；检查打出的 `package.json`，确保不残留任何 `workspace:` 或 `catalog:` 协议，且稳定版不意外依赖 `-beta.*` 运行时。

### Tarball 内容与 `nocobase.ejectable` 打包规则

| 插件类型 | `package.json` 中的 `files` | `publishConfig.exports` |
| --- | --- | --- |
| 普通编译插件 | `dist`（提供 Skills 时加 `skills`）；排除 `server/`、`database/` 与 `CHANGELOG.md` | `./client`、`./server`、`./cli` 的 `types` 与 `import` 均指向 `dist/` |
| 可弹出插件（`nocobase.ejectable`） | 包含 `dist`、`client`、`server`（按需加 `shared`、`skills`），排除 `dist/client/**/*.js` 与 `.map`，**始终排除 `database/` 与 `CHANGELOG.md`** | 每个 `./client*` 条目保留 `dist/` 下的 `types` 并将 `import` 指向 `.ts` 源码；`./server*` 保持指向 `dist/` 编译产物 |

- 仅在声明 `nocobase.ejectable` 时才随包携带 `server/` 源码，供 `nocobase plugin eject` 复制；运行时不会自动扫描 `server/` 目录，因此不会遮蔽 `dist/server/`。
- **`database/` 源码任何时候都必须排除在 tarball 之外**，确保消费应用始终只从 `dist/database/` 加载编译后的迁移、种子与 `.manifest.json`。详见[开放源码定制](source-customization.md)。

## 发布到团队私有 npm 源

下面以[编写第一个插件](../start/first-plugin.md)中的公告栏插件为例，将其以 `@my-company/app-plugin-announcements@0.1.0` 发布到团队私有源（如 Verdaccio、GitHub Packages 或 Nexus），并在另一个 App 中安装验证。

### 1. 配置源地址与登录

在维护插件的 App 根目录 `.npmrc` 中追加组织作用域的源地址（保留已有的 `@nocobase` 配置；若团队暂无私有源，可在本地用 [Verdaccio](https://www.verdaccio.org/docs/docker/) 启动临时测试源）：

```ini
@my-company:registry=https://npm.example.com/
```

使用具备发布权限的账号登录（CI 中通过受保护密钥注入凭据，切勿把令牌写入仓库源码或 `.npmrc`）：

```bash
npm login --registry https://npm.example.com/
npm whoami --registry https://npm.example.com/
```

### 2. 整理插件清单与包名

保留目录 `packages/app-plugin-announcements/`，确认发布前清单一致：

| 位置 | 调整内容 |
| --- | --- |
| 插件 `package.json` | 确认 `name` 为 `@my-company/app-plugin-announcements`、设置发布 `version`、移除 `private: true` |
| `publishConfig` | 在**已有**的 `publishConfig` 对象中追加 `"registry": "https://npm.example.com/"`，切勿覆盖 `publishConfig.exports` 与 `publishConfig.imports` |
| Client / Server 声明 | 同步 `packageName`、翻译命名空间、测试与 `skills/` 中的包名引用 |
| 宿主 App 文件 | 若修改了包名，同步更新根 `package.json`（保留 `workspace:*`）与各端 `plugins.ts` 导入路径，再执行 `pnpm install` |

> 新建面向共享的插件时，可在 `pnpm create @nocobase/plugin@beta @my-company/app-plugin-announcements ...` 阶段直接传入完整包名，避免后期改名。若插件依赖其他工作区包，应先发布被依赖的包。

### 3. 检查并核对 tarball

在 App 根目录运行完整检查并打出压缩包检查真实产物：

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm --filter @my-company/app-plugin-announcements pack --pack-destination ./artifacts
tar -tzf artifacts/my-company-app-plugin-announcements-0.1.0.tgz
tar -xOf artifacts/my-company-app-plugin-announcements-0.1.0.tgz package/package.json
```

核对清单：

- `./client`、`./server`、`./cli` 等公开入口指向归档内真实存在的文件。
- 归档内不含 `database/` 源码（仅含编译后的 `dist/database/` 与 `.manifest.json`），不含应用配置、密钥与 `CHANGELOG.md`。
- 打包后的 `package.json` 不含未解析的 `workspace:` 或 `catalog:` 协议；切勿把 `.tgz` 提交到 Git。

### 4. 发布并在另一个 App 中安装验证

先干跑再正式发布：

```bash
pnpm --filter @my-company/app-plugin-announcements publish --dry-run
pnpm --filter @my-company/app-plugin-announcements publish
npm view @my-company/app-plugin-announcements@0.1.0 version --registry https://npm.example.com/
```

在**另一个由 `create-app` 创建的目标 App 根目录**验证安装与运行：

1. 在目标 App 的 `.npmrc` 中配置 `@my-company:registry=https://npm.example.com/` 并登录只读账号。
2. 如遇 pnpm 发布冷却期拦截新包，在目标 App 的 `pnpm-workspace.yaml` 中加入自有作用域：

```yaml
minimumReleaseAgeExclude:
  - '@my-company/*'
```

3. 预览、安装注册并验证开发态与生产构建：

```bash
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0 --dry-run
pnpm nocobase plugin register @my-company/app-plugin-announcements --version 0.1.0
pnpm dev
# 在另一个终端验证生产构建
pnpm build
```

发布后续版本时递增 `version` 并发布新版本，绝不覆盖已发布版本；消费方通过 `pnpm nocobase plugin update` 升级后重新构建并部署应用（见[CLI 参考](../../reference/cli.md)）。

## 相关文档

- 发布前运行插件分层测试与交付核对清单：[测试](testing.md)
- 包元信息、`publishConfig.exports` 与发布文件白名单规范：[插件结构](../start/plugin-structure.md)
- 随插件包分发面向消费应用的 AI Skills：[插件 Skills](plugin-skills.md)
- 消费应用侧的插件注册、更新与检查命令参考：[CLI 命令参考](../../reference/cli.md)
