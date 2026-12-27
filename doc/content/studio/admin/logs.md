---
title: Diagnostic logs
metaDescription: Export automatically redacted Studio server and runtime logs from the web UI or nb-studio CLI by date and level, and merge timelines locally for troubleshooting.
---

When investigating API errors, failed task runs, or disconnected runtimes, administrators do not need to SSH into every server and runner machine to hunt for log files. Under **Settings › Diagnostics › Logs**—or via `nb-studio logs export`—you can package and download automatically redacted server and runtime logs in one step.

![Export redacted diagnostic bundles by date, server module, runtime, and log level under Settings › Diagnostics › Logs](https://static-docs.nocobase.com/v3/studio/logs-en-20261225.webp)

## Export server logs

Members with diagnostic log permissions (**Admin**, **Owner**, **System Admin**, or a custom role granted export access) can download a `.tar.gz` diagnostic archive directly from **Settings › Diagnostics › Logs**:

1. **Select a date range**: Choose start and end dates in your local calendar (defaults to the past 1 day; maximum span is bounded by `logging.file.retentionDays`, which defaults to 7 days).
2. **Select server log sources**:
   - **Application logs**: Server startup, dispatch, task orchestration, background jobs, and error stack traces.
   - **Request logs**: HTTP API request status codes, latencies, and request IDs.
3. **Choose a minimum log level**: Defaults to **All**, or filter to `warn`, `error`, and above to narrow the output. Failed requests carrying a request ID are retained even when filtered.
4. Click **Export** to stream the `.tar.gz` bundle directly to your browser. The export dialog displays live per-source collection status (collecting, completed, truncated, and so on). Closing the dialog does not interrupt the download.

Each Studio instance allows up to 2 concurrent log exports; additional requests will ask you to retry shortly. Log export requires an interactive user login—API keys and runner credentials are not permitted to export diagnostic logs.

## Export runtime logs

From the same page, you can select one or more **Runtimes** to bundle each runner's main log alongside task run logs from the selected date range:

- **Visibility scope**: The list shows the workspace's **shared runtimes** and the **exporter's own personal runtimes** (including currently offline runtimes, though logs cannot be pulled live from offline machines).
- **Per-runtime status**: During export, Studio reports each runner's collection status, including queued, awaiting response, uploading, completed, truncated, offline, timed out, unsupported version, or size limit exceeded.
- **No per-task filtering**: Runtime logs are collected across the full selected date range rather than filtered to a single task, and do not include raw conversation event streams stored in the database.

You can also export server and runtime logs from your terminal using an `nb-studio` CLI session authenticated via browser device login:

```bash
# Export server logs and all accessible runtime logs for the last 3 days
nb-studio logs export --days 3 --out studio-logs.tar.gz

# Filter by exact dates, minimum log level, and a specific runtime
nb-studio logs export --since 2026-11-14 --until 2026-11-16 --app-log --runner shared --level warn --out studio-logs.tar.gz
```

## Merge timelines for root-cause analysis

Once you have a diagnostic archive, run `nb-studio logs timeline` locally to merge and sort server logs and multiple runner logs chronologically into a single JSONL file, optionally filtered by request ID or log level:

```bash
nb-studio logs timeline studio-logs.tar.gz --out timeline.jsonl --level warn --request-id <request-id>
```

`nb-studio logs timeline` runs completely offline—it does not connect to Studio or read your login credentials. For cross-tier troubleshooting, follow this workflow:

1. **Capture the request ID**: When an error toast or dialog appears in Studio, click **Copy request ID** and note the task key, involved runtime, and timestamp.
2. **Export and merge the timeline**: Export a diagnostic bundle covering that date, then run `nb-studio logs timeline ... --request-id <request-id>` to inspect the Studio HTTP request, dispatch events, and runner execution side by side.
3. **Hand off to a local Coding Agent for four-layer analysis**: Place the redacted archive or `timeline.jsonl` in a local directory and let your local Coding Agent (connected to both Studio and runner SSH) correlate all four log layers to pinpoint the root cause. See [Operate Studio with a local Agent](local-agent-ops.md).

## Redaction and retention

Studio automatically redacts server and runtime logs before streaming the archive. All exported data is downloaded strictly to the operator's local machine and is never transmitted externally.

### Archive layout and redaction boundaries

- **Directory structure**: Extracting the bundle yields `server/` (server application and request logs), `runners/<runtime-name>/` (per-runner logs and environment summaries), `environment.json`, and `manifest.json` (recording per-source status, dates, byte counts, missing dates, and any truncation notices).
- **Redaction boundaries**: Secrets, tokens, passwords, and credential files are never exported. `environment.json` contains only version numbers, database dialect, OS and Node.js versions, plugin lists, and boolean feature flags—never concrete configuration values.
- **Export size limits**: Each export is capped at 300 MiB total (up to 100 MiB per server log source and 20 MiB per runtime). Any overflow is automatically truncated and recorded in `manifest.json`.

### Retention policy

Server log retention and disk quotas are controlled under `logging.file` in `config.yml` (defaults: `7` days retention, `10` MiB per file, `500` MiB total) and can be overridden with `LOG_RETENTION_DAYS` and `LOG_MAX_TOTAL_MB`. See the [Configuration reference](../reference/config.md). For tailing runner logs directly on a runner machine, see the [nocobase-runner CLI reference](../reference/runner.md).
