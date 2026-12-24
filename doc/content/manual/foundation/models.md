---
title: Model services
metaDescription: "Connect 9 built-in cloud and local LLM providers plus OpenAI-compatible gateways in NocoBase 3, manage chat, embedding, and rerank models, auto-create Chat Agents on save, and encrypt API keys with the app master key."
---

**Model services** is the **model foundation** inside NocoBase 3 that powers [Chat Agents](business-agents.md), [Knowledge base](knowledge.md) semantic retrieval, and background business inference—sitting alongside [Runtimes](runtimes.md), which powers Coding Agents. Manage cloud LLMs and self-hosted local models (such as Ollama or vLLM) in one console so business modules never juggle separate keys or SDKs.

- **Admin management**: **System settings › AI › Model services** (`/main/settings/models`)

![System settings › AI › Model services list showing OpenAI, Anthropic, Google Gemini, DeepSeek, on-prem Ollama, and OpenAI-compatible vLLM entries with active model counts and status](https://static-docs.nocobase.com/v3/manual/foundation/ai-models.webp)

## Supported providers and model types

Nine provider types are built in, and you can add multiple entries per provider (for separate environments or billing accounts). **Coding Agents** use the credentials signed in to the coding tools on their [runtimes](runtimes.md) and do not consume model services configured here.

| Provider type | Default endpoint | API key | Supported model types |
| --- | --- | --- | --- |
| **OpenAI** | `https://api.openai.com/v1` | Required | Chat, Embedding |
| **Anthropic** | `https://api.anthropic.com/v1` | Required | Chat |
| **Google Gemini** | `https://generativelanguage.googleapis.com/v1beta` | Required | Chat, Embedding |
| **DeepSeek** | `https://api.deepseek.com` | Required | Chat |
| **Alibaba Qwen** | `https://dashscope.aliyuncs.com/compatible-mode/v1` | Required | Chat, Embedding |
| **Moonshot Kimi** | `https://api.moonshot.ai/v1` | Required | Chat |
| **Ollama** | `http://127.0.0.1:11434/api` | Optional (cloud) | Chat, Embedding |
| **Cohere** | `https://api.cohere.com/v2` | Required | Chat, Embedding, Rerank |
| **OpenAI-compatible** | Manual `http(s)://` URL | Optional | Chat, Embedding, Rerank |

Each model type serves a specific purpose:

- **Chat**: Powers [Chat Agents](business-agents.md), AI form drafting, and background scheduled or event-driven reasoning.
- **Embedding**: Builds semantic vectors for [Knowledge base](knowledge.md) indexing and similarity search.
- **Rerank**: Re-scores initial candidate passages from the knowledge base to sharpen retrieval relevance.

## Setup and operational essentials

Click **Add service**, select a provider, and supply credentials. Five details keep setup smooth:

- **Fetch models or add by Model ID**: Pull available models once your API key is entered, or add a custom **Model ID** for preview or private gateway models. Leave Base URL blank for official endpoints, or enter your proxy address.
- **Auto-create Chat Agents on save**: When an enabled service has newly checked chat models, saving leaves "Add Chat Agents" checked by default and creates matching [Chat Agents](business-agents.md) automatically—no duplicate setup on the Agents page.
- **Service-level and per-model testing**: Run a connection test on your unsaved draft settings before saving, or test any individual model row to catch misclassified model types right away.
- **Keep embedding dimensions stable**: Embedding models accept an optional dimension (`1–8192`). Once the knowledge base has built a semantic index, avoid changing that model's dimension without planning a rebuild.
- **Encrypted keys and safe disabling**: API keys are encrypted with the app master key (`secrets.keys`, see [Application configuration](../operations/configuration.md)) and never echoed back to the browser. Disabling a service or unchecking a model pauses dependent Chat Agents until re-enabled; deleting a service preserves historical conversations, usage logs, and pricing rules for reconciliation.

> [!NOTE] Role separation and human-only edits (`humanOnly`)
> **Model services** and [Usage and pricing](usage.md) have separate view and manage permissions—finance teams can review usage without accessing provider keys. Adding, editing, or deleting services and API keys is `humanOnly` and requires an interactive browser session (cannot be done via API keys).

## Routing models by sensitivity with your Coding Agent

```prompt
Add automated risk scanning to our contract review module: whenever a new contract is uploaded, silently run our configured "On-prem Ollama" model to extract key clauses, total value, and default risks into the contract's risk summary field. Never send contract contents to external cloud models.
```

## Related documentation

- Configure Chat Agents powered by these models: [Business agents](business-agents.md)
- Connect hosts and coding tools for Coding Agents: [Runtimes](runtimes.md)
- Maintain model rates and inspect team consumption: [Usage and pricing](usage.md)
- Enable semantic search with embedding and rerank models: [Knowledge base](knowledge.md)
- Manage `secrets.keys` encryption and rotation: [Application configuration](../operations/configuration.md)
- Developer reference for the unified model gateway: [Develop › Agents plugin](../../core/using-plugins/agents-and-knowledge/agents.md)
