---
title: What is Studio
metaDescription: NocoBase Studio is a team AI development governance platform that coordinates coding agents like Claude Code, Codex, and OpenCode across design, coding, testing, review, and release delivery.
---

NocoBase Studio is a team AI development governance platform. It brings coding agents, project management, code review, quality testing, and release delivery into one shared workflow so product and engineering teams can build and maintain business applications under consistent standards.

![Studio coordinates Agents across applications as new requests and feedback enter the task workflow](https://static-docs.nocobase.com/studio-en-architecture-20261119-61e212f336.svg)

## Core capabilities

Local coding agents speed up individual work, but when a team maintains multiple applications over time, isolated sessions lead to unclear requirements, repeated handoffs, drifting standards, and lost context. Studio turns individual AI coding into structured team delivery through four capabilities:

- **Multi-agent delivery**: Connect coding tools such as Claude Code, Codex, OpenCode, and Pi alongside models from multiple providers. The Lead Agent routes design, implementation, testing, and independent cross-model reviews by strength.
- **End-to-end visibility**: Members raise requests from **My Sessions** or the task list. Discussions, agent handoffs, run logs, PR checks, preview apps, and delivery reports stay attached to a single task.
- **Continuous quality management**: Run automated live tests on core business scenarios across six dimensions—functionality, permissions, security, performance, code quality, and user experience—and automatically file issues as follow-up tasks.
- **Shared standards and delivery insights**: Codify engineering and review practices in **Skills**, capture domain rules in **Knowledge Base** and **Project Memory**, and track throughput and model spend with efficiency and usage analytics.

<figure class="map concept-map" aria-label="Projects organize tasks and repositories; Agents and runtimes execute the work; Skills, Knowledge Base, and Project Memory provide shared context">
<div class="row"><div class="box brand"><b>Projects</b><span>Organize tasks, repositories, and team resources</span></div></div>
<div class="down">Tasks and repositories belong to the same project</div>
<div class="row c2"><div class="box human"><b>Tasks</b><span>Requirements, owners, progress, and deliveries</span></div><div class="box"><b>Repositories</b><span>Code, PRs, and releases</span></div></div>
<div class="down">The Agent team executes tasks and submits code changes</div>
<div class="row c2"><div class="box agent"><b>Agents</b><span>The Lead Agent assigns; Execution Agents complete steps</span></div><div class="box agent"><b>Runtimes</b><span>Provide coding tools, models, and compute</span></div></div>
<div class="row"><div class="box knowledge"><b>Skills · Knowledge Base · Project Memory</b><span>Supply standards, domain docs, and project context</span></div></div>
</figure>

## How people and Agents divide the work

In Studio, people set product direction, confirm key rules, accept deliveries, and decide when to ship. The Agent team handles design proposals, coding, automated verification, bug fixes, and independent code review.

::figure roles | People own decisions and acceptance; the Lead Agent coordinates Execution Agents to complete tasks

Whenever a business rule or trade-off needs a human call, the Lead Agent pauses the step and asks the owner directly. Once automated checks and an independent review pass, it compiles a delivery report for acceptance. See [How a request gets done](intro/how-a-request-gets-done.md) for a full walkthrough.

## Relationship with NocoBase

Studio orchestrates the Agent team that builds and ships applications, while the applications themselves run on [NocoBase](../manual/index.md). NocoBase provides shared application foundations—users, permissions, organizational structures, approvals, and file storage—so Agents can focus on your business logic and UI.

<figure class="map studio-architecture" aria-label="Your team uses Studio to coordinate Agents building business applications on NocoBase">
<div class="row"><div class="box team"><b>Your team</b><span>Raise requests · Confirm rules · Accept &amp; release</span></div></div>
<div class="down">Drive tasks through Studio</div>
<div class="delivery"><div class="delivery-title"><b>NocoBase Studio</b><span>Manage development &amp; delivery</span></div><div class="row c2"><div class="box"><b>Lead Agent</b><span>Assign steps · Track results · Escalate decisions</span></div><div class="box"><b>Execution Agents</b><span>Design · Develop · Test · Review</span></div></div><div class="delivery-tools">Projects &amp; tasks · Git &amp; CI/CD · Skills &amp; Project Memory</div></div>
<div class="down">Build, verify, and ship</div>
<div class="application"><div class="app-title"><b>Your business app</b><span>Domain features &amp; UI</span></div><div class="core-base"><b>NocoBase</b><span>Data · Permissions · Approvals · Files</span></div></div>
</figure>

## Editions

Both Studio and the applications it builds can be self-hosted on your own infrastructure. Your organization keeps full ownership of code, credentials, and data, and can use any supported coding tools and models.

| Edition | Best for |
| --- | --- |
| Community Edition (CE) | Free to use. Includes Standard and Lightweight workflows and core team delivery, with task owners accepting deliveries. |
| Professional | Adds [multi-role collaboration](use/multi-role-workflow.md) and custom workflows, allowing separate requesters and task owners. |
| Enterprise (EE) | Includes everything in Professional plus continuous [quality management](quality/overview.md): core scenario management, six-dimension live testing, and quality trend tracking. |

## Next steps

- [Quick local trial](setup/quick-try.md): Spin up a local Studio Community Edition environment on your laptop in minutes.
- [Production deployment](setup/install.md): Deploy Studio on your own server and set up local agent operations.
- [How a request gets done](intro/how-a-request-gets-done.md): Follow an end-to-end example from request to release.
- [My Sessions](join/runner-agent.md): Discuss requirements with Runner Agent in the browser and turn them into tasks in one click.
