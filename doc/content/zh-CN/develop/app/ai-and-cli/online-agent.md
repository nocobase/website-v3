---
title: 集成在线 Agent
metaDescription: 将业务能力接入 @nocobase/app-plugin-agents 在线 Agent：通过 addChatAgents 与 chatRoles 开通与限定 Chat Agent，借助 agentsToken 注册业务 Scope 与 SDK 工具，安全传递页面与表单草稿上下文，落实 runToken 与 x-agent-read-opt-out 读写权限边界，并分发 ai/skills/ 业务技能。
---

`@nocobase/app-plugin-agents` 在应用内部提供在线 Agent（顶栏 `✦` 对话面板与 `/chat/:conversationId`），同时支持进程内运行的 **Chat Agent** 与连接运行环境的 **Coding Agent**。插件负责对话持久化、模型路由、执行控制与流式传输；应用负责注册业务工具、页面上下文解析器、业务 Skills 与权限边界。

面向业务成员的协同场景与实测示例见[在线 Agent](../../../manual/foundation/business-agents.md)。后台配置（**系统设置 › AI**）与插件启用见[Agent](../../../manual/foundation/business-agents.md) 和[Agent 与知识库](../capabilities/agents-and-knowledge.md)。

## 开通 Chat Agent 与限定对话角色

对话面板仅通过已启用的 **Chat Agent** 响应在线对话（每个模型服务的每个对话模型对应一个 Chat Agent）。如果仅配置了模型服务而未创建 Chat Agent，新建对话时会返回 `400 NO_CHAT_AGENT`。

当应用通过脚本、种子数据或 API 开通模型服务时：

- 调用 `POST /api/agents/services` 或 `PATCH /api/agents/services/:serviceName` 时传入 `addChatAgents: true`，保存后自动为新增的对话模型创建默认 Chat Agent。
- 或显式调用 `POST /api/agents/chatAgents`（需要 `agents.agents/manage`）：

```json
{
  "modelService": "billing-models",
  "agents": [
    {
      "model": "gpt-4.1",
      "description": "Order and billing assistant",
      "chatRoles": ["support-agent", "support-lead"],
      "enabled": true
    }
  ]
}
```

通过 `chatRoles` 限定允许与该 Agent 对话的角色（可选角色列表来自 `GET /api/agents/chatRoles`）：

- `chatRoles` 留空时，所有已登录成员均可对话。
- 设置 `chatRoles` 后，创建对话、发送消息、排队、切换和设置默认都会校验角色，不在列表内的成员（即使拥有 Agent 管理权限）均返回 `403`，仅不受限的 root 身份例外。
- 前端可从 `GET /api/agents/chatAgents` 读取在线 Chat Agent 的 ID，并在 `POST /api/agents/conversations` 传入 `{ "agentId": "chat-<hash>" }` 发起指定对话；服务端代码可通过 `onlineAgent.realtime(actor, { agentId })` 启动会话。

## 通过 `agentsToken` 注册业务 Scope 与 SDK 工具

在服务端 `ServiceProvider.boot()` 中从 `@nocobase/app-plugin-agents/server/tokens` 解析全局共享的 `agentsToken`，并通过 `onlineAgent.configurator` 注册工具与业务 Scope。不要为单个路由或用户重新实例化 `OnlineAgentService`：共享实例负责协调所有入口的运行占用、停止取消与收尾持久化。

```ts
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import type {
  OnlineAgentService,
  OnlineAgentToolContext,
} from '@nocobase/app-plugin-agents/server/online-agent';
import type { ServiceResolver, ServiceToken } from '@nocobase/service-provider';
import { z } from 'zod';

type InvoiceService = {
  read(
    id: string,
    actor: OnlineAgentToolContext,
  ): Promise<{ id: string; total: number }>;
};

export function configureInvoiceAgent(
  resolver: ServiceResolver,
  invoiceToken: ServiceToken<InvoiceService>,
): OnlineAgentService {
  const online = resolver.resolve(agentsToken).onlineAgent;

  online.configurator.registerTool('read_invoice', {
    version: '1',
    definition: (services) => ({
      inputSchema: z.object({ id: z.string() }),
      execute: ({ id }, { context }) =>
        services.resolve(invoiceToken).read(id, context),
    }),
  });

  online.configurator.registerOnlineAgentScope('invoices', {
    agentId: 'online',
    tool: ['read_invoice'],
    maxSteps: 15,
    systemPromptTemplate: {
      variableSchema: z.object({ invoiceId: z.string() }),
      template: (ctx) =>
        `${ctx.systemPrompt}\nInvoice context: ${JSON.stringify(ctx.variable)}`,
    },
  });

  return online;
}
```

