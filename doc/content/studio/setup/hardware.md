---
title: Hardware requirements
description: Size CPU, memory, and storage for Studio and its runners, accounting for concurrent sessions and running preview applications.
---

## Local trial on one machine

The [one-command install](install.md#install-with-one-command) runs Studio, PostgreSQL, a local Git server, and a runner on your computer. Start with the runner’s maximum concurrency set to 1 and allow 4 GB of RAM for that session. Leave memory for the operating system, the local services, and any previews you open. Before increasing concurrency, run a typical task, open its preview, and check how much memory is still available.

## Team deployment on separate machines

| Machine | Recommended starting CPU | RAM | Disk |
| --- | --- | --- | --- |
| Studio server | 4 cores | 16 GB | At least 100 GB |
| Each runner | 8 cores | 32 GB | At least 100 GB |

### CPU, memory, and storage for Studio

Studio receives build artifacts from runners and uses them to launch preview applications. Size the server’s memory for the number of previews running at peak times. Allow disk space for retained artifacts, preview files, and logs. If PostgreSQL runs on this server, include memory and storage for the database.

### Runner hardware and concurrent sessions

Runners execute coding tools, build projects, and run tests. Allow **4 GB of RAM per concurrent session**. For example, a runner with maximum concurrency set to 8 should have 32 GB available for sessions. Leave additional memory for the operating system and other services on the machine. When several builds run at once, check CPU usage and allow disk space for working directories, dependencies, and build artifacts.

## Additional resources for preview and test applications

Budget **about 500 MB of RAM per running preview**, depending on the application. If eight tasks each have one preview running at the same time, those previews alone use about 4 GB on the Studio server. Stopping a preview frees its process memory. Any retained files still use disk space.

If the same machine hosts test applications, budget separately for their memory use during testing. Adjust capacity and idle stop times in [Hosted environments](../admin/environments.md).
