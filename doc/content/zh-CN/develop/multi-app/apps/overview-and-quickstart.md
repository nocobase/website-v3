---
title: 多应用概述与快速开始
metaDescription: 了解多应用架构中的主应用、子应用、实例、构建产物与运行节点，并完成首个子应用的构建、部署和统一登录体验。
---

当多个业务系统需要独立开发、发布和维护，同时希望员工通过统一入口和平台身份访问时，可以使用多应用。本文先说明多应用的架构分工，再带你完成主应用搭建和首个子应用的构建、部署与登录验证。

## 概述

### 多应用适用的场景

当多个业务系统需要独立开发、发布和维护，同时希望员工使用统一入口和账号访问时，可以使用多应用。例如，客户管理和库存管理分别维护自己的数据与版本，通过主应用工作台进入。

如果只是同一应用内的不同页面、导航和用户入口，可以先考虑[多门户](../multi-portal/quickstart-and-setup.md)。多应用会引入独立的实例、数据库和运维工作。

> [!NOTE]
> 本组文档对应新版多应用部署管理。使用前请确认下载源已提供兼容的 `multi-app`、`sub-app` 模板和项目部署 CLI；源码候选功能不等于已发布版本。旧版 Releases 的配置和操作流程不适用于这里。

### 主应用、子应用与应用实例

| 名称 | 用途 |
| --- | --- |
| 主应用（Main） | 提供工作台、平台账号、统一登录，以及部署管理入口 |
| 子应用 | 独立开发的业务应用项目，拥有自己的代码、依赖和版本 |
| 应用实例 | 某个应用版本的一次具体部署，拥有独立配置、数据和访问地址 |

创建主应用不会自动创建子应用。同一个子应用可以部署为多个实例，例如面向不同团队的两个客户管理系统。实例名称用于展示，实例标识用于识别实例和生成访问路径。

### 构建产物、版本与运行节点

子应用项目构建出部署归档，上传后形成应用包下的不可变版本。运行节点负责执行部署并运行实例；创建实例时，需要同时选择版本和运行节点。

关系可以按一次交付理解：**子应用项目 → 构建产物 → 发布版本 → 在运行节点创建实例**。上传版本不会自动创建或升级实例。

当前主应用支持本机运行节点，每个节点是独立的 App Host 进程。节点在主应用配置文件中声明，主应用启动时自动启动；运行节点页面用于查看配置和状态。多台远程机器的节点接入、Docker 编排不属于当前流程。

### 数据隔离、统一登录与业务权限

各实例分别保存业务数据、配置、密钥和文件。同一数据库服务可以承载多个实例，但应为每个实例分配独立数据库或隔离空间。构建归档不携带开发数据库、上传文件和实例密钥。

统一登录让启用的平台用户使用平台身份进入子应用，不同步主应用的业务角色。主应用管理员不会因此成为子应用管理员；子应用自行决定用户能打开哪些页面、执行哪些操作、访问哪些数据。详见[平台 SSO 与统一身份权限](platform-sso.md)。

### 主应用与插件的职责

主应用模板提供应用外壳、系统设置和插件组合。Deployment 插件提供构建产物、版本、运行节点、实例及部署操作；Multi-app 插件提供管理页面、工作台入口和平台访问接入。Identity Provider 与子应用的 Platform SSO 插件完成统一登录。

使用主应用和子应用模板时，这些必要集成已由模板完成。接入已有应用时，需要按它自己的插件组合方式集成，不能只复制登录地址。已有业务系统可以直接查看[接入已有应用](external-apps.md)。

### 工作台与部署管理入口

普通用户从**工作台**进入应用。具有相应权限的管理员在**系统设置 → 部署管理**中使用以下入口：

| 入口 | 主要操作 |
| --- | --- |
| 应用实例 | 创建、配置、升级和管理托管实例，接入已有应用 |
| 构建产物 | 上传归档、查看和维护版本 |
| 运行节点 | 查看节点配置、可用状态和运行要求 |
| 部署记录 | 查看操作进度、审批和日志 |

部署管理权限与子应用业务权限分别控制。没有管理权限的用户不需要访问这些页面。