编写服务端工具与 Scope 时遵循四条核心约定：

- **始终把 `OnlineAgentToolContext` 透传给真实业务服务**：工具工厂只在启动时解析依赖，绝不能捕获某位用户，也不能信任模型传入的 `userId` 或 `sessionId`。每次执行都会传入全新的 `context`（包含当前登录用户、鉴权主体、入口凭据、`signal` 和运行时 `sessionId`），透传后才能执行完整的对象、行级和字段级校验。
- **Scope 仅选择能力配置，不授予业务权限**：配置按“全局层（`registerOnlineAgentGlobalScope`）→ 命名 Scope → 显式选项”顺序合并。原生业务工具应放在显式声明 `agentId: 'online'` 的业务 Scope 中，避免写入与 Runner 共用的全局层。
- **返回无损 JSON 与公开投影**：`execute` 内部需主动将 `Date` 或业务对象转为纯 JSON 值（非 JSON 返回会被拒绝）。面向对话历史展示的工具以及开启 `needsApproval` 的工具必须提供 `public.input` 与 `public.output` 投影，防止内部原始数据泄露到公开历史。
- **区分实时对话与后台结构化推理**：
  - 实时对话使用 `online.realtime(actor, { scope: ['invoices'], context: { variable: { invoiceId } } })`，提供 `send`、`receive`、`history`、`approve`、`resend` 和 `abort`。
  - 后台静默推理使用 `online.background(actor)`：`job.run(messages, draft07Schema)` 接收标准 Draft-07 JSON Schema（而非 Zod），服务端按 Schema 严格校验结果且不做隐式类型转换，通过 `job.get()` 或 `job.try({ wait })` 读取结果。

## 安全传递页面、记录与表单草稿上下文

### 服务端鉴权解析的业务记录上下文

在业务页面中使用 `@nocobase/app-plugin-agents/client` 导出的 `useAgentContext` 和 `AskAgentButton` 将当前记录接入对话面板，或使用 `@nocobase/app-plugin-agents/client/chat` 的 `useChatPanel().openScopedChat` 打开绑定特定 Scope 的对话：

```tsx
import {
  AskAgentButton,
  useAgentContext,
} from '@nocobase/app-plugin-agents/client';

export function OrderHeader({ order }: { order: { id: string; number: string } }) {
  useAgentContext({
    items: [{ kind: 'order', id: order.id, label: order.number }],
  });

  return (
    <AskAgentButton
      prompt="Review this order and list next actions."
      context={{ kind: 'order', id: order.id }}
    />
  );
}
```

在服务端通过 `agentsToken` 注册对应解析器：

- `conversations.contextKinds.register('order', ...)`：按**当前登录用户的真实权限**实时解析浏览器提交的 `{ kind, id }`，页面上下文不会放大任何数据权限。
- `conversations.links.registerKind({ key: 'order', title, autoLinkFromContext: true, resolve })`：将已授权的关联记录渲染到对话详情区（前端可配合 `agents.associations.registerKind` 自定义图标与点击打开方式）。

### 开放 UI 上下文、自定义工具卡片与浏览器表单草稿

当需要让 AI 辅助填写表单草稿、再由用户人工核对提交时，配合 `@nocobase/app-plugin-agents/client/chat` 与 `@nocobase/app-plugin-agents/client` 提供的三组能力：

