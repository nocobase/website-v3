---
title: "API keys"
description: "Issue and revoke API keys and constrain integration permissions."
deprecated: true
---

## Capabilities

`@nocobase/app-plugin-api-keys` authenticates scripts and integrations through the `x-api-key` header. A personal key acts as its owning member, limited to the intersection of its own `permissions` and the member's current permissions; a system key acts as a separate service account with the permissions granted to it.

The plugin registers **Personal settings › Integrations › Personal API keys** (`/me/api-keys`) and **System settings › Accounts & permissions › API keys** (`/settings/api-keys`, with **System keys**, **Review member keys** and **Key rules** tabs). Route options decide whether a business API accepts scoped keys.

## Scenarios and examples

### Example: a read-only reporting script

1. Declare grantable actions, record scopes or a read-only template for reporting in the authorization system, and make the reporting APIs explicitly accept scoped keys.
2. A member opens **Personal settings › Integrations › Personal API keys**, selects the read-only reporting permissions and an expiry, then saves the returned secret.
3. The script sends it through `x-api-key`.
4. Verify permitted reads, denied writes and out-of-scope records, and rejection after revocation.

Effective permissions are the intersection of the owner's current permissions and the key's `permissions`. Business APIs using `auth.required()` must opt in with `auth.required({ scopedKeys: true })`, then check operations through authorization or scope policies. APIs that don't opt in return `403 SCOPED_KEY_FORBIDDEN`.

**Development prompt** (for a Coding Agent working in the application directory):

```prompt
Add read-only API key access to the reporting APIs: members issue expiring read-only keys from Personal API keys, scoped by action and record range, for an external reporting script to call.
```

**Done when**: The script reads only allowed report records; writes and invalidated-key requests are denied.

## Key principles and implementation

These are the integration areas and expected interface changes for this example. They describe development work; use the actual file layout of your application.

| Integration area | Code or configuration change | UI and behavior change |
| --- | --- | --- |
| Auth configuration and plugin arrays | Compose `apiKey()`, `apiKeyClient()` and migrations | Enable key authentication, built-in management pages and management APIs |
| Authorization resources and templates | Declare business actions, record sources or read-only templates through the authorization plugin | Personal and system key creation pages show the matching permission options |
| Reporting APIs | Routes use `auth.required({ scopedKeys: true })` and apply data policies | Scripts reach only the allowed operations and record scopes |

### Integration

Register both runtimes and apply migrations. Also add `apiKey()` from `/server` to server authentication configuration and `apiKeyClient()` from `/client` to client authentication configuration. Check the default template's existing setup first.

Server registration alone creates the table but does not enable Better Auth key endpoints; `apiKey()` without migrations has no table to use. To turn off the built-in pages, pass `apiKeys({ routes: false })`; to customize them, use `routeComponentOverrides` or `pnpm nocobase plugin eject api-keys --list`.

### Issue and use keys

A signed-in session is required to manage keys; a key cannot create, modify or delete other keys. Personal keys are managed through `/api/apiKeys` (creation and rotation require the role's `personalApiKeys/create` permission):

| Endpoint | Purpose |
| --- | --- |
| `GET /api/apiKeys/grantable` | Permissions, templates and expiry settings the current user can grant (the old `GET /api/apiKeys/scopeOptions` and permission-group `scope` are deprecated) |
| `POST /api/apiKeys` | Create a key from `permissions` and return its secret once |
| `GET /api/apiKeys` | List owned keys and their permissions without secrets |
| `POST /api/apiKeys/:keyId/rotate` | Rotate the secret and invalidate the old one |
| `DELETE /api/apiKeys/:keyId` | Revoke a key |

System keys and global governance APIs require `apiKeys/read` (view) and `apiKeys/manage` (change):

- **System keys**: create, list, change permissions, rotate, enable or disable, delete and view change history (`GET /api/systemApiKeys/:identityId/events`) through `/api/systemApiKeys`.
- **Review member keys and Key rules**: review or revoke members' personal keys through `/api/apiKeys/members`, and read and save **Key rules** with `GET` / `PUT /api/apiKeys/rules`.

For an application mounted at `/main`:

```bash
curl -H 'x-api-key: <your-key>' https://app.example.com/main/api/swagger
```

Replace the key and application address. Access to the API document does not grant access to every endpoint it describes.

## AI development constraints and verification

### Plugin-specific development constraints

- Use a signed-in session for key management; keys cannot manage other keys.
- Business APIs must opt in through `auth.required({ scopedKeys: true })` and enforce action authorization and record scopes.
- Verify old-secret invalidation after rotation and calls after owner permission loss, expiry and revocation.

### Boundaries

**Same as me** personal keys (unscoped, `permissions: null`) are rejected by default with `403 SAME_AS_ME_DISABLED`; enable them with `apiKeys.allowSameAsMe: true` in application configuration or in **System settings › Accounts & permissions › API keys › Key rules**. Losing permissions or disabling the owner affects their personal keys. Saved **Key rules** (`PUT /api/apiKeys/rules`) override application configuration such as `apiKeys.maxScopedKeyDays` and apply to keys created or rotated afterward.

Related: [Authentication](sign-in.md), [Permission management](../authorization/permissions.md), [Manage plugins](../../developing-apps/manage-plugins.md).

These are acceptance requirements for your integration, not claims of completed live verification. Ask the Agent to report actual changes, executed checks and unverified items. See [Continue developing your app](../../../getting-started/develop-your-first-app.md#refine-and-continue-developing) and [Testing](../../developing-apps/testing-and-acceptance.md) for project guidance, Skills and shared checks.

Source: [public plugin entries and implementation](https://github.com/nocobase/nocobase/tree/4e58728595c628efa8a25a130509749d11b1ac7f/packages/plugins/app-plugin-api-keys).
