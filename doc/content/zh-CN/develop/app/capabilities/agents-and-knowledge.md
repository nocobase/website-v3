---
title: Agents 与知识库
metaDescription: 在 NocoBase 3 应用中集成 @nocobase/app-plugin-agents（对话 Agent、Runner、作用域、业务工具、MCP Server）与 @nocobase/app-plugin-knowledge（空间权限解析、版本、提案审阅与搜索）。
---

NocoBase 3 通过两个互补的预装可选插件提供 AI 与团队知识管理能力：

- **`@nocobase/app-plugin-agents`**：提供基于模型 API 的对话 Agent、接入机器 Runner 的编程 Agent、业务 Skills 库、业务工具注册、可选 MCP Server（`/api/mcp`）及用量管理。
- **`@nocobase/app-plugin-knowledge`**：提供按空间隔离的文件夹、带版本控制的 Markdown 文档、文件附件、变更提案与差异审阅、全文搜索及可选语义索引。基础文档与文本搜索不依赖 Agents 或语义模型。

关于管理员在 **系统设置 › AI** 与 **知识库** 中的可视化配置，请参阅[Agents](../../../manual/foundation/business-agents.md)与[知识库](../../../manual/foundation/knowledge.md)。

## 集成 Agents（`@nocobase/app-plugin-agents`）

### 注册与启用插件

在客户端、服务端与 CLI 中注册预装的 Agents 插件，并应用数据库迁移与 Seed：

```bash
pnpm nocobase plugin register agents --dry-run
pnpm nocobase plugin register agents
pnpm nocobase db apply
```

注册完成后插件会自动挂载内置界面：顶栏 `✦` 按钮、右侧对话面板、对话页面、**系统设置 › AI**（Agent、模型服务、运行环境、Skills、MCP、用量）、账号菜单中的 **在 MCP 客户端中使用** 以及 **个人设置 › Agent**。请勿复制 `agent-chat` 代码块或在应用中重造页面，应通过插件选项、`agentsToken`、UI 扩展槽位、`routeComponentOverrides` 或 `pnpm nocobase plugin eject agents --list` 定制（见[插件弹出与源码覆盖](plugin-eject.md)）。

保存模型服务密钥或变量前需配置 `secrets.keys` / `SECRETS_KEYS`，否则密钥写入接口会返回 `503 SECRETS_KEY_MISSING`。

### 对话 Agent 与机器编程 Agent

| 模式 | 执行后端 | 关键集成规则 |
| --- | --- | --- |
| 对话 Agent（`native`） | 模型 API（`agentId: 'online'` 或具体对话 Agent） | 对话面板仅通过对话 Agent 回复；脚本或 API 创建模型服务时需同步调用 `POST /api/agents/chatAgents` 或传 `addChatAgents: true`。通过 `chatRoles` 限制可用角色 |
| 机器编程 Agent（`runner`） | 已连接主机上运行的 Codex、Claude Code 或选定的 ACP 目录工具 | 运行 `pnpm nocobase cli build --universal` 与 `pnpm nocobase cli build --runner --universal` 构建分发包（输出至 `storage/runners/dist`，并在 `server/config/agents.ts` 中对齐 `cli.name` 与 `package.json` 的 `nocobase.cli.bin`） |

