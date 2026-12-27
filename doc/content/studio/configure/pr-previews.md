---
title: PR Previews
metaDescription: Configure how PR preview builds are created via Agents or CI, open and retry preview deployments, and skip previews when not needed.
---

With PR Previews enabled, Studio automatically deploys a live, accessible preview application for every open pull request and surfaces the preview link and initial credentials right on the task page. Product managers, stakeholders, and engineers can test real behavior before merging. Each repository's preview build method is independent of its [Checks](checks.md) source.

![Open a PR preview from a task or copy the preview application's initial account credentials](https://static-docs.nocobase.com/studio-en-preview-20261218-4281944573.webp)

## Choose a build method

Open **Settings › Code repositories** in your project, click **Edit** on the **Preview environment** row of the target repository, choose a build method, and save:

| Build method | Best for | How previews are published |
| --- | --- | --- |
| Agent build | Projects without CI or teams that want the Execution Agent to verify the preview itself | The Agent packages the app using the directory, build command, and artifact path in the repository's `README` or `AGENTS.md`, then publishes with `nb-studio deploy --preview --file <package-path>` |
| CI build | Repositories already running GitHub Actions, Jenkins, or another CI pipeline | CI builds the deployment package for each PR and publishes via the CLI using a repository CI key (which can reuse your external CI check key) |
| Do not build | Libraries, scripts, or repositories that do not need a live preview app | Studio does not create preview applications for this repository |

![Choose the preview build method independently under Preview environment](https://static-docs.nocobase.com/studio-guide-en-preview-20261127-ad12d3e0f876.webp)

When a task creates a preview application for the first time using **Agent build**, the task initiator must have permission to create applications. If the target preview hosted environment reports its runtime platform and Node.js version, Studio automatically generates build commands for that target architecture—keep the `--target` and `--node-version` flags even when your CI runner runs on a different operating system or architecture.

## Publish previews from CI

### GitHub Actions

1. Select **CI build** and switch to **GitHub Actions workflow**. Choose the PR trigger events and target preview hosted environment, enter the application directory (`.` for the repository root, or a relative path like `apps/shop`), and confirm the application ID.
2. Give the generated prompt to a coding agent with repository write access, or expand the manual setup to add the workflow file under `.github/workflows/`. Save the repository CI key as `NB_STUDIO_API_KEY` in the repository's Actions secrets.
3. Open or update a PR. Once the build publishes, inspect the deployed application and commit under the repository's **Build history**.

![View the repository CI key and pipeline configuration under CI build](https://static-docs.nocobase.com/studio-guide-en-ci-build-20261127-a2f2cc4abfa1.webp)

### Jenkins or other CI

1. Switch to the **Other CI** tab and copy the build-and-publish snippet into your PR pipeline. Configure `NB_STUDIO_URL` and `NB_STUDIO_API_KEY`, install `nb-studio` on the runner, and authenticate:

   ```sh
   printf '%s' "$NB_STUDIO_API_KEY" | nb-studio login --server "$NB_STUDIO_URL" --api-key-stdin
   ```

2. Set `PR`, `SHA`, and `CI_RUN_URL` to the pull request number, latest commit SHA, and build log URL respectively. The script reports the build status first and checks with Studio whether the PR actually requires a preview.
3. Place your project's build command inside the conditional branch (for example, `pnpm build --target linux-arm64-musl --node-version 24 --tar` for an Alpine Linux ARM64 preview host running Node.js 24, pointing `--file` to `storage/exports/dist.tar.gz`). Keep the conditional check intact so CI skips building and deploying whenever Studio marks the preview as skipped.

<span id="pr-previews"></span>

## Open and retry previews

**Verify in a live preview**:

1. Open the task's **Code & previews** tab and locate the target PR.
2. Confirm that the deployed preview commit matches the PR's latest commit; if new commits were pushed, wait for the updated build before testing.
3. Open the preview application. If login is required, members with task edit permission can click **Account** on the PR row at the top of the task to copy the initial administrator credentials.

Walk through the delivery report inside the preview app, then head back to [Accept and merge](../use/accept.md) to approve or request changes. Under **Agent build**, when a task requires a preview, the Agent packages locally verified plugins and sample data, deploys the preview, and signs in to verify it. Studio requires every open PR linked to the task to have an up-to-date preview for its latest commit before the task can be submitted for acceptance.

**Idle sleep and automatic cleanup**: Idle preview applications automatically stop or enter dormancy to free host memory and wake on the next visit (waking from dormancy takes slightly longer because extracted files are prepared again). Once a PR is merged or closed, its preview application is cleaned up automatically—see [Environments](../admin/environments.md#preview-lifecycle) for lifecycle policies.

**Troubleshoot and retry deployments**: If a preview deployment fails, open **Code & previews** to check the error. If an environment variable is missing, add it and retry. If you just switched build methods, upload a fresh package using the new method. With **Agent build**, you can also pass the task ID to an Agent in a private session to publish or retry, or run `nb-studio preview status` and `nb-studio preview retry` from the CLI (see [nb-studio CLI](../reference/cli.md)).

## Skip previews

For documentation edits, internal refactors, or other changes that do not need a running preview application, skip previews per task or per PR:

- **Skip by task**: Any member with task edit permission can enable **No preview required** in the task's properties (any existing preview remains available). Under **Agent build**, submitting for acceptance no longer requires an up-to-date preview. Under **CI build**, the generated workflow automatically skips building and deploying on the next trigger (if a single PR is linked to multiple tasks, enabling this option on any one of them causes CI to skip).
- **Skip by PR**: Add the `no-preview` label to the pull request on your Git platform, and the CI pipeline will skip building a preview for that PR as well.
