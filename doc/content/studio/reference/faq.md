---
title: FAQ and troubleshooting
metaDescription: Start with your local Coding Agent for fast diagnostics, and troubleshoot common Studio issues across installation, sign-in, runtimes, concurrency, Git platforms, and previews.
---

When you hit an error, a stuck task, or a broken preview, start by letting a Studio-connected local Coding Agent inspect live status and logs—then use the scenario checklists below to pinpoint the root cause.

## Ask your local Coding Agent first

If you have set up local operations as described in [Operate Studio with a local Agent](../admin/local-agent-ops.md) (or connected `nb-studio` per [Use in a local Coding Agent](../join/local-agent.md)), you do not need to hunt through pages and terminal windows manually. Send the error symptoms, task key, and copied **Request ID** directly to your local Coding Agent so it can query task state, recent runs, runtime health, and redacted diagnostic logs via `nb-studio` (never paste passwords, tokens, or secrets into prompts):

```prompt
Task PM-12 is stuck queued on a runner, and the error toast showed request ID req_xxx. Use nb-studio (see https://docs.nocobase.com/studio/reference/cli) to inspect this task, the relevant runtimes, and recent runs, then explain why it is blocked and what I should do next.
```

For complex issues spanning both the Studio server and runners, combine diagnostics in three steps:

1. Click **Copy request ID** in the error details and note the task key, runtime name, and timestamp.
2. Export an automatically redacted server and runtime log bundle from **Settings › Diagnostics › Logs** or via `nb-studio logs export` (see [Diagnostic logs](../admin/logs.md)).
3. Merge the logs chronologically by request ID with `nb-studio logs timeline`, then hand the resulting `timeline.jsonl` to your local Coding Agent for analysis.

## Installation and sign-in

