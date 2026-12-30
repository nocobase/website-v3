---
title: 生命周期与宿主
metaDescription: "掌握 NocoBase 3 门户的六态安装状态机与生命周期锁、start(onStop) 常驻资源回收、宿主 PortalPolicy 与编程式启停控制，以及通过 plugin eject 定制门户中心页面与接口。"
---

门户随宿主应用一起构建与部署，安装、升级、启停、卸载均作用于当前应用已注册的代码包。管理者在界面中执行安装与启停的操作指引见[多门户使用手册](../../manual/platform/multi-portal.md)；本页面向开发者与宿主集成方，说明门户的运行时状态机、常驻资源释放、宿主授权策略（`PortalPolicy`）以及门户中心的源码弹出定制。

## 安装状态机、启停状态与生命周期锁

### 六种生命周期状态与独立的启停开关

每个已注册门户的生命周期状态由六种状态表示，同时另有一个独立于 `installed` 的访问状态开关 `enabled`：

| 状态 / 字段 | 含义与行为 |
| --- | --- |
| `uninstalled` | 尚未安装或已卸载；业务接口与入口均不可访问 |
| `installing` | 已受理安装请求，正在校验依赖、执行待运行迁移和 Seed 或启动运行资源 |
| `installed` | 安装已完成；若同时满足宿主授权与 `enabled !== false`，持权成员方可进入 |
| `upgrading` | 已安装门户在重启期间正在执行新增的增量迁移或 Seed |
| `uninstalling` | 正在停止运行资源并关闭门户入口 |
| `failed` | 最近一次生命周期操作失败，门户处于不可用状态并记录 `errorStep` |
| `enabled`（访问开关） | 独立于 `installed`：停用后立即阻断所有访问入口与业务动作，但保留安装状态、常驻资源、权限配置、业务数据与迁移历史 |

只有完成安装、未被停用且通过宿主授权校验的门户才对外可用；未完成或失败的安装不会进入可用态。

### 安装、升级、卸载与失败重试语义

门户的所有状态变更都通过 `portalCenterServiceToken` 提供的 `withLifecycleLock(...)` 在共享生命周期锁内串行执行：

- **安装**：先校验 `dependencies` 中的前置门户均已安装，再在所有声明的命名连接上应用本门户待执行的迁移与 Seed（参见[数据库扩展](extensions/database.md)），最后在运行期调用 `start(onStop)` 激活资源。
- **重启升级**：应用重启时，系统只对已处于 `installed` 状态的门户应用新增的增量迁移与 Seed，并恢复此前已受理但尚未完结的生命周期操作；未安装的门户不会因为代码合入而被自动安装。
- **卸载**：逆序执行 `onStop` 回调停止常驻资源、将 `installed` 置为 `false` 并关闭入口，但**完整保留业务数据、配置记录与数据库任务历史**，不会删除包代码，也不会回滚表结构。若存在已安装的依赖门户，系统会阻止卸载前置门户。
- **失败记录与安全重试**：任一步骤失败都会把状态标记为 `failed`，并在 `errorStep` 中记录失败阶段（`dependencies`、`stop`、`database` 或 `start`）。修复缺失依赖、数据库连接、任务脚本或启动错误后，直接通过受支持的重试路径重新执行即可从各连接已记录的执行历史继续推进。**绝不要手工修改内部 `portal*` 数据表，也不要清空任务历史或重写校验和。**

## 使用 `start(onStop)` 管理常驻运行资源

如果门户拥有定时器、消息订阅、后台监听器或长连接等常驻资源，应在注册门户时通过可选的 `start(onStop)` 回调接管，绝不要在 `register()` 中直接启动后台循环：

```ts
// server/providers/portal-provider.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import manifest from '../../package.json' with { type: 'json' };

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      async start(onStop) {
        let timer: ReturnType<typeof setInterval> | undefined;
        let client: { close(): Promise<void> } | undefined;

        // 先注册清理逻辑，再获取资源，避免中途失败时资源泄漏
        onStop(async () => {
          if (timer) clearInterval(timer);
          if (client) await client.close();
        });

        client = await connectInventoryStream();
        timer = setInterval(() => {
          void syncStockSnapshots();
        }, 60_000);
      },
    });
  }
}
```

- **先注册 `onStop`，再分配资源**：当 `start()` 在中途抛出异常、门户被卸载或应用优雅关闭时，运行时会按后进先出（LIFO）顺序调用已注册的清理回调，释放已分配资源。
- **不在 `register()` 中做运行期副作用**：`register()` 在所有已注册门户（包括未安装门户）加载时都会执行；把资源获取留在 `start(onStop)` 才能保证仅在门户完成安装后启动，并在卸载时准确停止。

