---
title: Accept a task
description: Check the delivery report and working result, then merge or request changes.
---

Check the delivery report and test the result against the acceptance criteria. Then merge the PR, complete the task, or request changes. When [two people share responsibility](multi-role-workflow.md#requester), the requester accepts delivery before the owner merges or completes the task.

## Read the delivery report

Open the task under **My issues › Waiting for you**. Read **Needs you**, then check the report. Requesters can also open the task from the [inbox](inbox.md) to [accept or return the delivery](multi-role-workflow.md#requester).

![Acceptance actions appear above the delivery report](https://static-docs.nocobase.com/studio-en-req-accept-20261111-normal-2x.webp)

| Content | What to check |
| --- | --- |
| Before and agreed approach | Does it match the request and confirmed rules? |
| Changes | What is included in this delivery? |
| Verification | Tests, check environments, and independent review results |
| Remaining issues | Unfinished work and its impact |
| Acceptance criteria | Observable results and supporting evidence |

Open attached screenshots to inspect them. Ask for missing evidence before making a decision.

## Inspect changes and previews

**View changes** opens the PR on the code host. **Code & previews** brings together linked PRs, checks, and preview access.

Once published, [open the PR preview](../release/previews.md), check its commit, and try each acceptance scenario.

## Accept

Before merging, make sure the PR is out of draft, has no conflicts, and has no required checks still running. For tasks with a PR, select **Merge**. Check the target branch, method, and commit title before confirming. A new commit during confirmation requires a fresh confirmation. The task completes once all linked PRs are merged.

For work without a PR, such as research or document organization, select **Accept**. The Lead Agent and execution Agents cannot merge or accept on a person's behalf.

Merges use your connected personal Git identity first, otherwise the workspace connection. Code-host permissions and protected-branch rules still apply.

## When checks do not pass

When a PR has conflicts or failed checks during acceptance, select **Resolve conflicts**, **Fix failed checks**, or **Resolve conflicts and fix checks** under **Needs you**. The issue returns to **In progress** for an Agent to fix.

![Send failed checks back to the Agent from Needs you](https://static-docs.nocobase.com/studio-en-fix-20261218-fe655663f1.webp)

If required checks fail or results are missing, members with override permission can select **Merge anyway** and give a reason. Studio records the action on the PR and task. Branch protection still applies. Agents cannot override checks.

## Request changes

1. Select **Send back**.
2. Describe the actual and expected behavior.
3. Send the task back to **In progress**.

```prompt
Suspended suppliers can still receive new orders. Block new orders while keeping existing orders readable and allowing goods to be received.
```

The Lead Agent arranges a fix and submits the result again.

## Already merged on the code host

Studio reads merges through webhooks or polling. Use **Mark as merged** when a manual record is necessary. Follow later delivery in [Release overview](../release/overview.md).

<span id="reopen"></span>

## Reopen a task

To continue a completed or canceled task assigned to the Lead Agent, the task owner can mention the Lead Agent in a comment and describe the remaining work. The task returns to **In progress**. Resolve any pending ownership handoff first.
