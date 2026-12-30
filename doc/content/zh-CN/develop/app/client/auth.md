---
title: 认证与授权
metaDescription: "在 NocoBase 3 客户端中读取会话状态、认证能力与无头认证 Hook，使用 pageAccess 与 actionAccess 声明前端路由守卫，通过 useCan 控制按钮显隐，并扩展角色与 API 密钥权限编辑器。"
---

客户端认证与授权由 `@nocobase/app-plugin-authentication/client` 与 `@nocobase/app-plugin-authorization/client` 提供。前端路由守卫与按钮显隐仅负责交互体验与菜单裁剪，所有数据与写操作权限仍须由服务端独立校验，见 [服务端认证](../server/authentication.md) 与 [服务端授权](../server/authorization.md)。

## 会话状态、能力开关与无头认证 Hook

### useAuthentication、signedOut 与会话标识

从 `@nocobase/app-plugin-authentication/client` 调用核心会话 Hooks：

```tsx
import {
  useAuthentication,
  useAuthenticationClient,
  useSessionIdentity,
} from '@nocobase/app-plugin-authentication/client';

export function AccountMenuFooter() {
  const { session, isPending, refresh, signedOut } = useAuthentication();
  const authClient = useAuthenticationClient();
  // 返回 "${userId}:${sessionId}" 字符串或 null（并非对象）
  const sessionKey = useSessionIdentity();

  const handleSignOut = async () => {
    await authClient.signOut();
    // 确认退出后务必调用 signedOut()，不要调用 refresh()
    signedOut();
  };

  if (isPending || !session) return null;
  return (
    <button type="button" data-session={sessionKey ?? ''} onClick={handleSignOut}>
      Sign out ({session.user.name})
    </button>
  );
}
```

使用会话 API 时需注意三项关键语义：

1. **`signedOut()` 与 `refresh()` 的区别**：`refresh()` 仅在服务端明确返回 `401` 或 `data: null` 时清空 `session`；遇到 `5xx`、`429` 或网络异常时会**保留现有 `session`** 并抛出 `SessionReadError`。因此在确认退出登录后，必须调用 `signedOut()` 立刻清除本地会话状态。
2. **`useSessionIdentity()` 返回复合字符串**：格式为 `${session.user.id}:${session.session.id}` 或 `null`，适合作为缓存键或 React `key`，并非结构化对象。
3. **`adoptSession(token)`**：用于扫码、设备授权或跨流程场景接管待切换会话（配合 `pendingSessionToken`）。

### 注册开关、密码重置能力与动作 Hook

登录、注册与重置密码页面可直接消费无头能力与动作 Hook（动作 Hook 同时从 `@nocobase/app-plugin-authentication/client` 与 `@nocobase/app-plugin-authentication/client/actions` 导出）：

```tsx
import {
  usePasswordResetCapability,
  usePasswordSignInAvailable,
  useSignUpAvailable,
} from '@nocobase/app-plugin-authentication/client';
import {
  useAuthenticationErrorResolver,
  usePasswordLogin,
} from '@nocobase/app-plugin-authentication/client/actions';

const passwordSignInAvailable = usePasswordSignInAvailable(); // boolean，随在线开关实时变化
const signUpAvailable = useSignUpAvailable(); // boolean，读取 config.public
const resetCapability = usePasswordResetCapability(); // 查询对象，不是 boolean！
const canResetPassword = resetCapability.data?.passwordResetAvailable === true;

const login = usePasswordLogin(); // 账号含 '@' 走 signIn.email，否则走 signIn.username
const resolveAuthError = useAuthenticationErrorResolver();
```

