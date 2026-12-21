---
title: Manage runtimes
description: Manage execution capacity, tool availability, concurrency, and working directories.
---

A runtime provides coding tools, model sign-in, and execution resources. Use a separate container or virtual machine, isolated from Studio. For installation, see [Connect a runtime](../setup/shared-runtimes.md).

![The Runtimes list shows that high CPU usage has paused new work on build-01](https://static-docs.nocobase.com/studio-en-runtimes-20261220-cd700c43ab.webp)

For runner registration, logs, updates, and removal, see [nocobase-runner commands](../reference/runner.md).

## Choose the scope

| Scope | Eligible work | Connected by |
| --- | --- | --- |
| Shared | Tasks for all members | An administrator |
| Personal | Work requested on behalf of its owner | The member |

See [Personal runtimes](../join/personal-runtime.md) for member setup. Variables restricted to shared runtimes are not sent to personal runtimes.

When multiple runners report the same tool and model, the Agent list shows a single entry. Open a task’s run history to see which runner handled each step.

<span id="runtime-selection"></span>

## How Studio selects a runtime

For the first run, Studio considers runners the development owner can use. They must support the required tool and model and have a free slot.

**Account settings › Agent › Runtime preference** defaults to **Automatic**. If you choose **Personal runtimes first** or **Shared runtimes first**, runners of the other type usually wait an extra second before they can claim the work.

**How automatic selection scores runners**

Suppose runners A and B can both take a task. Studio multiplies each available resource percentage by its weight and adds the results. A higher score lets a runner claim the work sooner.

| Metric | Weight | A | B |
| --- | ---: | ---: | ---: |
| Free slots | 35% | 100% | 50% |
| Remaining tool quota | 30% | 80% | 40% |
| Available memory | 15% | 60% | 80% |
| Free disk space | 10% | 50% | 70% |
| Idle CPU | 10% | 80% | 90% |
| **Score** | | **81** | **57.5** |

- **Free slots** uses the lower of the runner’s and the tool’s free slot percentages. If half the runner’s slots are free but only a quarter of the tool’s slots are free, the score uses 25%.
- **Remaining tool quota** is relative to the configured limit. With a limit of 80% and usage of 60%, the remaining share is `(80 − 60) ÷ 80 = 25%`. Studio uses the lowest share across active quota windows.
- **Memory and disk** use the percentages of available memory and free space on the disk that holds the workspaces. Idle CPU is 100% minus CPU usage.

Runner A scores `100 × 35% + 80 × 30% + 60 × 15% + 50 × 10% + 80 × 10% = 81`. If a reading is missing or invalid, Studio calculates a weighted average using only the remaining metrics.

With **Automatic**, a runner can first claim a new task `(100 − score) × 10` milliseconds after it enters the queue. A waits 190 milliseconds and B waits 425 milliseconds, so A usually picks it up first.

**When later steps switch runners**

Later steps prefer the same runner so they can reuse the working directory and build cache. A task never runs on two runners at the same time.

| Original runner | What happens to the next step |
| --- | --- |
| All slots are busy, memory is low, or CPU is overloaded | After the step has queued for 90 seconds, another eligible runner can take over if the original runner still cannot accept it. |
| Offline, low on disk space, out of quota, or unable to run the required tool or model | Another eligible runner can take over without the 90-second wait. |

For example, development finishes on runner A, then an execution Agent on B takes over the review. Subsequent changes stay on B even when A becomes available again. If only the Lead Agent temporarily uses B, development still prefers A.

## Adjust tools and concurrency

Open runtime details to change its name, enabled coding tools, and maximum concurrency. Start with one slot when connecting a new runtime. Before increasing concurrency, check the machine’s available RAM against the [recommended RAM per concurrent session](../setup/hardware.md#runner-hardware-and-concurrent-sessions). Also account for project builds and model quotas.

Open **System resources** to check CPU usage, load, available memory, and free space on the disk that holds the workspaces. The orange marker on the disk bar shows the minimum free space. Only members with access to the machine can see these readings. Update older runners if they do not report resources.

![System resources shows the CPU load and when the runner will resume taking work](https://static-docs.nocobase.com/studio-en-resources-20261220-c0677c94a7.webp)

If a tool needs sign-in, sign in on the machine as the system user running the service, then check again. If it is not installed, check both the installation and the background service's PATH.

Select a quota figure to see usage and reset times. If a model is unavailable, expand the latest failure and open the run. After correcting the account or model configuration, the runtime owner can restore the model.

## Set resource thresholds

When memory or disk space runs low, or CPU load is too high, the runner stops accepting new tasks and build jobs. Work in progress continues. The runner resumes automatically when resources recover.

1. In **Runtimes**, open the runner and select **System resources**.
2. Under **Thresholds for new work**, turn each check on or off. As you edit a threshold, review the recovery conditions shown below it.
3. Select **Save thresholds**. You need permission to manage the runtime to change these settings.

For example, set the minimum available memory to 4 GiB and leave the usage limit at 90%. The runner pauses when available memory falls below 4 GiB or usage reaches 90%. The memory alert clears when at least 5 GiB is available and usage is at most 85%.

![Set the minimum available memory to 4 GiB and save the thresholds](https://static-docs.nocobase.com/studio-en-thresholds-20261220-3601cb3acd.webp)

| Resource | Default pause condition | Recovery condition |
| --- | --- | --- |
| Memory (on by default only on Linux) | Less than 2 GiB available or at least 90% used | At least 3 GiB available and no more than 85% used |
| CPU | One-minute load average per core reaches 1.5 and CPU usage reaches 85% | Load per core falls to 1.0 or less, or CPU usage falls to 75% or less |
| CPU without load averages | CPU usage reaches 90% in two consecutive reports | CPU usage falls to 75% or less |
| Disk | Free space falls below the runner’s local minimum | Free space reaches the minimum |

Set the disk minimum in GiB or as a percentage of capacity. **Restore defaults** resets all three checks and uses the runner’s local `min-free-disk` setting again.

## Inspect and maintain

On the runtime machine, check status, stop, or start the service. Stopping interrupts active work:

```bash
nocobase-runner status
nocobase-runner stop
nocobase-runner start
```

If tools work in your terminal but are missing from the service, reinstall the service from that terminal:

```bash
nocobase-runner service install
```

If **Status** shows **Paused**, check the reason beside it. For **Low disk**, compare free space with the minimum in **System resources**.

Open **Workspaces** and filter by status. Push any changes you want to keep to the remote repository before cleaning up.

Runners can update automatically. To update manually, run `nocobase-runner update`.

## Remove a runtime

Revoke its credential before deleting it. Run history remains. Run `nocobase-runner uninstall` on the machine to remove its background service and program. Register a replacement machine with a new credential.
