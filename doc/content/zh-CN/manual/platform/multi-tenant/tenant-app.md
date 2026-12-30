---
title: 开发租户应用
metaDescription: "为 NocoBase 多租户平台开发并打包租户应用：基于企业版 tenant 能力初始化、结合多门户拆分可售卖模块、遵守路径中立与迁移纪律、打包版本包并用 Coding Agent 完成发版前核验。"
minimumEdition: enterprise
---

租户应用本身是一套标准的 NocoBase 3 企业版应用。研发团队只需维护一份代码库并构建不可变版本包（`dist.tar.gz`），上传到多租户平台即可为不同客户开通独立实例。

## 启用多租户应用能力

在空目录或已有企业版应用目录中，直接告诉 Coding Agent 基于企业版 `tenant` 模板新建项目或为当前应用启用 `tenant` 能力，即可一次配齐 Platform SSO、租户许可证同步与 `NOCOBASE_TENANT_ID` 声明（手动命令见文末折叠参考）。

> [!NOTE] 不要重复声明 NOCOBASE_TENANT_ID
> `tenant` 能力已自动声明 `NOCOBASE_TENANT_ID`；若项目此前手动声明过，请先删除，否则启动会报错。上传版本包时平台会校验该声明，缺失则拒绝导入。

标准企业版 `tenant` 模板覆盖**平台托管**的租户，包括在线授权同步、Platform SSO、门户热授权与版本升级。以下平台能力还取决于应用版本是否支持对应协议，模板目前未内置，向客户提供前需自行实现并验证：

- **私有部署**：导入并校验离线许可证
- **初始管理员密码重置**：执行平台下发的本地管理员密码重置
- **只读排查**：接受平台人员带审计的只读进入
- **7 日活跃人数**：在授权同步时上报
- **测试租户对外隔离**：声明 `NOCOBASE_TEST_COPY`，并在启用时拦截对外消息与外部调用

## 用多门户拆分可售卖模块

需要按客户合同勾选不同功能模块并支持在线增购时，让 Coding Agent 在启用 `tenant` **之后**再启用[多门户](../multi-portal.md)并创建各业务门户（如何开发和扩展门户详见[多门户](../multi-portal.md)）。面向多租户平台发布时需额外守住三条约束：

- **默认不安装**：可售卖门户在服务端注册时保持 `defaultInstalled: false`，由平台下发许可证自动安装；未安装门户的 `/api/portals/<key>` 接口自动返回 `404`。
- **元数据、根依赖与稳定标识**：每个门户包在 `package.json` 声明 `nocobase.portal` 并列入根运行时 `dependencies`，版本导入时会自动同步到 **门户目录**；对外发布后不要修改 `nocobase.portal.key`。
- **显式声明门户间依赖**：若门户之间存在表或服务依赖，在注册时声明 `dependencies`，避免单独授权时缺依赖。

## 开发与迁移四条纪律

同一份版本包会部署到众多客户实例与独立数据库上，开发时务必遵守：

- **路径与域名中立**：不要在路由、链接、接口或回调里硬编码 `/main` 或客户域名；前端用 `useApiClient()`（门户内用 `usePortalApi()`），服务端从 `app.config.get('app.publicOrigin')` 与 `app.config.get('app.publicBasePath')` 拼地址。切勿将 `config.yml`、`.env` 或 `storage/` 打入版本包。
- **身份与业务权限分离，保留本地恢复**：Platform SSO 只验证身份，所有业务接口必须独立做认证与权限校验；保留 `<租户基路径>/login?auth=local` 供应急恢复，本地退出跳转 `/login?signedOut=1`。
- **已发布迁移不可修改**：版本上传后不要修改或重命名既有迁移文件，所有修正一律新增迁移；破坏性列变更先扩展再收缩。支持的外部数据库驱动（PostgreSQL / MySQL）需放在根 `dependencies` 中；PostgreSQL 按 Schema 隔离时避免跨 Schema 引用。
- **种子幂等，演示数据标 `sample: true`**：常规种子只放必需基础数据且不覆盖客户修改；本地演示数据写在带 `sample: true` 的种子里，生产与托管租户默认不开启 `APP_SAMPLE_DATA`。

## 打包与发版前检查

每次发版先递增 `package.json` 中的 `version`（平台已上传版本不可覆盖），再按目标运行节点的操作系统、CPU 架构与 Node.js 主版本构建归档 `storage/exports/dist.tar.gz`。上传前在本地确认三项：

1. 类型检查、代码规范、测试与配置校验全部通过；
2. 归档中不含 `.env`、`config.yml` 或 `storage/`，且 `dist/variables.json` 声明了 `NOCOBASE_TENANT_ID`（配置了门户校验脚本时同步执行门户归档检查；PostgreSQL 目标需确认备份能力支持 Schema 备份与还原）；
3. 使用非 `/main` 的 `APP_BASE_PATH` 启动构建产物验证页面与接口正常，并分别在空库和上一版本库副本上验证数据库迁移无误。

随后按[版本与升级](releases.md)手动上传或 CI 推送到平台，并用测试租户验证真实 SSO 与门户授权。

## 用自然语言让 Coding Agent 适配与打包

可以直接在租户应用目录里让 Coding Agent 完成初始化、门户拆分、规则核查与打包：

```prompt
把这个企业版应用适配为多租户平台的租户应用：
- 启用 tenant 能力并检查无重复 NOCOBASE_TENANT_ID 声明；
- 启用多门户并新建「设备运维」和「备件库存」门户，保持 defaultInstalled: false；
- 检查路由与回调无硬编码 /main，演示种子标记 sample: true；
- 递增版本号，按 linux-x64 与 Node.js 24 打包 dist.tar.gz 并执行发版前检查。
```

<details>
<summary>手动命令行参考（点击展开）</summary>

不使用 Coding Agent 或配置 CI 流水线时，可按需运行以下命令：

1. **初始化或启用 `tenant` 能力**：
   ```bash
   # 新建项目
   pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
   cd my-tenant-app && pnpm nocobase config init --dialect sqlite && pnpm nocobase config check

   # 已有企业版应用启用
   pnpm app:enable tenant && pnpm app:enable tenant --apply
   pnpm install && pnpm nocobase config init --dialect sqlite && pnpm nocobase config check
   ```

   `--dialect` 用于指定目标数据库，并把对应驱动写入根 `dependencies`，确保驱动随归档一起打包。示例使用 `sqlite`，可按需换成 `postgres`、`mysql` 等。脚本或 CI 中省略该参数会报 `DIALECT_REQUIRED`。使用 SQLite 以外的数据库时，先在 `config.yml` 中填好 `database.connections.main`，再运行 `config check`。已有应用若已存在 `config.yml`，请传入当前使用的数据库。

2. **启用多门户并创建业务门户**：
   ```bash
   pnpm app:enable multi-portal && pnpm app:enable multi-portal --apply
   pnpm install
   pnpm create @nocobase/portal@beta inventory \
     --title 'zh-CN=备件库存' --title 'en-US=Spare Parts' --icon Warehouse
   ```
3. **构建归档与发版前检查**：
   ```bash
   pnpm typecheck && pnpm lint && pnpm test && pnpm nocobase config check --no-connect
   pnpm build --target linux-x64 --node-version 24 --tar
   pnpm check:portal-archive storage/exports/dist.tar.gz   # 项目配置了门户校验脚本时运行
   node dist/cli/index.js backup capabilities --json      # PostgreSQL 目标核对 schemaBackup/schemaRestore
   ```

</details>
