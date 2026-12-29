---
title: "如何在应用中加入 AI 助手，原来的 AI 员工还能使用吗？"
deprecated: true
---

通过 Agents 插件，可以在业务应用里加入 AI 对话、模型连接、Skills 和工具调用。它面向应用的使用者，与在开发目录中修改代码的 Coding Agent 是不同用途。见 [Agents 插件](../../core/using-plugins/agents-and-knowledge/agents.md)。

接入时需要注册插件、加入聊天及管理界面、配置可用模型，并决定允许助手调用哪些业务工具。例如，让助手查询订单，需要接入订单查询工具，并按实际调用身份限制数据范围；接通模型并不会自动开放业务数据。需要检索知识资料时，再接入[知识库插件](../../core/using-plugins/agents-and-knowledge/knowledge.md)。

NocoBase 2 的 AI 员工配置不能作为 V3 插件直接启用。迁移时可以整理原有职责和提示词作为需求，但工具、知识库和权限需要按 V3 的接口重新接入并验证，不能假定原有配置和会话可以直接导入。

应用部署后，业务 AI 仍需要对应模型服务的访问权限和配置；开发 Agent 的账号不会自动成为生产应用的模型配置。
