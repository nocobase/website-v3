---
title: 构建产物、实例管理与发布扩展
metaDescription: 上传并维护子应用构建产物与版本，创建与运维托管应用实例，配置版本发布钩子与扩展，以及使用 plugin eject 接管部署页面和 API 路由。
---

通过构建产物发布不可变的子应用版本，在运行节点上创建和运维托管应用实例，并通过版本发布钩子、来源授权以及路由接管扩展或定制 `@nocobase/app-plugin-deployment`。

## 管理构建产物

### 应用包、版本与构建产物的关系

应用包由子应用项目的 `package.json.name` 标识；版本标识一次不可变交付；构建产物是实际上传的部署归档。同一个应用包可以发布多个版本，一个版本可以创建多个实例。

用于创建项目的 `sub-app` 模板与这里的构建产物不同。部署时选择的是已经构建并发布的版本，不是开发脚手架。

### 上传并发布构建产物

在子应用项目中使用 CLI，可以一次完成构建、上传和发布：

```bash
pnpm nocobase deploy artifact upload --build --yes
```

首次上传会按应用包名创建记录。也可以执行 `pnpm build --tar`，取得 `storage/exports/dist.tar.gz`，在主应用的**系统设置 → 部署管理 → 构建产物**中选择**上传构建产物**，按界面核对包名、版本和校验结果后提交。

上传不会创建实例，也不会升级已有实例。版本已存在时，为修改后的代码使用新版本号；不要删除并覆盖旧内容来复用版本号。

