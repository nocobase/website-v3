---
title: 租户应用开发与适配
metaDescription: 面向 NocoBase 一租户一应用的多租户平台开发与适配租户应用，涵盖独立挂载路径与公开源规范、Platform SSO 与本地恢复登录、租户级迁移安全、可选多门户组合以及版本包构建与发版前检查。
---

NocoBase 多租户采用**一租户一应用**模型：租户应用本身是一套独立的 NocoBase 3 应用，打包一次后由平台端为每位客户开通一套独立运行的实例。开发或适配前，建议先阅读[多租户概述](overview.md)与[开发与打包子应用](../apps/develop-sub-apps.md)。

## 租户应用与多租户平台的关系

多租户平台端组合 `@nocobase/app-plugin-deployment`、`@nocobase/app-plugin-multi-app` 与 `@nocobase/app-plugin-identity-provider` 负责实例编排与平台身份，租户应用侧集成 `@nocobase/app-plugin-platform-sso`（按需组合 `@nocobase/app-plugin-multi-portal`）：

| 层次 | 平台端负责 | 每个租户实例负责 |
| --- | --- | --- |
| 身份与访问 | 平台账号、租户管理员指派、OIDC 客户端凭据与 SSO 开关 | 租户本地用户表、会话、业务角色、页面与操作权限、数据范围及本地恢复管理员 |
| 运行与数据 | 版本包、部署节点、实例生命周期、备份调度与门户授权 | 独立数据库、`storage/` 文件目录、运行时配置存储及全部客户业务数据 |
| 交付发布 | 接收不可变 `dist.tar.gz` 版本包、测试租户验证及逐租户升级 | 应用代码、数据库迁移、种子数据以及可选的模块化门户包 |

与面向单一业务系统通过 `pnpm nocobase deploy` 交付的普通子应用（见[开发与打包子应用](../apps/develop-sub-apps.md)）相比，租户应用需要用同一条不可变发布线服务众多互相隔离的客户实例。因此每个版本包必须路径无关、声明 `NOCOBASE_TENANT_ID`、保证跨版本升级不破坏客户数据，且绝不打包环境密钥或演示数据。

## 项目搭建、挂载路径与 `app.publicOrigin` 规范

### 基于企业版 `tenant` 能力初始化

使用已取得权限的 `tenant` 模板创建项目，或在现有企业版应用中启用 `tenant` 能力：

```bash
# 方式一：直接基于 tenant 模板创建项目
pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
cd my-tenant-app
pnpm nocobase config init
pnpm nocobase config check

# 方式二：在已有企业版项目中启用 tenant 能力
pnpm app:enable tenant
pnpm app:enable tenant --apply
pnpm install
pnpm nocobase config init
pnpm nocobase config check
```

使用方式二前，先将应用升级到包含 `tenant` 的企业版模板版本。如果预览提示冲突，先合并冲突，再执行 `--apply`。

`tenant` 已包含 `sub-app` 的平台登录能力，并会同步平台下发的租户许可证。它已声明 `NOCOBASE_TENANT_ID` 和许可证相关变量，不要再按下文自行声明；应用中原有的 `NOCOBASE_TENANT_ID` 声明也要删除，否则应用会因重复声明而无法启动。

如果需要在租户应用内按模块售卖门户，在启用 `tenant` **之后**再启用 `multi-portal`（`pnpm app:enable multi-portal --apply`）。

### 保持路由、静态资源与回调地址可重定位

`pnpm build` 产出的构建结果与挂载路径无关：Vite 默认生成相对资源路径（`./`，或构建期显式指定的 `CDN_BASE_URL`），服务端按平台端启动实例时注入的 `APP_BASE_PATH` 与 `APP_PUBLIC_ORIGIN` 提供服务。

编写客户端与服务端代码时应严格保持路径中立，确保同一份归档能在任意租户路径前缀下运行：

- **禁止硬编码 `/main`、租户标识或单租户域名**：无论是路由声明、站内链接、API 请求、重定向还是服务端回调地址，都不能写死部署基路径。
- **客户端路由与资源**：应用路由相对应用根声明（例如 `/orders`、`/settings/storage`），接口调用统一使用 `useApiClient()`（门户内使用 `usePortalApi()`），运行时应用地址使用 `@nocobase/app-client` 的 `resolveAppUrl()`，`public/` 静态资源使用 `resolveAssetUrl()`。
- **服务端外链与回调**：从 `app.config.get('app.publicOrigin')`（`APP_PUBLIC_ORIGIN`）和 `app.config.get('app.publicBasePath')`（`APP_BASE_PATH`）拼接外部链接和回调，不要信任原始请求头或硬编码 `/main`。
- **避免跨源依赖**：浏览器端不依赖平台端 Cookie，也不直接向平台域发起跨源接口读取。

