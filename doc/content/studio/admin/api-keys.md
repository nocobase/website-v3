---
title: API keys
metaDescription: Create and manage organization keys and personal keys to grant least-privilege programmatic access to CI pipelines, scripts, and integrations.
---

API keys let you call Studio programmatically without a browser session—for example, uploading build artifacts from CI pipelines, deploying test applications, or running scheduled reporting and health-check scripts. Every key can be scoped by permission group and restricted to specific projects or applications following least-privilege principles.

## Key types

Studio offers two types of API keys: **organization keys** for shared team automation and **personal keys** for individual scripts.

| Type | Managed under | Identity model and permission scope | Typical use cases |
| --- | --- | --- | --- |
| Organization key | **Settings › Members & permissions › API keys** | Independent service-account identity not tied to any individual member; holds only the permissions selected on the key | CI pipelines, long-lived system integrations, automated builds and deployments |
| Personal key | **Account settings › API keys** | Acts as the member who created it; effective permissions are the intersection of the member's current permissions and the key's selected scope | Personal CLI scripts and ad-hoc automation tools |

- **Staff changes do not break organization keys**: Organization keys exist independently of individual user accounts and keep working even if the creator leaves or changes roles. Audit records show the key name with an **API key** badge.
- **Personal key permissions track the owner**: If a member loses a permission or their account is disabled, all personal keys under that account lose the corresponding access immediately.
- **Prefer auto-managed keys for repository CI**: When configuring CI reporting and deployment for a repository, use the repository-managed organization key generated automatically in [Repository checks](../configure/checks.md) instead of maintaining scopes manually.

## Create a key

Follow these steps from the corresponding management page to issue a least-privilege key:

1. Click **Create key** and enter a recognizable name and description.
2. Select a built-in permission preset, or pick read, write, and manage permissions by group and narrow the scope to specific projects or applications.
3. Choose an expiration period (defaults to 90 days).
4. Copy and store the plaintext key immediately after creation. Once you close the dialog, the full key cannot be viewed again.

![Create an organization key and select its permission scope](https://static-docs.nocobase.com/studio-en-api-key-create-20261111-normal-2x.webp)

### Common permission presets

| Preset | Permitted actions |
| --- | --- |
| **CI deploy** | Upload build artifacts, trigger deployments, and run application operations on selected apps |
| **CI upload** | Upload build artifacts to selected apps only, without deployment permissions |
| **Read only** | Read projects, tasks, reports, and application details within the authorized scope |

### Non-escalation guardrails

- **No privilege escalation**: When creating or editing a key, you can only grant permissions you currently hold and scope it to projects or applications you can access.
- **No key, account, or log administration**: No API key can create, rotate, or revoke other keys, manage member accounts, edit roles, or export diagnostic logs.
- **Protected environments still require human approval**: Even with **CI deploy** permission, an API key cannot deploy directly to a protected environment—it can only submit a deployment request for an environment approver to approve in Studio.

## Rotate and revoke keys

You can manage the full lifecycle of organization and personal keys from the key list:

- **Edit permissions**: Organization keys let you update permission groups or project/application scopes without changing the key value.
- **Rotate**: Keeps the key name, permission scope, and identity while generating a new secret value. The previous value is invalidated immediately, so update your CI secrets or scripts right away.
- **Disable and enable**: Temporarily blocks API calls using that key; re-enable it once troubleshooting is complete or access is needed again.
- **Delete**: Permanently revokes the key and removes its permission set while preserving the key name in historical audit records.

Organization keys include a full activity history tracking creation, renames, permission updates, rotations, disabling, and deletion. Repository-managed CI keys display their source repository in the list; manually disabling or deleting one immediately interrupts CI reporting and automated deployments for that repository.

### Governance and security best practices

- **Restrict personal key creation when needed**: If your team wants to prevent regular members from creating personal keys, revoke the personal API key creation permission from their role in [Members and roles](members-and-roles.md). Members can still inspect and revoke any existing personal keys they own.
- **Inject keys through environment variables**: In CI pipelines, pass `NB_STUDIO_SERVER` and `NB_STUDIO_API_KEY` to `nb-studio` via your CI secret manager (see the [nb-studio CLI reference](../reference/cli.md)). Never commit plaintext keys to repositories or print them in build logs.