![上传后的 child-app 应用包展示已发布版本及关联实例数量。](https://static-docs.nocobase.com/v3/core/multi-app/hd-build-artifacts.png)

### 查看构建平台、运行要求与配置项

打开应用包下的版本详情，检查构建平台、Node.js 要求、数据库驱动、平台 SSO 依赖、配置示例和变量声明。创建实例时，界面根据这些声明提供可配置项。

目标节点必须兼容操作系统、CPU 架构、libc 和运行时要求。缺少所需数据库驱动或插件时，需要在子应用项目中安装、注册并重新构建；修改实例配置不会给归档补装依赖。

归档用于分发代码和运行依赖，不用于分发某个实例的数据库、上传文件、密钥或 `config.yml`。

![版本详情展示构建兼容信息及关联的应用实例。](https://static-docs.nocobase.com/v3/core/multi-app/hd-artifact-version.png)

### 从同一版本创建多个实例

在版本或应用包的更多操作中选择**创建应用实例**，分别设置不同的实例标识、名称和运行节点。为每个实例配置独立数据库及业务参数，平台 SSO 凭据也由平台按实例签发。

发布一次可以部署多次，不需要为每个实例重新构建相同代码。具体创建流程见下文[选择版本与运行节点，创建实例](#选择版本与运行节点创建实例)。

### 查看版本关联的应用实例

在应用包的**应用实例**页签查看部署情况，进入实例详情核对当前实际版本。存在更新版本只是提示，不代表该实例已经升级。判断升级完成应以实例状态和部署记录为准。

### 弃用、恢复与删除版本

通过版本的更多操作弃用不再推荐使用的版本；弃用不自动停止已经运行的实例。恢复后可以重新使用该版本。

删除前检查实例引用及页面提示。CLI 删除需要显式重复版本号，例如 `artifact delete 0.0.1 --confirm-delete 0.0.1 --yes`；替换为实际目标版本，仅在确定不再需要时执行。服务端的引用和状态校验仍然生效，不能用删除产物代替删除实例。

## 管理应用实例

### 选择版本与运行节点，创建实例

在**系统设置 → 部署管理 → 应用实例**选择**创建实例**，或从某个构建产物版本的更多操作发起创建。

选择应用包、版本和可用运行节点，填写显示名称与唯一实例标识，再配置数据库、实例参数、初始管理员和平台访问。实例标识影响访问路径，不要使用主应用保留的 `main`。

检查运行要求与必填配置后提交。平台会创建部署记录；要求审批的节点先等待审批，其余按部署阶段执行。只有部署完成并且运行状态正常后，才验证实际访问。

![选择版本、运行节点和数据库后，在提交前核对实例访问地址。](https://static-docs.nocobase.com/v3/core/multi-app/hd-create-instance.png)

### 查看运行状态与进入应用

实例详情显示实际版本、运行节点和访问地址。使用**打开应用**进入实例；其他维护操作位于更多菜单中。工作台提供普通用户的应用入口。

“运行中”说明进程状态，不证明登录和业务功能正常。首次部署、升级及登录配置变更后都应访问真实页面检查。

![实例列表展示运行状态与当前版本。](https://static-docs.nocobase.com/v3/core/multi-app/hd-application-instances.png)

### 保存初始管理员账号

平台为新实例生成管理员时，会在详情页提示**查看并保存**。有权限的管理员应将凭据保存到安全位置，再确认已保存；此后平台不再保留密码。项目部署 CLI 不读取该密码。

初始管理员只在初始化时创建。修改初始化配置不会重置已有账号密码。需要维护时使用子应用本地登录及其账号恢复机制。

![确认前先安全保存生成的管理员凭据，截图中的密码保持隐藏。](https://static-docs.nocobase.com/v3/core/multi-app/hd-save-initial-admin.png)

### 修改名称与实例配置

在更多操作中重命名实例，修改的是展示名称，不是实例标识或访问路径。

进入**配置**查看当前生效值，使用编辑入口修改配置。已安装实例的数据库类型不能修改；平台签发的 SSO 凭据由平台管理，不在普通配置中手动覆盖。需要新插件或数据库驱动时，先发布包含该依赖的新版本。

配置应用前检查变化并完成备份确认。操作可能重启实例，提交后查看部署记录与实际生效配置。

![配置页展示运行环境及当前生效的实例设置。](https://static-docs.nocobase.com/v3/core/multi-app/hd-instance-configuration.png)

### 启动、停止与重启

在更多操作中选择相应动作，等待记录完成并刷新状态。停止实例会保留数据和平台入口配置，之后可以再次启动。重启会中断当前连接，应避开业务繁忙时段。

停用平台入口与停止进程不同：前者控制平台访问，后者控制运行状态。

### 升级版本

先[上传并发布新版本](#上传并发布构建产物)，在实例更多操作中选择升级。核对目标版本、配置变化、必需变量和数据库要求，处理冲突并确认备份，再提交。

升级后确认实例显示目标版本，并验证登录、业务数据和关键操作。版本降级不能撤销数据库迁移，不应作为通用恢复手段。

### 处理部署审批

节点启用审批后，操作保留在等待审批状态。另一位具有审批权限的管理员需要核对实例、版本、配置和影响后批准或拒绝；发起人不能自批。

批准前节点配置或实例状态发生变化时，应按提示重新检查或重新生成请求。等待审批不是成功，也不应通过换节点绕过原本要求的审批。

### 查看部署记录与运行日志

实例的**部署历史**按次展示创建、配置、升级及生命周期操作；全局**部署记录**可以跨实例查看。打开具体记录查看阶段、错误和部署日志。实例的**日志**用于查看运行输出，两者用途不同。

排查时记录实例标识、操作标识、发生时间与错误代码。日志可能受大小和保留策略限制，没有日志不代表操作没有执行。

![部署记录汇总各应用实例的操作结果。](https://static-docs.nocobase.com/v3/core/multi-app/hd-deployment-records.png)

![部署日志展示解包、激活及操作成功等阶段。](https://static-docs.nocobase.com/v3/core/multi-app/hd-deployment-logs.png)

![运行日志展示应用自身的输出，供排查运行问题。](https://static-docs.nocobase.com/v3/core/multi-app/hd-runtime-logs.png)

### 排查失败与恢复中断操作

先读具体错误及实例日志，确认是节点不可用、构建不兼容、数据库连接、缺少变量还是登录回调策略导致失败。修复原因后，在原操作提供的重试或恢复入口继续。

连接中断、超时或结果未知时，先查询原记录，确认是否已经执行。不要立即删除实例、重新创建同名实例或清理操作文件。恢复操作仍需权限，并受当前状态与审批规则约束。

项目 CLI 的回执与退出码处理见[开发与部署子应用](develop-sub-apps.md#使用-agent-与-ci-部署)。

### 删除实例与保留数据

删除前核对实例标识并保存必要备份。默认删除保留持久数据；只有明确选择清理数据并完成额外确认才会删除相应实例数据。保留数据不等于自动迁移或一键恢复实例。

平台会先撤销访问，再移除运行资源。操作失败时检查原部署记录，避免留下仍可访问的入口或重复执行删除。外部接入应用仅管理平台接入，其运行和数据由原系统维护。

## 发布扩展与路由接管

集成 `@nocobase/app-plugin-deployment` 的宿主应用可以通过扩展钩子接入版本发布、自定义部署来源授权、协调托管代理地址变更，并按需接管部署页面和 API 路由。

### 版本发布扩展与部署钩子

- **事务内版本提交回调（`onVersionCommit`）**：在 `DeploymentOptions` 上配置 `onVersionCommit`，在与版本记录及变更回执相同的 `DatabaseConnection` 事务内维护应用目录。回调接收 `{ version, artifact }`（包含 `version.packageId`、`version.version` 与 `artifact.portalPackages`），且目录写入只能使用该事务连接。版本提交按应用串行执行；抛出错误会回滚本次提交的全部数据库改动并允许重试；重放请求以及在相同版本标签下重复发布相同内容会跳过该回调。
- **门户包发现快照（`artifact.portalPackages`）**：列出归档根运行时依赖中清单声明了 `nocobase.portal` 的包。空数组（`[]`）确认已完成完整扫描且没有门户，`null` 表示快照未知（归档早于发现机制或缺少声明的运行时依赖清单）。快照未知时应保留现有目录项；在新的版本标签下上传相同摘要可以在版本事务内补全未知快照；数组一旦记录即不可变，直接发布已存储产物会沿用已记录的快照。
- **宿主授权的部署来源（`registerOrigin`）**：宿主自有工作流需要提交排队部署操作时，在处理开始前通过 `deployment.registerOrigin(namespace, { subject, authorize })` 注册来源，并在提交选项中传入 `{ origin: { namespace, operation, objects } }`。为固定主体仅授予所需插件权限，并将系统操作与用户操作分开授权；该钩子会在 `submit`、`approve` 和 `execute` 阶段复查授权。
- **托管代理地址变更**：对于运行中代理上经明确授权且带来源标记的配置操作，服务端集成可在 `prepare` 中返回 `proxyUrl`，在 `changesConfiguration(origin)` 中声明该操作（确保即使用户变量未变也会执行 `prepare`），并读取 `origin` 与 `previousIntegrationVariables`（不要在回执或响应中暴露这些变量）。Deployment 会为 Host 重试冻结 `proxyUrl`，并在激活事务中提交。

### 接管部署页面与 API 路由

应用可以通过 `plugin eject` 将单个部署页面或 HTTP 接口复制到 `client/overrides/` 和 `server/overrides/` 中进行定制：

```bash
pnpm nocobase plugin eject @nocobase/app-plugin-deployment --list
pnpm nocobase plugin eject @nocobase/app-plugin-deployment deploymentPackages deploymentListPackages
pnpm nocobase plugin eject --check
```

传入页面的小驼峰路由名（例如 `deploymentPackages`）或接口的 OpenAPI `operationId`（例如 `deploymentListPackages`）。编辑应用持有的副本后，运行 `pnpm nocobase plugin eject --check` 进行校验。

- **前端页面接管**：使用 `@nocobase/app-plugin-deployment/client/page-kit/*` 保留数据加载与状态管理；列表页可将自定义列传入 `DeploymentListTable`，生命周期或审批对话框可通过 `DeploymentActionEditor` 的 `extendRequest` 附带应用自有字段。
- **服务端 API 接管**：从 `@nocobase/app-plugin-deployment/server/route-kit` 引入守卫和校验 Schema。在管理路由上保持 `requireDeploymentSignIn` 和 `requireDeploymentPermission` 位于输入校验之前，并保留原路由的 HTTP 方法、路径、`operationId` 与幂等处理。
- **Daemon 管理与 HTTP 协议路由**：应用也可以接管六个 Daemon 管理单元（`deploymentIssueDaemonRegistration`、`deploymentGetDaemonRegistration`、`deploymentRevokeDaemonRegistration`、`deploymentUpdateDaemonPolicy`、`deploymentCheckDaemonAccess`、`deploymentRevokeDaemonCredential`）及可复制的 Daemon HTTP 协议路由。保留 `deployment.nodes/manage` 以及凭据归属或节点范围校验，保持安装脚本公开，通过 `daemonDistributionOptions(app)` 共享清单、平台解析和安装包下载的准入与存储，并应用 route-kit 中的 `noStoreDaemonDistribution`。WebSocket 升级仍由 Deployment 处理。
