---
title: 认证与授权
metaDescription: 在 NocoBase 3 客户端中读取登录会话与无头认证 Hook，使用 pageAccess 与 actionAccess 声明前端路由权限、控制按钮显隐，并定制角色与密钥编辑器目录。
---

客户端认证与授权由 `@nocobase/app-plugin-authentication` 与 `@nocobase/app-plugin-authorization` 的客户端插件提供，在 `client/plugins.ts` 中按先认证、后授权的顺序注册。前端守卫与按钮显隐只负责界面体验与菜单裁剪，真正的数据与接口安全必须由服务端独立校验，见[服务端认证](../server/authentication.md)与[服务端授权](../server/authorization.md)。

## 会话状态与无头认证 Hook

从 `@nocobase/app-plugin-authentication/client` 读取当前登录状态与能力开关：

```tsx
import {
  useAuthentication,
  useSignUpAvailable,
  usePasswordResetCapability,
} from '@nocobase/app-plugin-authentication/client';

const { session, isPending, refresh } = useAuthentication();
const signUpAvailable = useSignUpAvailable();
const passwordReset = usePasswordResetCapability();
```

| 导出 | 用途 |
| --- | --- |
| `useAuthentication()` | 返回 `{ client, session, isPending, refresh }` |
| `useAuthenticationClient()` | 返回 Better Auth 客户端实例 |
| `useSessionIdentity()` | 读取当前会话身份信息 |
| `useSignUpAvailable()` | 判断服务端是否开放自助注册，控制注册入口显隐 |
| `usePasswordResetCapability()` | 判断是否启用密码找回能力 |
| `usePasswordLogin` 等动作 Hook | 来自 `@nocobase/app-plugin-authentication/client/actions`，自动映射错误码与多语言提示 |

登录、注册等表单页放在 `client/pages/auth/`；如果在登录页增加了第三方登录按钮或认证方式，在 `client/plugins.ts` 中通过 `authentication({ signInButtons: [...], signInMethods: [...] })` 声明，使 **系统设置 › 身份认证** 准确反映当前入口状态。

## 前端路由与页面权限

### 六类路由的声明方式

所有前端路由统一使用 `auth`（登录状态）与 `authz`（授权要求）两个字段。优先从共享文件 `shared/access.ts` 导入由 `@nocobase/authorization/core` 构造的 `pageAccess(pageId)` 与 `actionAccess(resourceId, action)`（`@nocobase/app-client/plugins` 也做了透出）：

| 路由类型 | 声明方式 |
| --- | --- |
| **公开 / 访客页**（登录、注册等） | `defineAppRoutes`，`auth: 'optional'` 或 `'guest'`，`authz: 'skip'` |
| **全员可见业务页**（首页、个人收件箱） | `defineAppRoutes`，`auth: 'required'`，显式写 `authz: 'skip'` |
| **业务模块主页面** | `defineAppRoutes`，`auth: 'required'`，`authz: pageAccess('sales.orders')` |
| **系统设置页** | `defineSystemSettingsRoutes`，`authz: pageAccess('settings.users')`（超管排障页用 `'unrestricted'`） |
| **个人设置页（`/me/*`）** | `definePersonalSettingsRoutes`，要求登录，默认跳过页面授权 |
| **多门户页面** | `definePortalRoutes`，先经门户总开关，再验 `pageAccess('<key>')` |

页面权限按**功能模块 / 菜单页**设置唯一 1 个 `pageAccess('<id>')`，不要把同一模块的新建、编辑拆成多个碎片页面开关。

### 动作型子路由与数组 OR

详情子路由省略 `authz` 即可继承父页面权限；新建弹框、编辑页、审批页等动作型子路由直接复用服务端同一个 `actionAccess(...)` 作为 `authz`，运行时会自动叠加「父页面权限 AND 子路由操作权限」，既阻止 URL 直访，又不会在角色面板制造多余的页面勾选框：

```ts
import { defineAppRoutes } from '@nocobase/app-client/plugins';
import { ORDERS_APPROVE, ORDERS_PAGE } from '../shared/access.js';

export default defineAppRoutes([
  {
    name: 'orders',
    path: '/orders',
    auth: 'required',
    authz: ORDERS_PAGE,
    navigation: { title: 'navigation.orders' },
    componentLoader: () => import('./pages/orders/index.js'),
    children: [
      {
        name: 'orderDetail',
        path: ':id',
        componentLoader: () => import('./pages/orders/detail.js'),
      },
      {
        name: 'orderApprove',
        path: ':id/approve',
        authz: ORDERS_APPROVE,
        componentLoader: () => import('./pages/orders/approve.js'),
      },
    ],
  },
]);
```