### 声明 `NOCOBASE_TENANT_ID` 与清洁的运行时变量

执行 `pnpm build` 时，NocoBase 会把所有配置段的 `env` 映射写入 `dist/variables.json`，把段规则写入 `dist/config-manifest.json`：

- **声明 `NOCOBASE_TENANT_ID`**：在应用的服务端配置中显式映射 `NOCOBASE_TENANT_ID`（设置 `required: false`，以免本地开发未传该变量时被阻塞）。上传版本包时，多租户平台会检查包内是否声明了 `NOCOBASE_TENANT_ID`，未声明则拒绝作为租户版本开通。运行时传入 `NOCOBASE_TENANT_ID` 还会让备份 CLI 将 PostgreSQL 备份与还原自动限定在当前租户配置的 Schema 内。
- **隔离密钥与运行时状态**：切勿将 `config.yml`、`.env`、`storage/` 或已部署实例的凭据提交到代码仓库或打入版本包。`DB_*`、`SECRETS_KEYS`、`INITIAL_ADMIN_*`、`APP_PUBLIC_ORIGIN`、`APP_BASE_PATH`、`PLATFORM_*` 与 `NOCOBASE_TENANT_ID` 全部留给平台在开通与配置阶段按实例注入。

## Platform SSO、租户本地权限与恢复登录

### 接入 `@nocobase/app-plugin-platform-sso`

确认租户应用已完整接入 `@nocobase/app-plugin-platform-sso` 的三个部分（`sub-app` 预设已默认完成）：

1. **服务端与客户端插件**：在 `server/plugins.ts` 注册 `@nocobase/app-plugin-platform-sso/server`，在 `client/plugins.ts` 注册 `@nocobase/app-plugin-platform-sso/client` 的 `platformSso()`，并将该插件的 `client` 目录纳入应用的 Tailwind 扫描范围，确保顶栏 `app-switcher` 样式完整。
2. **平台配置工厂**：在 `server/config/index.ts` 的 `platform` 段注册 `@nocobase/app-plugin-platform-sso/config` 导出的 `definePlatformConfig()`。它负责映射 `PLATFORM_URL` 与 `PLATFORM_SSO_*`（`ISSUER`、`IDENTITY_NAMESPACE`、`CLIENT_ID`、`CLIENT_SECRET`、`APP_ID`、`ACCOUNT_LINKING_MODE`），且仅公开安全字段（`platform.url`、`platform.sso.enabled`、`platform.sso.providerId`、`platform.sso.appId`、`platform.sso.accountLinkingMode`），绝不下发客户端密钥。
3. **合并原生认证选项**：将 `platformAuthOptions(runtime, { admitSubject })`（或 `@nocobase/app-plugin-platform-sso/server/host-auth` 的 `withPlatformAuth(localAuth, (runtime) => ({ admitSubject, admitLinkTarget }))`）合入原生认证配置。如曾启用 Better Auth 的 OAuth Proxy 插件请将其移除，Platform SSO 直接使用租户回调地址。

账号绑定模式默认保持 `isolated`（`PLATFORM_SSO_ACCOUNT_LINKING_MODE=isolated`），使用 `(providerId, accountId)` 绑定并分配 `sso.invalid` 合成邮箱，避免上游资料变更误绑本地账号。若业务显式开启 `email` 模式，必须实现 `admitLinkTarget(userId, subject)` 并通过 `@nocobase/app-plugin-authentication/server` 的 `authTransactionConnection()` 读取数据，拒绝将平台身份绑定到管理员或本地恢复账号。切勿根据用户资料字段判断平台身份。

### 严格区分平台身份与租户业务权限

Platform SSO 只验证「登录者是谁」，不会自动在租户应用内授予任何业务角色：

- 租户管理员由平台端开通与管理员绑定机制管理；客户员工账号、业务角色、页面权限、操作权限与数据范围全部维护在各租户自己的数据库内。
- 所有业务 API 路由都必须独立执行登录认证和 `authz.guard(...)` / `authz.policy(...)` 校验，仅隐藏前端菜单或按钮不构成权限控制。
- 禁止依据邮箱、用户名或平台角色直接放行租户后台管理操作。

### 保留本地管理员恢复入口与安全退出

即使平台端暂时不可达或关闭了平台 SSO，租户实例仍必须可恢复：

