---
title: "Evaluations"
description: "NocoSupport checks how each of the Agent's skills does on real cases with fixed eval sets: see the results on the Evaluations page, compare them with the evaluation before, and run evaluations on the page or from the command line."
---

Before and after you change a skill or switch models, you can check how the Agent does with **Evaluations**. Each skill has a fixed **Eval set** made of cases drawn from real tickets, for example which tags triage should add, which questions auto-reply must hand to a person, and which sources the investigation must find. The eval sets are in `ai/evals/` in the code repository.

## The Evaluations page

See it in **System settings › AI › Evaluations**. Each eval set shows what it checks, its cases, and the results of each evaluation:

- **Pass rate**: the share of cases judged right in every round. An evaluation passes only when it reaches the threshold (for example 90%).
- **Single-attempt pass rate**: the share of rounds judged right, counting every round of every case together.
- **Size**: how many cases, and how many rounds each case runs.
- **Model** and **Skill** version: which model and which version of the skill the evaluation used.

Open an evaluation to see the result of each round of each case, and **Against the evaluation before**: when the model, skill version or eval set differs from the last time, it is marked, to help you tell where a change came from.

When the model is not available (a problem with its configuration, key or quota), the evaluation is marked **Unverified** and has no score.

![The Evaluations page, with each skill's latest pass rate and past evaluations](https://static-docs.nocobase.com/v3/apps/support/evaluations.webp)

## Run evaluations

People with the **Run evaluations** permission can start an evaluation on the Evaluations page: choose a model and how many rounds each case runs (1 to 10). By default, only supervisors have this permission.

Developers can also run it from the command line, for example:

```bash
pnpm nocobase app eval-triage --runs 3
```

Each skill has its own command: `eval-triage`, `eval-auto-reply`, `eval-grouping`, `eval-group-brief`, `eval-insight`, `eval-translation`, `eval-brief`, `eval-reply-draft`, `eval-assistant` and `eval-investigation`. The results also appear on the Evaluations page.

Evaluations call the real model and are billed by usage.

## When to evaluate

- **Before and after changing a skill**: run once before you change a skill in **System settings › AI › Skills**, and again after to compare.
- **Before and after switching models**: before you switch models on the [Agent page](agents.md#basics), run once with the new model.
- **After finding a problem**: developers can turn a mistake users found into a new case in the eval set, so it does not happen again.
