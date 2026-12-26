---
title: Hardware and capacity planning
metaDescription: Size CPU, RAM, and disk for the Studio server and Runner hosts in local trial or multi-host team deployments, including concurrent sessions and preview apps.
---

Right-sizing CPU, memory, and disk for your Studio server and Runner hosts prevents parallel builds from competing for resources, concurrent sessions from hitting memory limits, and preview apps from stopping unexpectedly. Studio's resource load centers on two workloads: parallel coding and builds on Runner hosts, and hosted preview and test applications on the Studio server.

## Local trial sizing

The [quick local trial](quick-try.md) runs Studio, PostgreSQL, a local Git server (Gitea), and a personal Runner on one computer.

- **Recommended starting point**: Set the Runner's **Max concurrency** to **2** and reserve at least **8 GB** of available RAM for concurrent sessions.
- **System headroom**: Leave additional memory beyond those sessions for the OS, Docker containers, and any preview applications you open.
- **Measure before scaling**: Run a representative development task and open its preview before raising concurrency, checking remaining free memory and CPU load first.

## Multi-host team deployment

For production team use, deploy the Studio server and Runner hosts on separate machines or isolated VMs so builds and tests never degrade platform responsiveness:

| Host role | Recommended starting CPU | Recommended starting RAM | Recommended starting disk |
| --- | --- | --- | --- |
| Studio server | 4 vCPU | 16 GB | 100 GB+ |
| Runner host (each) | 16 vCPU | 32 GB | 200 GB+ |

### Studio server sizing

Studio handles the web UI, task orchestration, build artifact storage, and hosted preview applications:

- **Memory**: Reserve capacity for the peak number of preview and test applications running simultaneously. If PostgreSQL runs on the same host, budget separately for database cache memory.
- **Disk**: Account for retained build artifacts, preview working directories, uploaded attachments, and logs. As your team grows, offload attachments and artifacts to object storage—see [File and artifact storage](../reference/storage.md).

<span id="runner-hardware-and-concurrent-sessions"></span>

### Runner concurrency planning

Runners execute coding tools, install dependencies, compile projects, and run automated tests—they carry the bulk of the compute load:

- **Starting spec and memory ratio**: Start each shared Runner host at **16 vCPU, 32 GB RAM, and 200 GB+ SSD**, budgeting **4 GB of RAM per concurrent session** while keeping 3–6 GB free for the OS and system services.
- **Disk and cache reuse**: Parallel builds across projects share a bare Git repository cache and a hard-linked `.pnpm-store`, while built-in scheduled garbage collection prunes expired artifacts. A 200–300 GB SSD supports sustained team operation. Runners also support [automatic overload pausing](../configure/runtimes.md#resource-overload) on CPU, memory, and disk thresholds.
- **OS-level tuning**: On shared Linux production runners, configure cgroup memory guardrails, `OOMPolicy=continue`, ZRAM, and thread limits—see [Runtime tuning](../configure/runtime-tuning.md).

## Preview and test application overhead

When hosting PR previews or test environments on the Studio server, add application runtime memory on top of your baseline:

- **PR preview apps**: Budget **about 500 MB of RAM per running preview** (actual usage varies with application modules and data volume). Eight concurrent previews consume roughly 4 GB of RAM on their own.
- **Stopped previews and disk**: Stopping an idle preview frees process memory immediately, while retained build artifacts and working files remain on disk.
- **Test environments**: If the same server hosts project test environments, budget separately for peak memory during test runs. You can adjust concurrency limits and idle timeouts—or move test apps into dedicated Docker containers—under [Hosted environments](../admin/environments.md).
