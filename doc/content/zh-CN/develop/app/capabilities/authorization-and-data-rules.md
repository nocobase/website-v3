---
title: 权限与数据访问规则
metaDescription: 在 NocoBase 3 应用中注册权限资源、在服务端 Repository 上执行数据策略，并组合默认访问规则、共享规则与限制规则。
---

NocoBase 3 的权限体系由核心插件 `@nocobase/app-plugin-authorization` 与三个可选记录规则插件（`@nocobase/app-plugin-authz-default-access`、`@nocobase/app-plugin-authz-sharing-rules`、`@nocobase/app-plugin-authz-restriction-rules`）组成，将页面入口、业务操作、字段与关联边界以及行级数据范围清晰分离。

关于管理员在 **系统设置 › 账号与权限 › 角色与权限** 中的可视化配置，请参阅[角色与权限](../../../manual/foundation/roles-and-permissions.md)；更多服务端路由授权细节见[认证、权限与数据范围](../server/auth-permissions-and-data-scopes.md)。

## 核心权限模型

### 区分页面、操作与数据策略

| 概念 | 辅助函数或注册入口 | 作用 |
| --- | --- | --- |
| 页面权限 | `@nocobase/authorization/core` 的 `pageAccess(pageId)` | 控制浏览器访问 `defineAppRoutes` 与 `defineSystemSettingsRoutes` 页面 |
| 业务操作 | `actionAccess(resourceId, action)` | 控制用户、API 密钥与 Agent 的实际业务操作 |
| 资源目录 | 通过 `authorizationToken` 调用 `authz.resources.define(...)` | 声明操作、数据表绑定、字段与关联规则、`surface` 及 `humanOnly` |
| 数据策略 | `c.var.authz.policy(check)` / `policies(check)` | 在 Repository 查询和写入上强制执行行级、字段与关联约束 |
| 记录范围 | `authz.recordAccess.define(defineRecordAccess(...))` | 注册可复用的命名数据范围（依赖当前用户的范围需标记 `.personal()`） |

数据表存在并不会自动将其注册进权限模型。所有资源和操作必须在代码中声明，且每个受保护接口都需要同时校验操作权限并应用返回的数据策略。

### 注册资源并在服务端执行策略

在 `shared/access.ts` 中定义稳定的权限常量，在服务端 ServiceProvider 的 `boot()` 中解析 `authorizationToken`（`@nocobase/app-plugin-authorization/server`）完成一次注册，并在每次 Repository 查询、计数、详情与写入上绑定策略：

```ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';

const authz = container.resolve(authorizationToken);

authz.resources.define({
  id: 'orders',
  title: label('orders.title'),
  collection: 'orders',
  usedOn: ['sales.orders'],
  actions: {
    view: { title: label('orders.view'), defaultFor: ['sales.orders'] },
    create: { title: label('orders.create'), requires: ['view'] },
    edit: { title: label('orders.edit'), requires: ['view'] },
    approve: {
      title: label('orders.approve'),
      on: 'update',
      risk: 'sensitive',
    },
  },
});
```

在 HTTP 路由上先认证、在 `describeRoute` 与请求校验之前执行 `authz.guard(check)`，再把 `policy` 绑定到 Repository（多表操作按 slot 应用 `ctx.policies(check)`，自动生成的 CRUD 使用 `authz.database.authorizeRepository`）：

```ts
router.get('/api/orders', auth.required(), authz.guard(ORDER_ACTIONS.view), async (c) => {
  const policy = await c.var.authz.policy(ORDER_ACTIONS.view);
  const rows = await db.repository('orders').withPolicy(policy).findMany();
  return c.json({ data: rows });
});
```

不要用 `pageAccess(...)` 保护业务 API，也不要在布尔校验通过后执行无策略的原始查询。代表用户运行的后台任务应通过 `authz.for(identity)` 执行同一套策略。前端使用路由 `authz` 与 `useCan` 控制导航和按钮显示，但服务端始终是最终裁决者。

### 安全初始化权限集 Seed

全新安装时，使用 `@nocobase/authorization/permission-sets` 的 `definePermissionSet` 声明权限集。若需初始化带参数的 `customFilter` 范围，传入 `buildFilter(...).root`：

```ts
import { actionAccess, selection } from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { buildFilter } from '@nocobase/repository-input';

const north = selection.recordAccess('customFilter', {
  filter: buildFilter((f) => f.string('region').eq('north')).root,
});

const regionalReader = definePermissionSet('north-reader')
  .title('Northern region reader')
  .grant(actionAccess('orders', 'view'), { scope: north })
  .build();
```

保持 `root` 与业务角色分离，通过[身份认证与用户](authentication-and-users.md)为具体用户分配业务角色，不要把业务权限直接写入 `authenticated:*`，也不要在启动时反复重放角色分配。

## 行级数据访问规则

在主体已持有某项操作权限的前提下，最终可访问的记录范围遵循：

`(默认访问 ∪ 角色所选范围 ∪ 共享规则) ∩ 限制规则 ∩ 密钥范围限制`

三个规则插件都不会授予页面、操作或额外字段权限，且不受限身份（如 `root`）会跳过这些规则。

### 安装并组合规则工厂

每个规则插件除了在 `client/plugins.ts`、`server/plugins.ts` 中与 `@nocobase/app-plugin-authorization` 一同注册并执行 `pnpm nocobase db apply` 之外，**还必须**在 `server/config/authorization.ts` 中组合对应的工厂函数。仅安装包只会提供迁移和多语言资源，不会启用规则计算与 `/api/authorization/*` 接口：