### 多进程部署下的锁与进程内资源边界

- **跨进程共享状态**：生命周期锁（基于默认数据库的锁表）与安装状态、迁移历史在共享同一默认数据库的多个进程之间保持一致，可防止并发安装或重复执行迁移。
- **进程内资源边界**：`start(onStop)` 只在执行它的那个进程中管理常驻资源。若多副本或独立工作进程需要针对新安装的门户激活进程内监听器，应结合应用的部署编排与进程重启策略来协调激活。

## 宿主策略（`PortalPolicy`）与编程式生命周期控制

当宿主应用需要根据订阅套餐、租户授权或计费状态动态决定哪些门户可见、可安装或可管理时，可以通过 `PortalPolicy` 与编程式生命周期 API 接管控制权。

### 注册只读的 `PortalPolicy`

在宿主应用的 `ServiceProvider.register()` 中（位于多门户插件注册服务之后、数据库任务执行之前）调用 `registerPolicy` 注册唯一的策略回调（重复注册会抛错）。服务提供者顺序参见[服务与容器](../app/server/services-and-container.md)：

```ts
// 宿主应用的 server/providers/portal-policy.ts
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  portalCenterServiceToken,
  type PortalPolicy,
} from '@nocobase/app-plugin-multi-portal/server';

const hostPortalPolicy: PortalPolicy = async ({ portal, connection }) => {
  const state = await hostEntitlements.forPortal(connection, portal.id);
  return {
    entitled: state === 'active' || state === 'grace',
    canInstall: state === 'active',
    canManage: state === 'active',
    canUninstall: state === 'active' && !isLockedByHost(portal.id),
  };
};

export class HostPortalPolicyProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name = 'host-portal-policy';

  public override register(): void {
    this.app.container
      .resolve(portalCenterServiceToken)
      .registerPolicy(hostPortalPolicy);
  }
}
```

策略回调必须保持**纯只读**且在数据库启动阶段可用；务必使用回调传入的 `connection` 读取宿主本地状态，以复用当前调用方事务并保证一致性。四个决策字段的语义如下：

| 字段 | 默认值 | 作用范围 |
| --- | --- | --- |
| `entitled` | 必填 | 控制门户是否出现在管理目录与角色 / API 密钥选项中；成员实际访问还需同时满足已安装、`enabled !== false` 及自身授权 |
| `canInstall` | 跟随 `entitled` | 控制是否允许通过管理接口、应用数据库任务或宿主同步执行**新安装**（仅在 `entitled` 为 `true` 时生效） |
| `canManage` | 跟随 `entitled` | 控制是否允许交互式修改安装状态、启停开关与门户设置；交互式安装同时要求 `canInstall` 与 `canManage` 为 `true` |
| `canUninstall` | 省略时跟随 `canManage` | 显式返回 `false` 时，即使允许其他管理写操作也会拒绝交互式卸载 |

未注册 `PortalPolicy` 时，应用沿用默认的目录与安装行为。所有服务端入口（包括 `/api/portals/<key>/*` 分发器与门户权限面）都会实时重新评估策略决策（参见[权限与边界](permissions-and-isolation.md)与[服务端扩展](extensions/server.md)）。

### 宽限期只读与撤销生效

需要为即将到期的授权提供“只读宽限期”时，推荐组合如下：

- **宽限期内**：返回 `entitled: true`、`canInstall: false`、`canManage: false`。此时已授权成员仍可查看门户，拥有角色管理权限的管理员仍可维护已授权门户的角色分配；系统会阻止新安装与交互式管理写操作，但此前已完成安装的门户在重启或调用 `ensureInstalled` 时仍可恢复运行。同时，在每个受保护的业务写命令（含对应后台任务入口）服务端入口校验宿主的只读规则。
- **撤销或到期后**：返回 `entitled: false`。门户立即从目录与成员入口移除，直连业务接口同样会被门户权限面和分发器拒绝，同时保留历史角色授权与启停状态，续期恢复授权后即可继续生效。

### 编程式安装同步、启停接口与初始化预装

宿主在自动化编排或部署初始化中可使用以下四类受支持的入口：

- **授予权限后触发安装**（`ensureInstalled`）：托管宿主将门户注册为 `defaultInstalled: false`。宿主提交授权记录后，在**任何未开启的事务和生命周期锁之外**调用 `await portals.ensureInstalled(portalId)`。该方法内部会获取共享生命周期锁：若已安装则直接返回当前行，否则校验安装资格并完成迁移、Seed 与启动；返回结果后检查 `status` 与 `errorStep`，修复失败原因或遇到锁争用后可直接重试。
- **编程式切换启停**（`setEnabled`）：在服务端代码中先进入 `withLifecycleLock`，再在数据库事务中调用 `portals.setEnabled(id, { enabled, revision }, tx, subject)`：

