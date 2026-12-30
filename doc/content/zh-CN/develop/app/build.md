---
title: 构建
metaDescription: "深入理解 NocoBase 3 的 pnpm build 完整流水线、dist 自包含产物布局、dist check 依赖校验、跨平台原生模块 dist retarget、--tar 归档、Dockerfile 双模式、构建钩子与模板升级。"
---

本篇面向开发者说明 NocoBase 3 应用的生产构建流水线、`dist/` 自包含产物契约、跨平台原生模块重定向、容器镜像构建以及模板升级的工程步骤。服务器运维与线上升级流程详见 [部署指南](../../manual/operations/deployment/overview.md) 与 [升级指南](../../manual/operations/upgrade.md)。

## 构建流水线与产物结构

在应用根目录运行 `pnpm build`（对应 `scripts/build.mjs` 调用 `@nocobase/app-cli` 的 `build` 命令），会把前端、服务端、CLI 命令、数据库元数据以及生产依赖打包为一份与源码树解耦的自包含目录 `dist/`。

### pnpm build 完整阶段与预检规则

完整构建依次经过以下阶段：

1. **数据库驱动预检（`assertDatabaseDrivers`）**：在编译前核对当前配置引用的数据库方言驱动是否已在生产依赖中安装，避免部署启动时才报错。
2. **内部工作区包构建**：先构建 `./packages/**` 下的本地工作区包；在 CI 已单独构建过内部包时，可设置 `NOCOBASE_SKIP_WORKSPACE_DEPENDENCY_BUILD=1` 跳过此步。
3. **客户端与工具链类型编译**：运行客户端及辅助脚本的 `tsc` 编译。
4. **Vite 前端打包**：加载 `.env` 与 `.env.local`（`process.env` 优先级更高；**不会加载** `.env.production`），默认以 `base: env.CDN_BASE_URL?.trim() || './'` 构建，产出可重定位的静态资源以及 `dist/client/runtime-modules/manifest.json` 和 `dist/client/runtime-modules/shared/*`。
5. **服务端与 CLI 编译**：基于 `tsconfig.server.json` 编译并经 `tsc-alias` 还原路径别名；同时编译生成生产 CLI 入口 `dist/cli/index.js` 与已启用插件命令索引 `dist/cli/plugins.json`。
6. **元数据、变量与配置清单复制**：拷贝 `database/<conn>/metadata/*.json` 与数据库清单至 `dist/database/`，并生成 `dist/variables.json` 与 `dist/config-manifest.json`。
7. **生产清单与依赖安装**：仅基于根 `package.json` 的 `dependencies` 生成 `dist/package.json`，生成 `dist/pnpm-workspace.yaml`（设置 `nodeLinker: hoisted`、`autoInstallPeers: false`，并同步 `allowBuilds`、`overrides` 与 `patches/`）以及脱敏后的 `dist/.npmrc`（仅保留 `registry=`，剥离认证令牌），随后安装生产依赖、实体化软链并移除 `.bin`。
8. **原生模块目标对齐、裁剪与依赖验收**：按目标平台与 Node ABI 对齐原生 `.node` 模块并写入 `nocobase.buildTarget`，裁剪 `.d.ts`、第三方 `.map` 与文档文件，最后运行 `verify-server-deps` 确认服务端无遗漏依赖。

### dist 目录产物清单与可重定位客户端

```text
dist/
├── client/
│   ├── index.html                  # 使用相对路径，可挂载到任意 APP_BASE_PATH
│   ├── assets/                     # Vite 构建的静态资源
│   └── runtime-modules/            # manifest.json 与共享模块（供运行期扩展按需复用）
├── server/
│   ├── standalone.js               # 独立进程生产入口
│   └── embedded.js                 # App Host 嵌入托管入口
├── cli/
│   ├── index.js                    # 生产运行时 CLI 入口（不含开发期主题）
│   └── plugins.json                # 随产物发布的插件运行时命令清单
├── database/                       # 编译后的迁移、种子与 metadata/*.json
├── runners/                        # 可选：afterServerBuild 产出的通用应用 CLI 分发包
├── vendor/                         # 通过 file: 引用的已编译内部工作区包
├── node_modules/                   # 仅含生产依赖，已扁平化并实体化符号链接
├── package.json                    # 含 exports（. / ./embedded / ./standalone）与 nocobase 构建元数据
├── pnpm-workspace.yaml             # 独立安装策略、allowBuilds、overrides 与 patches
├── .npmrc                          # 仅保留 registry= 的脱敏配置
├── variables.json                  # 应用消费的环境变量清单
└── config-manifest.json            # 应用注册的配置项元信息
```

