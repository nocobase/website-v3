---
title: Run tests
metaDescription: Check prerequisites, launch manual or scheduled quality tests across four test types, monitor parallel dimension execution, and handle blockers or cancellations.
---

Quality tests can run automatically on a project's schedule or task-count threshold, or be launched manually anytime—such as before a release or after finishing a critical feature. Once started, all selected dimensions execute in parallel across available Runners and stream live progress back to the testing task.

## Before you begin

Verify that the following prerequisites are in place before starting a test:

- The project has a connected code repository and runs on Studio Enterprise Edition.
- At least one enabled Agent and an online [Runtime](../configure/runtimes.md) are available.
- For manual runs, the initiator has access to the project plus permissions to create tasks, run quality tests, and upload attachments. Scheduled and automatic runs inherit the permissions of the [owner configured for that test type](settings.md#settings-by-test-type).

## Start a test

For scope and default trigger policies across all four test types, see [Four test types](overview.md#test-types). Manual launch support is summarized below:

| Test type | Manual launch |
| --- | --- |
| Daily | Scheduled only; to test specific tasks right away, run a Custom test instead |
| Release | Available anytime when there are tasks awaiting release |
| Project | Available anytime, covering all core scenarios and the full codebase |
| Custom | Select specific completed tasks or the entire project codebase, with per-run dimension overrides |

To launch a test manually:

1. Open the project's **Quality** tab (or switch to the project via **Develop › Quality** in the sidebar).
2. Click **Run test** and choose **Release**, **Project**, or **Custom**.
3. For a Custom test, select the completed tasks to cover (or choose the full project codebase) and adjust the active dimensions as needed.
4. Submit and open the newly created testing task to follow execution.

![Select test scope and dimensions when starting a quality test](https://static-docs.nocobase.com/studio-en-quality-new-20261111-normal-2x.webp)

Studio locks the test scope and each dimension's skill version at the moment the test is created. Later changes to project quality settings do not affect in-flight tests; start a new test to apply updated scope or standards.

## Track test progress

Once a testing task is created, Studio orchestrates execution in four stages:

1. Resolves the commit under test and automatically skips dimensions unaffected by the changes.
2. Assigns an Agent to each active dimension and runs them in parallel on Runners.
3. Each dimension spins up its own isolated test environment and test data, executes its tools, and submits raw results and evidence.
4. Once every dimension finishes, the Studio server aggregates the outputs into a single delivery report.

Key execution details to keep in mind:

- **Test data preparation**: For applications that support preset test datasets, the Agent loads the appropriate dataset via `APP_TEST_DATA` before launching the isolated app (for example, `quality` for permission and business checks, or `perf` for performance load testing).
- **Functional test scope**: Daily, Release, and task-scoped Custom tests execute only automated test files added or modified by the associated PRs (recording manual verification when no test files changed). Project tests and full-codebase Custom tests run the entire test suite.
- **Read-only on product code**: Quality runs never modify product code. Ambiguous business expectations are logged as **Questions**, and checks blocked by a missing environment, account, or dataset are explicitly recorded as **Unverified** with the reason.

Monitor per-dimension status, checked item counts, and stage durations in real time from **Quality › Testing issues** or [My tasks](../use/my-tasks.md). In the Quality overview's test records card, click **View all** to open the full list for the current filter.

![Testing tasks list showing real-time execution status across dimensions](https://static-docs.nocobase.com/studio-en-quality-runs-20261111-normal-2x.webp)

## Handle blockers and cancellations

- **Resolve blockers**: If a test pauses due to a missing online Runtime, project permission, or test account, supply what is needed and reply in the testing task's comments to resume. Business expectation questions can be answered directly by the owner from [My tasks](../use/my-tasks.md) or [Follow progress](../use/follow-progress.md).
- **Cancel a test**: If you no longer need a running test, cancel the testing task directly. Results already submitted by completed dimensions are preserved, while unfinished dimensions are marked **Cancelled**.

When the run finishes, open [Test reports](reports.md) to review the evidence and drive fixes.
