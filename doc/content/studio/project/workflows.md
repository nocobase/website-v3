---
title: Workflows
metaDescription: Set a project's default development workflow, default owner, and resident skills, switch workflows per task, or create custom workflows in Pro and Enterprise Editions.
---

A project's **Workflows** define the end-to-end path a task follows—from human kickoff through Agent planning, implementation, independent review, and automated checks to acceptance and merge. You can choose a default workflow for each project, attach team-wide resident skills, override the workflow on individual tasks, and create custom workflows in Pro and Enterprise Editions.

## Built-in workflows

Open the project's **Workflows** tab to view the workflow canvas. Human milestones (starting a task, accepting, and merging) sit on the sides, while the Agent execution path runs across the center. Studio includes two general-purpose workflows out of the box:

| Workflow | Best for | How Agents execute it |
| --- | --- | --- |
| Standard | Changes involving business rules, cross-module logic, or multiple files | Evaluates the plan as needed, implements the code, sends it to another model for independent review, verifies checks, and delivers |
| Simple | Well-scoped, low-risk changes such as copy tweaks or field renames | A single Agent completes the implementation and submits directly for acceptance |

In Enterprise Edition, the canvas also lists the **Quality testing** workflow used for automated testing tasks in the Quality module (see [Run tests](../quality/runs.md)).

![Community Edition workflow canvas showing the owner starting a task, the Agent running the Standard workflow, and the owner merging](https://static-docs.nocobase.com/studio-guide-en-ce-20261127-89ea19f5c5bb.webp)

<span id="project-default-workflow"></span>

## Project default workflow

**Set the project default**: Select a workflow on the **Workflows** canvas and click **Set as project default**. Every task configured to **Follow project default** picks up the new workflow on its next run.

![Set the Standard workflow as the project default on the Workflows canvas](https://static-docs.nocobase.com/studio-guide-en-project-default-20261127-a99ce048f522.webp)

<span id="default-owner"></span>

**Set the default owner**: Project managers can click **Change** next to the owner's start node on the canvas, choose the task creator, project lead, or a specific member, and save. New tasks without an explicitly assigned owner inherit this default, though anyone creating a task can still override it. For how requesters and owners collaborate in Pro and Enterprise Editions, see [Multi-role collaboration](../use/multi-role-workflow.md#requester).

![Configure the default owner for new tasks on the workflow canvas](https://static-docs.nocobase.com/studio-guide-en-owner-20261127-fc6c92c9ec8e.webp)

## Project resident skills

When your team wants specific coding conventions, API guidelines, or review rules loaded automatically on every Agent run, attach standard skills under **Resident skills** below the workflow canvas:

1. Choose the scope: the entire project or a specific code repository within the project.
2. Click **Add skills**, select the standard skills you need, and save.

Changes take effect starting with the next Agent run. To create or import team skills or automatically attach skills to new projects, see [Skills](skills.md).

## Switch workflow for a single task

Tasks within the same project vary widely in complexity. Open a task's detail page and use the **Workflow** selector in the right sidebar to keep **Follow project default** or pick a different workflow just for that task—for example, switching a simple field rename to **Simple** while the project defaults to **Standard**.

![Select the Simple workflow on a task for a field rename](https://static-docs.nocobase.com/studio-guide-en-task-switch-20261127-69c705cd8150.webp)

Switching workflows takes effect on the next run; any run currently in progress finishes under its original workflow. The stage bar at the top of the task shows the active step in real time.

<span id="create-a-bug-fix-workflow"></span>

## Create a custom workflow

Community Edition includes the built-in Standard and Simple workflows along with project resident skills. Pro and Enterprise Editions add multi-role collaboration rules and let members with skill-management permission create custom development workflows through an Agent conversation.

You can start from a blank canvas or duplicate an existing workflow as a starting point. For instance, if your team wants every bug fix to start with a failing reproduction test before patching and re-running the test, create a **Bug fix** workflow:

1. On the project's **Workflows** tab, click **New workflow** and choose **Blank workflow** (or duplicate an existing workflow).
2. Describe the desired steps and rules in the Agent conversation:

   ```prompt
   Create a "Bug fix" workflow. First write a failing test that reproduces the bug, then identify the root cause and fix it. Re-run the same test after fixing, and once it passes, send it to another Agent for review. Include the test results in the delivery report.
   ```

3. Review the workflow draft proposed by the Agent and confirm creation. Back on the project's **Workflows** tab, select **Bug fix** to see all five steps across the center of the canvas—reproduce the bug, diagnose and fix, verify regression, independent review, and deliver. Click **View rules** to inspect the detailed instructions for each step (such as continuing to debug if regression verification fails, and submitting for independent review only after it passes).

![Custom Bug fix workflow on the project workflow canvas showing its five development steps](https://static-docs.nocobase.com/studio-guide-en-bug-fix-canvas-20261127-3f753bb7b5c0.webp)

Once created, you can set a custom workflow as the project default or select it per task from the task's **Workflow** dropdown.
