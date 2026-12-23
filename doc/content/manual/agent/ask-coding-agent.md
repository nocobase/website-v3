---
title: Ask your Coding Agent first
metaDescription: Whenever you have a question about NocoBase, hit an error, want to inspect your app, or change configuration or layout, ask the Coding Agent in your project directory first.
---

When building or maintaining a NocoBase application, **whenever you run into something unfamiliar, cannot find a setting, hit an error, or want to change how the app works, ask the Coding Agent in your project directory first.**

Your repository already contains project conventions, Skills, source code, configuration, and runtime logs. Because the Coding Agent understands both your exact NocoBase version and the live state of your app, its answer matches your project directly instead of giving generic guesswork.

## Four situations where asking first saves hours

Use plain language—you do not need to memorize package names or CLI commands:

### 1. Checking whether something is supported and how to configure it

```prompt
Does NocoBase support Microsoft Entra ID SSO? What credentials do I need to prepare in Entra first? Answer only—do not edit any files yet.
```

```prompt
I want to switch this app from SQLite to PostgreSQL. What needs to change and how should I migrate existing data? Give me the steps first.
```

### 2. Inspecting the current state of your app

```prompt
Inspect this project and tell me which built-in plugins are enabled, plus what pages, actions, and row scopes the sales_rep role currently has on Orders.
```

### 3. Troubleshooting errors or unexpected permissions

Paste the exact error text, terminal log, or screenshot and let it trace the root cause in code and config:

```prompt
Signing in as a sales rep and opening the Orders page returns 403. Here is the server log: <paste error>.
Find the root cause and explain how to fix it before editing any code.
```

### 4. Changing layout, importing data, or running maintenance

```prompt
I want to replace the default left sidebar with a top navigation bar and switch the theme to a deep navy enterprise palette. Propose a plan first.
```

```prompt
I placed our company roster in org-roster.csv at the project root. Inspect its columns and show me an import preview before writing to Departments and Users.
```

## Three habits for accurate answers without unwanted edits

1. **Ask read-only first**: End exploratory or debugging questions with **"Answer / diagnose first—do not modify files"** so the agent inspects before changing anything.
2. **Give three facts for bugs**: **which account you used + exact steps + error text or screenshot**. That usually pinpoints the issue in one turn.
3. **Keep secrets out of chat**: Never paste database passwords, LLM API keys, or SSO secrets into prompts. Ask the agent which config file or environment variable to set, then fill it in yourself.

## Next steps

- Learn the full loop of prototyping, iteration, and cross-model review: [Continuous development](workflow.md)
- See how built-in capabilities are reused and customized: [Reusing built-in capabilities](built-in-capabilities.md)
- Grab ready-to-copy templates by workflow stage: [Common prompts](prompts.md)