- **切勿直接把 `usePasswordResetCapability()` 当布尔判断**：该 Hook 请求 `GET authentication/capabilities`（按 `ApiClient` 弱引用缓存 60 秒）并返回查询对象 `{ data?: { passwordResetAvailable: boolean }, isPending, isError, refetch }`，直接写 `if (resetCapability)` 恒为真，必须判 `resetCapability.data?.passwordResetAvailable === true`。
- 密码登录被在线关闭时，`usePasswordSignInAvailable()` 返回 `false`，自定义登录页应据此隐藏密码表单；内置两步验证挑战状态可通过 `useTwoFactorChallenge()` 读取。同系列还提供 `usePasswordRegistration()`、`usePasswordResetRequest()` 与 `usePasswordReset()`。

### 动态登录方式、认证器注册与插件扩展

默认模板的登录页（`client/pages/auth/login.tsx`）通过 `useAuthenticatorSignInMethods()` 与 `useAuthenticatorSignInButtons()` 自动拉取服务端已启用的认证器列表（`GET authentication/signIn`），并处理 OAuth 回调 `?error=...` 提示与企业内嵌免登（`inApp.match()` / `inApp.signIn()`）。

- **何时配置 `authentication({ signInButtons, signInMethods })`**：使用默认动态登录页时，**保持省略即可**，管理员在后台启用新认证器会自动出现在登录页；只有在应用重写了硬编码固定登录方式列表时，才需通过这两个插件选项声明静态清单。
- **扩展自定义认证器、占位提示与 Better Auth 客户端插件**：插件在 `boot()` 阶段向 `clientAuthenticatorTypesToken` 注册认证器类型（可提供 `clientPlugin`、`signInForm`、`onSignInClick`、`inApp`、`accountSecurityPanel`、`settingsForm`），并通过模块增强扩展 `AuthClient` 类型；对于预装但默认未注册的认证器插件（如 Passkey 与专业版办公平台插件），可通过 `authenticatorPlaceholdersToken` 在 **系统设置 › 身份认证** 的 `+` 菜单中提供一行可复制的激活命令，待服务端插件注册后自动切换为完整表单：

```ts
declare module '@nocobase/app-plugin-authentication/client' {
  interface AuthClientPluginRegistry {
    customSso: ReturnType<typeof customSsoClientPlugin>;
  }
}
```

账号安全页通过 `<AuthenticatorSecurityPanels />` 自动汇总各已启用认证器的绑定与安全面板；守卫组件 `AuthenticationGuard`、`RequiredAuthentication` 与 `GuestAuthentication` 负责未登录跳 `/login?redirect=<encodedPath>` 以及登录后自动跳回合法站内路径。

## 前端路由守卫与页面权限

### 六类路由的声明方式与保留路径

页面与动作权限声明原语 `pageAccess` 与 `actionAccess` 从 **`@nocobase/app-client/plugins`** 导出（不在 `@nocobase/app-client` 根导出）；门户路由辅助函数 `definePortalRoutes` 来自企业版插件 **`@nocobase/app-plugin-multi-portal/client/routes`**。

| 路由场景 | 声明位置 / 函数 | `auth` | `authz` 推荐写法 |
| --- | --- | --- | --- |
| 访客页（登录、注册、找回密码） | `defineAppRoutes` | `'guest'`（保留路径强制要求） | 省略（默认 `'skip'`） |
| 公开或半公开页（如 `/device` CLI 授权页） | `defineAppRoutes` | `'optional'` | 省略（默认 `'skip'`） |
| 主工作区业务页 | `defineAppRoutes` | `'required'` | `pageAccess('orders')` |
| 系统设置页 | `defineSystemSettingsRoutes` | `'required'` | `pageAccess('settings.orders')` |
| 个人设置页（`/me/*`） | `definePersonalSettingsRoutes` | `'required'` | 省略（默认 `'skip'`） |
| 独立门户页（企业版） | `definePortalRoutes` | 固定 `'required'`（由根路由自动施加，单页不可声明） | 按门户权限规则声明（`pageAccess('<key>')` / `actionAccess(...)` / `'skip'`） |

