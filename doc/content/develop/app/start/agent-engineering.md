---
title: Collaborating with Agents
metaDescription: "Learn how to build NocoBase 3 apps alongside a local Coding Agent: how responsibilities divide between humans and Agents, how project rules and synced Skills keep generated code accurate, and the complete workflow from requirements and design review to automated checks and acceptance."
---

When building a NocoBase 3 application, you can hand-write every file or launch a local Coding Agent (such as Codex, Claude Code, Antigravity, or OpenCode) right inside the project directory to build alongside you. Rather than generating black-box pages disconnected from your codebase, the Agent maintains the exact same source tree following your application's directory, permission, and testing conventions.

## What an Agent can do for you

### Humans set direction, Agents write code

In day-to-day development, humans and Agents each focus on what they do best:

| Developer owns | Coding Agent owns |
| --- | --- |
| Clarifying data models, state transitions, and edge-case rules | Writing migrations, seeds, server APIs, and frontend pages to project layout |
| Deciding who can open which page, view which rows, and which actions stay human-only | Registering permission catalogs, adding route guards, and wiring button visibility |
| Approving designs, reviewing critical diffs, and verifying flows in the live UI | Inspecting live project state, filling in locales and tests, and running checks until failures are resolved |

You keep your attention on business modeling, architecture trade-offs, and acceptance review, while delegating time-consuming, error-prone work—migration scripts, request validation schemas, client and server locales, list and form scaffolding, and unit tests—to the Agent.

### Four common collaboration scenarios

- **Deliver a complete business module from requirements**: Once you specify entities, business rules, and role permissions, the Agent scaffolds the migration, APIs, permissions, UI pages, locales, and tests to spec—and exposes the module to Application CLI and MCP when needed.
- **Wire up built-in foundation capabilities quickly**: Need file attachments, in-app or email notifications after approval, or daily scheduled summaries? You don't need to study low-level API docs first—the Agent reads the matching plugin's development Skill and integrates file storage, notifications, or scheduled jobs using standard patterns.
- **Customize a plugin page or route locally**: Need extra fields or tweaked logic on one page of a built-in plugin (such as Users)? The Agent lists ejectable units, exports only the required files with `pnpm nocobase plugin eject`, and leaves the rest of the plugin untouched.
- **Debug issues and add regression tests**: Hand an error message or bug report to the Agent so it inspects logs and source code, identifies the root cause, fixes it, and adds regression tests.

## Why the Agent understands your project

When developers use AI in ordinary codebases, it often "doesn't know the architecture and hallucinates APIs." Every NocoBase 3 app comes pre-equipped with three layers of context for Agents:

### Project rule files

`AGENTS.md` at the application root is read automatically whenever an Agent starts a new session, while `.agents/rules/` holds focused conventions maintained by your team (such as naming rules or domain policies). Once recorded there, different team members and different Coding Agent tools produce code that follows the same standards.

### Official Skills synced from packages

Every time dependencies are installed (or when you run `pnpm nocobase skills sync`), NocoBase automatically syncs the official development Skills shipped with the current framework version and every installed plugin (including preinstalled, unregistered plugins) into `.agents/skills/`.

Whether you are writing migrations, row-level data policies, idempotent form submissions, or integrating a foundation plugin, the Agent reads documentation in `.agents/skills/` that matches your exact installed versions instead of guessing package names or signatures from stale training memory.

> [!NOTE]
> `.agents/skills/` is generated automatically from your dependencies, listed in `.gitignore`, and should neither be committed to Git nor edited by hand. After upgrading NocoBase packages or installing new plugins, run `pnpm nocobase skills sync` to refresh it.

### A CLI for inspecting live state and self-testing

The built-in NocoBase 3 CLI makes it easy for both humans and Agents to inspect actual project state before changing code (all commands below read source and configuration directly, **without starting `pnpm dev` first**):

- List all commands registered by the app and plugins: `pnpm nocobase commands --json`
- Check the effective value and override source of any setting: `pnpm nocobase config get <path> --explain`
- Export the app's full OpenAPI specification: `pnpm nocobase openapi export --output openapi.json`
- Inspect plugin registration status or ejectable pages and routes: `pnpm nocobase plugin inspect <short-name> --json`, `pnpm nocobase plugin eject <short-name> --list`

