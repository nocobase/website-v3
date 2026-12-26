---
title: nb-studio CLI reference
metaDescription: Install and sign in to the nb-studio CLI, manage multi-server profiles and CI environment variables, discover dynamic commands, and sync local coding agent skills.
---

`nb-studio` is Studio's official command-line interface for local Coding Agents, developer terminals, scripts, and CI pipelines. Business commands are served dynamically by the connected Studio instance, adapting automatically to the server version and the caller's permissions. For runner registration and service management, see the [nocobase-runner CLI reference](runner.md).

## Install and sign in

`nb-studio` requires **Node.js 24 or later** on your machine. The easiest way to set it up is from Studio: open your avatar menu in the top-right corner, click **Use Studio in your agent**, and paste the generated setup instructions into your local Coding Agent so it installs and authorizes the CLI automatically. See [Use in a local Coding Agent](../join/local-agent.md) and [Operate Studio with a local Agent](../admin/local-agent-ops.md).

After installation, sign in from your terminal using browser device authorization (include the application path, typically `/main`):

```bash
nb-studio login --server https://studio.example.com/main
nb-studio whoami
nb-studio skills install
```

- **Browser device authorization**: `nb-studio login` prints a one-time verification code and opens Studio's `/device` approval page. Keep the command running while you verify the code and approve it in your browser. Credentials are saved in the system keychain by default, remain valid for 7 days, and renew automatically during regular use.
- **Headless environments**: Pass `--no-browser` to print the approval URL so you can approve it on another device already signed in to Studio, or pass `--api-key-stdin` to supply an API key over standard input.
- **Check identity and permissions**: Run `nb-studio whoami` to inspect the active server URL, user, profile name, session expiry, and granted permissions. Run `nb-studio whoami --missing` to list unavailable commands grouped by missing permissions when diagnosing `403` errors.
- **Sign out**: Run `nb-studio logout` to clear local credentials and revoke the server-side device session (manually provided API keys must be revoked separately in Studio).

## Multi-environment configuration

### Manage profiles

Each Studio instance you sign in to can be saved as a named profile (the first defaults to `default`):

```bash
nb-studio login --server https://staging.example.com/main --profile staging
nb-studio profile list
nb-studio profile use default
nb-studio issue search --profile staging --q login
nb-studio profile remove staging
```

In addition to the `--profile` flag, you can select a profile per invocation with the `NB_STUDIO_PROFILE` environment variable.

### Environment variables for CI and scripts

CI pipelines and unattended scripts do not need browser login—point them to Studio with environment variables instead:

```bash
export NB_STUDIO_SERVER=https://studio.example.com/main
export NB_STUDIO_API_KEY="$STUDIO_CI_API_KEY"
nb-studio whoami --json
```

| Environment variable | Description |
| --- | --- |
| `NB_STUDIO_SERVER` | Studio server URL (including the `/main` application path) |
| `NB_STUDIO_API_KEY` | API key for non-interactive authentication; takes precedence over saved local profiles. Store an organization key in your CI secret manager—see [API keys](../admin/api-keys.md) |
| `NB_STUDIO_HOME` | Optional override for CLI state, config, and cache directory (defaults to `~/.nb-studio`) |

> [!NOTE]
> `NB_STUDIO_URL` appearing in Jenkinsfile or other CI template snippets is a pipeline-script variable, not a built-in environment variable read by `nb-studio`. Always use `NB_STUDIO_SERVER` when passing the server URL to the CLI itself.

<span id="common-commands"></span>

## Common commands

The available command catalog is fetched live for your current identity and can be inspected from the terminal anytime:

```bash
nb-studio docs                        # Browse the command catalog and available groups
nb-studio docs issue comment add      # Inspect options, required permissions, and examples for one command
nb-studio issue --help                # List subcommands under a group
```

Common command groups include:

