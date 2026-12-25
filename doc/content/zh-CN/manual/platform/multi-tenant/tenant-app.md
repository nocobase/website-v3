---
title: 开发租户应用
metaDescription: "为 NocoBase 多租户平台开发并打包租户应用：基于企业版 tenant 能力初始化、结合多门户拆分可售卖模块、遵守路径中立与租户级迁移纪律、构建版本包并在发布前完成本地检查。"
minimumEdition: enterprise
---

租户应用本身是一套标准的 NocoBase 3 企业版应用。研发团队只需维护一份代码库并打包成版本归档（`dist.tar.gz`），上传到多租户平台后，即可为不同客户开通彼此隔离的独立实例。

## 启用多租户应用能力

多租户平台要求版本包集成平台统一登录（SSO）、租户许可证同步与 `NOCOBASE_TENANT_ID` 声明。使用企业版 `tenant` 模板新建项目，或在已有企业版项目中启用 `tenant` 能力即可一次配齐：

```bash
# 方式一：基于 tenant 模板新建租户应用
pnpm create @nocobase/app@beta my-tenant-app --template tenant --template-tag beta
cd my-tenant-app
pnpm nocobase config init
pnpm nocobase config check

# 方式二：在已有企业版应用中启用 tenant 能力
pnpm app:enable tenant
pnpm app:enable tenant --apply
pnpm install
pnpm nocobase config init
pnpm nocobase config check
```

- 启用 `tenant` 后已内置平台登录（Platform SSO）与租户许可证同步，并自动声明 `NOCOBASE_TENANT_ID` 及相关许可证变量。若原项目曾手动声明过 `NOCOBASE_TENANT_ID`，请将其删除，避免重复声明导致启动失败。
- 平台上传版本包时会校验 `dist/variables.json` 中是否声明 `NOCOBASE_TENANT_ID`，未声明会被拒绝作为租户版本开通。

## 用多门户拆分可售卖模块

如果希望按客户合同勾选不同功能模块（如设备运维、备件库存、售后服务）并支持在线增购，在启用 `tenant` **之后**再启用[多门户](../multi-portal.md)：

```bash
pnpm app:enable multi-portal --apply
```

开发门户模块时注意四点，确保平台能自动识别并按授权开关生效：

1. **默认不安装**：每个可售卖门户在服务端注册时设置 `defaultInstalled: false`，开通或追加授权时由平台下发许可证自动安装。
2. **声明门户元数据与依赖**：每个门户包在 `package.json` 中声明 `nocobase.portal` 元数据，并列入应用根 `package.json` 的运行时 `dependencies`。版本包导入时，平台会扫描根运行时依赖中的门户包并自动同步到 **门户目录**。
3. **显式声明门户间依赖**：若 A 门户依赖 B 门户的数据表或服务，在注册时声明 `dependencies`，避免单独授权 A 门户时缺少依赖。
4. **未授权门户不可访问**：前端页面通过门户路由注册，后端接口挂在 `/api/portals/<key>` 下；未安装的门户接口会自动返回 `404`。

## 开发与数据迁移注意事项

同一份版本包会部署到众多不同客户的独立实例和数据库上，开发时务必守住两条纪律：

### 公开地址与统一登录适配

- **禁止硬编码路径或域名**：不要在路由、页面链接、接口请求或回调地址中写死 `/main` 或单个客户域名。前端路由相对应用根声明，接口调用统一使用 `useApiClient()`（门户内使用 `usePortalApi()`）；服务端生成外部链接或回调时从 `app.config.get('app.publicOrigin')` 与 `app.config.get('app.publicBasePath')` 拼接。
- **不把环境密钥打进版本包**：不要提交或打包 `config.yml`、`.env` 或 `storage/`。数据库连接、`SECRETS_KEYS`、`APP_PUBLIC_ORIGIN`、`APP_BASE_PATH`、`PLATFORM_*` 与 `NOCOBASE_TENANT_ID` 均由平台在开通租户时按实例注入。
- **区分身份与业务权限**：Platform SSO 只验证「登录者是谁」，不自动赋予租户内的业务角色。所有业务接口都必须执行独立的认证与权限校验，不能只靠隐藏前端菜单控制权限。
- **保留本地恢复登录**：保持 `<租户基路径>/login?auth=local` 本地登录可用，以便平台暂不可达时租户本地管理员仍可应急恢复；本地退出后跳转至 `/login?signedOut=1`，避免活跃平台会话触发自动重登循环。

