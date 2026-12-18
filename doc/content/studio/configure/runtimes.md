---
title: Manage runtimes
description: Manage execution capacity, tool availability, concurrency, and working directories.
---

A runtime provides coding tools, model sign-in, and execution resources. Use a separate container or virtual machine, isolated from Studio. For installation, see [Connect a runtime](../setup/shared-runtimes.md).

![Runtime connectivity, scope, and capacity](https://static-docs.nocobase.com/studio-en-runtimes-20261111-normal-2x.webp)

For runner registration, logs, updates, and removal, see [nocobase-runner commands](../reference/runner.md).

## Choose the scope

| Scope | Eligible work | Connected by |
| --- | --- | --- |
| Shared | Tasks for all members | An administrator |
| Personal | Work requested on behalf of its owner | The member |

See [Personal runtimes](../join/personal-runtime.md) for member setup. Variables restricted to shared runtimes are not sent to personal runtimes.

When several machines report the same tool and model, the Agent list shows one entry. Studio assigns development work to an eligible runtime available to the task owner. Open the run in the task history to see the model and runtime used.

## Adjust tools and concurrency

Open runtime details to change its name, enabled coding tools, and maximum concurrency. Start with one slot when connecting a new runtime. Before increasing concurrency, check the machine’s available RAM against the [recommended RAM per concurrent session](../setup/hardware.md#runner-hardware-and-concurrent-sessions). Also account for project builds and model quotas.

Open **System resources** to check CPU usage, load, memory, and the last report time. Only members with access to the host can see these figures. Update older runners if they do not report resources.

![Check CPU and memory before increasing concurrency](https://static-docs.nocobase.com/studio-en-resources-20261218-6906931b20.webp)

If a tool needs sign-in, sign in on the machine as the system user running the service, then check again. If it is not installed, check both the installation and the background service's PATH.

Select a quota figure to see usage and reset times. If a model is unavailable, expand the latest failure and open the run. After correcting the account or model configuration, the runtime owner can restore the model.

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

Runners can update automatically. Use `nocobase-runner update` for a manual update. Working directories and run history help diagnose disk usage and unpushed changes. Preserve required changes before cleaning directories.

## Remove a runtime

Revoke its credential before deleting it. Run history remains. Run `nocobase-runner uninstall` on the machine to remove its background service and program. Register a replacement machine with a new credential.
