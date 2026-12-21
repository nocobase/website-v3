---
title: Agent 概览
metaDescription: 了解 NocoBase 3 应用内置的 Agent 底座组成：Chat Agent 与 Coding Agent 的区别、最快启用路径、系统设置 › AI 六个管理页、对话工作区、个人偏好以及应用 CLI 与 MCP 对外接入。
---

NocoBase 3 应用默认自带完整的 **Agent** 底座（由 `@nocobase/app-plugin-agents` 提供），让团队无需另搭聊天前端、密钥管理或计量系统，就能在应用内直接与 AI 协作，也能把应用业务接口安全开放给外部 AI 客户端。

## 底座由哪些部分组成

整个 Agent 底座分布在三个界面区域和两个对外入口：

| 组成部分 | 入口 | 解决什么问题 |
| --- | --- | --- |
| **[Agent 管理](agents.md)** | 系统设置 › AI › Agent（`/settings/agents`） | 集中管理 Chat Agent 与 Coding Agent，配置团队默认、可用角色和操作权限 |
| **[模型服务](models.md)** | 系统设置 › AI › 模型服务（`/settings/models`） | 接入大模型服务商，为 Chat Agent 提供对话模型，也为知识库等模块提供向量化和重排序模型 |
| **[运行环境](runtimes.md)** | 系统设置 › AI › 运行环境（`/settings/runtimes`） | 连接运行在服务器、虚拟机或本机的 `nocobase-runner`，为 Coding Agent 提供编码工具与执行算力 |
| **[技能](skills.md)** | 系统设置 › AI › 技能（`/settings/skills`） | 集中维护团队规范与工作流文档（Agent Skills），支持版本管理与全局默认挂载 |
| **[用量与价格](usage.md)** | 系统设置 › AI › 用量（`/settings/usage`） | 按 Agent、成员、日期、模型多维统计 Token 与耗时，配置价格动态估算费用 |
| **[我的对话与侧滑面板](chat.md)** | 顶栏 `✦` 面板、`/chat` 与个人设置 `/me/agent` | 成员日常提问、带入页面上下文、上传附件、分享只读快照以及维护个人默认偏好 |
| **[应用 CLI 与 MCP](cli-and-mcp.md)** | 系统设置 › AI › MCP（`/settings/mcp`）与头像菜单 | 将应用的业务接口以应用 CLI 或标准 MCP 协议开放给 Claude Code、Cursor、Codex 等外部工具 |

## Chat Agent 与 Coding Agent 的区别

底座支持两类在线 Agent，可以只用其中一类，也可以同时开启：

| 维度 | Chat Agent | Coding Agent |
| --- | --- | --- |
| **底层来源** | 连接[模型服务](models.md)的对话模型 | 连接[运行环境](runtimes.md)上报的编码工具（如 Claude Code、Codex） |
| **运行位置** | 直接在应用服务端运行，自带隔离沙箱，无需部署额外机器 | 在已连接的运行环境机器上执行，可读写工作目录并运行命令 |
| **擅长场景** | 业务问答、按权限查数与操作、辅助填表、联网搜索、结构化分析 | 复杂多步任务、排查代码与日志、执行测试脚本、异步派单 |
| **维护方式** | 可随时编辑、停用或删除（删除后历史对话只读保留） | 可编辑或停用，不能删除 |

## 快速启用路径

按你想先用起来的场景走最短路径即可：

- **想先让团队在应用内聊起来**：前往[模型服务](models.md)添加一家模型服务商并勾选对话模型（保存时默认自动创建同名 **Chat Agent**），需要时在[Agent 管理](agents.md)里设好 **团队默认 Agent**，成员点击右上角 `✦` 或按 `⌘J` / `Ctrl+J` 即可开聊。
- **想让在线 Agent 执行代码或复杂多步任务**：先在[运行环境](runtimes.md)生成安装命令并连接一台已登录 Codex 或 Claude Code 的机器，再到[Agent 管理](agents.md)添加对应的 **Coding Agent**。
- **想让团队用本机 AI 工具操作当前应用**：在[应用 CLI 与 MCP](cli-and-mcp.md)中按场景启用 **MCP 访问**（零安装，配 API 密钥即连）或为角色开启 **使用应用 CLI**（适合终端脚本与含文件操作）。

## 界面入口与权限分工

Agent 底座把「日常使用」「后台查看」「高危变更」拆得很清楚，统一在[角色与权限](../roles-and-permissions.md)里配置：

- **日常对话与个人偏好**：所有已登录成员都可以打开对话面板、`/chat` 和 **个人设置 › Agent**（`/me/agent`），但只能看到并选用自己被授权对话的 Agent；即使是 Agent 管理员也不能绕过角色限制，只有无限制的系统管理员可以和全部 Agent 对话。
- **后台 6 个管理页各自独立授权**：**Agent**、**模型服务**、**运行环境**、**技能**、**MCP** 和 **用量** 分别对应独立的页面权限以及「查看 / 管理」动作权限，可以按岗位拆分（例如只给财务开放 **用量** 查看，只给运维开放 **运行环境** 管理）。
- **高危管理仅限真人会话（`humanOnly`）**：修改 Agent 配置、模型服务、运行环境、价格、MCP 开关以及签发应用 CLI 下载令牌都要求真人浏览器登录，不能通过 API 密钥代操作。
- **业务数据权限始终跟随当前人**：无论通过对话面板、应用 CLI 还是 MCP 调用业务能力，后台都执行当前调用者的角色权限与行级数据规则，并自动排除标记为 `humanOnly` 的敏感业务动作。

## 相关文档

- 结合具体业务模块接入页面上下文、辅助填表与后台调用：[在线 Agent](../../agent/online-agent.md)
- 深入了解应用 CLI 的动态命令发现与扩展开发：[应用 CLI](../../agent/app-cli.md)
- 配置页面访问权、业务操作与行级规则：[角色与权限](../roles-and-permissions.md)
- 为外部 MCP 客户端或脚本签发最小权限密钥：[API 密钥](../api-keys.md)
- 面向源码开发者的插件扩展参考：[开发 › Agents 插件](../../../core/using-plugins/agents-and-knowledge/agents.md)