### 租户级迁移与幂等种子

- **已发布迁移不可修改**：版本包一旦上传，不要修改、重命名或调整已发布的迁移文件，否则已有客户升级时会触发校验和漂移。任何修正或数据回填都应新增迁移文件。
- **字段变更先扩展再收缩**：重命名或拆分既有列时，先新增新列并回填数据，待代码切至新列后再在后续版本移除旧列。回退版本代码不会自动撤回已执行的数据库迁移，平台回滚依赖升级前的备份还原。
- **种子必须幂等，示例数据单独标记**：常规种子只放系统运行必需的基础数据，写入前先检查是否已存在，不覆盖客户已改过的数据；仅用于本地演示的数据必须标记 `sample: true`（生产与托管租户默认不开启 `APP_SAMPLE_DATA`）：

  ```ts
  import { defineSeed } from '@nocobase/db';

  export default defineSeed({
    name: '202612010001_demo_records',
    sample: true,
    async run(context) {
      // 仅在 APP_SAMPLE_DATA 为 true 时执行
    },
  });
  ```

- **数据库驱动与 Schema 隔离**：开通租户时支持选择的外部数据库驱动（如 PostgreSQL、MySQL）需放在应用根 `package.json` 的 `dependencies` 中。使用 PostgreSQL 按 Schema 隔离时，表、视图与约束都应留在当前配置的 Schema 内，避免跨 Schema 引用。

## 打包版本包与本地检查

每次发版前，先递增 `package.json` 中的 `version`（语义化版本号，平台端已上传版本不可覆盖）。然后按目标部署节点的操作系统、CPU 架构与 Node.js 主版本构建归档：

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

构建产物生成在 `storage/exports/dist.tar.gz`。如果项目包含门户归档检查脚本，上传前先运行校验：

```bash
pnpm check:portal-archive storage/exports/dist.tar.gz
```

上传到多租户平台前，建议在本地完成 5 项快速核对：

1. **代码与配置检查**：运行 `pnpm typecheck`、`pnpm lint`、`pnpm test` 与 `pnpm nocobase config check --no-connect`。
2. **归档内容干净**：用 `tar -tzf storage/exports/dist.tar.gz` 确认不含 `.env`、`config.yml` 或 `storage/` 数据，且 `dist/variables.json` 包含 `NOCOBASE_TENANT_ID`、运行时 `dependencies` 包含目标数据库驱动。
3. **备份能力就绪（PostgreSQL）**：运行 `node dist/cli/index.js backup capabilities --json`，确认 `schemaBackup` 与 `schemaRestore` 均为 `true`。
4. **非默认路径验证**：指定非 `/main` 的 `APP_BASE_PATH` 启动构建产物，确认页面、静态资源、API 与 WebSocket 均可正常访问。
5. **升级迁移演练**：分别在空库和上一版本数据库副本上运行 `pnpm nocobase db apply`，确认无报错、不覆盖已有配置且未写入示例数据。

检查通过后，即可按[版本与升级](releases.md)手动上传或通过 CI 自动推送到平台，并用测试租户完成真实 SSO 与门户授权验证。

## 用自然语言让 Coding Agent 适配租户应用

无需手工排查每项适配细节，可以在租户应用项目目录中直接让 Coding Agent 完成初始化、门户拆分与发版前检查：

```prompt
请把这个企业版应用适配为可发布到多租户平台的租户应用：
- 启用 tenant 能力并检查 NOCOBASE_TENANT_ID 声明，避免重复声明；
- 使用多门户拆分「设备运维」和「备件库存」两个可独立售卖模块，默认不安装；
- 检查前端路由与服务端回调是否硬编码了 /main，演示数据种子标记 sample: true；
- 按 linux-x64 与 Node.js 24 打包 dist.tar.gz，并执行本地发版前检查。
```

## 相关文档

- 上传版本包、配置 CI 推送与门户套餐：[版本与升级](releases.md)
- 了解门户生命周期与权限边界：[多门户](../multi-portal.md)
