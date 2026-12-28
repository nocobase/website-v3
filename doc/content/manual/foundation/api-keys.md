---
title: API keys
metaDescription: Compare personal API keys and system keys in NocoBase, issue least-privilege credentials, review member keys, set global key rules, and troubleshoot API auth errors.
---

When scripts, CI/CD pipelines, BI syncs, third-party services, the [app CLI](cli-and-mcp.md), or MCP clients call your app without a browser session, authenticate via the `x-api-key` header. All API key requests pass through the same server-side checks as [Roles & permissions](roles-and-permissions.md).

- **Personal keys**: **Personal settings › Personal API keys** (`/main/me/api-keys`)
- **Admin management**: **System settings › API keys** (`/main/settings/api-keys`)

## Personal keys vs. system keys

Never run production integrations on a personal key (it breaks the moment that employee leaves), and never hand a system key to a personal script (it lacks per-user data isolation):

| Dimension | Personal keys | System keys |
| --- | --- | --- |
| **Identity** | Acts as the user: **current user permissions ∩ selected scopes** | Dedicated service account & permission set (does not impersonate the owner) |
| **Staff changes** | Auto-invalidated or narrowed if the user is disabled or loses roles | Assigned owner only receives expiry/idle notices; **keeps running if owner leaves** |
| **Edit permissions later** | No (issue a new key and revoke the old one) | Editable online anytime with full change history |
| **Row-level scope** | Follows the user, optionally narrowed to specific records | **All** or **Specific records** (restriction rules still apply) |
| **Typical use** | Personal scripts, local debugging, personal CLI / MCP access | ERP/CRM sync, BI feeds, shared production CI/CD |

Both key types share three hard limits: **no page access**, **cannot run `humanOnly` actions**, and **cannot create, rotate, or revoke other keys**.

## Issuance, rotation, and governance

### Personal keys

Every signed-in user can view and revoke their own keys; creating and rotating requires the **Create personal API keys** permission. Pick only the actions needed—plaintext is shown once at creation or rotation, so rotate in place if lost.

### System keys and member key review

Administrators manage site-wide system keys under **System settings › API keys** and audit or revoke risky/idle member keys under **Review member keys** (without exposing plaintext).

![System settings › API keys managing integration system keys, owners, and change history](https://static-docs.nocobase.com/v3/manual/foundation/api-keys-system-v2.webp)

### Global key rules

Under **Key rules**, enforce organization-wide baselines for newly created or rotated keys (read-only if locked by environment variables or `config.locked`):

![System settings › API keys › Key rules configuring permission scope policy, max/default expiry, and idle auto-disable](https://static-docs.nocobase.com/v3/manual/foundation/api-keys-rules-v2.webp)

- Disallow "Same permissions as me" personal keys by default so scopes must be picked explicitly;
- Cap maximum and default personal key lifetime (default `90` days);
- Optionally auto-disable idle keys after 30–180 days, notifying the owner a week in advance.

## Calling APIs and troubleshooting errors

```bash
# Call an endpoint enabled for scoped API keys
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/api/orders

# Fetch OpenAPI JSON (Swagger UI at /api/swagger/docs)
curl -H "x-api-key: <your-api-key>" https://your-app.example.com/api/swagger
```

| Error reason | Meaning & fix |
| --- | --- |
| `401 KEY_EXPIRED` / `KEY_NOT_FOUND` | Key expired, revoked, disabled, or owner account disabled—rotate or check status |
| `403 SCOPED_KEY_FORBIDDEN` | Endpoint is not enabled for scoped keys—ask your coding agent to expose it if intended |
| `403 KEY_SCOPE` | Action not granted to the key or lost by the user—inspect via [Permission check](roles-and-permissions.md) |
| `403 KEY_HUMAN_ONLY` | High-risk action restricted to browser sessions—cannot be called with any API key |

## Ask your Coding Agent to expose endpoints to API keys

Business endpoints reject scoped API keys by default until explicitly wired with guards and data policies:

```prompt
Enable API key access for Sales Orders: allow listing orders and updating shipment status via API keys while respecting role or selected-record scopes; keep "Void order" and "Refund" human-only in the browser.
```

## Related documentation

- Verify effective key permissions: [Roles & permissions](roles-and-permissions.md)
- Use API keys in headless CI with CLI: [CLI and MCP](cli-and-mcp.md)
- Environment variables & config locks: [Configuration](../operations/configuration.md)
- Developer reference: [Develop › API keys and service accounts](../../develop/app/server/authentication.md#api-keys-and-service-accounts)
