---
title: Prepare environment and Agent
metaDescription: Install Node.js 24, pnpm 11.11 and Git (with WSL on Windows), and choose a coding agent and model.
---

You need Node.js 24 or later, pnpm 11.11 or later and Git, and all commands run in a Unix-like terminal.

## Windows users: install WSL first

Run this in PowerShell opened as administrator, restart when prompted, then open "Ubuntu". From then on, keep all tools, commands and app directories inside WSL. See [Microsoft's WSL installation guide](https://learn.microsoft.com/en-us/windows/wsl/install).

```powershell
wsl --install
```

## Install Node.js and pnpm

Install nvm by following [nvm's instructions](https://github.com/nvm-sh/nvm#installing-and-updating), then run:

```bash
nvm install 24
```

If you use fnm, install fnm by following [fnm's instructions](https://github.com/Schniz/fnm#installation), then run:

```bash
fnm install 24
```

Then install pnpm:

```bash
npm install -g pnpm@11.11
```

Open a new terminal when you're done.

## Install Git

On macOS, run `git --version` and follow the prompt to install the command line developer tools. On Linux and WSL, install it with the package manager, for example `sudo apt install git`. Then set your name and email:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

## Choose a coding tool

For the coding tool, use a common Coding Agent such as Codex, Claude Code, Antigravity, DeepSeek Harness, or OpenCode. All of them read `AGENTS.md` and the synced Skills in your repository, and the same prompts work across them. The first four are the official tools from OpenAI, Anthropic, Google, and DeepSeek, while OpenCode lets you connect multiple providers. Install and sign in by following each tool's official instructions.

## Choose a model

As of December 2026, here are the recommended models across the major model families and their usual coding tools:

| Model family | Recommended models | Usual tools | Strengths and when to use |
| --- | --- | --- | --- |
| **Claude** | **Claude Opus 5.5** (primary); Sonnet 5.5 for quick routine edits, Fable 5.2 for ultra-complex reasoning | Claude Code / OpenCode | Builds better-looking pages with strong long-running coding and all-round ability; switch to Sonnet 5.5 for fast, lower-cost routine changes |
| **GPT** | **GPT-6.2 Astra** (design, deep debugging, review); **GPT-6.2 Sol** (everyday coding) | Codex / OpenCode | Strong engineering and architecture execution; builds a complete system from a solid design doc, while Sol balances speed and cost |
| **Gemini** | **Gemini 4 Neon** (everyday coding); **Gemini 4 Carbon** (heavy architecture and hard investigations) | Antigravity / OpenCode | Strong long-context handling and multi-file refactoring; Neon is well-balanced for daily work, while Carbon handles deep architectural tasks |
| **DeepSeek** | **DeepSeek-V4.1-Flash** (primary); DeepSeek-V4-Pro as an alternative | DeepSeek Harness / OpenCode / Claude Code integration | Open-source, fast, and cost-effective with native vision and long-horizon coding support; well suited for frequent iteration and budget-conscious teams |

For design documents and new features, use a strong model with a higher reasoning effort. For small changes such as copy or styling, switch to a faster, cheaper model.

For code review, a model from another vendor finds problems more easily. For example, when Codex built a feature with GPT-6.2, open a Claude Code session and have Opus 5.5 review it:

```prompt
Review the uncommitted changes. Look for problems against the conventions in AGENTS.md, list them by severity, and don't change any code.
```

**Done when**: `node --version` shows `v24` or later, `pnpm --version` shows 11.11 or later, `git config user.name` shows your name, and your coding agent is installed and signed in.