路由启动校验会强制执行三项规则：保留路径 `/login`、`/register`、`/forgot-password`、`/reset-password` 必须声明 `auth: 'guest'`；子路由不可修改继承自祖先的 `auth`；旧版已移除的 `access` 字段会直接报错。

### 动作型子路由、数组 OR 与默认兜底

- 弹窗、抽屉或覆盖子页（如新增订单弹窗）使用 `actionAccess('orders', 'create')` 声明动作级准入；支持多个动作任一满足时传入非空数组 `[actionAccess('orders', 'update'), actionAccess('orders', 'approve')]`（OR 语义）。
- 子路由省略 `authz` 自动继承最近祖先。顶层 `auth: 'required'` 页省略 `authz` 时，`defineAppRoutes` 与 `defineSystemSettingsRoutes` 默认回退为 `'unrestricted'`（开发期告警），而 `definePersonalSettingsRoutes` 默认为 `'skip'`。

### 会话切换缓存重置与实时权限失效

- **自动嵌套顺序与会话清缓存**：`AuthorizationProvider` 在 `reactProviders` 中声明了 `after: ['@nocobase/app-plugin-authentication:authentication']`，保证始终位于认证 Provider 之内。每当 `sessionKey` 变化（登录、退出或切换账号），它调用 `authz.resetSession()` 并重新挂载 `<Fragment key={sessionKey}>`，一并清空最内层 `RoutesQueryClientProvider` 的 TanStack Query 缓存，杜绝跨账号脏数据。
- **实时权限失效与草稿保留**：`AuthorizationServiceProvider` 启动时通过 [实时订阅](realtime.md) 监听 `authorization:permissions-changed` 与 `authorization:permissions-changed:global` 主题。权限变更触发页面重新鉴权时，`ClientRoute` 用 React 19 `<Activity mode="hidden">` 暂隐页面而非直接卸载，若复核通过则保留表单草稿，确认被撤销后才切换至拒绝访问视图。

## 按钮显隐与行级可用性

### 使用 useCan、useRolePermission 与授权客户端

使用 `@nocobase/app-plugin-authorization/client` 导出的 Hooks 控制按钮显隐与读取快照：

```tsx
import { actionAccess } from '@nocobase/app-client/plugins';
import {
  useAuthorizationClient,
  useCan,
  useRolePermission,
} from '@nocobase/app-plugin-authorization/client';

export function OrderToolbar({ orderId }: { orderId: string }) {
  // Fail-Closed：加载中或报错时 can 恒为 false；支持 { enabled } 与 retry()
  const { can: canApprove, isPending } = useCan(
    actionAccess('orders', 'approve'),
    { enabled: Boolean(orderId) },
  );
  const { can: canEditRoles } = useRolePermission('edit');
  const authzClient = useAuthorizationClient();

  if (isPending) return null;
  return (
    <div>
      {canApprove && <button type="button">Approve</button>}
      {canEditRoles && (
        <button type="button" onClick={() => void authzClient.invalidate()}>
          Refresh permissions
        </button>
      )}
    </div>
  );
}
```

- `useCan(check, { enabled? })` 内部按 `JSON.stringify` 比较 `check`，组件内直接传字面量对象不会引发死循环；始终采用 Fail-Closed 策略，返回 `{ can, isPending, error, retry }`。
- `useAuthorizationRevision()` 可用于订阅权限修订号变化；`authorizationClientToken` 可在非 React 服务中解析 `AuthorizationClient`（提供 `can`、`snapshot`、`revision`、`invalidate`、`onInvalidated`）。

### 结合服务端行级可用性判断

`useCan()` 只回答当前用户是否拥有某项菜单或动作权限，无法替代基于记录归属、状态或共享规则的行级权限。列表操作列或详情页动作按钮应以**服务端响应返回的行级可用性字段**（例如 `record.permissions?.canEdit` 或状态机 `availableTransitions`）为准，再与 `useCan()` 取交集。

