---
title: Prepare your first project
metaDescription: Connect a Git provider, add a shared runtime, configure the Lead Agent, and initialize your first project after deploying Studio.
---

After completing [Production deployment](install.md) and setting up [Operate Studio with a local agent](../admin/local-agent-ops.md), walk through these four steps to connect a Git provider, bring a shared runtime online, verify the Lead Agent, and initialize your first project.

![Manage business applications, track task progress, and create new projects from the project list](https://static-docs.nocobase.com/v3/studio/projects-list-en-20261225.webp)

## Run setup with your local coding agent (recommended)

Your local coding agent can drive all four steps through `nb-studio` and SSH—connecting Git (GitHub, GitLab, Gitea, or Gitee), installing and tuning your shared Runner, checking Lead Agent settings, and creating and monitoring the first project. You only need to step in for authorization points such as clicking through a GitHub App installation (or supplying a token) and signing in to coding tools on the Runner for the first time.

```prompt
Read https://docs.nocobase.com/studio/setup/new-project/ and help me prepare my first Studio project:
1. Check or create my Git connection with nb-studio (<GitHub / GitLab / Gitea / Gitee, account or URL>) and verify repository access.
2. Inspect and connect my shared runtime host <runner-1> over SSH, confirming the required coding tools are signed in and the runtime is online.
3. Verify the Lead Agent's first choice and fallback model settings.
4. Create my first project <project-name>, track the Initialize project task to completion, and confirm the checks and PR preview switches.
```

The sections below document each step in the UI so you can run them manually or verify the agent's work.

## Git platform integrations

For token-based providers (GitLab, Gitea, Gitee, or GitHub token), your local coding agent can create and test the connection directly with `nb-studio git connection create`. To configure it in the UI, go to **Settings › Integrations › Git**, click **Add connection**, and select **GitHub** (for GitLab, Gitee, or Gitea, see [Git platform integrations](../configure/git.md)):

1. Choose **My account** or the target **Organization**. If Studio runs on an internal network or localhost where public webhooks cannot reach it, turn webhooks off and rely on scheduled polling.
2. Click **Create on GitHub**, follow the prompts to create and install the GitHub App, and grant **All repositories** under **Repository access** so Studio can create and access new repositories automatically.
3. Return to Studio and confirm the connection card displays **Connected** along with the count of accessible repositories.

## Connect a shared runtime

Prepare a dedicated Linux or macOS host (we recommend 16 vCPU, 32 GB RAM, and 200 GB+ disk—see [Hardware and capacity planning](hardware.md); use WSL on Windows). Under the non-root user that will run the background service, install **Node.js 24+**, **pnpm 11.11+**, **Git**, the matching Git provider CLI (such as `gh`), and at least one coding tool (Claude Code, Codex, OpenCode, or Pi).

In Studio, open **Agent Management › Runtimes**:

1. Click **Add runtime** and set **Scope** to **Shared**.
2. Select the coding tools installed on that host, start with a conservative **Max concurrency** for initial verification, and click **Generate install command**.
3. Hand the generated command to your [local coding agent](../admin/local-agent-ops.md#common-operations) to run over SSH (or run it directly on the host), then wait until the runtime shows **Online** and each tool shows **Signed in**.

> [!TIP] Install tools from two or more providers on the same runtime
> Put the coding tools used for coordination, implementation, and independent cross-review on the same Runner host. When a task switches models between stages, every step reuses the same repository checkout, dependencies, and build artifacts instead of cold-starting a fresh environment on another machine.

Once your production shared runtime is online, apply the OS-level settings in [Runtime tuning](../configure/runtime-tuning.md). For full runtime options, see [Runtimes](../configure/runtimes.md).

## Configure the Lead Agent

When a runtime comes online, common **Coding tool · Model** combinations register automatically. Open **Agent Management › Agents**:

1. Confirm **Where it runs** lists your new shared runtime. The default role descriptions are fine for getting started.
2. In the **Lead Agent** card at the top of the page, click **Settings**, choose a strong reasoning and planning model as **First choice**, add a **Fallback** if you have another model available, and save.

![Configure the Lead Agent's first choice and fallback models](https://static-docs.nocobase.com/studio-en-coordinator-20261111-normal-2x.webp)

To customize model responsibilities and run limits, see [Configure the Agent team](../configure/agents.md).

## Create your first project

Go to **Development › Projects** and click **New project** (the creator becomes the project lead by default):

1. Enter a project name and description (for example, **Supplier Management**).
2. Under **Code location**, select **New repository**, choose your connected Git account or organization, enter an unused repository name, and keep **Private repository** enabled.
3. Choose **NocoBase app** for initialization, keep the **Default template**, and click **Create**.

![Create a private repository initialized with the default NocoBase app template](https://static-docs.nocobase.com/studio-en-new-project-20261111-normal-2x.webp)

Studio automatically creates an **Initialize project** task. The Lead Agent assigns an Execution Agent to scaffold the NocoBase application, install dependencies, and push the initial commit to the default branch. The project is ready when:

- The **Initialize project** task status is **Done**.
- The repository's default branch contains the complete NocoBase application code.
- The project overview no longer displays the **Complete project initialization** banner.

![Project overview showing task progress and settings shortcuts](https://static-docs.nocobase.com/studio-en-supplier-overview-20261111-normal-2x.webp)

To attach an existing repository instead, choose it during project creation and leave initialization unchecked—see [Project settings](../project/settings.md).

After initialization, review two independent switches under **Project settings › Repository**:

- **Checks**: Defaults to **Agent self-check** so tasks run verification before delivery without external CI. If you already use GitHub Actions or another CI system, switch to external CI—see [Repository checks](../configure/checks.md).
- **Preview environment**: Keep **Agent build** when reviewers should test the UI before merging, or choose **Do not build** for repositories that do not need previews—see [PR previews](../configure/pr-previews.md).

Once initialization finishes, start delivering requirements through [My Sessions](../join/runner-agent.md) or [Raise a request](../use/raise-a-request.md). When you are ready to invite teammates, go to [Members and roles](../admin/members-and-roles.md).