- 保持 `<租户基路径>/login?auth=local` 本地登录可用，便于租户本地管理员应急登录。
- 执行本地退出后，跳转到 `@nocobase/app-plugin-platform-sso/client` 提供的 `platformSignOutPath`（`/login?signedOut=1`），防止活跃的平台会话触发自动重新登录死循环。
- 保持 PKCE、ID Token 验签与 HTTPS 证书校验，不在租户端私自添加不安全 HTTP 开关（受控 HTTP 仅能在平台端显式放行）。

详细排障与可覆盖的 SSO 路由见[平台统一登录（Platform SSO）](../apps/platform-sso.md)。

## 租户级数据库迁移安全与升级纪律

同一个新版本包会逐个升级大量独立的客户数据库，因此每次数据库变更必须同时兼容**全新开通**与**所有在服旧版本升级**。基础写法见[迁移与种子](../../app/database/migrations-and-seeds.md)。

### 自动迁移与只进不退的模式演进

- **保持 `main` 连接启动自动执行**：默认 `main` 连接采用 `schemaManagement: 'managed'`，且 `migrations.autoRun` 与 `seeds.autoRun` 默认为 `true`，平台开通新租户与升级已有租户时会自动执行待运行迁移和种子。
- **已发布迁移不可修改**：版本包一旦上传，严禁修改、重排格式或重命名已包含的迁移文件，否则会改变 SHA-256 校验和并在已有租户上触发校验漂移。所有修复或数据回填一律新增带新时间戳的迁移文件。
- **破坏性变更采用扩展再收缩（expand-and-contract）**：重命名或拆分既有字段时，先通过前向迁移新增可空列并回填数据，待代码切至新列后再在后续版本收敛约束或删除旧列。注意：回退应用代码不会撤销已执行的数据库迁移，平台回滚依赖升级前的完整备份还原。
- **迁移逻辑自包含**：在迁移内用 Collection Builder 显式写出每项表结构操作，不要导入运行期模型或动态注册表，防止后续代码演进悄然改变历史迁移行为。

### 幂等种子与禁止生产写入示例数据

