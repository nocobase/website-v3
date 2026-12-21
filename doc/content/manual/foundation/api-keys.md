---
title: API keys
metaDescription: "Learn when to use personal API keys vs. system keys in NocoBase 3, issue least-privilege credentials, audit member keys and global key rules, call APIs and OpenAPI docs, and troubleshoot common auth errors."
---

When scripts, CI/CD pipelines, BI sync jobs, external systems, the [Application CLI](../agent/app-cli.md), or MCP clients need to call your app without a browser session, authenticate requests with an **API key** header. Every key request goes through the exact same server-side [Roles & permissions](roles-and-permissions.md) checks as the web app.

Keys are managed in two places:

- **For members**: **Personal settings › Personal API keys** (`/me/api-keys`) to manage your own personal keys.
- **For administrators**: **System settings › API keys** (`/settings/api-keys`), organized into three top tabs (**System keys**, **Review member keys**, and **Key rules**), with a **Personal keys** shortcut button in the header.

## Personal keys vs. system keys

Choosing the right key type avoids production outages when teammates leave and keeps personal scripts scoped to their owner:

| Dimension | Personal keys | System keys |
| --- | --- | --- |
| **Where to manage** | Personal settings › Personal API keys (`/me/api-keys`) | System settings › API keys › System keys (`/settings/api-keys`) |
| **Identity** | Acts as you; effective access = **your current permissions ∩ permissions chosen on the key** | Creates its own hidden service account and dedicated permission set (**never acts as the owner**) |
| **When a person leaves** | Disabling, deleting, or reducing the member's roles immediately stops or narrows the key | Assigns an active owner for expiry/idle notices only; **keeps working if the owner leaves** |
| **Edit permissions later** | **No** (fixed at creation; create a new key and revoke the old one to widen access) | **Yes, edit online anytime** with immediate effect and full change history |
| **Row-level data scope** | Follows the member's rows (and may narrow to selected records) | **All** or **selected records** only ("mine" and department-relative rules do not apply; restriction rules still apply) |
| **Typical use cases** | Personal scripts, local debugging, personal Application CLI or MCP credentials | ERP/CRM integrations, BI syncs, shared team CI/CD, production automation |

Shared guardrails across both types: **no Page access**, **no Human-only (`humanOnly`) operations**, and **no key can create, rotate, or revoke another key**.

## Personal API keys: least-privilege access per action

Every signed-in member can open **Personal settings › Personal API keys** to view and revoke their existing keys. **Creating and rotating personal keys** requires the **Create personal API keys** permission on a role in [Roles & permissions](roles-and-permissions.md) (not granted automatically to the built-in `member` role).

![New personal key page under Personal settings › Personal API keys showing Custom vs. disabled Same as me options, expiry choices, and the action permission picker](/assets/manual/foundation/api-keys-personal.webp)

Click **New personal key**, enter a name and expiry, and choose its permission scope:

- **Custom (recommended)**: lists only non-`humanOnly` actions you currently hold, with **Start from a template…**, **Read only**, and **Everything I can do** quick actions, plus optional record narrowing. Turning on high-risk actions requires confirmation.
- **Same as me (off by default)**: follows your role changes automatically (including permissions granted later) and carries session-takeover risk if leaked. Keep it off unless needed for a trusted local script; the list surfaces reminders for any **Same as me** or long-idle key.
- **User directory excluded by default**: neither **Same as me** nor the **Read only** / **Everything I can do** presets include reading the user directory. To read user directory entries, create a Custom key and explicitly check **View users**.

Key lifecycle facts to keep in mind:

- **Secret shown once**: the full secret (along with a ready-to-run `curl` example) appears only right after creation or rotation; afterward only the masked prefix is shown. Rotate a lost key—secrets cannot be recovered.
- **Automatic lapse on role reduction**: if your role later loses a permission, the key immediately loses it too and marks it struck-through as lapsed on its detail page (automatically restored if you regain the role permission).
- **Rotate in place or revoke anytime**: **Rotate** issues a new secret and invalidates the old one immediately while keeping the name, permissions, and lifetime; **Revoke** permanently disables the key.

## System keys: durable credentials for external integrations

Administrators with **API keys** page access and **Manage** permission can click **New system key** under **System settings › API keys › System keys** to issue long-lived integration credentials.

![New system key page under System settings › API keys showing Owner assignment, expiry selector, and Business operations and System settings permission tabs](/assets/manual/foundation/api-keys-system.webp)

