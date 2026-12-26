---
title: How a request gets done
metaDescription: Follow supplier scoring and tiers end to end in Studio, from clarifying business rules and HTML prototypes to cross-model review, preview acceptance, and release.
---

Getting reliable, high-quality output from an Agent team in Studio is not about handing everything off and hoping the AI guesses right. It comes down to **clear boundaries between people and AI**:

- **What AI does well**: reading existing codebases, drafting technical designs, writing frontend and backend code with automated tests, running checks, performing independent cross-model reviews, and iterating quickly from concrete feedback.
- **What humans must own**: defining business goals and scope, signing off on UI prototypes and interaction details, deciding rule exceptions, testing in the live preview as real business roles, and deciding when to ship.

Follow purchasing lead Jordan as they add **Supplier scoring and tiers** to a supplier management app—a realistic workflow designed to keep rework to a minimum.

::figure request-lifecycle | From clarifying rules and prototypes to shipping a release, every decision and execution stays attached to the same task

## Clarify the request

This step has the biggest impact on the final outcome. Dropping a vague prompt like "build supplier scoring and approvals" forces Agents to invent missing rules and layouts on their own, leading to expensive rework at acceptance time.

Before starting development, align on three things with a Runner Agent in **My Sessions** (following the same approach as [Continuous development and collaboration](../../manual/agent/workflow.md#align-on-scope-and-prototype-in-html) in the NocoBase manual):

1. **Scope by business loop and state business facts, not implementation details**: You do not need to design database tables or APIs for the Agent, but you should settle who uses the feature, how rules are calculated, how edge cases behave, whether historical data is affected, and what counts as passing acceptance. Jordan confirms:
   - **Scoring weights**: 40% on-time delivery, 40% quality pass rate, and 20% price, mapped to tiers A, B, and C.
   - **Default rule for new suppliers**: New suppliers with no order history start at tier B and are re-tiered by score after three months of cooperation.
   - **Scope boundary**: Approval checks apply only to new orders for tier C suppliers; historical orders are not re-triggered for approval.
2. **Build a single-file HTML prototype first for UI work**: Table columns, tier badge placement, and filter interactions are hard to align on through text alone. Ask the Agent to produce a single-file HTML prototype and open its interactive **Page preview** directly inside the Studio session or task attachment (see [Knowledge Base](../project/knowledge-base.md)). Refine information density and interactions against a real interface before any production code is written.
3. **Review the task description before starting**: Once the rules, prototype, and acceptance scenarios are settled, have the Agent organize them into task **PUR-23, Supplier scoring and tiers**. Jordan reviews the details and clicks **Start** to hand execution to the Lead Agent.

![Runner Agent turns confirmed rules and prototypes into a task for review before starting](https://static-docs.nocobase.com/v3/studio/sessions-active-en-20261225.webp)

For smaller, well-defined requests, you can also create a task directly from a form. See [Raise a request](../use/raise-a-request.md).

## Design and rule confirmation

When a change touches data models, cross-module behavior, or permissions, the Lead Agent first assigns an Agent strong at architectural reasoning to write an implementation plan. That Agent reads the purchasing policy and scoring sheet from the Knowledge Base to determine which modules to update and how to reuse NocoBase's built-in approval capabilities rather than coding blindly.

![The Lead Agent assigns design to a reasoning-focused Agent with business docs and verification criteria](https://static-docs.nocobase.com/studio-en-req-dispatch-20261111-normal-2x.webp)

**AI stops and asks when it hits a business rule gap**: During design, the Agent notices that the existing purchasing policy only states "orders over $50,000 require purchasing manager approval" and says nothing about smaller orders under $50,000 for tier C suppliers. Instead of guessing, the Lead Agent moves the task to **Blocked** and surfaces a **Needs you** card at the top of **My Tasks**.

Jordan replies with a clear business decision (if you are unsure about a trade-off, ask the Agent to list options with pros and cons before deciding):

> All orders from tier C suppliers require approval, regardless of amount. Other suppliers continue to follow the amount threshold.

![The Needs you card lists the business rule awaiting confirmation from the owner](https://static-docs.nocobase.com/studio-en-req-blocked-20261111-normal-2x.webp)

As soon as Jordan replies, the Lead Agent resumes the task and dispatches implementation to an Execution Agent.

## Development

The Execution Agent works in an isolated workspace and task branch on a runtime. It builds on NocoBase's data, permissions, and approval capabilities to implement score calculation, supplier list updates, and order approval checks, adds automated tests, and opens a PR.

![Task details show active execution status, delivery notes, and full collaboration activity](https://static-docs.nocobase.com/v3/studio/task-detail-en-20261225.webp)

As soon as the PR opens, the repository's configured automated checks run. If the first test run catches that "new suppliers have an empty tier instead of defaulting to tier B", the Lead Agent sends the failure logs straight back to the Execution Agent until every check passes—no human babysitting a terminal required.

## Review and acceptance

Once automated checks pass, the Lead Agent assigns a model from **another provider** to run an independent cross-model review of the PR, focusing on scoring formulas, permission escalation risks, edge cases, and test coverage to catch single-model blind spots.

![The Execution Agent fixes issues found by checks and a model from another provider completes an independent review](https://static-docs.nocobase.com/studio-en-review-thread-20261111-normal-2x.webp)

After checks and review both pass, the task moves to **In Review**, accompanied by a delivery report summarizing business changes, verification results, and any unverified items.

![The delivery report summarizes business changes and verification results so the owner can merge or send back](https://static-docs.nocobase.com/studio-en-req-accept-20261111-normal-2x.webp)

**Passing automated tests does not guarantee the business behavior is right—always verify in the live preview yourself**:

1. **Test core flows in the PR preview**: Open the live PR preview directly from the task page and confirm the interface matches the approved HTML prototype (see [PR previews](../configure/pr-previews.md)).
2. **Switch to real business roles to check permissions**: Do not just click around as an administrator and hit merge. Jordan signs in as a regular buyer to submit a $10,000 test order for a tier C supplier (confirming it routes to purchasing manager approval) and a $10,000 order for a tier A supplier (confirming it goes straight through), then checks whether restricted roles can view or edit score fields.
3. **Send back with concrete facts**: If anything behaves unexpectedly, click **Send back** and state four details—**which account you used, what steps you took, what you actually saw, and what you expected**. Avoid vague notes like "this is wrong"; factual feedback usually lets the Agent fix the issue in a single pass.

![The PR preview card shows build status, preview link, and login credentials](https://static-docs.nocobase.com/studio-en-req-preview-20261111-normal-2x.webp)

Once everything checks out, Jordan clicks **Merge**. The PR merges into the main branch and the task automatically moves to **Done**. See [Accept and merge](../use/accept.md) and [Follow progress](../use/follow-progress.md) for details.

## Release and knowledge capture

After the merge, repository CI deploys the latest changes to the test environment. In **Releases**, the project lead reviews pending tasks and includes this work in **v1.4.0**. Once the team deploys **v1.4.0** to its own production server and records the production version back in Studio, the request is clearly tracked as live. See [Releases](../release/overview.md).

![Releases connects the test environment, v1.4.0, and the production version record](https://static-docs.nocobase.com/studio-en-supplier-releases-20261111-normal-2x.webp)

Meanwhile, the confirmed rule ("all tier C supplier orders require approval regardless of amount") and the source of the scoring weights are written to [Project Memory](../project/project-memory.md) and merged with the PR, while long-term policies and reference documents live in the [Knowledge Base](../project/knowledge-base.md). The next time someone requests "adjust payment terms by supplier tier", the Agent team reuses these rules automatically—even if the task owner or underlying model changes.

![Project Memory stores the tier C approval rule and the source of the scoring weights](https://static-docs.nocobase.com/studio-en-supplier-memory-20261111-normal-2x.webp)
