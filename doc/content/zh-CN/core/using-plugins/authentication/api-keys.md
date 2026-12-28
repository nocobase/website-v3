---
title: "API 密钥"
description: "签发和撤销 API 密钥，并限制外部调用的权限范围。"
deprecated: true
---

## 提供的能力

`@nocobase/app-plugin-api-keys` 为脚本和外部系统提供 API 密钥认证。请求携带 `x-api-key` 请求头：个人密钥以所属成员的身份执行，受自身 `permissions` 与成员当前权限的交集限制；系统密钥以独立服务账号身份执行，按自身授予的权限访问接口。

插件自动注册 **个人设置 › 集成 › 个人 API 密钥**（`/me/api-keys`）和 **系统设置 › 账号与权限 › API 密钥**（`/settings/api-keys`，含 **系统密钥**、**成员密钥审查** 与 **密钥规则** 三个页签）；业务接口是否接受带范围密钥由路由选项决定。

## 使用场景与示例

### 示例：给报表脚本只读访问

1. 在授权系统中为报表业务声明可授予的动作、记录范围或只读模板，并让报表接口显式接受带范围密钥。
2. 成员进入 **个人设置 › 集成 › 个人 API 密钥**，勾选报表只读权限与有效期，保存创建时返回的 secret。
3. 脚本通过 `x-api-key` 调用报表接口。
4. 验证允许的查询成功，写入、超范围记录和撤销后的请求被拒绝。

带范围密钥的有效权限是“用户当前权限与密钥 `permissions` 的交集”。使用 `auth.required()` 的业务接口需通过 `auth.required({ scopedKeys: true })` 显式允许带范围密钥，再通过授权系统或范围策略检查操作；未显式放行的接口会返回 `403 SCOPED_KEY_FORBIDDEN`。

**开发提示词**（交给当前应用目录中的 Coding Agent）：

```prompt
帮我给报表接口接入 API 密钥只读访问，支持成员通过个人 API 密钥按动作和记录范围签发有有效期的只读密钥，给外部报表脚本调用。
```

**完成标志**：脚本只能读取允许的报表记录，写入与失效密钥请求被拒绝。

## 重要原理与实现

以下是实现本例时的接入位置与预期界面变化；它们是开发说明，具体文件名沿用当前应用结构。

| 接入位置 | 代码或配置变化 | 界面与行为变化 |
| --- | --- | --- |
| 认证配置与插件数组 | 组合 `apiKey()`、`apiKeyClient()` 并应用迁移 | 密钥认证、内置管理页与管理接口可用 |
| 授权资源与模板声明 | 通过授权插件声明业务动作、记录来源或只读模板 | 个人与系统密钥创建页展示对应权限选项 |
| 报表接口 | 路由使用 `auth.required({ scopedKeys: true })` 并应用数据策略 | 脚本只能访问允许的操作与记录范围 |

### 接入与配置

除 Client、Server 插件注册和数据库迁移外，还要在服务端认证配置中加入 `/server` 导出的 `apiKey()`，在客户端认证配置中加入 `/client` 导出的 `apiKeyClient()`。默认模板已组合这些配置，先检查再补充。

只注册服务端插件会创建密钥表，但不会启用 Better Auth 密钥端点；只加 `apiKey()` 而不执行插件迁移则缺少数据表。需要关闭内置页面时传入 `apiKeys({ routes: false })`，或通过 `routeComponentOverrides`、`pnpm nocobase plugin eject api-keys --list` 定制页面。

### 创建与使用

用户必须通过交互登录后的会话管理密钥，密钥本身不能创建、修改或删除其他密钥。个人密钥通过 `/api/apiKeys` 管理（创建与轮换需要角色拥有 `personalApiKeys/create` 权限）：

| 接口 | 用途 |
| --- | --- |
| `GET /api/apiKeys/grantable` | 获取当前用户可授予的权限、模板与有效期配置（旧的 `GET /api/apiKeys/scopeOptions` 与权限组 `scope` 已弃用） |
| `POST /api/apiKeys` | 按 `permissions` 创建密钥，返回一次性的明文 secret |
| `GET /api/apiKeys` | 查看自己的密钥及权限范围，不返回 secret |
| `POST /api/apiKeys/:keyId/rotate` | 轮换 secret，旧值失效 |
| `DELETE /api/apiKeys/:keyId` | 撤销密钥 |

系统密钥与全局治理接口需要 `apiKeys/read`（查看）与 `apiKeys/manage`（变更）权限：

- **系统密钥**：通过 `/api/systemApiKeys` 创建、查询、修改权限、轮换、启停、删除与查看变更记录（`GET /api/systemApiKeys/:identityId/events`）。
- **成员密钥审查与密钥规则**：通过 `/api/apiKeys/members` 审查或撤销成员个人密钥，通过 `GET` / `PUT /api/apiKeys/rules` 读取和保存 **密钥规则**。

例如，应用挂载在 `/main` 时，可使用密钥读取其 API 文档：

```bash
curl -H 'x-api-key: <your-key>' https://app.example.com/main/api/swagger
```

将 `<your-key>` 替换为实际密钥，并按应用部署位置调整地址。读取 API 文档成功不代表已获准调用其中每个接口。

## AI 开发的约束与验证

### 本插件的开发约束

- 管理密钥使用登录会话，不能让 API 密钥再管理其他密钥。
- 业务接口须通过 `auth.required({ scopedKeys: true })` 显式放行，并落实动作授权和记录范围。
- 测试轮换使旧 secret 失效，以及用户失去权限、过期和撤销后的调用。

### 使用边界

**与我相同**（无范围，`permissions: null`）的个人密钥默认被拒绝并返回 `403 SAME_AS_ME_DISABLED`，需在应用配置设置 `apiKeys.allowSameAsMe: true` 或在 **系统设置 › 账号与权限 › API 密钥 › 密钥规则** 中开启。用户失去权限或被停用后，其个人密钥同步受影响。**密钥规则**（`PUT /api/apiKeys/rules`）保存后会覆盖 `apiKeys.maxScopedKeyDays` 等应用配置，对之后新建或轮换的密钥生效。

相关文档：[身份认证](sign-in.md)、[权限管理](../authorization/permissions.md)、[管理插件](../../developing-apps/manage-plugins.md)。

上述检查是接入后的验收要求，不表示本文已完成运行验证。让 Agent 报告实际改动、执行过的检查和未验证项；项目指引、Skills 与通用检查流程见[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)和[测试](../../developing-apps/testing-and-acceptance.md)。

源码依据：[插件公开入口与实现](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-api-keys)。
