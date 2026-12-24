---
title: 管理门户与旧版迁移
metaDescription: 在门户管理中安装、进入和卸载门户，处理失败并随应用升级部署，以及将旧版多门户应用与门户代码迁移到最新结构。
---

在 **系统设置 → 门户管理** 中管理已注册的门户、随应用升级和部署门户，以及把早期版本创建的多门户应用和门户包迁移到当前的清单、路由和布局规范。

## 管理门户

### 打开门户管理

使用有门户管理权限的管理员账号登录，打开 **系统设置 → 门户管理**。门户管理的查看、安装和卸载是三项单独的权限，与门户的访问权限分开。

列表展示应用已注册的门户、说明和安装状态，可以按名称或说明搜索，也可以按 **全部、已安装、未安装** 筛选。

门户管理操作的是应用中已经包含的门户代码，不会从 npm 下载新门户。需要新增门户时，先按[生成第一个门户](quickstart-and-setup.md#生成第一个门户)生成并注册，再重启开发服务；生产环境需要重新构建和部署。

![门户管理列表，展示门户名称、说明、安装状态与操作入口](https://static-docs.nocobase.com/v3/core/multi-portal/manage/list.png)

每行右侧的 **…** 菜单提供操作，内容随门户状态变化：

| 门户状态 | 可用操作 |
| --- | --- |
| 未安装 | 安装 |
| 已安装 | 进入、卸载 |
| 失败 | 重试 |
| 正在安装、升级或卸载 | 等待完成，暂不能操作 |

### 安装与进入门户

1. 找到未安装的门户，打开 **… → 安装**。
2. 等待安装完成。系统会检查依赖，执行门户的数据库任务，再启动门户。
3. 状态变为 **已安装** 后，打开 **… → 进入**。

新生成的门户默认未安装。安装前，应用要先配置好门户所需的数据库连接和驱动；门户依赖其他门户时，先安装被依赖的门户。

安装后，管理员可以从我的门户进入。其他成员要等管理员在角色中开放门户和页面后才能看到，见[门户访问与隔离](access-and-isolation.md)。

![已安装门户的操作菜单](https://static-docs.nocobase.com/v3/core/multi-portal/manage/actions.png)

### 卸载与重新安装

1. 在已安装门户的 **…** 菜单中选择 **卸载**。
2. 阅读确认提示后点击 **卸载**；点击 **取消** 可以保留当前状态。
3. 等待状态变为 **未安装**。

![卸载门户确认框，提示保留数据和配置](https://static-docs.nocobase.com/v3/core/multi-portal/manage/uninstall.png)

卸载会关闭门户入口并停止门户的运行资源，**保留业务数据、配置和数据库任务的执行历史**，不会删除源码或数据库。成员再打开门户地址时，会看到门户未安装的提示。另一个已安装的门户依赖它时，系统会阻止卸载，需要先卸载依赖它的门户。

需要恢复使用时，从 **… → 安装** 重新安装。系统按执行历史处理未完成的任务，已有数据继续保留，不会重置为全新门户。

### 查看状态与重试失败操作

安装、升级或卸载期间，门户暂不可用。状态显示 **失败** 时，查看列表中的失败阶段，并结合服务端日志定位原因：

| 失败阶段 | 检查什么 |
| --- | --- |
| 依赖检查失败 | 所需门户是否已安装，是否还有已安装的门户依赖当前门户 |
| 数据库初始化失败 | 连接和驱动是否配置正确，数据库账号权限是否足够，迁移或 seed 是否出错 |
| 门户启动失败、门户停止失败 | 门户服务是否报错，资源能否正确启动和释放 |

修复原因后，打开 **… → 重试**。重试会继续之前的安装或卸载，并依据各数据库连接的执行历史处理任务。多个连接的操作可能已完成一部分，不保证整体回滚；不要手动修改安装状态、删除执行历史或改写已执行的迁移来绕过错误。

页面提示门户已被修改时，先刷新获取最新状态，再决定是否操作。应用重启时，也会尝试恢复已经开始但未完成的操作。

### 随应用升级与部署

门户代码随应用一起构建、发布和升级，门户管理不提供单独选择门户版本的操作。

- **数据库升级**：已安装的门户在应用启动或执行 `pnpm nocobase db apply` 时执行新增的迁移和 seed；未安装的门户不会因此自动安装。通过启动执行时，相关连接需要开启迁移和 seed 的 `autoRun`；使用显式的数据库计划时，计划要覆盖门户所需的全部任务。
- **部署包**：运行 `pnpm build --tar` 生成部署包，门户会随应用一起打包。导入部署包时会校验门户的地址和图标等信息，不合法时在上传时就会报错。
- **门户地址**：门户发布后保持 `nocobase.portal.key` 不变，否则成员保存的旧链接会失效。
- **历史源码**：即使门户已卸载，也要保留它的迁移和 seed 源码，以便校验和重新安装。

发布前备份数据并验证升级路径，具体步骤见[构建与升级](../../app/engineering/build-and-upgrade.md)。

## 迁移旧版门户

### 哪些门户需要迁移

旧版多门户会用门户外壳替换应用的布局和路由文件，门户通过 `portal.ts` 描述自己，路由写完整地址，布局交给应用的外壳渲染。之后的过渡版本把页面单独写在 `portal-routes.ts` 中，再分别交给前端和服务端。现在门户使用多门户插件提供的独立布局，页面只在 `client/routes.ts` 中声明一次，应用只注册插件。

出现以下任一情况，说明应用或门户需要迁移：

- 应用中有 `client/layouts/portal-shell.tsx`，或「我的门户」仍显示为「工作台」（`/workbench`）。
- 门户包中有 `portal.ts`。
- 门户的 `client/routes.ts` 中写着 `/portals/<门户>/…` 这样的完整路径。
- 门户包中有 `portal-routes.ts`，`definePortalRoutes` 传了 `components`，或服务端注册门户时传了 `routeManifest`。

迁移前，先提交或保存所有改动，从干净的工作区开始，并备份数据库。迁移不改变数据库中的数据。

### 恢复应用的默认布局

先处理应用。按[为已有应用启用多门户](quickstart-and-setup.md#为已有应用启用多门户)升级到最新的企业版时，会一并恢复多门户以前替换的文件；已经升级到最新企业版的应用，可以跳过这一节。升级企业版时也可以单独运行新版本中的 `node scripts/app-capability.mjs multi-portal --app . --from <上一个企业版>`，它会和其他能力的改动一起恢复同样的文件，见应用 `README` 中「Upgrade an application to a newer Enterprise version」一节。

只升级了多门户插件时，用插件附带的命令恢复。在应用根目录先预览，再写入：

```bash
node node_modules/@nocobase/app-plugin-multi-portal/scripts/restore-default-layout.mjs
node node_modules/@nocobase/app-plugin-multi-portal/scripts/restore-default-layout.mjs --apply
pnpm install
```

命令根据应用中的 `presets/` 判断每个文件当时生成的内容，只恢复与它完全一致的文件：

- 文件在生成后被修改过时，哪怕只改了一条翻译，或 `README.MD`、`AGENTS.md` 中的一段，都会作为冲突列出，并给出原始文件在 `presets/content/` 下的路径，不写入任何文件。先保存这些修改，把文件恢复为原始内容后重新运行，再重新应用自己的修改。
- 要修改的文件是符号链接，或位于链接目录下时，也作为冲突列出。
- 应用中已经没有 `presets/` 时，加上 `--from <解压后的企业版发布包>`，指定生成这个应用时使用的企业版。
- 同时启用了多应用的应用会保留多应用的路由和指引。

恢复后，保留 `client/plugins.ts` 和 `server/plugins.ts` 中的插件注册，再运行应用的检查。

### 迁移门户代码

对应用中的每个门户，依次完成下面四步。

**门户信息移到 package.json**

把 `portal.ts` 中的门户信息移到门户包的 `package.json`：

```json
{
  "name": "@nocobase/app-portal-inventory",
  "nocobase": {
    "title": { "en-US": "Inventory", "zh-CN": "库存" },
    "description": { "en-US": "Manage materials and stock", "zh-CN": "管理物料和库存" },
    "portal": { "key": "inventory", "icon": "Warehouse", "tone": 1 }
  }
}
```

- 名称和说明从原来的 `nocobase.portal.locales` 移到 `nocobase.title` 和 `nocobase.description`。
- 原来入口地址的最后一段与默认值（包名去掉 `@nocobase/app-portal-`）不同时，写入 `nocobase.portal.key`，保持门户地址不变。
- 复制原来的 `icon` 和 `tone`，删除旧的语言条目和 `schemaVersion`、`modules`。

然后把使用 `portal.ts` 的地方改为读取清单：服务端用 `portalFromPackage(manifest)`，门户页面中用 `usePortal()`。删除 `portal.ts`、它在 `package.json` 中的 `./portal` 导出，以及 TypeScript 配置中的单独引用。

已执行过的 seed 不要修改。如果某个已执行的 seed 仍然导入 `portal.ts`，在原路径保留一个兼容文件供它使用。新的 seed 直接读取清单。

**改用 definePortalRoutes**

1. `client/routes.ts` 改用 `definePortalRoutes({ manifest, layout, routes })`。路由的路径改为相对门户地址，去掉 `/portals/<门户>` 前缀；每个页面用 `componentLoader` 指定组件，要进入菜单的页面加上 `navigation`。写法见[定义页面路由](develop-a-portal.md#定义页面路由)。
2. 门户中如果有 `portal-routes.ts`，把其中的路由逐个移进 `routes`；原来在 `components` 中按页面名提供的组件，移到对应路由上作为 `componentLoader`。然后删除 `portal-routes.ts`。
3. 服务端注册门户时只传门户信息：`register({ ...portalFromPackage(manifest), defaultInstalled: false })`。删除 `routeManifest`、`modules`、`definePortalRouteManifest`，以及 `@nocobase/app-plugin-multi-portal/shared/routes` 的导入。
4. 页面组件去掉外层的 `<Layout>`，只渲染自己的内容。

迁移时保留原来的授权。路由的 `name` 和 `group` 就是角色中已有的授权键，保持不变：

- 原来写 `module: 'reports'` 的页面，或页面名与原授权键不同的页面，改用 `group: 'reports'`。
- 需要单独授权的子页面加上 `access: 'own'`。
- 原来的自定义 `authz` 保留。

**改用 PortalLayout**

把 `client/layout.tsx` 改为使用 `@nocobase/app-plugin-multi-portal/client/layout` 中的 `PortalLayout`：

```tsx
<PortalLayout logo={<Logo title={title} />} switcher={<PortalSwitcher />} />
```

菜单由路由的 `navigation` 生成，原来布局中的菜单数组可以删除。原来多个页面共用的包装内容移到这个布局中。语言文件中只保留页面文案；Logo 需要显示门户名称时，用 `usePortalText()` 读取。其他属性见[导航与门户布局](develop-a-portal.md#导航与门户布局)。

**更新链接和接口**

- 指向 `/workbench` 的链接改为 `/portals`。
- 调用 `GET /api/portalCenter/workbench` 的地方改为 `GET /api/portalCenter/myPortals`。
- `myPortals` 现在只返回已安装、并且成员开启了门户访问的门户，不再带 `href`、`landing` 和 `modules`。面向成员的门户链接改用 `useMyPortals()`，它返回的门户带有成员实际可以进入的 `href`。
- 原来用 `requireModule` 保护的接口，改用 `requirePortalAccess` 加业务操作权限。如果原来只靠页面授权保护某个操作，给相关角色和 API 密钥授予对应的业务操作，再在接口中检查这个操作。
- 门户原有的业务接口可以保留原地址，继续用 `requirePortalAccess` 检查门户访问。新增的接口建议用 `definePortalApiRoutes` 挂到 `/api/portals/<key>` 下，见[定义门户接口](develop-a-portal.md#定义门户接口)；把已有接口移过去会改变地址，调用方要一起修改。

### 检查角色授权并验证

升级多门户插件时，迁移 `202611250001_portal_access_grants` 会为已有角色和带页面授权的 API 密钥补上门户访问权限；原来开放整个门户的授权继续覆盖整个门户，API 密钥的权限仍不超过所有者。迁移后在 **角色与权限 → 多门户** 中检查各角色：

- 每个门户的访问开关和已开放页面数与迁移前一致。「已开放 x/y」只计算加上上级页面的检查后、至少能打开一个页面的授权项；单独授权的子页面在父页面未开放时不计入，但勾选仍然保留。
- 新增的页面没有被意外开放。

然后对每个门户检查：

- 从我的门户和切换器能进入，导航、头部按钮和头像菜单正常显示。
- 旧地址 `/workbench` 跳转到我的门户，门户原来的地址仍能打开。
- 分别用管理员、有权限和无权限的账号检查页面和业务接口，结果与迁移前一致。
- 开启了门户访问但没有开放任何页面的账号，进不去门户，我的门户中也不显示这个门户。

最后运行门户和应用的检查：

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm build
```
