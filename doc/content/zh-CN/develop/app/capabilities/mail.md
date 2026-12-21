---
title: 邮件服务与邮箱同步
metaDescription: 在 NocoBase 3 应用中集成 @nocobase/app-plugin-mail，使用内置 /mailboxes 侧边栏与团队邮箱、mailExtensionsToken 扩展槽位、参与者精确筛选与服务端邮件能力。
---

`@nocobase/app-plugin-mail` 将个人邮箱与团队邮箱（Gmail、Microsoft 365、IMAP/SMTP）接入 NocoBase 3 应用，提供 OAuth 与凭据加密存储、增量同步、阅信、撰写、草稿、附件、标签、签名以及发送状态追踪。系统告警通知请使用[通知与多渠道投递](notifications.md)；当用户需要连接自身或团队邮箱进行读写同步时使用邮件插件。

关于 **邮件** 工作区（`/mailboxes`、`/mailboxes/team`、`/mailboxes/accounts`）和 **系统设置 › 通信 › 邮箱**（`/settings/mail`）的界面配置指南，请参阅[邮件管理](../../../manual/foundation/mail/overview.md)。

## 配置与内置工作区路由

### 组合服务端邮件配置

注册 `@nocobase/app-plugin-mail/server` 与 `@nocobase/app-plugin-mail/client` 并执行迁移后，在 `defaultAppConfigs()` 的 `mail` 段显式接入 `mailConfig`：

```ts
// server/config/mail.ts
import { mailConfig } from '@nocobase/app-plugin-mail/server';

export default mailConfig;
```

在 `mail.providers` 中配置命名服务商实例（`gmail`、`microsoft` 或 `imap-smtp`），并将客户端密钥保存在私有环境配置中。务必配置 `secrets.keys` / `SECRETS_KEYS`，使默认凭据保险库加密保存邮箱令牌而非退回明文 JSON。`mail.oauthReturnUrl` 默认指向 `/mailboxes/accounts`，用于在 OAuth 回调后完成授权并刷新账号列表。

### 内置路由、工作区侧边栏与团队邮箱

最新版本中，`@nocobase/app-plugin-mail/client` 已默认注册完整的邮件工作区，无需在应用中重复声明同路径页面：

| 路由 ID | 路径 | 用途与权限 |
| --- | --- | --- |
| `mail` | `/mailboxes` | 邮件工作区，自带路由侧边栏（写邮件、账号切换、文件夹、标签、未读角标）及底部的团队邮箱、邮件设置、邮箱管理入口 |
| `mailTeam` | `/mailboxes/team` | 集成在邮件工作区内的 **团队邮箱** 视图（`mail.team/view`、`mail.team/process`） |
| `mailAccounts` | `/mailboxes/accounts` | **邮件设置**，管理个人邮箱连接、签名、模板与标签（`mail.workspace/use`） |
| `mailSettings` | `/settings/mail` | **系统设置 › 通信 › 邮箱**（`mail.admin/read`、`mail.admin/manage`、`mail.settings/manage`） |

工作区侧边栏底部链接会按当前登录用户权限自动过滤；仅拥有团队邮箱权限的成员访问 `/mailboxes` 时会直接落到 `/mailboxes/team`。旧地址 `/mail`、`/mail/team`、`/mail/accounts` 和 `/me/mail` 会带着查询参数和锚点重定向到对应页面，已有书签和仍为 `/mail/accounts` 的 `mail.oauthReturnUrl` 都能继续使用。可通过 `workspaceRoutes: false`（或 `routes: { mailTeam: false }`）隐藏内置工作区页面和这些重定向，通过 `headerAction: true` 或在 `client/config/header-menu.ts` 中加入 `mail` 显示顶栏图标。

## 通过 `mailExtensionsToken` 扩展邮件工作区

在客户端 ServiceProvider 的 `boot()` 中从 `@nocobase/app-plugin-mail/client` 解析 `mailExtensionsToken`，即可将业务能力直接嵌入邮件界面而无需复制页面：

```ts
import { mailExtensionsToken } from '@nocobase/app-plugin-mail/client';

const mail = this.app.container.resolve(mailExtensionsToken);
mail.providerTypes.add({ type: 'crm-gateway', title: 'CRM gateway' });
mail.slots.messageAside.add({ name: 'customer', component: CustomerAside });
mail.slots.composeToolbar.add({ name: 'quote', component: InsertQuote });
mail.slots.workspaceActions.add({ name: 'logs', component: LogsLink });
mail.templateVariables.add({
  key: 'customer',
  label: 'Customer',
  resolve: ({ to }) => findCustomer(to),
});
mail.composer.onComplete.add((result, rejected, error, details) =>
  recordActivity(details),
);
```

