---
title: Checks
metaDescription: Choose PR check sources for each repository, configure branch automation rules, and report external CI results and build logs to Studio.
---

Before code is merged, Studio brings automated check results and build logs from the linked pull request directly onto the task page so the owner can review everything in one place. Each repository's check source is configured independently from its [PR Previews](pr-previews.md) build method, letting you combine Studio with whatever CI infrastructure your team already runs.

## Choose a check source

Open **Settings › Code repositories** in your project, click **Edit** on the **Checks** row of the target repository, choose a check source, and save:

| Check source | Best for | How results reach Studio |
| --- | --- | --- |
| Agent self-check (default) | New repositories or projects without dedicated CI yet | The Execution Agent runs project check scripts and reports results via `nb-studio check report` |
| Code-host CI | Repositories that already run GitHub Actions, GitLab CI, or another supported host pipeline | Studio reads check statuses directly from the linked PR or MR |
| External CI | Checks running in a separate CI system such as Jenkins | The pipeline reports statuses and build log URLs to Studio as it runs |

![Select GitHub Actions as the check source on a repository](https://static-docs.nocobase.com/studio-guide-en-checks-20261127-a6340eebb255.webp)

## Branch automation rules

Under **Branch rules** on the same repository card, control how Studio reacts automatically to check results and merge conflicts:

- Whether failing required checks automatically wake the Lead Agent to arrange a fix.
- Whether passing all checks automatically advances the task to the next step.
- Whether merge conflicts on a PR automatically trigger conflict resolution.
- Which checks are marked as **Advisory**—advisory check failures do not block normal merging in Studio, whereas any check not listed as advisory is treated as required.

Your code host's native branch protection rules always remain in effect. If you turn off automatic wake-up, comment on the task whenever you want to prompt the Lead Agent to continue.

## Report results from external CI

After selecting **External CI** under **Checks**, you can copy the setup prompt in the panel for a local coding agent to update the repository automatically, or expand the manual setup steps. Using Jenkins as an example:

1. Generate a repository CI key in the panel (shown only once, valid for 90 days by default). In Jenkins, create a **Secret text** credential available to the pipeline with the ID `nb-studio-api-key`.
2. Commit the generated `ci/nb-studio-check.sh` script to the repository and integrate the generated `Jenkinsfile` environment variables and check stages into your existing pipeline: point `NB_STUDIO_URL` at a Studio URL reachable from the CI runner, and load `NB_STUDIO_API_KEY` from the Jenkins credential you created. If the CLI is missing on the runner, the script automatically downloads and installs a matching version of `nb-studio` from `NB_STUDIO_URL`.
3. Update each stage with your project's actual test command, giving each check you want displayed separately in Studio its own name. For example, to report a check named `test`:

```bash
sh ci/nb-studio-check.sh test pnpm test
```

The script reports `pending` before running the command, then reports success or failure based on the exit code along with a link to the Jenkins build log. Commit your changes, run the PR pipeline, and open the task's **Code & previews** tab to verify that `test` appears on the latest commit (**Not reported yet** indicates that the configured source has not pushed a result yet).

For other standalone CI systems, switch the panel to **Other CI**, keep the same reporting script, and pass the job log URL via `BUILD_URL`. If the CLI cannot auto-detect the repository or commit in your CI environment, pass `--repository` and `--sha` explicitly to `nb-studio check report` inside the script.