```ts
await portals.withLifecycleLock(() =>
  connection.transaction((tx) =>
    portals.setEnabled(
      portalId,
      { enabled: false, revision },
      tx,
      operatorUserId,
    ),
  ),
);
```

- **启停管理 HTTP 接口**：调用 `PUT /api/portalCenter/portals/{id}/accessState`（路径中的 `{id}` 需经 `encodeURIComponent` 编码），请求体传入 `{ enabled, revision }` 并携带 `Idempotency-Key` 请求头。该接口要求调用方拥有 `multiPortal.management` 的 `install` 动作及宿主 `canManage` 放行；其幂等回执依赖宿主应用模板自有的 `mutationReceipts` 表，请勿移除对应迁移。停用后立即阻断所有成员、API 密钥和 Agent 访问，同时保留安装状态、常驻资源、授权、业务数据与迁移历史；重新同步安装或授权时不会覆盖已保存的 `enabled` 状态。
- **独立部署的全新库预装**：若独立应用希望在全新数据库首次初始化时预装一批门户，可在宿主自有的初始化 Seed 中调用 `seedPortalInstallation(context, portalId, true)`（同时保持各门户包注册为 `defaultInstalled: false`）。在已有数据库上该初始化 Seed 不会重跑，因此后续版本新增的门户仍会保持未安装状态，直到管理员显式安装（参见[初始数据与示例数据](../app/database/seeds.md)）。

## 弹出定制门户中心页面与接口（`plugin eject`）

若宿主应用需要深度定制门户中心的默认页面或管理接口，可使用 `nocobase plugin eject` 仅接管单个页面或端点，其余功能继续由 `@nocobase/app-plugin-multi-portal` 维护（通用规则见[开放源码定制](../plugins/delivery/source-customization.md)）。

先列出多门户插件声明的全部可弹出单元：

```bash
pnpm nocobase plugin eject multi-portal --list
```

插件共声明了 3 个客户端页面单元与 5 个服务端接口单元：

| 侧 | 可弹出单元键 | 说明 |
| --- | --- | --- |
| 客户端页面 | `myPortals` | 成员访问的“我的门户”页面 |
| 客户端页面 | `workbenchRedirect` | 兼容旧入口到“我的门户”的重定向页 |
| 客户端页面 | `portalCatalog` | 管理员使用的“系统设置 › 门户”目录页 |
| 服务端接口 | `portalsCatalogue` | 获取门户管理目录列表 |
| 服务端接口 | `portalRoleModuleOptions` | 获取角色与 API 密钥编辑器的门户选项 |
| 服务端接口 | `portalsListMyPortals` | 获取当前成员有权进入的运行中门户列表 |
| 服务端接口 | `portalsInstallation` | 安装或卸载门户接口 |
| 服务端接口 | `portalsUpdateAccessState` | 启用或停用门户接口 |

例如，同时弹出成员门户列表页与对应接口：

```bash
pnpm nocobase plugin eject multi-portal myPortals portalsListMyPortals
```

修改弹出后的源码时，遵循两条实践即可在后续升级中保持兼容：

- **复用插件公开导出，不要复制内部实现**：
  - 客户端页面从 `@nocobase/app-plugin-multi-portal/client/pages` 复用 `MyPortalsView`、`useMyPortals`、`PortalCatalog`、`MY_PORTALS_PATH`。
  - 服务端端点从 `@nocobase/app-plugin-multi-portal/server/route-kit` 复用 `portalCenterServiceToken`、`info`、`mutation`、`requirePermission`、`requestPortalLocale` 以及标准 Schema（`ModuleOptionsQuery`、`PortalParams`、`enabledInput`、`installationInput`、`installationView`）。
- **守住接口契约并运行覆盖校验**：保持弹出路由的 HTTP 方法、路径、`operationId` 以及认证与权限守卫不变，修改完成后执行校验并在交付前运行应用测试（见[测试](delivery/testing.md)）：

```bash
pnpm nocobase plugin eject --check
```

## 相关文档

- 门户权限开关、记录策略与停用/卸载后的访问拦截规则：[权限与边界](permissions-and-isolation.md)
- 门户生命周期中的数据库迁移执行、失败恢复与卸载保留：[数据库扩展](extensions/database.md)
- 通用的 `nocobase plugin eject` 源码接管契约与升级校验规范：[开放源码定制](../plugins/delivery/source-customization.md)
- 门户安装、停用、卸载与重装的端到端测试验收清单：[测试](delivery/testing.md)