- **Owner receives notices, not impersonation**: pick an active member as **Owner** to receive notifications a week before expiry or idle disablement. The key acts strictly under its own permission set, and an administrator can grant only permissions and records they themselves currently reach.
- **Editable permissions with diff history**: open any system key to adjust its business or system settings permissions online (effective immediately). Every create, edit, permission change, rotation, enable, and disable is recorded under **Change history** with before-and-after diffs.
- **Lifecycle controls and one-click inspection**: **Disable / Enable** temporarily without losing config, **Rotate** secrets in place, **Delete** permanently, or click **Permission check** from the detail page to jump straight into [Roles & permissions › Permission check](roles-and-permissions.md#diagnosing-access-with-permission-check).
- **Managed system keys**: keys created automatically by another feature carry a **Managed** badge. Their permissions and rotation belong to that manager; administrators can view, disable, or delete them here (notifying the manager on disable or delete).

## Reviewing member keys and setting key rules

Use the other two top tabs under **System settings › API keys** to audit member keys and set site-wide defaults.

### Review member keys

Open **Review member keys** to inspect every personal key issued across the app—its owner, permission summary, and last-used time (secrets stay hidden and permissions cannot be edited). Filter by **All**, **Inherits member permissions** (Same as me), or **idle days** to spot stale or overly broad keys and revoke them in one click.

### Key rules

Open **Key rules** to set organization-wide baselines (changes apply only to keys **created or rotated afterward**; existing keys keep their current expiry):

![Key rules tab under System settings › API keys showing the Same as me toggle, lifetime segmented controls, idle disablement setting, and Source badges](/assets/manual/foundation/api-keys-rules.webp)

- **Personal key permissions**: **Allow members to create keys with all their permissions** is off by default, requiring explicit permission picks on every new personal key.
- **Longest and default personal key lifetime**: cap scoped personal key lifetimes (`30 / 90 / 180 / 365 days / No limit`) and set the default pre-selected duration (`90 days` by default, capped by the longest allowed lifetime).
- **Disable keys unused for**: optionally auto-disable personal and system keys created or rotated afterward after `30 / 60 / 90 / 180` idle days (checked daily, with an in-app notice to the owner one week beforehand).

All four rules use the unified runtime configuration system: each rule displays its **Source** (`Default`, `config.yml`, environment variable, or `Saved here`) with per-rule reset. Rules pinned by `API_KEYS_*` env vars, `config.locked`, or a disabled config store appear read-only (see [Configuration](../operations/configuration.md)).

## Calling APIs, reading OpenAPI docs, and troubleshooting

Send your key in the `x-api-key` header to call opted-in API routes or fetch the app's OpenAPI spec (adjust the path prefix to match your deployment):

```bash
# Call a business route that accepts scoped keys
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/api/orders

# Read the OpenAPI JSON spec (Swagger UI lives at /api/swagger/docs)
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/api/swagger

# Use with the Application CLI in headless CI
export NOCOBASE_APP_SERVER=https://your-app.example.com
export NOCOBASE_APP_API_KEY=<your-api-key>
nocobase-app orders list --json
```

When a call is refused, check `error.reason` in the response:

| Status and `error.reason` | Likely cause | What to do |
| --- | --- | --- |
| `401 KEY_EXPIRED` / `KEY_NOT_FOUND` | Key expired, revoked, or disabled, or the personal key's member account is disabled | Rotate or issue a new key, or check the account/key status |
| `403 SCOPED_KEY_FORBIDDEN` | Target route has not opted in to scoped API keys | Verify whether the route should allow scripts; ask your agent to enable scoped key access if intended |
| `403 KEY_SCOPE` | Key does not include that action, or the holder's role lost it | Issue a replacement personal key, or add the permission on the system key and verify in Permission check |
| `403 KEY_HUMAN_ONLY` | Action is marked human-only | Cannot run via any API key; a signed-in member must run it in the browser |

## Enabling API key access when building with your agent

To prevent newly built endpoints from being exposed to external scripts by accident, business routes in NocoBase 3 **reject scoped API keys by default** until the server route explicitly opts in alongside authorization guards and data policies, while `humanOnly` actions stay blocked automatically.

When asking your local agent to build an integration-ready module, state which actions should accept API keys and which must remain human-only:

```prompt
Enable API key access for the Orders module:
Allow order listing and shipping status updates to be called with scoped API keys while enforcing each role's or selected records' data scope.
Keep "Void order" and "Refund" human-only in the browser so no API key can call them.
```

After delivery, issue a test key with only `Orders › View`, inspect it in **System settings › Roles & permissions › Permission check** to verify its effective scope and `humanOnly` blocks, and test with `curl` that allowed calls return `200` while unchecked or human-only actions return `403`.

## Related docs

- Configure role permissions, row scopes, and inspect effective key access: [Roles & permissions](roles-and-permissions.md)
- Manage sign-in methods, sessions, and active devices: [Authentication](authentication.md)
- Run business commands in terminals and CI with a key: [Application CLI](../agent/app-cli.md)
- Environment variables, deployment locks, and dynamic config for key rules: [Configuration](../operations/configuration.md)
- Developer guide for scoped routes, credential templates, and key rules: [API keys (Development)](../../develop/app/capabilities/api-keys.md)
