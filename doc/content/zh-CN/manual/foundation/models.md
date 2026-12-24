---
title: 模型服务
metaDescription: "在 NocoBase 3 中集中接入 9 类云端与本地大模型服务商及 OpenAI 兼容网关，管理对话、向量与重排序模型，保存时自动创建 Chat Agent，并通过应用主密钥加密托管 API 密钥。"
---

**模型服务**是 NocoBase 3 应用内 [Chat Agent](business-agents.md)、[知识库](knowledge.md)语义检索与后台结构化推理的**模型底座**（与为 Coding Agent 提供算力和编码工具的[运行环境](runtimes.md)并列）。云端主流大模型和内网私有模型（如 Ollama、vLLM）都在同一后台集中接入、按需切换，业务模块无需各自维护密钥或对接 SDK。

- **管理入口**：**系统设置 › AI › 模型服务**（`/main/settings/models`）

![系统设置 › AI › 模型服务列表页，展示 DeepSeek、通义千问、Kimi、内网 Ollama 与 OpenAI 兼容网关等服务及已启用的对话、向量与重排序模型数量](https://static-docs.nocobase.com/v3/manual/foundation/ai-models-zh.webp)

## 支持的服务商与三类模型

系统内置 9 类模型服务商，同一类型可按环境（如测试/生产）或计费账号添加多条服务。**Coding Agent** 使用目标机器上编码工具自身的登录凭据，不消耗这里的模型服务。

| 服务商类型 | 默认端点 | API 密钥 | 支持的模型类型 |
| --- | --- | --- | --- |
| **OpenAI** | `https://api.openai.com/v1` | 必填 | 对话、向量 |
| **Anthropic** | `https://api.anthropic.com/v1` | 必填 | 对话 |
| **Google Gemini** | `https://generativelanguage.googleapis.com/v1beta` | 必填 | 对话、向量 |
| **DeepSeek** | `https://api.deepseek.com` | 必填 | 对话 |
| **Alibaba Qwen** | `https://dashscope.aliyuncs.com/compatible-mode/v1` | 必填 | 对话、向量 |
| **Moonshot Kimi** | `https://api.moonshot.ai/v1` | 必填 | 对话 |
| **Ollama** | `http://127.0.0.1:11434/api` | 可选（云端时填） | 对话、向量 |
| **Cohere** | `https://api.cohere.com/v2` | 必填 | 对话、向量、重排序 |
| **OpenAI-compatible** | 手动填写 `http(s)://` 地址 | 可选 | 对话、向量、重排序 |

三种模型类型各司其职：

- **对话（Chat）**：供 [Chat Agent](business-agents.md) 对话、AI 辅助填表以及后台定时/事件结构化推理使用。
- **向量（Embedding）**：供[知识库](knowledge.md)建立语义索引与相似度检索。
- **重排序（Rerank）**：对知识库初步召回的候选片段重新打分排序，提升长文档命中准确度。

## 接入步骤与运维要点

点击右上角 **添加服务** 选择服务商类型并填入 API 密钥即可开始配置，注意五个关键细节：

- **自动拉取或手动补录模型**：填完密钥后可一键拉取账号下可用模型，也可按 **Model ID** 手动添加预览版模型或内网网关模型；直连官方时 Base URL 可留空，走企业代理再填自定义地址。
- **保存时自动创建 Chat Agent**：服务处于启用状态且新勾选了对话模型时，保存弹窗默认勾选「自动创建 Chat Agent」，保存后立即生成同名 [Chat Agent](business-agents.md)，无需再到 Agent 页面重复添加。
- **双级连通测试**：保存前可用当前草稿配置做整体连通性测试，也可逐行对单个模型测试类型是否匹配（例如把向量模型错选成对话模型时，系统会立即提示纠正）。
- **锁定向量维度**：向量模型支持自定义维度（`1–8192`，留空取默认值）；知识库建立语义索引后，不要随意修改对应模型的向量维度，否则需要重建索引。
- **密钥加密与安全停用**：API 密钥使用应用主密钥（`secrets.keys`）加密存储，只写不回显（详见[应用配置](../operations/configuration.md)）。停用服务或取消勾选某个模型会让依赖它的 Chat Agent 暂时不可用，重新勾选即可恢复；删除服务后，历史对话、历史用量和已配置价格都会完整保留。

> [!NOTE] 权限与真人校验（`humanOnly`）
> **模型服务**与[用量与价格](usage.md)拥有各自独立的查看与管理权限——例如可以只给财务开放用量查看，不开放模型服务配置。新增、修改或删除模型服务及 API 密钥属于 `humanOnly` 操作，必须由管理员在浏览器登录执行，不能通过 API 密钥代改。

## 用自然语言按敏感度路由模型

需要把涉密业务固定到内网本地模型、普通业务走云端模型时，直接向 Coding Agent 描述要求即可：

```prompt
请给合同评审功能增加后台自动风险扫描：新上传的合同自动调用我们配置好的「内网 Ollama」模型提取核心条款、金额和违约风险点，结果写入合同的风险摘要字段，不要把合同内容发给外部云端模型。
```

## 相关文档

- 配置由模型服务驱动的在线对话助手：[业务 Agent](business-agents.md)
- 为 Coding Agent 连接自有执行机器与编码工具：[运行环境](runtimes.md)
- 配置模型单价并查看全团队消耗报表：[用量与价格](usage.md)
- 为知识库开启基于向量与重排序模型的语义检索：[知识库](knowledge.md)
- 了解 `secrets.keys` 密钥配置与轮换：[应用配置](../operations/configuration.md)
- 面向开发者的模型网关调用参考：[开发 › Agents 插件](../../core/using-plugins/agents-and-knowledge/agents.md)
