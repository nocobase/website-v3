---
title: Quality overview
description: Test each project against built-in quality standards, generate reports automatically, and turn findings into follow-up tasks.
---

Quality management is available in Studio Enterprise Edition (EE). It tests a project against an explicit set of quality standards: Agents run established testing tools, Studio generates the test reports, and findings become follow-up tasks that later tests verify. [Contact us for Enterprise Edition](https://www.nocobase.com/contact/).

![Quality testing workflow](https://static-docs.nocobase.com/studio-guide-flow-en-20261127-9b41b1faf872.svg)

## Key capabilities

### Built-in quality standards that each project can customize

Functionality, permissions, security, performance, code quality, and user experience each have a set of metrics and pass criteria, such as “unauthorized reads = 0”, “initial JS ≤ 2 MB”, and “new circular dependencies = 0”. A passing test means the tested version meets these standards.

**Projects can define their own standards**: replace the Skill a dimension uses, or add dimensions. See [Quality standards](standards.md) for the full list.

### Measured by established testing tools

Vitest and Playwright run automated tests. pnpm audit and gitleaks check dependencies and secrets. OWASP ZAP passively inspects API responses. Lighthouse measures page performance, while jscpd, knip, and dependency-cruiser check code quality. Studio compares these results with project standards.

Each dimension prepares its own test environment and test data on a Runner. Dimensions run in parallel and do not touch the systems your team is using.

### Test reports generated automatically

The server parses JUnit, SARIF, dependency audits, Lighthouse, and other raw results, calculates metrics, and applies the standards. Each dimension has a report, combined into one delivery report, with evidence for every failed and unverified item. Every conclusion is based on measured data. Checks that could not run, for example because of the environment, are marked unverified and flagged for attention.

### Findings become follow-up tasks

Findings are grouped by cause and registered as defects, questions, test data, code cleanup, performance, or dependency tasks. They follow the normal development, review, and acceptance workflow. After a fix is merged, a later test confirms the problem is gone.

## Test types

| Type | What it tests | Trigger |
| --- | --- | --- |
| Daily | Recently completed business tasks not yet tested | On a daily schedule, once the set number of tasks has accumulated |
| Release | Tasks currently awaiting release | Manually, or when pending tasks reach the set number |
| Project | Core scenarios across the project | Manually, weekly, or monthly |
| Custom | Selected completed tasks, or the whole project code | Manually |

Each test creates a testing task. You accept its results through the task's delivery report.

## Dimensions

| Dimension | What it checks | Main tools |
| --- | --- | --- |
| Functional | Whether business tasks and core scenarios behave as expected | Vitest, Playwright, browser |
| Permissions | Anonymous access, unauthorized reads and writes | Permission engine |
| Security | Dependency vulnerabilities, leaked secrets, code security issues, endpoint scan alerts | pnpm audit, gitleaks, OWASP ZAP |
| Performance | Page loads, API responses, database queries | Lighthouse, autocannon, PostgreSQL |
| Code quality | Duplication, cognitive complexity, unused code, circular dependencies | jscpd, eslint-plugin-sonarjs, knip, dependency-cruiser |
| User experience | Desktop and mobile pages against the project’s UI standards | Browser, axe |

<span id="scenarios"></span>

## Core scenarios

Core scenarios organize the project's features, module by module, into business scenarios. Each scenario states the goal a user wants to reach and the result they finally see, such as “Suspended suppliers cannot receive new orders.”

Open **Quality › Core scenarios** to see scenarios, expected results, and their latest verification results by business function.

![Core scenarios and their latest verification results](https://static-docs.nocobase.com/studio-en-quality-scenarios-20261111-normal-2x.webp)

Agents update affected scenarios when they change a feature. Project tests add missing scenarios and revise outdated ones.

Scenarios live in `.nb-studio/scenarios/` in the tested repository, so they are reviewed and versioned with the code. When a special business rule needs to be added, you can also describe it on a task and an Agent updates the scenarios.

## Get started

Open the project’s **Quality** tab to see test results and outstanding findings. Use **Quality** in the sidebar to switch projects.

![Choose 7, 30, or 90 days to see test counts, changes in findings, and pass rate trends](https://static-docs.nocobase.com/studio-guide-en-quality-20261127-974c6ade0ca0.webp)

1. [Quality settings](settings.md): set triggers and dimensions. New projects have no automatic triggers.
2. If you have testing permission, select **Run test** to [choose the scope and start a test](runs.md).
3. [Read test reports](reports.md): check results and evidence, accept the delivery, and handle follow-ups.
4. [Quality standards](standards.md): look up each dimension's metrics and pass criteria.
