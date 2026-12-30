---
title: Quality overview
metaDescription: Learn how Studio Enterprise Edition Quality continuously verifies projects across four test types and six dimensions, maintains core scenarios, and complements PR checks.
---

**Quality** lets teams verify every project continuously against explicit, measurable standards. Agents run established testing tools inside isolated environments, the Studio server directly parses raw tool outputs (JUnit, SARIF, dependency audits, Lighthouse, and more) to generate delivery and dimension reports, and findings are grouped by root cause into follow-up tasks that subsequent tests re-verify after fixes merge.

Quality management is available in Studio **Enterprise Edition**. Access it from **Develop › Quality** in the sidebar or the **Quality** tab inside any project, organized into six views: **Overview**, **Testing issues**, **Core scenarios**, **Follow-ups**, **Metrics**, and **Settings**.

![End-to-end quality testing workflow](https://static-docs.nocobase.com/studio-guide-flow-en-20261127-9b41b1faf872.svg)

![Select a 7-, 30-, or 90-day window to track test volume, open findings, and pass rate trends](https://static-docs.nocobase.com/studio-guide-en-quality-20261127-974c6ade0ca0.webp)

<span id="test-types"></span>

## Four test types

Every test run creates a testing task. Each dimension prepares its own isolated environment and test data on a Runner, executes in parallel, and submits results to assemble one combined delivery report:

| Type | Scope | Trigger |
| --- | --- | --- |
| Daily | Recently completed business tasks not yet tested | Runs on a daily schedule once completed tasks reach the configured threshold |
| Release | Pending tasks not yet delivered to production | Manual trigger, or automatic when newly pending tasks reach the configured count |
| Project | Core scenarios and full codebase across the entire project | Manual trigger, or scheduled weekly or monthly |
| Custom | Manually selected completed tasks, or the entire project codebase | Manual trigger, with per-run dimension overrides |

To enable automatic triggers, see [Quality settings](settings.md#settings-by-test-type). To start tests manually and monitor runs, see [Run tests](runs.md).

<span id="six-dimensions"></span>

## Six dimensions

Studio ships with six built-in dimensions—Functional, Permissions, Security, Performance, Code quality, and User experience—each with explicit default pass criteria and real testing tools. Checks that cannot run due to a missing environment, account, or dataset are transparently marked **Unverified** and never counted as passed. Projects can customize standards by replacing a dimension's skill or adding custom dimensions in [Quality settings](settings.md#customize-dimension-standards).

| Dimension | What it checks | Default pass criteria | Primary tools |
| --- | --- | --- | --- |
| Functional | Business task scenarios, core scenarios, and automated test suites | Failed task scenarios = 0; failed core scenarios = 0; test failures caused by product defects = 0 | Vitest, Playwright, browser |
| Permissions | Unauthenticated blocking, cross-role read/write unauthorized access, positive controls, and endpoint permission declarations | Unauthenticated bypasses = 0; unauthorized reads = 0; unauthorized writes = 0; positive control failures = 0; undeclared endpoints = 0 | Universal permission engine, Vitest |
| Security | Dependency vulnerabilities, leaked secrets in code and Git history, source security review, and API response scanning | Critical/high dependency vulnerabilities = 0; leaked secrets = 0; critical/high source security findings = 0; high passive scan alerts = 0 | pnpm audit, gitleaks, Agent, OWASP ZAP |
| Performance | Initial page bundle size, API P95 latency and payload size, SQL queries per request, and slow queries | Initial JS ≤ 2 MB; API P95 ≤ 500 ms (10 samples per endpoint); API response body ≤ 500 KB; SQL queries per request ≤ 20; slowest SQL ≤ 50 ms (`EXPLAIN`) | Lighthouse, autocannon, PostgreSQL |
| Code quality | Code duplication rate, high cognitive complexity functions, unused files and dependencies, circular dependencies, and module design review | Duplication ≤ 3%; new functions with cognitive complexity > 15 = 0 (> 50 flagged as critical); new unused files = 0; new unused dependencies = 0; new circular dependencies = 0; high-severity Agent review findings = 0 | jscpd, eslint-plugin-sonarjs, knip, dependency-cruiser, Agent |
| User experience | Desktop and mobile UI standards, interaction quality, and accessibility | Checked against project UI standards with reproduction steps and screenshots; **Must** violations on the same page are grouped into one defect, while **Should** recommendations appear in the report | Browser, axe |

Additional notes:

- **Security testing isolation**: Security scans run exclusively against the isolated environment spun up for the test and never touch your live production or team systems. Access-control bypasses are covered under the Permissions dimension.
- **Code quality baseline**: Studio compares against a baseline commit to identify newly introduced issues while still tracking pre-existing technical debt in the report and code cleanup tasks. On the very first test without a prior baseline, all findings count as new. Linting and type-checking are handled by repository CI.

<span id="scenarios"></span>

## Core scenarios

Each core scenario defines a critical business goal and its expected outcome—for example, "Suspended suppliers cannot create new orders." Open **Quality › Core scenarios** in your project to browse every scenario by business module alongside its expected result and latest verification status.

![Core scenarios organized by module with their latest verification status](https://static-docs.nocobase.com/studio-en-quality-scenarios-20261111-normal-2x.webp)

Core scenarios live in `.nb-studio/scenarios/` inside the project repository, so they are code-reviewed and versioned right alongside the application code.

<span id="maintain-core-scenarios"></span>

## Maintain core scenarios

The scenario inventory in `.nb-studio/scenarios/` evolves continuously with everyday development and testing:

- **Browse and audit**: Open **Quality › Core scenarios** to inspect all scenarios, expected outcomes, and latest verification results grouped by module.
- **Keep in sync automatically**: Agents update affected scenarios during regular development tasks, and project tests fill in missing scenarios and clean up obsolete entries automatically.
- **Add explicit business rules**: Whenever a critical compliance requirement or edge case arises, call it out in a task description or comment so the Agent adds it to the core scenario inventory for ongoing regression testing.

Configure the language used for newly generated scenario descriptions in [Quality settings](settings.md#scenario-language).

## How Quality complements PR checks

- **PR checks and CI**: Fast gates on a single pull request—type-checking, linting, unit tests, and build validation before merge to keep the main branch healthy. See [Checks](../configure/checks.md).
- **Quality**: System-level verification after multiple tasks integrate or before a release—covering end-to-end business workflows, cross-role permission enforcement, security scanning, real performance load testing, and UX audits, with tracked follow-up tasks and trend metrics.

When you are ready to get started:

1. Configure triggers and dimensions in [Quality settings](settings.md) (automatic triggers are off by default for new projects).
2. Kick off your first run and track execution in [Run tests](runs.md).
3. Review evidence, accept the run, and close out findings in [Test reports](reports.md).
