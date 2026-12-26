---
title: 何时开发门户
metaDescription: 了解 NocoBase 3 企业版门户的定位、与工作区页面/插件/多应用/多租户的架构边界对比，以及企业版多门户开发的前提条件与文档分工。
---

在 NocoBase 3 企业版中，**门户**是由应用自持的本地包（`packages/app-portal-<name>/`），底层复用标准的客户端插件（`defineClientPlugin`）与服务端插件（`defineServerPlugin`），并由企业版插件 `@nocobase/app-plugin-multi-portal` 统一纳管。当同一个应用需要为多条业务线提供各自独立的品牌标识、工作区布局和导航入口，同时保持统一的账号体系与交付节奏时，应开发门户。

## 什么是门户

从代码形态看，门户并非一套新的插件体系，而是与 `app-plugin-*` 共享完整的插件包契约（支持服务端、客户端、数据库、CLI、配置、多语言，以及可选的门户专属 Skill 与 `plugin eject`），并在其上叠加多门户契约：

- **独立品牌与工作区框架**：每个门户拥有自己的 `client/layout.tsx`（基于 `PortalLayout`）、Logo 与导航结构，通过 `definePortalRoutes` 挂载在 `/portals/<key>` 下，不展示宿主应用的默认侧栏，同时按需复用应用顶部的共享操作与账号菜单。
- **专属业务接口命名空间**：门户服务端通过 `definePortalApiRoutes` 注册路由，统一挂在 `/api/portals/<key>` 下，由多门户调度器前置完成会话认证、安装状态与总开关校验。
- **统一总开关与独立授权面**：服务端向 `portalCenterServiceToken` 注册门户时，会自动注册门户专属授权面 `portalSurface(portalId)`，并在角色与 API 密钥编辑器中提供门户总开关 `portalAccess(portalId)`、页面访问与业务操作三层授权。
- **应用内生命周期管理**：门户随应用一起构建和部署，但新门户默认未安装，由管理员在 **系统设置 › 门户** 中执行安装、启用、停用与卸载（卸载保留业务数据与迁移历史）。

## 门户与其他架构方式的对比

在决定是否拆分为门户前，先对照 NocoBase 3 提供的五种组织方式：

| 维度 | App 工作区页面 | 可复用插件 | 多门户（企业版） | 多应用 | 多租户 |
| --- | --- | --- | --- | --- | --- |
| 组织粒度 | 宿主 App 源码内的页面与路由 | `packages/app-plugin-*` 或 npm 独立包 | App 自持包 `packages/app-portal-*` | 多个独立部署的 App，主应用提供统一登录 | 一租户一独立 App 实例 |
| 品牌与工作区布局 | 共用 App 统一布局与主菜单 | 融入宿主 App 菜单或组件插槽 | 每个门户拥有独立 Logo、首页与导航框架 | 每个应用拥有独立前端、域名与品牌 | 每家客户独立域名、品牌与实例 |
| 运行时与数据库 | 单一进程与 App 数据库连接 | 运行在宿主 App 进程内 | 共用宿主 App 进程、配置与已配置数据库连接 | 各自独立进程、配置与数据库 | 每家客户物理隔离数据库、文件与运行实例 |
| 权限与生命周期 | 随 App 页面权限与业务操作管理 | 通过 `plugin register` 启停，无门户总开关 | 复用 App 角色，提供总开关 `portalAccess`、授权面 `portalSurface` 与安装/启停/卸载生命周期 | 各子应用独立维护角色与权限，主应用仅负责 SSO 身份认证 | 运营平台按套餐下发门户授权与实例运维 |
| 适用场景 | 单一业务线内的日常页面与功能 | 跨应用复用的通用能力，或单应用内按领域拆模块 | 同一应用内按部门或业务线拆分独立工作区，如库存、订单、资产 | 不同团队独立开发、独立保管数据、按各自节奏发版 | SaaS / ISV 多客户隔离交付或集团子公司独立部署 |

## 门户不是什么

设计门户边界时，需要明确以下四条红线，避免将门户误用作隔离基础设施：

- **不是租户隔离边界**：多个门户运行在同一应用进程中，共用同一套用户与角色体系。门户之间的数据访问由角色权限、业务操作及数据范围策略控制；如果业务要求租户间物理隔离，应采用[多租户](../../../manual/platform/multi-tenant/overview.md)。
- **不是独立进程**：门户随宿主应用一起启动和关闭，没有独立的服务端进程或独立的环境变量集合。
- **本身不等于独立数据库**：门户声明的 `database.connections.main` 指向宿主应用配置的命名连接，声明连接键不会自动新建数据库。虽然应用可以配置多个数据库连接供不同门户使用，但数据库资源始终由宿主应用配置和托管。
- **不是独立发版单元**：所有门户随宿主应用一起执行 `pnpm build`、打包、部署与升级，不单独维护独立的上线节奏。如果多条业务线需要独立代码库、独立数据库与独立发版周期，应拆分为[多应用](../../../manual/platform/multi-app.md)。

## 前提条件与文档分工

开发门户前，先准备好一个已启用多门户能力的企业版应用：

- 应用需基于企业版模板创建，且已安装并在 `client/plugins.ts` 与 `server/plugins.ts` 中双端注册 `@nocobase/app-plugin-multi-portal`。
- 关于创建企业版应用、在管理后台启用多门户以及管理员日常启停操作，见[创建并启动应用](../../../manual/start/create-and-start.md)与[多门户使用指南](../../../manual/platform/multi-portal.md)。本章节聚焦门户源码开发契约，不重复介绍部署与运维流程。

本章节与“开发插件”文档分工明确，开发门户时配合阅读：

- **通用插件机制**：服务端、客户端、数据库、CLI、配置、多语言、Skill 与构建测试等通用能力，沿用[何时开发插件](../../plugins/start/when-to-write.md)、[插件结构](../../plugins/start/plugin-structure.md)、[服务端扩展](../../plugins/extensions/server.md)、[客户端扩展](../../plugins/extensions/client.md)、[数据库扩展](../../plugins/extensions/database.md)、[CLI 扩展](../../plugins/extensions/cli.md)、[配置扩展](../../plugins/extensions/configuration.md)与[多语言扩展](../../plugins/extensions/i18n.md)。
- **门户专属契约**：`package.json` 门户元数据、门户中心注册、`PortalLayout` 与 `definePortalRoutes`、`definePortalApiRoutes` 与 `usePortalApi()`、门户在 CLI、配置与多语言上的接入差异（见[CLI 扩展](../extensions/cli.md)、[配置扩展](../extensions/configuration.md)与[多语言扩展](../extensions/i18n.md)）、门户总开关与授权面 `portalSurface`、跨门户依赖及安装生命周期，均在本章节展开。

## 下一步

- 动手创建并跑通一个带权限与业务接口的完整示例：[编写第一个门户](first-portal.md)
- 查看脚手架生成的完整目录、元数据规则与依赖边界：[门户结构](portal-structure.md)
- 深入定制门户页面、导航与框架布局：[客户端扩展](../extensions/client.md)
