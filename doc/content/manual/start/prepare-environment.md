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

For the coding tool, use a common coding agent such as Codex, Claude Code or OpenCode; the prompts work the same. Install and sign in by following each tool's official instructions.

## Choose a model

As of late 2026, the recommended models are the top models in the Claude and GPT families, and DeepSeek among open-source models:

| Model | Strengths |
| --- | --- |
| Claude Opus | Builds better-looking pages and has stronger all-round ability |
| GPT Astra/Sol | Given a fairly complete system design document, can build the whole system |
| DeepSeek | Fast and low-cost. Use it in OpenCode, or connect it to Claude Code by following DeepSeek's documentation |

For design documents and new features, use a strong model with a higher reasoning effort. For small changes such as copy or styling, switch to a faster, cheaper model.

For code review, a model from another vendor finds problems more easily. For example, when Codex built a feature with GPT, open a Claude Code session and have Opus review it:

```prompt
Review the uncommitted changes. Look for problems against the conventions in AGENTS.md, list them by severity, and don't change any code.
```

**Done when**: `node --version` shows `v24` or later, `pnpm --version` shows 11.11 or later, `git config user.name` shows your name, and your coding agent is installed and signed in.