After making edits, the Agent can run `pnpm check`, authorization checks, and unit tests directly—fixing type errors, missing API specs, or failing tests on its own before handing the work back to you for review.

## One complete collaboration cycle

Using the example of adding **Customer Follow-up Logs** to the Customers module, a smooth collaboration round has four steps:

### 1. State concrete business requirements

Start a new Coding Agent session in the application root and describe business rules and role permissions in plain language. You do not need to paste directory conventions or framework APIs into your prompt—the Agent reads them from `AGENTS.md` and `.agents/skills/`:

```prompt
Add a "Follow-up Logs" feature under Customers. Each log links to a customer and records follow-up time, channel (phone, visit, email), and notes.
Sales reps can view and add follow-up logs only for customers they own; sales managers can view all follow-up logs.
Propose an implementation plan first and wait for my approval before editing code.
```

### 2. Align on the plan first

After reading the existing Customers code and relevant Skills, the Agent proposes a concrete plan: which tables to add, which API endpoints to expose, whether the UI lives in a customer detail drawer or a standalone page, how permission resources connect, and whether notifications are involved.

Use this step to decide trade-offs and add edge cases (for example, "follow-up logs cannot be deleted after submission, only appended with remarks"). Aligning before writing code saves far more time than rewriting afterward.

### 3. Let the Agent implement and run checks

Once you approve the plan, the Agent implements the change across the app structure and verifies it automatically:

1. Writes the database migration and optional sample data, then runs `pnpm nocobase db apply`;
2. Registers permission resources, implements server routes, and adds client and server locales;
3. Wires the follow-up list and creation form into the frontend;
4. Adds migration, API permission, and page tests, then runs the full suite of checks until clean:

```bash
pnpm nocobase authorization check
pnpm nocobase locales check
pnpm check
```

### 4. Review diffs and verify in the browser

Once the Agent reports completion with passing automated checks, spend a few minutes doing final verification:

- **Scan key diffs**: Check `git diff` to confirm committed historical migrations were not edited, every new route enforces authentication and authorization explicitly, and no generated directories were touched.
- **Click through as different roles**: Sign in as both an administrator and a regular sales rep in the browser to confirm sales reps truly see and log follow-ups only for their own customers, and that errors and empty states feel natural and accurate.

If anything misses the mark, tell the Agent which account you used, what action you took, what you saw, and what you expected, and iterate in the same session.

## Making collaboration smoother over time

### Work in small vertical slices

Rather than handing the Agent a massive "build a full CRM" prompt on day one, iterate in small vertical slices—round 1 for customer master data and permissions, round 2 for follow-up logs, round 3 for reminders and exports. Each slice keeps diffs small, test feedback fast, and reviews effortless.

### Capture team habits in rules

Whenever you find yourself repeating a project convention in prompts (such as "customer codes must follow `C-YYYYMM-0001`" or "currency amounts always keep two decimal places"), ask the Agent to record it as a dedicated rule file under `.agents/rules/` and add an index link in `AGENTS.md`.

> [!TIP]
> Built-in template tests enforce that `AGENTS.md` stays under 32 KB and links to every rule file in `.agents/rules/`. Keeping detailed conventions in `.agents/rules/` and reserving `AGENTS.md` for short guardrails and links keeps startup context lean while ensuring the Agent never misses your team standards.

### Preview high-risk operations before executing

For database changes, configuration updates, or plugin registration changes, ask the Agent to preview the plan with `--dry-run` first. For destructive operations like `db reset` or `db rollback` that drop tables or rewind data, always inspect the plan and confirm you are targeting a disposable local database before approving—never allow an Agent to pass `--force` silently. Before handing off a remote or LAN-accessible debug build, check `app.publicOrigin` and verify sign-in once in a real browser.

## Next steps

- Trace a complete code walkthrough yourself: [Build your first feature](build-a-feature.md)
- See end-to-end live UI acceptance examples in the User Guide: [Build apps with a local Agent](../../../manual/start/first-feature.md), [Common prompts](../../../manual/agent/prompts.md)
- Expose your finished business capabilities to external tools and Online Agents: [Application CLI client](../ai-and-cli/app-cli.md), [MCP integration](../ai-and-cli/mcp.md), [Online Agent integration](../ai-and-cli/online-agent.md)
