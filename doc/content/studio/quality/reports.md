---
title: Test reports
metaDescription: Interpret quality delivery reports and dimension evidence, accept test runs, manage follow-up tasks through retesting, and monitor quality trends.
---

After every quality test completes, the Studio server compiles raw tool outputs directly into a top-level delivery report and detailed per-dimension reports, then automatically groups findings by root cause into follow-up tasks to close the loop from verification to fix.

## Delivery report conclusions

Open any completed run under **Quality › Testing issues** to read the delivery report at the top of the task. Verify the test scope, commit under test, and participating dimensions, then review each dimension's overall conclusion:

![Review the delivery report and accept the test or request changes](https://static-docs.nocobase.com/studio-en-quality-report-20261111-normal-2x.webp)

| Dimension conclusion | Meaning |
| --- | --- |
| Passed | Every check ran and met its pass criteria |
| Issues found | At least one check failed to meet its standard |
| Partially unverified | No failures were found, but some checks could not complete due to a missing environment, dataset, or tool output |
| Unverified | No usable test results were produced for this dimension |

A missing result never implies the absence of bugs. Neither **Unverified** nor **Not applicable** items ever count as passed.

## Dimension details and evidence

Click any dimension in the delivery report to inspect its detailed report and raw evidence attachments:

| Dimension | What the detailed report includes |
| --- | --- |
| Functional | Task verification results, core scenario results, automated test outcomes, and failure root-cause analysis (distinguishing automated test coverage from direct Agent verification) |
| Permissions | Unauthorized access findings, request/response evidence, unverified checks with reasons, role/identity coverage, and comparison against the previous run |
| Security | Dependency audit and security advisories, secret scan findings, source security review issues, and OWASP ZAP passive scan alerts |
| Performance | Page load metrics, API latency and payload measurements, database query counts and timings, and items exceeding budget |
| Code quality | Total findings and category breakdown, plus newly introduced and resolved issues compared with the baseline commit |
| User experience | Counts of passed, failed, and unverified pages; expand any page to view violated rules, measured values, annotated screenshots, and suggested fixes |

Reports also attach a timing breakdown showing duration per stage, major bottlenecks, and evidence-backed recommendations for speeding up future runs. For Project tests and full-codebase Custom tests, the **Scenarios** tab in the Functional report lists core scenarios added, modified, or removed in that run (or the initial inventory on the first test).

![Inspect detailed dimension findings and raw test evidence](https://static-docs.nocobase.com/studio-en-quality-dimension-20261111-normal-2x.webp)

Expand any scenario or checkpoint to see its individual outcome:

- **Passed**: Measured evidence confirms the expected behavior.
- **Failed**: Observed behavior diverges from expectation, accompanied by a description and reproduction evidence.
- **Unverified**: A missing environment, test account, or prerequisite data prevented verification.
- **Not applicable**: Outside the scope of this run; counted as neither passed nor failed.

## Accept test results

Once you have confirmed that the test scope is complete, key evidence is verifiable, and every finding is tracked by a follow-up task, click **Accept** on the testing task. If important scenarios or evidence are missing, request changes and explain what needs to be added.

Accepting a testing task confirms that you accept the test run's findings—it does not mean the linked follow-up tasks have already been resolved.

<span id="follow-ups"></span>

## Follow-up tasks and retesting

Findings are grouped by root cause and automatically registered as follow-up tasks linked back to the originating test and dimension, all collected under **Quality › Follow-ups**. New follow-up tasks are assigned automatically to the testing task's owner so they can enter the normal development and review workflow immediately.

![Follow-up tasks linked back to their source tests and dimensions](https://static-docs.nocobase.com/studio-en-quality-follow-ups-20261111-normal-2x.webp)

| Follow-up type | What it tracks |
| --- | --- |
| Defect | Confirmed functional failure, unauthorized access, security risk, or required UX rule violation, with reproduction evidence |
| Question | Ambiguous business rule or expected behavior requiring a human decision |
| Test data | Missing accounts, roles, or business records needed so unverified checks can run next time |
| Code cleanup | New or pre-existing high-complexity functions, duplicate code, unused code, and circular dependencies |
| Performance | Pages, endpoints, or slow SQL queries exceeding budget, grouped by shared cause |
| Dependencies | Vulnerable packages grouped by dependency for upgrade or replacement |

If an open follow-up task already covers the same root cause, Studio reuses it instead of creating a duplicate. If the team decides a finding does not warrant a change, cancel its follow-up task with a clear rationale—the test report lists the item separately with its cancellation note and excludes it from failure counts.

Fix and retest cycle:

1. Implement, review, and merge the fix on the follow-up task.
2. Run a Release, Project, or Custom test covering the affected scope.
3. Verify in the new run's results that the original scenario or finding now passes.

Closing or cancelling a follow-up task never alters historical test reports; past reports preserve their original measured evidence, while fixes show up in subsequent test runs.

<span id="metrics"></span>

## Metrics and trends

Open **Quality › Metrics** and filter by test type to track how core metrics across all six dimensions trend over recent runs. Click any metric to drill down into the underlying testing tasks, scenarios, or follow-up findings.

![View dimension metrics and trends across the last ten runs filtered by test type](https://static-docs.nocobase.com/studio-en-qualitymetrics-20261218-814c3d81ee.webp)