![业务页面旁展开 AI 对话并收到模型回复](https://static-docs.nocobase.com/v3/core/agents/chat.png)

![机器上的 Agent 返回实际执行的命令与结果](https://static-docs.nocobase.com/v3/core/agents/runner-chat.png)

### 通过 `agentsToken` 扩展服务端能力

在服务端 ServiceProvider 的 `boot()` 中从 `@nocobase/app-plugin-agents/server/tokens` 解析 `agentsToken`，可向插件注册业务主体（`subjects.register`，其中 `context.assemble` 在事务内仅执行数据库读取，外部查询放在 `prepare(run)`）、命名作用域、SDK 业务工具、CLI 命令与报表。

例如，将 **Skills** 中导入的业务 Skill 绑定到命名作用域 `release-notes`，供业务按钮打开专用对话：

```ts
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';

const agents = this.app.container.resolve(agentsToken);

agents.onlineAgent.configurator.registerOnlineAgentScope(
  'release-notes',
  async () => {
    const skill = (await agents.skills.list()).find(
      (item) => item.slug === 'release-notes',
    );
    if (!skill) {
      throw new Error('Create the release-notes Skill before using this scope.');
    }
    return {
      agentId: 'online',
      tool: ['bash', 'skill'],
      skill: [skill.id],
      systemPromptTemplate:
        'Help write release notes from the supplied facts using the release-notes Skill. Never claim an unperformed check succeeded.',
    };
  },
);
```

通过 `POST /api/agents/conversations` 以该作用域创建会话：

```json
{
  "agentId": "online",
  "title": "Draft release notes",
  "config": { "scope": ["release-notes"] },
  "selectedModel": { "modelService": "deepseek", "model": "deepseek-flash" }
}
```

![Agent 读取 Skill 后生成的发布说明草稿](https://static-docs.nocobase.com/v3/core/agents/skill-chat.png)

作用域只负责选择工具和 Skill，不会绕过业务授权。Agent 调用的任何业务工具或 CLI 命令都会受限于“调用者权限 ∩ 密钥范围 ∩ Agent 允许动作”的交集。

### MCP Server（`/api/mcp`）与附件大小限制

- **MCP Server**：默认关闭，在 `agents.mcp` 下开启。开启后 `/api/mcp` 通过 `list_modules`、`list_actions` 与 `invoke_action` 将应用 CLI 命令暴露给外部 AI 客户端，并透传调用者的 API 密钥。为接入成员及作用域密钥授予 `agents.mcpClient/use`，对需排除的敏感接口使用 `cliRoute(false)` 或 `humanOnly`（见[API 密钥](api-keys.md)）。
- **聊天附件**：单文件大小受目标 Drive 磁盘的 `drive.disks.<name>.maxFileSizeMb`（默认 `20` MiB）限制，前端可通过 `useFileUploadLimit` 读取。本地 DOCX 文本提取会忽略内嵌图片且不包含 OCR。

## 集成知识库（`@nocobase/app-plugin-knowledge`）

### 注册并绑定 `KnowledgeAccessResolver`

注册客户端与服务端运行时（`pnpm nocobase plugin register knowledge`，或与 Agents 一起执行 `pnpm nocobase plugin register agents knowledge`）并应用迁移。

应用必须在服务端向 `knowledgeAccessToken`（`@nocobase/app-plugin-knowledge/server/tokens`）绑定 `KnowledgeAccessResolver`，定义可见空间（`scope` 与 `scopeId`）及权限级别；未绑定解析器时不会暴露任何空间：

| 权限级别 | 能力范围 |
| --- | --- |
| `read` | 阅读有权限的文件夹、Markdown 文档与附件 |
| `propose` | 提交变更提案供审阅 |
| `edit` | 直接编辑文档，并批准或驳回符合条件的提案 |
| `manage` | 管理空间与节点级权限 |

节点默认继承父级权限，也可单独覆盖。拥有知识库页面访问权并不等于可以查看全部空间，空间列表、文档读取、提案和搜索都受解析器约束。

### 嵌入视图、版本控制与变更提案

- **独立页面与业务嵌入**：`knowledge()` 默认注册可弹出页面 `/knowledge`（`knowledge`），支持 `path` 与 `space` 选项。若需嵌入业务工作台，传入 `knowledge({ routes: false })` 并从 `@nocobase/app-plugin-knowledge/client/pages` 组合 `KnowledgePage` 或 `KnowledgeView`。
- **乐观版本与提案流程**：文档更新需携带期望版本号，避免并发覆盖；设置 `knowledge.proposals: false` 可关闭提案流同时保留历史提案记录。代理用户执行的自动化角色不能直接编辑或裁决提案。
- **文件上传**：上传文档依赖[文件存储与模板打印](files-and-print.md)与 Drive；支持的文档会提取可检索文本并展示解析状态，扫描图片不含内置 OCR。

### 全文搜索与可选语义索引

基础文本搜索直接匹配当前 Markdown 与已提取的文档文本，无需接入大模型。如需语义索引：

1. 在 `server/config/` 中组合 `@nocobase/app-plugin-knowledge/config` 导出的 `defineKnowledgeConfig()`。
2. 配置索引实例、Embedding 模型（可由 Agents 提供 Embedding 网关，但不共享向量集合）与宿主 Jobs。
3. 为索引管理员单独授予 `settings:kb.indexing` 权限，而非仅凭空间 `manage`。

语义索引不可用或重建期间，基础文本搜索仍保持可用。

## 使用场景与 Coding Agent 提示词

### 示例：带团队空间隔离的知识库与业务作用域 Agent

```text
请注册 @nocobase/app-plugin-agents 和 @nocobase/app-plugin-knowledge 并应用迁移，
不要复制 agent-chat 或重复创建内置 AI 设置页面。
1. 在 knowledgeAccessToken 上绑定 KnowledgeAccessResolver，按当前登录用户的团队
   隔离空间，并划分 read、propose、edit、manage 权限。
2. 默认保留文本搜索，不假设已配置语义模型或 OCR。
3. 在 agentsToken 上注册命名 Online Agent 作用域，绑定经审批的业务 Skill 与受权
   只读工具，严格遵守用户与 Agent 的权限交集。
请验证匿名请求 AI/知识库接口返回 401、跨团队空间与搜索隔离、提案审阅的期望版本
冲突检测，以及切换账号后的对话隔离。
```

**完成标志**：成员可在团队空间内发起提案与审阅，并在受限业务作用域内使用 Agent；跨团队与无权访问者在页面和 API 上均被严格隔离。

## 开发约束与验证

- **在工具、MCP 与空间层强制鉴权**：提示词与 Skill 永远不能替代代码级权限与数据策略校验。
- **Runner 工作目录必须由服务端授权**：Runner 不是文件系统沙箱，切勿信任用户在对话中输入的任意宿主机路径。
- **核验真实运行状态**：检查是否已创建对话 Agent（避免 `NO_CHAT_AGENT`）、是否配置 `SECRETS_KEYS`、期望版本冲突处理、文件解析失败提示以及跨账号会话隔离。

相关文档：[权限与数据访问规则](authorization-and-data-rules.md)、[API 密钥](api-keys.md)、[文件存储与模板打印](files-and-print.md)、[管理插件](plugin-management.md)、[持续开发应用](../../../getting-started/develop-your-first-app.md#调整功能并继续迭代)、[测试与验收检查](../engineering/testing-and-checks.md)。