- **显式采集 UI 快照（`useChatUIContextSource` + `useChatSources().selectUI`）**：以 `PageContext.ui`（`{ version: 1, items }`）发送受 `PAGE_UI_CONTEXT_LIMITS` 约束的纯 JSON 数据，在模型上下文中明确标记为不可信输入，绝不授予服务端记录权限，也不得放入密钥。
- **自定义工具卡片（`agents.toolRenderers.add` 或 `AIToolRendererProvider`）**：按精确的 SDK 工具名渲染结构化建议卡片或确认卡片；不需要独立卡片时，只注册 `label` 与 `summary` 即可折叠为步骤条。
- **仅回填浏览器草稿（`AIFormRegistryProvider` + `useAIForm`）**：`useAIForm` 返回一个绑定表单的 ref 回调，声明允许填充的扁平字段、同步 `getRevision` 与 `getValues`/`setValues`。点击应用时仅校验并回填浏览器本地草稿，绝不自动提交保存或写入数据库；若表单已变更（版本号变化）或包含未声明字段则直接拒绝。

定制对话面板 UI 应按层级推进：优先使用 `agents({ headerAction, panel, chatPath, icon })` 选项，其次使用 `agents.slots`（`composerActions`、`messageActions`、`emptyState`）与 `agents.toolRenderers.add`，再其次通过 `agents.components.replace` 或 `pnpm nocobase plugin eject agents --list` 覆盖单个部件或页面（见[覆盖插件源码](../capabilities/plugin-eject.md)），不要把 `agent-chat` 复制进应用重复维护。

## 落实读写鉴权边界

原生在线 Agent 会话默认启用内存虚拟 Shell（`bash`，基于 `just-bash`，仅 `/tmp` 可写、`/skills` 只读，无宿主机文件系统或任意网络访问）和技能读取器（`skill`）。在线 Agent 通过应用 CLI 调用业务接口时，请求在 `x-nocobase-run-token` 请求头中携带运行凭据（原生沙箱为 `fgo_` 前缀，Runner 为 `fgr_` 前缀），对应 OpenAPI 的 `runToken` 安全方案。

### 用 `runToken` 与 `scopedKeys` 开放业务只读接口

对于允许内置 Agent 查询的业务列表与详情 `GET` 接口，同时配置 `auth.required({ scopedKeys: true })`、原有权限与行级规则校验、在 `describeRoute().security` 中加入 `{ runToken: [] }`，并声明 `cliRoute()`：

```ts
import {
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

router.get(
  '/',
  auth.required({ scopedKeys: true }),
  authorization.middleware(),
  requireOrderRead,
  describeRoute({
    tags: ['Orders'],
    summary: 'List orders',
    operationId: 'listOrders',
    security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
    ...cliRoute({ command: 'orders list', action: 'orders/read' }),
    responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
  }),
  listOrdersHandler,
);
```

由于接口级 `security` 会覆盖文档默认安全要求，若该接口同时也供浏览器用户和 API Key 访问，请务必保留 `{ cookieAuth: [] }` 和 `{ apiKeyAuth: [] }`。

### 用 `'x-agent-read-opt-out'` 显式关闭敏感 `GET` 接口

对于需要向内置 Agent 关闭的应用自有 `GET` 接口（包含标记了 `hide: true` 的应用 `GET` 接口），不要在 `security` 中加入 `runToken`，并在 `describeRoute()` 中写明非空的 `'x-agent-read-opt-out'` 原因：

```ts
describeRoute({
  tags: ['Payroll'],
  summary: 'Get employee salary breakdown',
  operationId: 'getEmployeeSalary',
  'x-agent-read-opt-out':
    'Restricted to interactive HR sessions; never exposed to Agent runs.',
  responses: { 200: dataResponse(SalarySchema), ...apiErrorResponses },
});
```

`'x-agent-read-opt-out'` 是面向 `pnpm nocobase openapi check`（`findApiRoutesMissingAgentAccess(app)`）的逐接口声明标记，用于明确记录审计决策，本身不影响运行时凭据准入。

### 写接口默认关闭并用 `humanOnly` 守护高危动作

