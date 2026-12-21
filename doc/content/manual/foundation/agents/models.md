---
title: Model services
metaDescription: Configure LLM providers, chat, embedding, and reranking models, vector dimensions, connection checks, and automatic Chat Agent creation under System settings › AI › Model services.
---

Open **System settings › AI › Model services** (`/settings/models`) to manage LLM API connections in one place. Services configured here power both **Chat Agents** in the chat panel and the application's shared model gateway—used by modules like [Knowledge](../knowledge.md) for **embeddings**, **reranking**, and background text generation. Coding Agents run on their own runtimes and do not use model services.

![System settings › AI › Model services list showing OpenAI, Anthropic, DeepSeek, and Local Ollama services with model kinds and status](/assets/manual/foundation/agents/models-list.webp)

Search by name, host, or provider, and filter by provider type or status (`On`, `Off`, `No API key`, `No model on`).

## Supported providers and model kinds

Nine built-in provider types are included (and plugins can register more). You can create multiple services of the same provider type—for instance, to separate billing accounts or environments:

| Provider type | Default base URL | API key | Supported model kinds |
| --- | --- | --- | --- |
| **OpenAI** | `https://api.openai.com/v1` | Required | Chat, Embedding |
| **Anthropic** | `https://api.anthropic.com/v1` | Required | Chat |
| **Google Gemini** | `https://generativelanguage.googleapis.com/v1beta` | Required | Chat, Embedding |
| **DeepSeek** | `https://api.deepseek.com` | Required | Chat |
| **Alibaba Qwen** | `https://dashscope.aliyuncs.com/compatible-mode/v1` | Required | Chat, Embedding |
| **Moonshot Kimi** | `https://api.moonshot.ai/v1` | Required | Chat |
| **Ollama** | `http://127.0.0.1:11434/api` | Optional (cloud key) | Chat, Embedding |
| **Cohere** | `https://api.cohere.com/v2` | Required | Chat, Embedding, Rerank |
| **OpenAI-compatible** | Custom `http(s)://` URL required | Optional | Chat, Embedding, Rerank |

Each model serves one purpose:

- **Chat**: Answers in Chat Agent conversations and powers background text generation.
- **Embedding**: Converts text into vectors for [Knowledge](../knowledge.md) semantic indexing and search.
- **Rerank**: Reorders retrieved candidate documents by relevance.

> [!TIP] OpenCode gateway endpoints
> When a service's Base URL points to `opencode.ai` or one of its subdomains, NocoBase automatically attaches the required `x-opencode-session` header.

## Adding a service and auto-creating Chat Agents

Click **Add service** or select an existing service row to open the editor dialog:

![Edit OpenAI model service dialog showing connection fields, fetched models, vector dimensions, per-model test icons, and automatic Chat Agent creation](/assets/manual/foundation/agents/models-editor.webp)

1. **Choose provider type and name**: Provider type cannot change after creation. Leave **Base URL** blank to use the provider's official endpoint, or enter an internal proxy URL.
2. **Enter API key and fetch models**: Click **Fetch models** to list models available on that account, or enter a **Model ID** manually when a provider does not expose a listing endpoint.
3. **Select models and create Chat Agents**: When the service is enabled, new chat models are checked, and you have agent management permission, **Add agents for newly checked chat models** appears checked by default. Saving creates each Chat Agent and reports added, existing, or failed items with one-click retry.

## Enabling models, vector size, and connection checks

- **Verify model kind**: For multi-kind providers, NocoBase guesses whether each model is `Chat`, `Embedding`, or `Rerank` from its ID; adjust the dropdown on any row if needed.
- **Vector size (Embedding only)**: Optionally set dimensions between `1` and `8192` (leave blank for the model's default). Avoid changing dimensions after a knowledge index has already been built with that model.
- **Test connection and per-model test**:
  - **Test connection** sends a short test request using your unsaved form draft before you save.
  - The **flask icon** on each model row verifies that the model answers as its selected kind and warns if it actually responds as a different kind.

## API key security and disabling or deleting services

- **Write-only encrypted keys**: API keys are encrypted with `secrets.keys` and never returned to the browser. When editing, leave the field blank to keep the saved key. If `secrets.keys` is not configured yet, key saving fails—see [Configuration](../../operations/configuration.md).
- **Permissions**: Viewing this page requires **Model services** View permission; creating, editing, fetching models, testing connections, and deleting require **Manage** permission (human-only, never via API keys).
- **Turning off a service or unchecking a model**: Existing Chat Agents are kept but marked unavailable until you re-enable the service or model.
- **Deleting a service**: Chat Agents on that service stop answering, while conversation history, usage history, and [model prices](usage.md) are retained for reporting.

## Related guides

- Manage Chat Agent access and team defaults: [Agents management](agents.md)
- Set per-million-token pricing and track spend: [Usage & prices](usage.md)
- Use embedding and reranking models for search: [Knowledge](../knowledge.md)
- Configure and rotate `secrets.keys`: [Configuration](../../operations/configuration.md)
