---
title: 租户应用开发与适配
metaDescription: 用企业版 tenant 能力新建或升级租户应用，验证平台登录、门户授权和用户上限，排查第 4 步许可证同步超时。
---

用企业版的 `tenant` 能力创建应用，即可打包到[多租户平台](overview.md)开通托管租户，无需自行编写许可证同步代码。`tenant` 自动启用 `sub-app`，后者单独使用时只接入平台登录，不同步租户许可证。

## 新建租户应用

### 单应用与多门户

先配置有权下载企业版包的 npm 源。以下以 beta 渠道为例，创建工具和企业版模板都要选择支持 `tenant` 的版本。若提示缺少预设，检查所选版本。以下两条命令只执行一条。需要按模块授权时选第二条，再按[多门户指南](../multi-portal/quickstart-and-setup.md)添加门户。pnpm 11 默认可能跳过刚发布的版本，装到不支持 `tenant` 的旧版创建工具。下面的 `PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` 只对当次命令取消发布时间限制。

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
```

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-tenant-app --template tenant+multi-portal --template-tag beta
```

在项目目录初始化本地配置并启动。示例使用 SQLite，部署时按实际数据库选择驱动。打开终端打印的 `Local:` 地址。独立开发时不设置租户绑定变量，本地登录成功后即可检查接入结果。