| Command group | Purpose |
| --- | --- |
| `issue`, `comment`, `attachment` | Create and query tasks, add comments, and manage attachments |
| `project`, `label` | Projects, membership, and workspace labels |
| `project-manager`, `agent`, `runtime` | Dispatch state, Agent configuration, and runtimes |
| `skill`, `variable`, `run` | Skill library, runtime variables, and execution history |
| `kb`, `memory` | Knowledge base read/write, attachment ingestion offers (`kb offer`), and project memory |
| `git`, `pr`, `commit` | Repositories, PRs/MRs, and check status |
| `report` | Delivery metrics, runner distribution, and usage statistics |
| `quality` | Quality tests, reports, core scenarios, and metrics—see [Quality management](../quality/overview.md) |
| `app`, `deploy`, `preview`, `env`, `release`, `build` | Applications, build reporting, PR previews, and releases |
| `conversation` | Runner Agent conversation management |
| `logs` | Diagnostic log export (`logs export`) and local timeline merging (`logs timeline`)—see [Diagnostic logs](../admin/logs.md) |
| `user`, `access`, `api-key` | Member, role, and API key administration within your granted permissions |

### Common automation examples

Inspect or retry a task's PR preview, upload a build archive in CI, or enable shell completion:

```bash
# Check status and retry a preview app for a task
nb-studio preview status --issue PM-12
nb-studio preview retry PM-12 <app-id>

# Publish a preview when using Agent builds or CI artifact uploads
nb-studio deploy --preview --issue PM-12 --sha "$PR_HEAD_SHA" --file dist.tar.gz --json

# Enable shell completion (zsh example)
nb-studio completion zsh > "${fpath[1]}/_nb-studio"
```

## Global options and exit codes

### Global options

| Option | Description |
| --- | --- |
| `--json` | Emit a single structured JSON payload (`ok`, `status`, `result`, or `error`) for script parsing |
| `--profile <name>` | Override the active profile for this command only |
| `-y`, `--yes` | Skip interactive confirmation prompts; required in non-interactive CI environments for operations that ask for confirmation |
| `--dry-run` | Preview changes without writing; returns an error without sending a write request if the endpoint does not support dry runs |
| `-q`, `--quiet` | Suppress stdout on success (still prints JSON when combined with `--json`) |
| `--no-color` | Disable colored terminal output |

### Exit codes

CI scripts can combine process exit codes with `.error.code` from `--json` output to handle failures cleanly:

| Exit code | Meaning |
| --- | --- |
| `0` | Success |
| `1` | General or unclassified error |
| `2` | Network connectivity or transport error |
| `3` | Not signed in, expired authentication, or insufficient permissions |
| `4` | Target resource not found |
| `5` | Invalid arguments or input validation error (such as missing required options or undetected coding tool) |
| `6` | Resource conflict or lock contention (such as concurrent update lock timeout) |

## Update the CLI and skills

`nb-studio` downloads matching updates directly from your connected Studio instance, verifies integrity, and automatically syncs registered `nb-studio-cli` local skills:

```bash
nb-studio update --check   # Check whether the server offers a newer version
nb-studio update           # Update the CLI and sync registered local skills
```

### Manage local coding tool skills

`nb-studio skills` works offline without signing in, letting you install and verify the bundled `nb-studio-cli` skill for Claude Code or Codex:

```bash
nb-studio skills install                          # Auto-detect local tools and install or update the skill
nb-studio skills install --tool all               # Install for both Claude Code and Codex
nb-studio skills install --tool codex --dry-run   # Preview the installation plan without writing files
nb-studio skills status --json                    # Check whether installed skills match the current CLI version
```

- Default installation paths: `~/.claude/skills/nb-studio-cli` for Claude Code (respects `CLAUDE_CONFIG_DIR`) and `~/.agents/skills/nb-studio-cli` for Codex.
- Runners automatically inject this skill into remote Agent runs, so running `skills install` inside a task runtime environment is blocked (`skills status` remains available).
- If you replace the CLI binary outside `nb-studio update`, run `nb-studio skills install` afterward to keep local skills in sync.