`dist/package.json` 除声明 `main: './server/embedded.js'` 与 `exports`（`.`、`./embedded`、`./standalone`）外，还记录 `nocobase.relocatable: true`、`nocobase.buildTarget`、`builtAt`、`developmentPlugins` 与 `pluginSources`。由于前端资源默认使用 `./` 相对路径构建，同一份 `dist/` 无需重新打包即可直接部署在 `/`、`/main` 或任意子路径下（由运行时 HTML 注入决定最终前缀，见 [部署](deployment.md)）。

## 依赖归位、原生模块与独立打包

### 服务端依赖校验与 pnpm nocobase dist check

前端代码已被 Vite 打包进 `dist/client/`，而 `dist/server/`、`dist/database/` 与 `dist/cli/` 保留标准 ESM 模块导入，运行时只能解析 `dist/package.json`（即根 `package.json` 的 `dependencies`）中声明的包：

- 服务端、数据库迁移/种子、应用 CLI 命令的运行时值导入必须放在根 `package.json` 的 `dependencies`；
- 纯前端依赖、测试框架与构建工具放在 `devDependencies`；
- 在 `./packages/**` 下维护内部共享包时，每个包必须提供非空的 `check` 脚本，由 `pnpm check:packages` 校验。

`pnpm build` 末尾会自动执行 `verify-server-deps`；如需在不重新编译的情况下单独复检现有 `dist/`，可执行：

```bash
pnpm nocobase dist check
```

### 跨平台原生模块重定向与 dist retarget

如果构建机与部署机的操作系统、CPU 架构或 Node 主版本不同（例如在 macOS ARM64 上构建，部署到 Linux x64 容器），原生扩展（如 `better-sqlite3`、`bcrypt` 等 `.node` 文件）必须匹配目标环境 ABI。

既可在 `pnpm build` 时直接指定目标参数，也可以针对已经构建完成的 `dist/` 单独执行重定向，无需重跑前端和 TypeScript 编译：

```bash
pnpm nocobase dist retarget --target linux-x64 --node-version 24
```

使用 `--node-version` 时请注意：支持已知的 Node 主版本号 `20`、`22`、`24`（默认）与 `26`；**传入 `--node-version current` 会直接报错**。要对齐当前宿主机架构与 Node ABI，请改用 `--target current`。重定向成功后会同步刷新 `dist/package.json` 中的 `nocobase.buildTarget`。

### 产物体积裁剪、--tar 归档与 cli build

- **产物体积裁剪**：构建阶段会自动删除 `dist/node_modules/` 中的 `.bin`、`.d.ts` 类型声明、第三方 `.map` 文件与 `.md` 文档文件，降低传输与镜像层体积。
- **生成部署归档（`--tar`）**：运行 `pnpm nocobase build --tar` 会把 `dist/`、`config.example.yml`，以及可选的 `Dockerfile` 与 `Dockerfile.dockerignore`（注意不是 `.dockerignore`）打包为 `storage/exports/dist.tar.gz`，同时自动剥离 `.bin`、`dist/.env*`、`dist/config.yml`、`dist/config.yaml` 与 `dist/storage`。
- **独立应用 CLI 与 Runner 打包（`cli build`）**：`@nocobase/app-plugin-agents/cli` 在 `afterServerBuild` 中默认构建通用 CLI 产物到 `dist/runners/`（可设 `NOCOBASE_SKIP_CLI_BUILD=1` 跳过）；如需生成多平台独立二进制归档，运行 `pnpm nocobase cli build --targets ...`，详见 [应用专属 CLI](cli/app-cli.md)。

## 容器镜像与插件构建钩子

### Dockerfile 的 source 与 prebuilt 模式

应用模板内置的 `Dockerfile` 通过构建参数 `ARG DIST` 支持两种镜像构建路径：