## 角色与 API 密钥编辑器扩展

### 页面标题映射与菜单目录排序

- **`pageTitles` 写法与作用域**：在 `client/plugins.ts` 配置 `authorization({ pageTitles })`（对应默认模板 `client/pages/settings/page-permission-titles.ts`）时，类型为 `Readonly<Record<string, string>>`，键为**应用自身路由的 `name`**（仅对 `route.source === 'application'` 生效，并非插件自身选项），值为**应用的多语言翻译键**（不是 `{ en-US, zh-CN }` 对象）。
- **菜单目录排序与懒加载 `loadSettingsMenuSlots()`**：`client/pages/settings/permission-catalog.ts` 通过 `permissionSettingsMenu(resolveSettingsMenu(...))` 让角色编辑器与侧边栏顺序一致。若自定义权限编辑器需要复用设置菜单槽位，**`useSettingsMenuSlots` 并未直接导出**，必须从 `@nocobase/app-plugin-authorization/client/settings` 通过 `loadSettingsMenuSlots()` 懒加载获取。
- 默认模板中保留的 `client/pages/settings/permission-workspace.ts` 已标记 `@deprecated`，角色编辑器现完全由服务端 `authz.resources.define` 驱动，勿再向该文件添加条目。

### 扩展角色标签页、数据规则与检查主体

`authorizationSettingsToken`（来自 `@nocobase/app-plugin-authorization/client/settings`）暴露 4 个扩展注册表：

| 注册表 | 用途 |
| --- | --- |
| `pageTabs` | 权限设置顶层页签（内置 `roles`、`dataRules`、`permissionCheck`） |
| `ruleTabs` | 数据规则页签（供默认访问、限制规则、共享规则等插件挂载） |
| `roleTabs` | 角色与 API 密钥权限编辑器标签页 |
| `checkSubjects` | 权限检查器主体选择器（例如用户、系统 API 密钥、个人 API 密钥） |

**`roleTabs.add(...)` 适配 API 密钥的必填条件**：向角色与 API 密钥编辑器同时注册自定义标签页时（`targets: ['role', 'apiKey']`），**必须声明非空的 `resourceTypes` 或 `surfaces`**（以及按需提供 `ownsResource`），否则 `tabsFor(tabs, 'apiKey')` 会静默将该标签页从 API 密钥编辑器中过滤掉。标签页组件接收 `AuthorizationRoleTabProps`（含 `value`、`onChange`、`ceiling`、`lapsed`、`unrestricted`、`onSummary`、`onRisky`）。

### 客户端 API 密钥插件接入

默认预装的 `@nocobase/app-plugin-api-keys/client` 通过 `ApiKeysServiceProvider` 自动完成两项集成：

- 向 `clientAuthenticatorTypesToken` 注册 `'api-key'`（`apiKeyClient()`），为 `authClient` 扩展 `authClient.apiKey.*` 方法。
- 向 `authorizationSettingsToken.checkSubjects` 注册 `'systemKey'` 与 `'personalKey'`，支持在 **角色与权限 › 权限检查** 中直接模拟 API 密钥校验结果。
- 挂载个人设置 `/me/api-keys` 与系统设置 `/settings/api-keys`（`pageAccess('settings.apiKeys')`，新建密钥子路由需 `actionAccess('apiKeys', 'manage')`），并导出 `API_KEY_ROUTES` 与过期时间辅助函数。

## 相关文档

- 服务端认证守卫、声明式认证器、API 密钥与用户管理：[认证](../server/authentication.md)
- 服务端权限资源声明、路由守卫与四层数据范围规则：[授权](../server/authorization.md)
- 在前端路由与系统设置菜单中挂载 `auth` 与 `authz` 规则：[页面与菜单](pages-and-menus.md)
- 在接口请求与列表状态机中统一处理 `401` / `403` 错误：[接口请求](api-requests.md)