```ts
import type { AuthorizationConfig } from '@nocobase/app-plugin-authorization/server';
import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';
import { restrictionRules } from '@nocobase/app-plugin-authz-restriction-rules/server';
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';
import { defineAppConfig, type AppConfigFactory } from '@nocobase/app-server/config';

const authorization: AppConfigFactory<AuthorizationConfig> = defineAppConfig(() => ({
  plugins: [defaultAccess(), sharingRules(), restrictionRules()],
}));

export default authorization;
```

### 三类规则插件对比

| 扩展插件 | 语义与适用场景 | 允许的选择方式 | HTTP 接口与可弹出页面 |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-authz-default-access` | 为所有已持有该操作的主体叠加公共基础记录范围（每个资源最多一条规则，与角色范围取并集） | `selection.all()`、`selection.records(ids)`、`selection.recordAccess(key, params?)` | `/api/authorization/defaultAccess`、`/settings/default-access`（`settingsDefaultAccess`） |
| `@nocobase/app-plugin-authz-sharing-rules` | 为指定主体（用户、部门、团队）在已有操作权限上额外共享指定记录 | `selection.records(ids)`、`selection.recordAccess(key, params?)`（拒绝 `all`） | `/api/authorization/sharingRules`、`/settings/sharing-rules`（`settingsSharingRules`） |
| `@nocobase/app-plugin-authz-restriction-rules` | 对指定主体收窄可访问记录范围；规则条件描述的是**仍允许访问的记录**，命中多条时逐条取交集 | `selection.all()`、`selection.records(ids)`、`selection.recordAccess(key, params?)` | `/api/authorization/restrictionRules`、`/settings/restriction-rules`（`settingsRestrictionRules`） |

三类规则的管理资源（`authorization.defaultAccess`、`authorization.sharingRules`、`authorization.restrictionRules`）均位于 `settings` 界面，且 `view`、`create`、`edit`、`delete` 均为仅限人工会话（`humanOnly`），不允许 API 密钥管理规则。

### 通过服务端 API 编排规则

受信任的服务端代码可将已解析的 `authz` 缩窄后，通过 `authz.defaultAccess`、`authz.sharingRules` 或 `authz.restrictionRules` 事务化读写规则：

```ts
import { selection } from '@nocobase/authorization/core';
import {
  defineRestrictionRule,
  type RestrictionRulesAuthorizationApi,
} from '@nocobase/authorization/restriction-rules';
import type { DatabaseConnection } from '@nocobase/db';

if (!('restrictionRules' in authz)) {
  throw new Error('Restriction rules is not configured');
}

const rules = (
  authz as typeof authz & RestrictionRulesAuthorizationApi<DatabaseConnection>
).restrictionRules;

await rules.create(
  defineRestrictionRule('public-orders', { type: 'resource', id: 'orders' })
    .title('Exclude confidential orders')
    .subjects({ type: 'department', id: 'intern-team' })
    .scope('view', 'orders', selection.recordAccess('orders.nonConfidential'))
    .build(),
);
```

作用于统一资源（`{ type: 'resource', id }`）时需通过 `scopeKey` 指定数据范围分支；作用于 `database.collection` 时省略 `scopeKey` 并对该表的所有路径生效。若编写自定义 HTTP 包装路由，必须先调用 `@nocobase/app-plugin-authorization/server/route-kit` 的 `requireRuleAccess(...)`，再使用 `validateDataScopeRule` 与 `validateRuleFields` 校验。

组织主体与部门数据范围设计见[部门与组织架构](departments.md)。

## 使用场景与 Coding Agent 提示词

### 示例：订单模块的角色范围、公开默认访问、协作共享与机密限制

```text
请为订单模块集成 @nocobase/app-plugin-authorization 及默认访问、共享规则与限制规则插件。
在 shared/access.ts 中声明稳定的 pageAccess 与 actionAccess 常量，注册 orders 资源
的 view、create、edit、approve 操作，并在列表、详情、计数、关联与写入路由上统一使用
authz.guard() 与 withPolicy()。
保留 server/config/authorization.ts 中的现有插件，不要给 root 或 authenticated:*
增加业务授权，并添加一条无法被共享规则绕过的非机密订单限制规则。
运行 pnpm nocobase authorization check，并使用普通用户账号验证无权限、仅页面权限、
只读、共享、受限以及猜测 ID 直接访问 API 的结果。
```

**完成标志**：客服可查看本人与默认公开订单，被共享人可读共享订单且不会获得编辑权限，受限制成员即使被共享机密订单仍无法访问。

## 开发约束与验证

- **静态检查与运行时测试结合**：运行 `pnpm nocobase authorization check`，并保留模板自带的 `pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts` 防止意外扩大全局授权。
- **始终使用普通非 root 账号测试**：分别验证无授权、仅页面、仅操作、越权 ID、受限字段、关联写入以及移除规则后的生效结果。
- **使用服务端决策检查接口**：通过 `POST /api/authorization/inspector/decide` 验证真实决策，而不仅凭客户端界面判断。
- **按扩展点安全定制**：使用 `authz.subjects.add`、`authz.surfaces.register`、`authz.permissionSets.protect`、`authorizationSettingsToken` 或 `pnpm nocobase plugin eject`（见[插件弹出与源码覆盖](plugin-eject.md)），并保留原有权限守卫。

相关文档：[身份认证与用户](authentication-and-users.md)、[API 密钥](api-keys.md)、[管理插件](plugin-management.md)、[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)、[测试与验收检查](../engineering/testing-and-checks.md)。