| Symptom | What to check and how to fix |
| --- | --- |
| Domain loads without showing the sign-in page | Verify the URL includes `/main/` (such as `https://studio.example.com/main/`), and check container health and reverse proxy forwarding rules. See [Deploy Studio](../setup/install.md) |
| Initial admin account cannot sign in | Double-check the `INITIAL_ADMIN_USERNAME` and password set during first initialization; editing those environment variables later does not reset an existing account |
| Container restarts repeatedly | Run `docker compose logs --tail=100 studio` and check `config.yml` syntax, database connectivity, and write permissions on the `storage` directory |
| CLI remains signed out after browser approval | Keep `nb-studio login` running in your terminal until approval completes in the browser; if the code expires, rerun the command for a new code |
| Invitation shows **Email not sent** | Copy the invitation link from the dialog to onboard the member right away, then verify `app.publicOrigin`, `mailers`, and `users.invitations.mailer` in `config.yml`. See [Notifications](../admin/notifications.md#invitation-email) |
| Some advanced menu entries are missing | Confirm your account has the required role and page permissions in the target project (see [Members and roles](../admin/members-and-roles.md)). Access to the Quality workspace also depends on your Studio instance configuration and project access—see [Quality management](../quality/overview.md) |

## Runtimes and concurrency

| Symptom | What to check and how to fix |
| --- | --- |
| Runtime shows **Offline** | Run `nocobase-runner status` on the runner as the service's system user to check the background daemon, network connectivity, and Studio URL |
| Coding tool missing or signed out | Switch to the service's system user, install and sign in to the coding tool, then re-detect tools from Studio's **Runtimes** page |
| Tool works in terminal but not in the background service | From a terminal where the tool works, rerun `nocobase-runner service install` to re-capture `PATH` and proxy variables |
| Task stays in **Backlog** instead of progressing | Click **Start** to hand it off to the Lead Agent, and check predecessor tasks, project initialization status, and queue reasons |
| Task stays queued while other runners are idle | Open the **Agent queue** view in [My tasks](../use/my-tasks.md#agent-queue) to see the wait reason—check whether the original runner is full, another step of the same task is still running, or any online runner has the required tool and model signed in. See [Runtime tuning](../configure/runtime-tuning.md) |
| Runner is online but shows **Paused** | Check for **Low disk**, **Low memory**, or **High CPU** tags beside the status and follow recovery guidance in [Runtime tuning](../configure/runtime-tuning.md). For low disk space, reclaim old workspaces with `nocobase-runner gc`. Dedicated team runners should have at least **16 vCPU / 32 GB RAM / 200 GB+ disk**; local trials should start at **concurrency 2 / 8 GB RAM** (see [Hardware and capacity planning](../setup/hardware.md)) |
| Coding tool quota exhausted or rate-limited | When a reset time is reported, the task waits automatically. After three consecutive rate-limit failures, the task owner can continue, switch Agents, or switch runtimes; unpushed code remains safely in the original runner's workspace. See [Follow progress](../use/follow-progress.md) |

## Git platforms and previews

### GitHub, GitLab, and repository permissions

- **Webhook errors on private networks**: If your Git platform cannot call back to a private Studio address, disable webhooks for that connection under **Settings › Integrations › Git** so Studio polls every minute instead.
- **New repository missing from the list**: Check whether your GitHub App is installed with **All repositories** access or has the new repository explicitly selected, then link it in [Project settings](../project/settings.md).
- **Personal Git account cannot push PRs**: If a linked personal account has read-only access or its authorization has expired, write operations fail directly instead of silently falling back to the team connection. Grant write access, re-authorize the account, or unlink it to use the team connection instead.
- **Git or CLI login on the runner host is ignored**: For repositories connected in Studio, Agents only use **personal Git authorization → team/organization connection** and never the runner host's local login. Local runner credentials apply only to unconnected repositories or sessions without a project; see [Git credential order](../configure/git.md#git-credential-order).

| GitLab symptom | What to check |
| --- | --- |
| Saving the connection says the token cannot see the group | Compare the GitLab deployment subpath and full group path spelling against the repository URL; verify the token's owning group, expiration date, and `api` scope |
| Connection looks healthy, but checkout fails with `HTTP Basic: Access denied` | Expand the connection card's repository list to verify which connection and clone method the project uses; if personal Git authorization is active, also check that personal account's access to the private repository |
| Task reports platform CLI not found (e.g., `glab: command not found`) | On the runner that executed the task, verify the CLI as the service's system user and rerun `nocobase-runner service install` to refresh the service `PATH` |
| Check failed, but job logs cannot be read | Confirm the failure came from GitLab CI and that the project path, MR number, and account have permission to read pipelines. You can verify directly on the runner using `glab ci get --merge-request <mr-number> -R <repo-path>` and `glab ci trace <job-id> -R <repo-path>` |
| Manually linking an MR fails to read the MR or shows no checks | Verify the repository path and MR number, and confirm Studio's GitLab connection has permission to read both the MR and its pipelines |

For token scopes on other platforms, SSH key testing, credential precedence, and personal authorization toggles, see [Git platform integrations](../configure/git.md).

### Checks, PR previews, and delivery

- **No check results appear**: Verify the repository's configured check source—code-host CI, external CI, and Agent self-checks operate independently and do not mix results. See [Repository checks](../configure/checks.md).
- **No PR preview is created**: Make sure **No preview environment** is not checked on the task and the PR does not carry the `no-preview` label, then check the repository build mode, build records for the latest commit, and CI-to-Studio connectivity. See [PR previews](../configure/pr-previews.md).
- **Deployment fails with `BUILD_TARGET_MISMATCH`**: The uploaded build artifact does not match the target hosted environment's OS/architecture or Node.js version. Rebuild for the target platform and Node.js version shown in the error and upload again.
- **PR is merged, but the task is not completed**: Wait for the next webhook or poll cycle and confirm all PRs linked to the task are merged. Resolve any merge conflicts, draft state, or failing required checks first.
- **Deployment stays awaiting approval or the production version is outdated**: Protected environments require approval from an environment approver. After deploying to production, record the production release on the project's Releases page to update delivery status—see [Releases overview](../release/overview.md).