![工作台提供当前平台用户可访问的应用入口。](https://static-docs.nocobase.com/v3/core/multi-app/hd-workbench.png)

![系统设置中的部署管理分组集中提供实例、构建产物、运行节点和部署记录入口。](https://static-docs.nocobase.com/v3/core/multi-app/hd-deployment-settings.png)

## 快速开始

### 开始前的准备

准备 Node.js 24 或更高版本、兼容模板要求的 pnpm，以及主应用和子应用模板的下载权限。下列命令需要下载源中已经发布兼容版本；若模板尚未提供，请先取得可用版本，不要将工作区源码路径当作 npm 包名。主应用需要稳定的访问地址、独立数据库和持久化存储，运行节点必须满足构建产物的操作系统、CPU 架构、libc 和 Node.js 要求。

开始前先按[开发文档入口](../../index.md)完成商业源和下载令牌配置。

选择一台用于体验的机器，预留主应用 `13230`、运行节点 `13231` 和子应用本地开发 `13240` 端口。示例使用 SQLite，不需要单独安装数据库；它是体验配置，其他数据库可按实际需要选择。

下面的 `192.168.1.10` 是示例局域网 IP，请全部替换为你的机器地址。此流程仅用于受控内网 HTTP 体验；面向公网部署时，先完成[配置 HTTPS 与反向代理](main-app-and-nodes.md#配置-https-与反向代理)。

### 第一步：创建并启动主应用

在准备存放项目的目录执行：

```bash
pnpm create @nocobase/app@beta platform --template multi-app --template-tag beta
cd platform
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set server.host=0.0.0.0 server.port=13230 app.publicOrigin=http://192.168.1.10:13230
```

首次启动前，设置独立的初始管理员密码。`config init` 生成配置，不会交互询问该密码。以下 Bash 命令隐藏输入，并避免将密码写入命令历史。请安全保存密码，默认用户名为 `nocobase`；同时保留生成的密钥及主应用数据库。

```bash
read -r -s -p "Main administrator password: " MAIN_ADMIN_PASSWORD
printf '\n'
export MAIN_ADMIN_PASSWORD
pnpm nocobase config set --from-env users.initialAdmin.password=MAIN_ADMIN_PASSWORD
unset MAIN_ADMIN_PASSWORD
```

编辑生成的 `config.yml`，合并以下配置。已有 `sso` 段时修改该段，不要创建重复的 YAML 键：

```yaml
sso:
  insecureRedirectOrigins:
    - http://192.168.1.10:13230
```

这个例外允许该受控 HTTP origin 下的子应用登录回调，配置在主应用。然后检查并启动。

开发服务器单独选择监听端口，因此启动时还要显式传入 `APP_SERVER_PORT`。确认终端打印的地址与 `app.publicOrigin` 一致；端口被占用时先释放该端口。

```bash
pnpm nocobase config check
APP_SERVER_HOST=0.0.0.0 APP_SERVER_PORT=13230 pnpm dev
```

打开 `http://192.168.1.10:13230/main/`，使用初始管理员登录。进入**系统设置 → 部署管理 → 运行节点**，确认默认 `local` 节点可用。主应用会自动启动它，不需要在页面中添加节点。

如果节点不可用，先检查 `13231` 是否被占用、节点目录是否可写以及主应用日志。浏览器访问主应用端口，不访问节点内部端口。

![创建第一个实例前，确认 local 运行节点已就绪。](https://static-docs.nocobase.com/v3/core/multi-app/hd-runtime-nodes.png)

### 第二步：创建子应用

保持主应用运行，在另一个终端中回到项目的父目录：

```bash
pnpm create @nocobase/app@beta child-app --template sub-app --template-tag beta
cd child-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set server.host=0.0.0.0 server.port=13240 app.publicOrigin=http://192.168.1.10:13240
```

启动前，为子应用的本地管理员设置另一个密码。以下仍使用 Bash 隐藏输入；该账号与稍后部署时生成的实例管理员相互独立。

```bash
read -r -s -p "Child administrator password: " CHILD_ADMIN_PASSWORD
printf '\n'
export CHILD_ADMIN_PASSWORD
pnpm nocobase config set --from-env users.initialAdmin.password=CHILD_ADMIN_PASSWORD
unset CHILD_ADMIN_PASSWORD
pnpm nocobase config check
APP_SERVER_HOST=0.0.0.0 APP_SERVER_PORT=13240 pnpm dev
```

打开子应用终端打印的应用入口，用子应用自己的初始管理员登录，确认首页正常。子应用模板已集成项目部署 CLI、平台登录与应用切换；本地尚未配置平台登录时使用本地账号。

主应用与子应用的数据库和配置相互独立。确认本地应用正常后，可以停止子应用开发进程；后续部署的实例不依赖它。

![子应用项目在本地独立运行，使用自己的管理员账号登录。](https://static-docs.nocobase.com/v3/core/multi-app/hd-child-local-home.png)

### 第三步：配置子应用的部署管理

以下命令均在 `child-app` 根目录执行：

```bash
pnpm nocobase deploy init --server http://192.168.1.10:13230/main --instance dev --id quickstart-child --node local
pnpm nocobase deploy auth
pnpm nocobase deploy validate
pnpm nocobase deploy doctor
```

`init` 生成 `deploy.yml`。`dev` 是配置中的实例键，`quickstart-child` 是主应用中的实例标识，`local` 是运行节点标识。主应用地址要包含 `/main`。

`auth` 发起浏览器授权：使用具有部署权限的平台账号登录，核对主应用和授权请求后批准，再返回终端确认成功。此授权用于项目部署，不是子应用用户的统一登录。

默认配置为新实例生成管理员，并启用平台 SSO。检查 `deploy.yml` 的目标地址、实例标识和节点，再继续。

![批准项目 CLI 授权后，返回终端继续部署。](https://static-docs.nocobase.com/v3/core/multi-app/hd-cli-authorization.png)

### 第四步：构建并部署子应用

构建并上传当前代码：

```bash
pnpm nocobase deploy artifact upload --build --yes
pnpm nocobase deploy instance plan dev --action create
```

上传会发布应用版本，首次上传还会创建应用包。构建目标需要与节点兼容；出现平台不匹配时，按 CLI 给出的命令重新构建。

检查计划中的版本、节点、实例标识和配置。没有阻塞项后，将输出的 `planId` 替换到下面命令：

```bash
pnpm nocobase deploy instance create dev --plan <planId> --yes --wait
pnpm nocobase deploy instance status dev
```

若节点要求审批，操作会停在等待审批状态，由另一位有权限的管理员在主应用审批。等待部署完成后，在**应用实例**确认 `quickstart-child` 运行中，并核对实际版本和访问地址。

![部署完成的实例处于运行中状态，并已启用平台 SSO。](https://static-docs.nocobase.com/v3/core/multi-app/hd-instance-overview.png)

### 第五步：进入子应用，验证登录与业务权限

在实例详情的初始管理员提示中选择**查看并保存**，将凭据保存到安全位置，再确认已保存。确认后主应用不再保留该密码，CLI 也不能读取它。

![确认前先安全保存生成的管理员凭据，截图中的密码保持隐藏。](https://static-docs.nocobase.com/v3/core/multi-app/hd-save-initial-admin.png)

从工作台或实例详情选择**打开应用**。此示例的地址是 `http://192.168.1.10:13230/quickstart-child/`。确认以下结果：

1. 已登录的平台用户可以进入子应用首页，不必再次输入子应用密码。
2. 打开应用切换器，确认可以返回主应用；存在其他可访问应用时，再验证切换。
3. 使用普通平台用户检查业务页面和操作权限。成功登录不应让用户自动获得子应用管理权限。
4. 访问子应用的 `/login?auth=local`，确认保存的本地管理员仍可用于维护，再在子应用中配置需要的业务角色。

![打开应用切换器，可以返回平台工作台。](https://static-docs.nocobase.com/v3/core/multi-app/hd-application-switcher.png)

如果出现 `SSO_REDIRECT_NOT_ALLOWED`，检查第一步的 HTTP origin 是否与实际访问地址完全一致；修改主应用配置后重启，再根据原部署记录重试。其他登录问题见[平台 SSO 与统一身份权限](platform-sso.md)。

接下来可按[开发与部署子应用](develop-sub-apps.md)发布新版本、同步配置并接入 CI。