当单个路由允许满足多个条件之一即可打开时，向 `authz` 传入数组表示 **OR**（满足任意一项即通过）：

```ts
authz: [ORDERS_VIEW, ORDERS_APPROVE]
```

### 继承与默认兜底规则

- **子路由继承**：嵌套子路由省略 `authz` 时自动继承最近祖先页面的 `authz`；声明自己的 `authz` 时与父级路由守卫叠加生效（`'skip'` 不会绕过父级守卫）。
- **纯导航分组**：没有 `componentLoader` 的分组节点不写 `authz`，当其下没有任何可访问子页时自动隐藏。
- **Fail-Closed 兜底**：主应用、系统设置或多门户的顶级受保护页面若漏写 `authz`，会默认降级为 `'unrestricted'`（仅超管可见）并输出开发警告；不要依赖该兜底，应始终显式声明。

## 按钮显隐与行级可用性

### 使用 useCan 与授权客户端

在组件中通过 `@nocobase/app-plugin-authorization/client` 的 `useCan()` 检查操作是否已授权，支持传入单个标识或数组（OR）：

```tsx
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { ORDERS_APPROVE } from '../../shared/access.js';

export function ApproveOrderButton({
  canApproveRow,
  onApprove,
}: {
  canApproveRow: boolean;
  onApprove: () => void;
}) {
  const access = useCan(ORDERS_APPROVE);

  if (access.isPending) return null;
  if (access.error) {
    return <button onClick={() => void access.retry()}>Retry</button>;
  }
  if (!access.can) return null;

  return (
    <button disabled={!canApproveRow} onClick={onApprove}>
      Approve
    </button>
  );
}
```

- **Fail-Closed**：权限加载中（`isPending`）或加载失败（`error`）时 `can` 均为 `false`，防止未授权控件闪现。
- **超级权限判断**：需要判断当前用户是否拥有不受限权限（如 root）时，调用 `useCan('unrestricted')`。
- **非组件环境与手动刷新**：组件内可用 `useAuthorizationClient()`，组件外从容器解析 `authorizationClientToken` 调用 `client.can(...)`；权限配置变更后调用 `client.invalidate()` 刷新快照，或通过 `useAuthorizationRevision()` 监听权限版本变化。切勿在模块级全局变量中缓存权限结果，避免切换账号后串权。

### 结合服务端行级可用性

`useCan(ORDERS_APPROVE)` 只回答「当前角色是否拥有审批功能」，不代表当前这一行订单满足审批条件或落在用户的行级范围内。行级按钮的禁用与显隐应由服务端列表/详情接口结合当前策略与业务状态返回（如 `canApprove: boolean`），不要在前端按角色名写死判断，也不要拉取全量记录在浏览器过滤。

## 角色编辑器目录与扩展

### 页面标题与菜单目录映射

角色编辑器的 **页面访问** 与 **系统设置** 列表由前端路由树自动汇总，无需在后端重复注册页面：

- **补齐无导航页面的标题**：路由弹框或无菜单标题的受保护页面，在客户端插件的 `pageTitles`（或默认模板的 `client/pages/settings/page-permission-titles.ts`）中补充中英文名称，不修改页面 ID。
- **对齐自定义菜单顺序**：若应用通过 `systemSettingsMenu` 自定义了系统设置菜单顺序，使用 `permissionSettingsMenu(resolveSettingsMenu(...))` 传入 `pageCatalog` 的 `settingsMenu`，让角色编辑器里的设置项排序与实际菜单保持一致；自定义编辑器按菜单顺序排列设置资源时，可使用 `useSettingsMenuSlots()`。

### 扩展角色与密钥编辑器标签页

需要为自定义区域（如多门户）在 **角色与权限** 或 **API 密钥** 编辑器中增加专属标签页或权限检查主体选择器时，在客户端 `ServiceProvider` 中解析 `authorizationSettingsToken`：

- **`roleTabs.add(...)`**：注册带唯一 `key`、多语言标题、懒加载组件、归属 `surfaces`（如 `['portal:*']`）以及 `targets: ['role', 'apiKey']` 的标签页；在 `apiKey` 目标中必须排除页面权限，且不自动勾选 `sensitive` / `high` 风险操作。
- **`checkSubjects.add(...)`**：向 **权限检查** 工具注册额外的主体选择器（如团队或部门）。

自定义标签页的状态应保存在宿主表单草稿中，随统一保存提交，不得丢弃其他标签页的授权配置。

## 下一步

- [页面与菜单](pages-and-menus.md)：了解路由壳层、导航菜单编排与子路由弹层
- [接口请求](api-requests.md)：使用 `useApiClient()` 携带会话发起请求与处理 `401`/`403` 错误
- [服务端授权](../server/authorization.md)：查看资源注册、路由守卫与行级数据策略