- **常规种子只放运行必需数据**：仅将系统字典、基础规则等运行必需记录写入常规种子，写入前按键检查是否存在，绝不覆盖租户管理员在运行期间修改过的内容。
- **演示数据显式标记 `sample: true`**：用于本地预览或销售演示的数据必须写在带 `sample: true` 的种子中：

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612010001_demo_records',
  sample: true,
  async run(context) {
    // 仅在 app.sampleData / APP_SAMPLE_DATA 为 true 时执行
  },
});
```

生产环境与平台托管租户必须保持 `app.sampleData`（`APP_SAMPLE_DATA`）未设置或为 `false`，避免客户实例混入示例数据。

### 数据库驱动、Schema 隔离与备份兼容

- **将支持的驱动提升到 `dependencies`**：平台开通租户时支持从版本包内置驱动中选择方言（`GET /deployment/versions/{id}/setup`）。构建前将目标数据库驱动从 `devDependencies` 移至 `dependencies`，`pnpm build` 会在离线阶段校验驱动完整性。
- **遵守租户 Schema 隔离**：当租户使用 PostgreSQL 或 KingbaseES 并设置 `NOCOBASE_TENANT_ID` 时，表、视图、分区与约束全部留在配置的 Schema 内，避免跨 Schema 引用。
- **校验备份能力**：在 PostgreSQL 或 KingbaseES 环境下激活、备份或还原前，App Host 会执行 `node dist/cli/index.js backup capabilities --json`，要求返回 `schemaBackup: true` 与 `schemaRestore: true`。升级框架时同步更新 `@nocobase/app-cli`、`@nocobase/app-server` 与 `@nocobase/backup`。

## 可选：在租户应用内组合多门户模块

若需要按客户按需售卖不同业务模块（例如分别授权设备管理、试剂管理），可在租户应用中引入 `@nocobase/app-plugin-multi-portal`：

1. 在已启用 `sub-app` 的项目中执行 `pnpm app:enable multi-portal --apply`，并在 `packages/app-portal-<name>/` 下为每个可授权模块创建门户包，在其 `package.json` 中声明 `nocobase.portal` 元数据。
2. 服务端注册门户时设置 `defaultInstalled: false`，前端使用 `definePortalRoutes()` 声明页面，服务端使用 `definePortalApiRoutes()` 挂载 `/api/portals/<key>` 接口，并在 `server/plugin.ts` 中使用 `database: { connections: { main: {} } }` 声明连接任务。
3. 门户之间存在表或服务依赖时在注册时显式声明 `dependencies`，并确保应用的 Tailwind 扫描覆盖所有门户包目录。
4. 确认各门户包都位于应用根 `package.json` 的运行时 `dependencies` 中：版本包导入时，`@nocobase/app-plugin-deployment` 会扫描根运行时依赖中声明 `nocobase.portal` 的包（写入 `artifact.portalPackages`），自动登记到平台端的**门户目录**。

版本上传后，平台运营即可在界面上编辑门户展示信息、配置常用组合，并为不同租户灵活增减门户授权，无需单独出包。门户开发细则见[开发门户](../multi-portal/develop-a-portal.md)。

## 打包与发布版本包到多租户平台

每次内容变更打包前，先递增 `package.json` 中的 `version`（严格语义化版本，不带 build metadata）。平台上的已上传版本不可变，用同一版本号上传不同内容会被拒绝。

在租户应用根目录按目标部署节点的操作系统、CPU 架构、libc 与 Node.js 主版本构建归档（例如 Linux x64、Node.js 24）：

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

如果项目配置了门户归档完整性检查脚本（例如 `check:portal-archive`），上传前务必执行校验：

```bash
pnpm check:portal-archive storage/exports/dist.tar.gz
```

构建产物位于 `storage/exports/dist.tar.gz`，内含 `dist/`（含生产 `dist/node_modules`、`dist/variables.json` 与 `dist/config-manifest.json`）、`config.example.yml` 及可选 Docker 文件，不包含运行时配置、数据库或上传文件。

将 `storage/exports/dist.tar.gz` 推送到多租户平台支持两种方式：

- **手动上传**：在平台端打开**应用与版本 → 上传版本包**。
- **CI 自动推送**：在平台端**系统设置 → API 密钥**创建对应应用的推送密钥，在 CI 中向 `POST <平台地址>/api/deployment/artifacts/import` 发送归档，携带 `x-api-key` 与每次生成的时间戳加 UUID 格式 `Idempotency-Key`。

新版本上传后默认处于**测试中**状态。先用**测试租户**验证完整流程，再点击**发布给正式租户**供生产客户开通或升级。上传命令、CI 推送示例、门户目录整理与租户升级流程见[发布租户应用版本](publish-versions.md)和[开通、管理与升级租户](tenant-lifecycle.md)；通用构建参数（如 `CDN_BASE_URL` 与 `dist retarget`）见[构建、部署与升级](../../app/engineering/build-and-upgrade.md)。

## 发布前本地验证清单

将版本包上传到多租户平台前，按以下清单在本地逐项核验：

1. **静态与自动化检查**：运行 `pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm nocobase config check --no-connect` 和 `pnpm nocobase authorization check`（项目有定义时加上 `pnpm openapi:check`），确保零错误。
2. **归档与清单检查**：执行 `pnpm build --target <平台> --node-version 24 --tar`，用 `tar -tzf storage/exports/dist.tar.gz` 确认不含 `.env`、`config.yml` 或 `storage/` 数据，核对 `dist/variables.json` 包含 `NOCOBASE_TENANT_ID`、`dist/package.json` 的 `dependencies` 包含目标数据库驱动，并对 PostgreSQL 或 KingbaseES 目标运行 `node dist/cli/index.js backup capabilities --json`。
3. **多门户检查（如使用）**：确认每个门户包均声明 `nocobase.portal` 且位于运行时 `dependencies`，执行 `pnpm check:portal-archive storage/exports/dist.tar.gz`（如项目提供），并确认未安装门户的 `/api/portals/<key>/*` 返回 `404`。
4. **非默认基路径验证**：使用非默认 `APP_BASE_PATH`（例如 `/tenant-preview`）与 `APP_PUBLIC_ORIGIN` 启动构建产物，验证 `GET <APP_BASE_PATH>/api/healthz` 返回 `ok: true`，页面访问、刷新、静态资源、API 请求与 WebSocket 连接均不依赖 `/main`。
5. **全新与升级迁移演练**：分别在空数据库和上一版本数据库副本上运行 `pnpm nocobase db apply`，确认无校验和漂移、客户已有配置与数据未被覆盖，且未设置 `APP_SAMPLE_DATA` 时未写入示例数据。
6. **认证与权限边界验证**：验证 `<APP_BASE_PATH>/login?auth=local` 本地恢复登录正常、本地退出跳转 `/login?signedOut=1` 不触发自动重登、匿名请求返回 `401`、无权限角色返回 `403`。上传到平台后，务必在**测试租户**上完成真实 Platform SSO 登录、应用切换与门户授权验证，再发布给正式租户。
