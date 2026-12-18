---
title: PR checks and code review
description: Follow check results, Agent reviews, and merge conditions.
---

Before delivery, the Lead Agent arranges verification and code review according to the project's skills. The task owner reads the delivery report and decides whether to merge.

## Follow checks

Open **Code & previews** on the task to see each PR's check source, results, and log links. The repository selects the source: code-host CI, external CI, or Agent self-check. See [Configure repository checks](../configure/checks.md).

![PR check results on a task](https://static-docs.nocobase.com/studio-en-req-preview-20261111-normal-2x.webp)

Open the log of a failed required check. If automatic handling is enabled, the Lead Agent arranges a fix. The owner can also [send an issue back for repair during acceptance](../use/accept.md). Failed reference checks allow a normal merge in Studio.

## Arrange review

The Standard workflow prefers a suitable, available reviewer from another vendor. It can use a model from the same vendor when no suitable alternative is available. Skills such as `studio-review` define review criteria and finding severity. See [Skills](skills.md).

The Lead Agent returns blocking findings to the implementer. Unrelated problems should be recorded with their impact and evidence, then scheduled separately.
After review, the owner verifies the result. For merge requirements and actions, see [Accept a task](../use/accept.md).
