---
title: Accept and merge
metaDescription: Verify the delivery report, PR checks, and independent review, test in the live PR preview as real business roles, and then merge or send back for changes.
---

Once Agents finish coding, self-testing, and independent review, Studio generates a structured delivery report and submits the task for acceptance. Review the delivery report and automated checks against your acceptance criteria—and **always open the live preview to test real business flows and permissions yourself** before merging.

When requirements and development are split across two roles, the Requester accepts the business outcome first, and the Development Owner then merges the PR or completes the task. See [Multi-role workflow](multi-role-workflow.md#requester).

## Review the delivery report

Open the task from **My Tasks › Waiting for you** or **Requester decisions** in the [Inbox](my-tasks.md#inbox). Review the **Needs you** card at the top, then walk through the delivery report:

![Acceptance actions sit at the top of the task above the structured delivery report](https://static-docs.nocobase.com/studio-en-req-accept-20261111-normal-2x.webp)

| Section | What to verify |
| --- | --- |
| Before and agreed approach | Matches the original request and every business rule settled during discussion |
| Changes | Exact scope included in this delivery |
| Verification | Test records, check environments, and independent review findings |
| Remaining issues | Unfinished items and their impact |
| Acceptance criteria | Verifiable outcomes paired with supporting evidence |

Click attached screenshots to zoom in. If critical verification evidence is missing, ask the Agent to provide it before making a decision.

## Test in the live preview

> [!IMPORTANT] Always test in the live preview—never merge just because checks are green
> Automated checks and cross-model reviews catch build errors, regressions, and obvious code defects, but they cannot replace hands-on product verification. Always open the live preview and run through your acceptance scenarios to verify UI layout, real-role permissions, and edge cases before merging.

There are **two quick ways to open the live preview** (highlighted below):

1. **Right side of the PR row under the task title**: Click **Preview** to launch the live preview app directly, and click **Account** beside it to view and copy the preview app's initial administrator credentials.
2. **Code & previews tab**: Click **Open preview** on the linked PR card, and confirm at the bottom of the card that the preview status is **Accessible** and reflects the latest commit.

![Open the live preview and copy credentials from the PR row or the Code & previews tab](https://static-docs.nocobase.com/studio-en-preview-20261218-4281944573.webp)

Once inside the preview app, verify three things:

- **Confirm the latest commit**: If new commits were pushed after the preview was built, wait for the refreshed preview before testing so you do not inspect stale code.
- **Walk through the prototype and acceptance scenarios**: Compare the running interface against your approved HTML prototype and acceptance criteria, testing main flows—create, edit, filter, approve—as well as boundary cases.
- **Switch to real business roles to verify permissions**: Do not just click around as a system administrator and hit merge. Sign in as regular and restricted roles to confirm menu visibility, row-level data scope, and blocked unauthorized actions.

For preview build configuration, retrying deployments, and skip rules, see [PR previews](../configure/pr-previews.md#pr-previews).

## PR checks and independent review

Click **View changes** to open the PR directly on your code host, or use the **Code & previews** tab to inspect linked PRs, check statuses, and log links together:

![PR check results, preview details, and merge entry point inside the task](https://static-docs.nocobase.com/studio-en-req-preview-20261111-normal-2x.webp)

- **PR checks**: Check sources are configured per repository and support code-host CI, external CI, or Agent self-checks (see [Repository checks](../configure/checks.md)). Every check not marked **Reference** is required; failing reference checks do not block merging in Studio.
- **Independent code review**: In the standard workflow, the Lead Agent prefers an available, capable Agent backed by a **different model provider** for independent review (falling back to the same provider only when no cross-provider model is available). Review criteria and issue severity are governed by the project's review [Skills](../project/skills.md). Blocking issues are returned to the implementer to fix; issues outside the current scope are logged with impact and evidence for separate follow-up.

If a PR awaiting acceptance develops merge conflicts or fails required checks, click **Resolve conflicts**, **Fix failed checks**, or **Resolve conflicts and fix checks** inside the **Needs you** card. The task returns to **In Progress** for an Agent to address automatically:

![Send failed PR checks back to an Agent directly from the Needs you card](https://static-docs.nocobase.com/studio-en-fix-20261218-fe655663f1.webp)

## Merge the PR

Once your live preview tests pass, the PR is out of draft, there are no merge conflicts, and all required checks are green:

1. Click **Merge**, review the target branch, merge method, and commit title, and confirm.
2. If new commits arrive on the PR while you are confirming, Studio prompts you to reconfirm so unverified code is never merged by accident.
3. Once all linked PRs are merged, the task automatically moves to **Done**.

For tasks without a PR (such as research or documentation), click **Accept** to complete the task.

**Ownership and merge boundaries**:

- Neither the Lead Agent nor Execution Agents can accept a task or merge code on a person's behalf.
- Merges use your connected personal Git account first, falling back to the workspace Git connection when none is connected. Your code host's permissions and branch protection rules always apply.
- When required checks fail or have no reported result, members with override permission can choose **Merge anyway** and provide a reason; Studio records the action on both the PR and task activity (Agents cannot perform overrides).

If you merge a PR directly on your code host, Studio syncs the status automatically via webhooks or polling. Use **Mark as merged** only when a manual record is needed. To track delivery after merging, see [Releases](../release/overview.md).

## Send back for changes

If you spot any mismatch during preview testing or report review, do not force a merge. Click **Send back**, clearly state **which account you used, what steps you took, what you actually saw, and what you expected**, and submit. The task returns to **In Progress** for the Lead Agent to assign fixes and resubmit for acceptance:

```prompt
Signed in to the preview as a buyer, I was still able to create a new order for a suspended supplier. Block new orders for suspended suppliers while keeping existing orders viewable and allowing goods receipt.
```

<span id="reopen"></span>

## Reopen a task

Tasks managed by the Lead Agent can still be continued after reaching **Done** or **Canceled**. When the task owner mentions `@` Lead Agent in a comment and describes the follow-up work, the task automatically returns to **In Progress**. If an ownership handoff is pending, complete the handoff first.
