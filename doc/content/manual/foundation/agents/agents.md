---
title: Agents management
metaDescription: Add and manage Chat Agents and Coding Agents under System settings › AI › Agents, configure the team default agent, chat audience, web search, execution modes, and action permissions.
---

Open **System settings › AI › Agents** (`/settings/agents`) to manage all **Chat Agents** and **Coding Agents** in one table, filter by type (`All` / `Chat Agent` / `Coding Agent`) or status (`Enabled` / `Disabled`), and choose the team default for new conversations.

![System settings › AI › Agents list showing the Team default Agent selector, filters, and enabled Chat Agents and Coding Agents](/assets/manual/foundation/agents/agents-list.webp)

## Adding agents

Configuring a model service or connecting a runtime does not put models into the chat switcher automatically—each selectable model needs an agent entry. Click **Add agent** in the top-right corner, choose the agent type, and check the models you want to add (enabled immediately).

### Adding Chat Agents

Select **Chat Agent** to browse available chat models grouped by [Model services](models.md):

- Already-enabled models appear checked and locked with a link to edit; previously disabled agents can be re-checked to re-enable them with their saved settings intact.
- If a service is missing an API key or turned off, administrators with model service management permissions can paste a key, turn the service on, use **Add by model ID**, or click **Add model service** directly inside the drawer.
- New Chat Agents default to `Service · Model`, model-default reasoning effort, **All members** chat access, web search enabled on supported models, and **Follow current user (business operations only)** for action permissions.

> [!TIP] Faster way to add Chat Agents
> When adding or editing a service in [Model services](models.md), **Add agents for newly checked chat models** is checked by default—saving creates the corresponding Chat Agents automatically.

### Adding Coding Agents

Select **Coding Agent** to pick from models reported live by connected [Runtimes](runtimes.md), grouped by coding tool:

- Administrators with runtime management permissions can expand **Add runtime** right inside the drawer or click **Check again** after signing in a tool on a machine.
- New Coding Agents default to `Tool · Model`, **Edit code** execution mode, and run on any available runtime.

## Setting the team default agent

The **Team default Agent** bar at the top sets which agent starts new conversations for members who have not chosen a personal default:

- Only **enabled** agents open to **All members** are eligible. Leaving it unset falls back to the first available Chat Agent.
- While an agent is the team default, the server blocks deleting it or restricting **Who can chat** to specific roles until you change or clear the team default.

## Configuring basic settings and capabilities

Click an agent row (or **Edit** in its row menu) to open the **Basic settings** tab:

![Basic settings tab of a Chat Agent showing name, good-at summary, model service source with test connection, reasoning effort, chat audience, and capability switches](/assets/manual/foundation/agents/agents-detail.webp)

### Name, good-at description, and reasoning effort

- **Name**: Shown in the chat picker and conversation history. Clearing a Chat Agent's name restores `Service · Model`.
- **Good at**: Helps members choose the right agent. Coding Agents include one-click templates (such as design review, routine implementation, or code review) with undo.
- **Source**: Fixed once created—to use a different model, add another agent. Chat Agents show API key status and a **Test connection** button; Coding Agents show how many shared and personal runtimes are currently online (if only personal runtimes have it, the page notes that it only serves those owners).
- **Reasoning effort**: Keep the model or tool default, or pick a specific level (members can still override it in personal preferences or individual chats).

### Chat audience and capability switches

- **Who can chat**: Choose **All members** or **Specific roles** (at least one role required). Users outside those roles cannot see or call the agent through the API; **having agent management permission does not bypass this check** (only unrestricted `root` roles reach every agent).
- **Web search (Chat Agent only)**: Enable or disable native web search on supported official provider models; unsupported models disable the switch automatically.
- **Sandbox (Chat Agent only)**: Read-only indicator confirming that script execution and file handling run inside an isolated server sandbox.

### Coding tool execution mode

Available on **Coding Agents** to set how far the underlying coding tool may act on a runtime (always still bounded by the machine's local policy):

- **Read and plan**: Inspect and propose changes without editing files.
- **Edit code (default)**: Edit code and perform normal workspace operations.
- **Unrestricted**: Bypass tool-level confirmation prompts for isolated automation environments.

## Controlling action permissions

Switch to the **Action permissions** tab to bound which application actions this agent may invoke:

![Action permissions tab allowing switching between Follow current user (business operations only) and Custom scope](/assets/manual/foundation/agents/agents-actions.webp)

### Follow current user vs custom scope

- **Follow current user (business operations only, default)**: Dynamically matches the waking user's business permissions while excluding **System settings** and `humanOnly` actions. Newly built business modules work automatically.
- **Custom scope**: Pick exact business, portal, or System settings actions. Quick templates let you apply **Read-only business operations** or **Read-only troubleshooting (System settings)** in one click. Adding high-risk or System settings actions displays a red warning indicator in the sticky save bar.

### Security boundaries that never relax

1. **Strict intersection**: An agent can only perform actions permitted by **both** its configured scope and the active user's own permissions—it never escalates privileges.
2. **Row-level rules follow the user**: Action permissions control which actions are allowed; which records are visible or editable is always enforced by [Roles & permissions](../roles-and-permissions.md).

## Disabling, deleting, and troubleshooting availability

- **Disable and re-enable**: Disabling hides an agent from new chats and withdraws queued runs. Switch to the **Disabled** tab at any time to re-enable it from the row menu.
- **Deletion rules**: Only **Chat Agents** can be deleted (past conversations stay readable, and re-adding the same model restores the original ID). **Coding Agents** and application-managed system agents cannot be deleted—disable them instead.
- **When an agent shows unavailable**:
  - For a Chat Agent, check whether its [Model service](models.md) is off, deleted, missing a key, or no longer offers that model.
  - For a Coding Agent showing **No runtime** or **Quota reached**, check online status, tool sign-in, and quota marks under [Runtimes](runtimes.md).

## Related guides

- Manage LLM providers and chat models: [Model services](models.md)
- Connect and monitor Coding Agent machines: [Runtimes](runtimes.md)
- Use configured agents in the chat panel and `/chat`: [My conversations & side panel](chat.md)
- Wire business workflows into online agents: [Online Agents](../../agent/online-agent.md)
