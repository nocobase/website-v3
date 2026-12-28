---
title: "用户管理"
description: "接入用户管理、邀请、角色分配和个人偏好。"
deprecated: true
---

## 提供的能力

`@nocobase/app-plugin-users` 提供用户查询、账号管理、邀请和个人偏好能力。登录身份、密码和会话由[身份认证](sign-in.md)提供，用户管理复用这些数据；角色与操作权限由[权限管理](../authorization/permissions.md)及应用业务定义。

插件内置 **系统设置 › 账号与权限 › 用户管理**（`/settings/users`，含新建用户、编辑抽屉、邀请用户与待处理邀请列表）和公开邀请接受页 `/invite/:token`；需要定制时可通过 `eject` 接管页面或接口，或基于 `UsersClient` 自建界面。

## 使用场景与示例

### 示例：邀请成员加入应用

1. 在 **系统设置 › 账号与权限 › 用户管理** 点击 **邀请用户**，填写邮箱及允许分配的角色。
2. 创建邀请后检查每个地址的处理结果；有权获取链接的邀请者可复制返回的 `inviteUrl`。
3. 接收者打开邀请页。新用户填写姓名和密码；已有用户使用被邀请的邮箱登录后接受。
4. 在用户列表中检查账号及角色，再用该用户验证业务访问范围。

邀请邮件使用应用发件服务，在每次邀请时按 `users.invitations.mailer` → 旧版 `emailChannel` → `mailers.default` → 隐含 `system-email` 顺序选择，且发送邀请邮件需配置 HTTP/HTTPS 的 `app.publicOrigin`。`users.invitations.mailer` 支持运行时修改，可在 **系统设置 › 账号与权限 › 身份认证 › 注册** 的 **邀请邮件** 中选择，或通过 `PATCH /api/authentication/settings` 的 `invitationMailer` 设置。邮件发送失败不等于邀请创建失败，按响应判断是否直接转发邀请链接；重新生成链接会使旧链接失效。系统邀请邮件使用应用发件服务，与[邮箱](../notifications/mail.md)底座独立。

**开发提示词**（交给当前应用目录中的 Coding Agent）：

```prompt
帮我在这个应用里启用用户管理和成员邀请功能，复用内置的用户管理页面，并把可分配角色限制在业务允许的范围内，邀请结果按每个邮箱展示。
```

**完成标志**：受邀成员能加入并获得指定角色；普通成员不能调用管理接口。

## 重要原理与实现

以下是实现本例时的接入位置与预期界面变化；它们是开发说明，具体文件名沿用当前应用结构。

| 接入位置 | 代码或配置变化 | 界面与行为变化 |
| --- | --- | --- |
| client/plugins.ts 与 server/plugins.ts | 注册用户管理插件，复用内置 `/settings/users` 与 `/invite/:token` | 管理员在系统设置中管理成员与邀请，受邀者打开邀请页加入 |
| 服务端角色范围配置 | 按业务接入角色范围及管理授权 | 可分配角色与后台规则一致 |
| 可选定制（eject 或 UsersClient） | 需要定制列、表单或接口时导出对应单元或调用 `UsersClient` | 在保留授权校验的前提下扩展页面与行为 |

### 接入与入口

在 Client 和 Server 注册插件，并将身份认证、权限管理放在它之前，执行应用的数据库迁移。通用操作见[管理插件](../../developing-apps/manage-plugins.md)。

插件直接注册 **系统设置 › 账号与权限 › 用户管理**（`/settings/users`）与邀请接受页 `/invite/:token`。页面和 API 路径均相对于应用挂载路径（例如 `/main` 下为 `/main/settings/users` 与 `/main/invite/:token`）。需要定制页面或接口时，运行 `pnpm nocobase plugin eject users --list` 导出对应单元，或使用 `@nocobase/app-plugin-users/client/user-client` 导出的 `UsersClient` 构建自定义界面；也可以通过 `inviteComponentLoader` 替换邀请接受页实现。

### 管理用户

| 需要完成的操作 | 公开能力 |
| --- | --- |
| 查找用户 | 分页列表，按名称、用户名、邮箱、状态及角色筛选 |
| 编辑账号 | 创建用户，修改名称、用户名、邮箱，启用或停用账号 |
| 管理访问 | 分配角色，重置密码，撤销会话 |
| 邀请加入 | 创建邀请、重发、撤销及接受邀请 |
| 保存个人设置 | 用个人偏好接口保存主题、语言等应用定义的值 |

管理 API 位于 `/api/users`。页面访问权限为 `pageAccess('settings.users')`，操作权限绑定在 `users` 资源上，包含十个动作：`view`、`invite`、`create`、`edit`、`delete`、`disable`、`enable`、`assignRole`、`resetPassword`、`revokeSessions`（旧名 `assign-role` 仅保留作兼容别名）。创建用户并分配角色时同时要求 `create` 和 `assignRole`；创建或重发带角色的邀请需要全目录的 `assignRole` 权限。委派管理员只能分配或移除自己拥有的应用角色，不能修改自己的角色，也不能管理拥有全权（unrestricted）的账号或服务账号。

应用从 `UsersClient` 读取角色选项，再提交允许分配的角色，不应自行假设所有角色都可修改。服务端通过 `/server/tokens` 的 `userManagementServiceToken` 复用管理服务，通过 `userRoleScopeRegistryToken` 接入业务自己的角色范围。

## AI 开发的约束与验证

### 本插件的开发约束

- 从允许分配的角色选项生成表单，接口仍检查 `create` 与 `assignRole`，不能通过隐藏选项替代授权。
- 保留邀请逐地址结果，区分邀请已创建和邮件投递失败，避免盲目重复邀请。
- 分别验证新账号接受、已有账号接受、旧链接失效及停用后的会话；删除不能当作物理清除用户历史。

### 个人偏好与使用边界

React 页面可从 `/client/preferences` 使用 `useUserPreference(key, { defaultValue })`。例如应用可用 `theme.mode` 保存主题选择；插件只保存值，不实现主题切换本身。

停用账号、撤销会话和删除账号有不同含义。删除要求明确确认，保留用于历史归属的禁用身份，原邮箱和用户名仍被占用；业务资源清理由应用的角色范围钩子处理。验证时同时检查普通用户被拒绝的管理操作，以及邀请、禁用和会话撤销后的实际登录状态。

相关文档：[身份认证](sign-in.md)、[API 密钥](api-keys.md)、[权限管理](../authorization/permissions.md)。

上述检查是接入后的验收要求，不表示本文已完成运行验证。让 Agent 报告实际改动、执行过的检查和未验证项；项目指引、Skills 与通用检查流程见[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)和[测试](../../developing-apps/testing-and-acceptance.md)。

源码依据：[插件公开入口与实现](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-users)。
