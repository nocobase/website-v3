---
title: 快速开始与已有应用启用
metaDescription: 创建新的多门户应用或为已有应用升级到企业版并启用多门户，然后生成、安装并进入第一个门户。
---

创建一个新的多门户应用，或者把已有应用升级到企业版并启用多门户，再生成并安装一个库存门户。完成后，你会得到一个可以从 **我的门户** 进入、拥有自己 Logo、侧栏和首页的门户，后续开发都在它的基础上进行。

## 准备环境与商业包访问权限

准备 Node.js 24 或更高版本、pnpm 11，以及有权下载企业版商业包的账号。下列命令适用于 Bash 等 POSIX shell；Windows 可使用 WSL。

多门户属于企业版，应用模板、多门户插件和门户生成器都来自商业源。先按[配置商业包授权源](../../index.md)完成配置，再确认当前账号可以查询企业版模板：

```bash
npm view @nocobase/app-template-enterprise@beta version --registry=https://pkg-v3.nocobase.com/
```

使用 Agent 时，要在 Agent 实际执行命令的机器和用户环境中完成配置。Agent 运行在远程机器时，本机的 npm 配置不会自动传过去。不要把读取令牌粘贴到对话中。

## 创建新的多门户应用

从头创建项目时，下面两种方式任选一种。如果要在已有应用中启用多门户，请跳到[为已有应用启用多门户](#为已有应用启用多门户)。

### 使用 Agent 创建

安装全局 `nocobase-create-app` Skill，并按提示选择你使用的 Agent：

```bash
npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
```

重新打开 Agent 会话，让新 Skill 生效。在准备存放项目的父目录打开 Agent，输入：

```prompt
帮我创建一个本地开发用的 NocoBase 3 多门户应用，项目放在 my-portals 目录。
先和我确认数据库和访问方式，启动后告诉我访问地址和首次登录账号。
```

Agent 会检查商业包访问权限，用多门户模板创建项目，再完成依赖安装、配置和启动。完成后，用它给出的地址和账号登录，确认能看到 **我的门户** 和 **系统设置 → 门户管理**。

### 手动创建

在项目的父目录执行，`my-portals` 必须是新目录或空目录：

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 \
NOCOBASE_REGISTRY=https://pkg-v3.nocobase.com/ \
npm_config_registry=https://registry.npmjs.org \
pnpm create @nocobase/app@beta my-portals \
  --template=multi-portal --template-tag=beta
cd my-portals
```

`--template=multi-portal` 会创建企业版应用并启用多门户。创建器会生成源码、安装依赖，并同步依赖提供的开发 Skills。`PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` 仅让本次命令可以安装刚发布的 beta 包；使用公共镜像时，可替换上面的公共 registry 地址。

初始化配置，按提示选择数据库并填写连接参数：

```bash
pnpm nocobase config init
pnpm nocobase config check
```

非交互环境需要显式传入 `--dialect`；各数据库的配置见[数据库配置与兼容性](../../app/database/database-configuration-and-compatibility.md)。通过局域网、域名或代理访问时，先用 `pnpm nocobase config set 'app.publicOrigin=http://<LAN_IP>:<PORT>'` 设置浏览器实际使用的地址，不带 `/main` 等路径。

启动应用：

```bash
pnpm dev
```

打开终端打印的 `Local:` 地址，使用初始管理员登录。未修改 `users.initialAdmin` 时，用户名为 `nocobase`，密码为 `admin123`，首次登录后应更改密码。

登录后能看到 **我的门户** 和 **系统设置 → 门户管理**。新应用还没有门户，两处列表都为空。

## 为已有应用启用多门户

已有应用需要先升级到最新的企业版，再启用多门户。启用只增加多门户插件的注册和门户生成器依赖，不改动应用的布局、路由和业务代码。

### 确认应用当前的版本

在应用根目录查看 `package.json` 中的 `nocobase` 字段：

```bash
node -p "JSON.stringify(require('./package.json').nocobase, null, 2)"
```

| 应用当前的情况 | 要做什么 |
| --- | --- |
| `templatePackage` 为 `@nocobase/app-template-default`（社区版） | 升级到最新的企业版，再启用多门户 |
| `templatePackage` 为 `@nocobase/app-template-multi-portal`（旧的多门户模板） | 升级到最新的企业版，再启用多门户 |
| `edition` 为 `enterprise`，`defaultTemplateVersion` 低于最新企业版 | 升级到最新的企业版，再启用多门户 |
| `edition` 为 `enterprise`，已是最新版本 | 直接[启用多门户](#启用多门户) |

查询最新的企业版版本：

```bash
npm view @nocobase/app-template-enterprise@beta version --registry=https://pkg-v3.nocobase.com/
```

专业版应用（`edition` 为 `pro`）升级到企业版不在本文范围内。

### 升级到最新的企业版

先按[配置商业包授权源](../../index.md)，在 Agent 实际执行命令的环境中配置好商业源。应用使用 Git 管理时，先提交或保存所有改动，从干净的工作区开始；升级前备份数据库。

升级由应用自带的 `nocobase-app-upgrade` Skill 完成。它会比较应用当前的模板和最新的企业版模板，逐个文件合并到应用中，保留你的代码、配置和数据。在应用根目录打开开发 Agent，先确认它能读取项目的 `AGENTS.md` 和 `.agents/skills/nocobase-app-upgrade/SKILL.md`，然后输入：

```prompt
把这个应用升级到最新的企业版，保留我的代码、配置和数据。
先列出要改动的文件和需要我决定的地方，确认后再修改，最后运行检查。
```

Agent 会先新建分支并给出变更计划。遇到你改过、模板也改过的文件时，它会请你决定如何合并。确认后，它会合并模板、更新依赖并同步 Skills。

完成后检查：

- `package.json` 中，`templatePackage` 为 `@nocobase/app-template-enterprise`，`edition` 为 `enterprise`，`defaultTemplateVersion` 为最新版本。
- 启动应用后，可以打开 **系统设置 → Cluster readiness**。
- 原有页面和数据都在，`pnpm typecheck`、`pnpm test` 和 `pnpm build` 通过。

应用以前启用过多门户时，升级会把多门户当时替换的布局和路由文件恢复为默认版本，`capabilities` 中保留 `multi-portal`。应用中已有的门户还需要改为新写法，见[迁移门户代码](manage-and-migrate.md#迁移门户代码)。

### 启用多门户

在应用根目录先预览改动，确认后再应用：

```bash
pnpm app:enable multi-portal
pnpm app:enable multi-portal --apply
pnpm install
pnpm nocobase config check
```

预览会列出将要新增、修改和删除的文件。如果你修改过的文件与启用改动冲突，命令会列出冲突并且不写入任何文件；先保存你的改动，处理列出的文件后重新预览。应用已经启用多门户时，预览的改动列表为空，不需要再应用。

### 确认我的门户和门户管理

重启应用：

```bash
pnpm dev
```

用管理员账号登录，检查：

- 能打开 **我的门户**，地址为 `/portals`；旧地址 `/workbench` 会自动跳转到这里。
- 能打开 **系统设置 → 门户管理**。
- `client/plugins.ts` 和 `server/plugins.ts` 中注册了多门户插件。

应用还没有门户时，两处列表都为空。接下来可以继续[生成第一个门户](#生成第一个门户)。

## 生成第一个门户

在应用根目录操作。下面两种方式任选一种，不要重复生成同名门户。

使用 Agent 时，在应用根目录打开开发 Agent，输入：

```prompt
在当前应用里新增一个库存门户，英文名 Inventory，中文名“库存”，
说明是“管理物料和库存”，图标用仓库，先只做能进入的首页。
```

使用命令时，执行：

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/portal@beta inventory \
  --title 'en-US=Inventory' --title 'zh-CN=库存' \
  --description 'en-US=Manage materials and stock' \
  --description 'zh-CN=管理物料和库存' \
  --icon Warehouse
```

生成器会在应用中新增 `packages/app-portal-inventory/`，安装依赖，并把门户注册到应用的 Client 和 Server。门户的名称、说明和图标写在这个包的 `package.json` 中，之后可以直接修改。生成器不会启动服务或修改数据库，也不会创建业务表。生成的门户自带一个示例接口 `GET /api/portals/inventory/examples`，首页会调用它。

门户地址为 `/portals/inventory`。在命令末尾加上 `--dry-run --json` 可以先预览生成结果，不写入文件；其他参数见 `pnpm create @nocobase/portal@beta --help`。

依赖安装失败时，保留已生成的源码，按命令输出的恢复步骤处理，不要在已有目录上重复运行生成器。

## 安装并进入门户

重启应用，让它加载新注册的门户：

```bash
pnpm dev
```

新生成的门户默认未安装。用管理员账号打开 **系统设置 → 门户管理**，找到 **Inventory**，在行末的 **…** 菜单中选择 **安装**。安装会执行门户的数据库任务并启动门户；状态变为 **已安装** 后，从同一菜单选择 **进入**。

也可以打开 **我的门户**，点击 **Inventory** 卡片进入。

进入后，你看到的是门户自己的界面，而不是应用的侧栏和头部：

- 门户有自己的 Logo；通过门户切换器可以切换到其他门户或返回我的门户。
- 左侧是门户的菜单，目前只有 **Overview**。
- 头部按钮与应用一致，最右侧是头像菜单。

刷新页面后仍能进入，就完成了快速开始。旧地址 `/workbench` 会自动跳转到我的门户。

## 下一步

- 给门户添加页面和导航、调整布局、定义接口并在页面中调用，见[开发门户](develop-a-portal.md)。
- 让其他成员访问门户，见[门户访问与隔离](access-and-isolation.md)。
- 卸载、重试、随应用升级门户或迁移旧版门户，见[管理门户与旧版迁移](manage-and-migrate.md)。