```bash
cd my-tenant-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

## 适配已有企业版应用

**先升级基础模板，再启用能力。** `app:enable` 只更新能力相关文件和依赖，也会更新记录的模板版本。它不会替你合并基础源码或升级其他插件。已有 `sub-app` 的应用也要先核实基线。已完整升级到目标版本的应用可准备新版对照项目、检查重复配置，再启用 `tenant`。

### 备份与获取新旧模板

以下旧包下载步骤适用于 `nocobase.templatePackage` 为 `@nocobase/app-template-enterprise` 的项目。若原项目使用 `@nocobase/app-template-sub-app` 等旧场景模板，先按 `nocobase-app-upgrade` 的场景模板迁移指引，用原版本场景包的解包目录作为 `--from` 基线迁移到企业版。不要用企业版旧包代替原场景包。

提交源码，备份数据库、上传文件和配置。核对 `package.json` 中的 `nocobase.templatePackage`、`nocobase.defaultTemplateVersion` 和 `nocobase.capabilities`。根据创建或发布记录确认原企业版包版本，它可能与基础模板版本不同，不能用应用自己的 `version` 代替。

在应用外的空目录中，把 `OLD_VERSION` 设为原包版本，`NEW_VERSION` 设为已发布且含 `tenant` 的目标版本。以下命令在同一终端运行。下载失败时先恢复企业源权限，不要拿新版替代旧版。

```bash
mkdir old new
npm pack "@nocobase/app-template-enterprise@${OLD_VERSION:?}" --ignore-scripts --pack-destination old
npm pack "@nocobase/app-template-enterprise@${NEW_VERSION:?}" --ignore-scripts --pack-destination new
tar -xzf old/*.tgz -C old --strip-components=1
tar -xzf new/*.tgz -C new --strip-components=1
OLD="$PWD/old"
NEW="$PWD/new"
cp -R old old-ref
cp -R new new-ref
```

若已完成基础升级，只需准备 `NEW` 和 `new-ref`，在 `new-ref` 还原原有能力即可。

`--from` 指向解包根目录，应包含 `package.json`、`presets/base.json` 和 `scripts/app-capability.mjs`。保留两份原包不动，只在 `old-ref`、`new-ref` 中生成对照项目。

### 升级基础模板并核对版本与文件

1. 在两份对照项目中分别还原原能力。例如，已有多门户就分别执行 `node scripts/app-capability.mjs multi-portal --apply`。已有 `sub-app` 也分别执行 `node scripts/app-capability.mjs sub-app --apply`。此时不新增能力。
2. 以旧对照项目为共同基线，按项目的 `nocobase-app-upgrade` 指南将新对照项目与现有应用三方合并。已有多门户的应用可先在应用根目录运行 `node "$NEW/scripts/app-capability.mjs" multi-portal --app "$PWD" --from "$OLD"` 预览能力冲突。合并基础源码、脚本、预设、配置、插件与工具依赖，保留应用名称和版本、数据库驱动、工作区、自建门户及业务迁移。
3. **安装前对齐每个门户的依赖版本。** 逐个检查 `packages/app-portal-*/package.json` 中的 `dependencies`、`peerDependencies` 和 `devDependencies`。把每个 `@nocobase/*` 依赖的版本改成升级后应用根目录 `package.json` 中同名包的版本。各包版本可能不同。只改根目录会导致新旧两份 `@nocobase/app-plugin-multi-portal` 并存，启动时报 `Service "@nocobase/app-plugin-multi-portal/service" is not registered`。
4. 在应用根目录运行 `pnpm install`。有门户时，用 `pnpm -r list @nocobase/app-plugin-multi-portal --depth 0` 确认应用和每个门户显示同一版本，再运行 `pnpm nocobase config check`、`pnpm dev`，用原库副本验证门户和业务记录。确认 `nocobase.defaultTemplateVersion` 与新版对照一致、原能力列表未变，并逐项对比基础文件和依赖，差异应只剩业务定制。停止开发服务，保存这一阶段的备份。

### 清理重复的租户配置

在应用根目录用以下命令只列出文件名。检查 `server/config/app.ts` 等文件的 `env` 映射、工作区包、`.env` 和 `config.yml`，也检查启动环境。

```bash
rg --hidden --no-ignore -l 'NOCOBASE_TENANT_ID|tenantId' -g '!node_modules' -g '!.git' -g '!storage' -g '!dist' .
```

删除自行添加的 `NOCOBASE_TENANT_ID` 映射。业务代码改读 `tenant` 配置中的 `tenantId`，或另取业务配置名。保留数据库字段和平台注入的变量。独立运行时清除本地绑定值，只留下租户 ID 也会因绑定不完整而无法启动。

### 启用租户能力并合并冲突

需要新增多门户时，先将下列流程中的 `tenant` 换成 `multi-portal` 执行一遍（包括生成对照项目）。然后在 `new-ref` 中执行 `node scripts/app-capability.mjs tenant --apply` 生成目标组合。在应用根目录预检，升级后 `--from` 使用同版的 `NEW`。

```bash
pnpm app:enable tenant --from "$NEW"
```

没有冲突时运行 `pnpm app:enable tenant --from "$NEW" --apply`。有冲突时，对照 `new-ref` 逐个合并 `conflicts` 中的文件，检查待删除文件是否仍被引用。保留 `client/plugins.ts` 和 `server/plugins.ts` 中自建门户的导入、注册及对应依赖，合入平台登录，服务端将 `tenant-license` 注册在 `multi-portal` 之后。

仅对已手工合并且仍报冲突的文件逐个指定 `--keep`。例如，只有上述两个文件冲突时，改用以下命令应用变更。

```bash
pnpm app:enable tenant --from "$NEW" --keep client/plugins.ts --keep server/plugins.ts --apply
```

安装依赖后再预检。确认 `conflicts`、`files`、`tool` 均为空，并用原库副本重新启动检查门户和业务数据。

```bash
pnpm install
pnpm nocobase config check
pnpm app:enable tenant --from "$NEW"
```

## 检查接入结果

### 子应用、挂载路径与平台登录

- `package.json` 的 `nocobase.capabilities` 包含 `sub-app` 和 `tenant`。有门户时还包含 `multi-portal`。检查 `server/config/platform.ts`、客户端和服务端的 `platform-sso` 注册，以及 `server/config/auth.ts` 中的 `withTenantAuth(withPlatformAuth(...))`。保留 `isolated` 和 `email` 两种账号关联模式所需的登录回调。
- 路由和资源路径不写死 `/main`。服务端回调使用运行时的 `app.publicOrigin` 和 `app.publicBasePath`。
- 开启平台登录后，未登录用户打开租户地址会自动跳转到平台认证。已有平台会话时，可能直接返回租户应用。指定本地登录、刚退出或登录报错时不会自动跳转。
- 没有平台账号的员工可在租户应用的访问地址后加 `/login?auth=local`，用租户管理员创建的本地账号登录。保留地址中的租户路径，例如 `/acme/login?auth=local`。

### 许可证同步与门户授权

核对 `nocobase.portalEntitlements` 为 `2`，`server/config/index.ts` 已加载 `server/config/tenant.ts`，服务端注册了 `@nocobase/app-plugin-tenant-license`，`server/app.ts` 在应用路由前添加了 `tenantLicenseMiddleware`。平台在部署时注入绑定信息。

应用启动时同步，此后通常每 30 秒同步一次。重启或短时断网时可沿用已保存的有效许可证。授权到期后只读，租户停用或失去在线租约后业务接口不可用。

托管门户由许可证同步安装。应用内不能手动安装或卸载，许可证允许写入时仍可启停已安装的门户。撤销授权并同步后，页面和接口都应无法访问，数据保留。员工的业务权限仍由应用角色决定。

### 租户管理员与本地恢复登录

平台指定的管理员首次用平台账号登录后即可管理用户、角色和门户。已登录过的成员升为管理员后，同步时自动补授，无需重新登录。应用只认已验证的平台身份绑定和平台下发的成员角色，不根据用户名或邮箱授予管理员权限。保留本地管理员，验证租户地址下的 `/login?auth=local` 可用于恢复登录。

平台取消指定后，同步会收回自动授权，保留应用内手动授予的权限。若在应用内手动撤销自动授权，持续指定期间登录和同步都不会恢复。平台取消指定并同步后再重新指定，才会重新授予。更换发行方或签名公钥不会清除这些记录。

### 内部用户数上限

用量上报和服务端限额只统计未删除的人员账号（`kind = person` 且 `deletedAt` 为空）。服务账号不占名额。空库初始化不受限，认证初始化期间唯一新建并记录的本地初始管理员不计入。已有用户的数据库若无可靠标记，初始管理员也计入，不按用户名或邮箱猜测。模板将人员都视为内部用户，外部用户上限不适用。

达到上限时，服务端拒绝新增人员，包括并发新增和需要创建账号的首次平台登录（`USER_LIMIT_REACHED`）。已有用户可继续使用。删除人员或在平台调高上限并同步后重试。定制登录提示时保留 `client/app.ts` 中的 `tenantFetch(runtime)`。

## 保留业务数据与迁移

不要修改已执行的迁移。用新迁移演进表结构，确保重复初始化不会覆盖客户配置或写入示例数据。分别在空库和旧库副本验证。版本包不携带原业务库或上传文件，新开租户使用独立数据。需要迁移数据时另行安排[备份和恢复](backups-alerts-and-ops.md)。

## 打包上传与开通测试租户

按部署节点选择构建目标。以下以 Linux x64、Node.js 24 为例。

```bash
pnpm build --target linux-x64 --node-version 24 --tar
tar -tzf storage/exports/dist.tar.gz
tar -xOzf storage/exports/dist.tar.gz dist/variables.json
```

1. 核对 `dist/variables.json` 含租户绑定变量声明，归档不含本机配置和密钥。按[发布租户应用版本](publish-versions.md)上传 `storage/exports/dist.tar.gz`。
2. [开通测试租户](tenant-lifecycle.md)，选择平台托管和刚上传的版本，按需授权门户，预留管理员名额，开启平台登录并指定管理员。
3. 确认五步完成，**授权与门户**中已签发和实例已生效的版本一致，所选门户均可用。用指定账号登录后，应用会按平台请求在后续同步中回报成员状态。在**租户管理员**页签核对登录和管理员状态。

## 排查第 4 步许可证同步超时

新建托管租户时，如果平台提示“该版本未接入租户许可证同步，缺少以下变量声明：”并列出变量，开通会在第 4 步之前被拦下。按本页启用 `tenant`，重新构建并上传新版本，选择新版本开通。

签发许可证并安装门户时，平台等待约 3 分钟仍未收到首次同步结果会报 `LICENSE_SYNC_TIMEOUT`。先看开通进度和部署日志，再查租户实例日志。

- **没有同步记录**。确认实例在运行，部署的版本确实含 `tenant`。核对 `NOCOBASE_TENANT_ID`、`NOCOBASE_INSTANCE_ID`、`NOCOBASE_LICENSE_PUBLIC_KEY`、`NOCOBASE_LICENSE_REFRESH_URL`、`NOCOBASE_LICENSE_REFRESH_SECRET` 是否由平台完整注入。只检查是否存在，不打印值。旧包缺能力时重新构建并上传新版本，用新版本开通测试租户。
- **同步报错**。出现 `LICENSE_NETWORK_FAILED` 或 `LICENSE_REFRESH_TIMEOUT` 时，从实例所在节点检查平台地址、DNS、代理和防火墙。`LICENSE_SIGNATURE`、`LICENSE_ISSUER`、`LICENSE_IDENTITY` 分别提示核对签名公钥、发行方（`NOCOBASE_LICENSE_ISSUER`）以及租户与实例绑定。校验失败的许可证不会覆盖当前有效版本。若日志显示 `LICENSE_HTTP_<状态码>`，检查网关是否放行同步请求，并核对平台为该实例下发的凭据是否有效。不要输出凭据内容。
- **版本一致但门户未就绪**。核对门户包、依赖和注册。缺包或漏注册时，补齐后重新构建并上传新版本，用新版本开通测试租户。重试仍使用原包。若原包完整，只是安装临时失败，可在平台重试安装。原实例的连接或配置问题解决后，选择**从失败步骤重试**。
- **原管理员仍有权限**。`TENANT_ADMIN_REVOCATION_DEFERRED` 表示暂无其他在用的管理员。许可证仍会生效，原管理员暂时保留权限。请新管理员首次登录，再确认原管理员的自动授权已收回。