- `slots.messageAside`：在打开的邮件右侧渲染业务面板（接收小写规范化地址），适合 CRM 客户信息栏。
- `slots.composeToolbar`：在写信工具栏注入操作（可调用 `insertText`、`insertHtml`）。
- `composer.onComplete`：通过 `details` 提供精确的发送提交 ID，用于将业务记录关联到真实发送结果，避免猜测最新一条历史记录。

如需更深度定制，可运行 `pnpm nocobase plugin eject @nocobase/app-plugin-mail --list` 弹出指定页面或接口（见[插件弹出与源码覆盖](plugin-eject.md)），或在弹出的设置页向 `useMailAccountsSettings` / `useMailSettings` 传入 `extraTabs`。

## 往来邮件查询与自定义邮件视图

### 面向 CRM 的精确参与者筛选

在 React 中调用 `useMailClient()`（非 React 场景解析 `mailClientToken`），按精确邮箱地址或精确域名查询本地已同步邮件：

```ts
const mail = useMailClient();
const customerMail = await mail.listMessages({
  participant: 'alice@example.com',
});
const companyMail = await mail.listMessages({
  participant: '@example.com',
});
```

`participant` 对 `From`、`To`、`Cc` 执行小写精确匹配（`@example.com` 不含子域名），仅查询当前调用者权限范围内已同步到本地的邮件，与模糊关键字搜索 `q` 相互独立。按会话分组可使用 `listConversations()` 与 `MAIL_VIRTUAL_FOLDER_IDS`，自定义未读角标可使用 `useMailUnreadCount()`（切换登录会话时需通过 `key` 重新挂载）。

### 可组合组件与服务端服务

- **前端组件（`@nocobase/app-plugin-mail/client/components`）**：提供 `MailAccountConnector`、`MailSignatureManager`、`MailTemplateManager`、`MailLabelManager`、`MailComposer`、`MailWorkspaceComposer`、`MailMessageList`、`MailConversationView`、`MailboxSidebar`。优先复用内置阅信组件以保留禁用脚本的 HTML 沙箱与受认证 CID 图片加载。
- **服务端服务（`@nocobase/app-plugin-mail/server`）**：解析 `mailServiceToken` 执行受信任服务端操作，解析 `mailProviderRegistryToken` 注册自定义邮件服务商。

## 使用场景与 Coding Agent 提示词

### 示例：CRM 客户往来邮件侧边栏与详情关联

```text
请使用 @nocobase/app-plugin-mail 集成客户往来邮件，不要复制内置邮件工作区页面。
确认 server/config/mail.ts 已在 defaultAppConfigs() 中导出 mailConfig、配置了
SECRETS_KEYS 以加密凭据保险库，且 mail.oauthReturnUrl 指向 /mailboxes/accounts。
通过 mailExtensionsToken 注册邮件侧栏客户面板与写信完成钩子，在发信完成后用
details 中的精确提交 ID 关联客户跟进记录。
在客户详情页通过 useMailClient().listMessages({ participant }) 按精确邮箱或
@domain 筛选往来邮件，切换筛选时重置分页游标并保持邮箱隔离。验证同步、发信、
筛选以及跨用户访问拒绝。
```

**完成标志**：客户详情页仅展示当前用户有权访问的已同步往来邮件，外发邮件通过精确提交 ID 关联业务记录，其他成员邮箱保持隔离不可见。

## 开发约束与验证

- **严守邮箱权限与同步边界**：`participant` 不会放宽访问权限，也不会检索未同步的远端历史；个人请求被拒后切勿降级改调管理接口。
- **审慎处理未知发信结果**：`accepted` 表示邮件服务商已受理，不代表收件箱必达；`unknown` 意味着服务商可能已发信，务必核查提交状态后再决定是否重试。
- **重视索引升级维护窗口**：存量生产环境执行参与者索引或 IMAP 位置迁移前需先备份并停写停同步，待历史回填验证完成后再恢复流量。
- **禁止直接修改邮件数据表或打印令牌**：邮箱误操作应通过服务商恢复/移动接口补救，日志与报告中不得出现 OAuth 凭据。

相关文档：[通知与多渠道投递](notifications.md)、[身份认证与用户](authentication-and-users.md)、[管理插件](plugin-management.md)、[插件弹出与源码覆盖](plugin-eject.md)、[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)、[测试与验收检查](../engineering/testing-and-checks.md)。