- **写操作默认拒绝 Agent 凭据**：新增、修改、删除和状态流转等写接口默认不声明 `{ runToken: [] }`。Agent 凭据访问此类路由会在凭据准入阶段直接返回 `403 CREDENTIAL_NOT_ACCEPTED`，不会触碰业务数据。
- **高危动作声明 `humanOnly`**：涉及角色授权、凭据修改或关键单据最终关单等敏感动作，在权限定义中标记为 `humanOnly`，确保任何 API Key、Chat Agent 和 Coding Agent 都无法持有或执行。
- **可选知识库只读接入**：启用 `@nocobase/app-plugin-knowledge` 后，原生沙箱仅按当前用户的空间权限开放 `kb search` 与 `kb read <docId>` 两个只读命令，知识库写操作、变更提案与 Runner 凭据保持关闭。

相关鉴权规范见[认证、权限与数据范围](../server/auth-permissions-and-data-scopes.md)和[为应用提供 CLI 客户端](app-cli.md)。

## 分发业务 Skills

NocoBase 3 采用开放的 Agent Skills 目录结构（包含声明了 `name` 与 `description` frontmatter 的 `SKILL.md`，以及可选的 `scripts/`、`references/` 和 `assets/`），并提供两层互补分发方式：

### 随代码库打包的 `ai/skills/`

新建应用默认生成 `ai/skills/<bin>-cli/SKILL.md`，并在 `package.json` 中注册：

```json
{
  "nocobase": {
    "cli": {
      "bin": "my-app",
      "skills": [
        "ai/skills/my-app-cli",
        "ai/skills/order-triage"
      ]
    }
  }
}
```

列入 `nocobase.cli.skills` 的目录会随应用 CLI 压缩包一起打包（用户通过 `<bin> skills install` 安装），并在每次 Runner 运行时自动下发。适合沉淀随 Git 版本管理的业务术语、命令组合与安全操作规范。

### 运行时技能库（`agSkills`）

需要由管理员在运行期随时调整、无需发版的团队规范，可维护在 **系统设置 › AI › 技能（Skills）**（`agSkills`，文件存储于 `agents.skills.disk` 指定的 Drive 磁盘）。技能可挂载到 `global/default`、已注册的业务作用域或 `workdir`（按该顺序覆盖合并），也可以在服务端绑定到原生在线 Agent Scope：

```ts
const agents = this.app.container.resolve(agentsToken);

agents.onlineAgent.configurator.registerOnlineAgentScope('order-review', async () => {
  const skill = (await agents.skills.list()).find(
    (item) => item.slug === 'order-review-policy',
  );
  if (!skill) {
    throw new Error('Create the order-review-policy Skill before using this scope.');
  }
  return {
    agentId: 'online',
    tool: ['bash', 'skill'],
    skill: [skill.id],
  };
});
```

在原生会话中，`skill` 工具可读取所选技能正文，虚拟 Shell 会将其辅助文件只读挂载到 `/skills/<slug>/`。原生沙箱内不执行宿主机进程，`scripts/` 中的脚本不会获得宿主机执行权限。

## 验证集成结果

1. **运行静态 OpenAPI 与 Agent 只读准入检查**：

   ```bash
   pnpm nocobase openapi check
   ```

   确认每条应用自有 `GET` 路由均已声明 `{ runToken: [] }`（配合 `auth.required({ scopedKeys: true })`）或填妥 `'x-agent-read-opt-out'`。

2. **核对 Chat Agent 可用性与 `chatRoles`**：确认 `GET /api/agents/chatAgents` 返回已开通的 Chat Agent（无 `NO_CHAT_AGENT` 报错），授权角色可以发起对话，未授权角色返回 `403`。
3. **换角色实测数据与写操作边界**：用不同行级数据范围的账号验证 `useAgentContext` 和在线 Agent 查数结果与页面一致；验证未开放 `runToken` 的写路由返回 `403 CREDENTIAL_NOT_ACCEPTED` 且数据无变化；验证 `humanOnly` 动作拒绝所有 Agent 与 API Key。
4. **核对表单草稿回填安全**：若接入了 `AIFormRegistryProvider` 和自定义建议卡片，确认点击应用后仅更新浏览器本地表单草稿，不触发提交或入库。
