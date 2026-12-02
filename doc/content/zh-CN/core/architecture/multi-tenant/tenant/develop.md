---
title: 开发租户应用
metaDescription: 在租户端仓库中本地运行租户应用、开发门户，并构建可上传到平台端的版本包。
---

租户应用是一个多门户应用：每个业务模块（如设备管理、试剂管理）是一个门户，服务商在平台端按门户给租户授权。开发人员在 [multi-tenant-sub-app](https://github.com/nocobase/multi-tenant-sub-app) 仓库中开发门户，构建出版本包交给平台端发布。

## 本地运行

需要 Node.js 24 或更高版本、pnpm 11.11.0，以及商业包源的访问权限。先按[配置商业包的授权源](../../../developing-apps/overview.md#配置商业包的授权源)在用户级 npm 配置中设置授权，不要把令牌写进项目。

```bash
git clone https://github.com/nocobase/multi-tenant-sub-app.git
cd multi-tenant-sub-app
pnpm install --frozen-lockfile
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

终端会打印访问地址，例如 `http://127.0.0.1:13000/main/`，用 `config.yml` 中 `users.initialAdmin` 的账号登录。本地运行时没有接入平台，应用处于**独立运行**模式：所有已注册的门户都可以使用，不需要许可证。想加载门户的示例数据，用 `APP_SAMPLE_DATA=true pnpm dev` 启动。

## 开发门户

新建一个门户：

```bash
pnpm nocobase portal create inventory
pnpm dev
```

命令会在 `packages/` 下生成门户骨架并完成注册，重启后自动安装。每个门户有自己的页面、导航、布局和数据表；登录、门户切换和数据库连接由租户应用统一提供。门户的结构、页面开发和权限声明见[开发门户](../../multi-portal/develop.md)。

开发时注意：

- 保持 `package.json` 中的包名 `@nocobase/multi-tenant-sub-app` 不变。可以在**系统设置 → 基本信息**中修改界面上显示的名称和 Logo。
- 门户里每个新的页面和操作都要声明权限，租户管理员才能在[角色与权限](users.md#决定谁能进入哪个门户)中分配。只靠隐藏入口不能代替权限检查。
- 仓库自带 `AGENTS.md` 和门户开发 Skill，使用 Agent 开发时让它先读取这些项目指引。

## 构建版本包

在仓库根目录按运行节点的平台构建。以 Linux x64、Node.js 24 为例：

```bash
pnpm build --target linux-x64 --node-version 24 --tar
pnpm check:portal-archive storage/exports/dist.tar.gz
```

- 版本包生成在 `storage/exports/dist.tar.gz`，把它交给服务商管理员[上传到平台端](../platform/publish-versions.md)。
- `check:portal-archive` 检查版本包里的门户是否完整、是否都已注册，失败时不要上传。
- 运行节点是 ARM64 或 musl 系统时，使用对应的构建目标。
- 每次内容有变化都要提升 `package.json` 中的版本号。平台不允许用不同内容覆盖同一个版本。

版本包中已声明租户标识 `NOCOBASE_TENANT_ID`，平台据此判断它可以作为租户应用开通。不要删除这项声明。

## 升级应用模板

租户应用跟随官方模板和 NocoBase 版本更新。升级时宿主应用和所有门户一起升级，按仓库中的升级说明（`docs/upgrades/`）逐个版本迁移门户，完成后重新构建并检查版本包，再交给平台端发布。也可以让 Studio 中的 Agent 按仓库的升级规则完成这项工作。