| 模式 | 构建参数 | 工作方式与适用场景 |
| --- | --- | --- |
| **源码构建（默认）** | `--build-arg DIST=source` | 在 `$BUILDPLATFORM` 原生架构上完成编译，再按 `$TARGETARCH` 重定向原生模块，避免在跨架构构建时陷入缓慢的 QEMU 模拟 |
| **预构建直装** | `--build-arg DIST=prebuilt` | 直接拷贝宿主机构建好的 `dist/`，构建阶段严格核对 `dist/package.json` 的 `nocobase.buildTarget` 匹配目标 `linux/<arch> glibc Node <major>` 且 `nocobase.relocatable === true` |

在流水线中先执行 `pnpm build` + `pnpm nocobase dist retarget` 再以 `DIST=prebuilt` 打镜像，可避免在 Docker 内重复安装开发依赖和编译。

### CDN_BASE_URL、runtime-modules 与构建钩子

- **`CDN_BASE_URL`**：构建时传入 `CDN_BASE_URL=https://cdn.example.com/my-app/`，Vite 会将静态资源前缀固定为该地址；未设置时保持相对路径 `./` 以维持可重定位特性。
- **`runtime-modules`**：前端构建在 `dist/client/runtime-modules/` 生成 `manifest.json` 与共享运行时依赖，供动态扩展或微前端模块复用 React 与框架运行时，避免重复打包多份实例。
- **插件构建钩子**：在 `cli/plugins.ts` 中注册的插件可通过 `buildHooks` 接入 `beforeBuild`、`afterClientBuild`、`afterServerBuild` 与 `afterBuild` 四个构建阶段。如何编写插件构建与发布流程，见 [命令行扩展](../plugins/extensions/cli.md) 与 [构建与发布](../plugins/delivery/build-and-publish.md)。

## 模板升级与版本兼容检查

升级应用模板与框架版本时，保留自身业务代码、迁移、主题与权限配置的关键在于利用模板元数据做三方合并，并在切换后复核弹出单元与数据库变更。面向运维人员的完整升级操作说明见 [升级指南](../../manual/operations/upgrade.md)。

### 版本元信息与三方合并流程

每个由官方模板创建的应用都在根 `package.json` 的 `nocobase` 字段记录版本基线：`edition`、`templatePackage`、`upstreamTemplateVersion` 与 `upstreamTemplateCommit`（企业版还包含 `presets`）。手动拉取商业版（Professional / Enterprise）模板包进行三方对比时，必须在 `npm view` 与 `npm pack --json` 中显式指定商业注册表地址：

```bash
# 查看可用模板版本（社区版省略 --@nocobase:registry）
npm view @nocobase/app-template-pro versions --json \
  --@nocobase:registry=https://pkg-v3.nocobase.com/

# 下载基线版本与目标版本压缩包做三方合并（使用 --json 获取准确文件名）
npm pack @nocobase/app-template-pro@<target-version> --json \
  --@nocobase:registry=https://pkg-v3.nocobase.com/
```

合并模板结构文件（如 `Dockerfile`、`vitest.config.ts`、`pnpm-workspace.yaml`、`scripts/`、`client/config/` 等）后，按需更新根 `package.json` 中的 `nocobase.edition`、`templatePackage`（切换版本线时）、`upstreamTemplateVersion`、`upstreamTemplateCommit`，企业版同步复制新的 `nocobase.presets`，再运行 `pnpm install`。

### 弹出单元检查与数据库变更演练

依赖安装完成后，在提交或部署前依次执行兼容性演练与全量门禁：

```bash
pnpm nocobase plugin eject --status          # 查看已弹出页面与 API 路由状态
pnpm nocobase plugin eject --check           # 核对弹出单元与新版本插件接口是否兼容
pnpm nocobase db apply --dry-run             # 演练待执行的数据库迁移
pnpm nocobase db repair --dry-run            # 检查现有库结构与最新定义是否需修复
pnpm check                                   # 运行完整静态检查、测试与生产构建
```

弹出单元的维护与合并原则详见 [源码定制](../plugins/delivery/source-customization.md)。

## 相关文档

- 生产运行契约、环境变量约定与多实例集群架构：[部署](deployment.md)
- 发版前运行单元、集成、契约与端到端质量门禁测试：[测试](testing.md)
- 在模板升级时核对并合并已弹出的插件源码单元：[开放源码定制](../plugins/delivery/source-customization.md)
- 面向运维与应用维护者的版本升级与商业版切换指南：[使用手册 › 版本升级](../../manual/operations/upgrade.md)
