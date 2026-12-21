---
title: Best practices
metaDescription: "Practical principles for building NocoBase 3 applications: real-world anti-patterns vs. recommended approaches across reuse and customization layers, database migrations and concurrency constraints, server-side authorization and idempotency, UI consistency and intranet compatibility, and configuration and dependency boundaries."
---

Below are the key conventions of NocoBase 3 illustrated through real-world development scenarios using a **"Common mistake → Why it breaks → Recommended approach"** format.

## Reuse first, customize selectively

### Choose the layer with the lowest upgrade cost

When tackling a requirement, start with the smallest possible change—the higher up in this table you stay, the easier future NocoBase upgrades become:

| Goal | ❌ Common mistake | ✅ Recommended approach |
| --- | --- | --- |
| Change copy on a plugin page (such as renaming "Users" to "Employees") | Copy the entire plugin page into your app to edit the text | Override the corresponding keys in `client/locales/en-US.ts` (or your active locale file) without touching any page code |
| Reorder or group items in the System settings sidebar | Edit the sidebar component in `client/layouts/` directly | Declare menu composition in `client/config/settings-menu.ts` |
| Build app-specific business features (such as customers or contracts) | Reimplement sign-in, file uploads, or email sending from scratch | Write business code in `database/`, `server/`, and `client/`, reusing built-in foundation capabilities |
| Add a couple of fields to a plugin page or adjust one plugin API route | Edit `node_modules/` directly, or register a duplicate route at the same path | Use `pnpm nocobase plugin eject` to take over only that page or route |
| Share the same business module across multiple independent systems | Copy and paste source code into each project | Extract and publish it as a standalone plugin package |

> [!WARNING]
> **Never edit `node_modules/`**—your changes vanish on the next `pnpm install`. Do not manually declare routes in `client/routes.ts` or `server/routes/` that collide with plugin paths either, as startup will immediately fail with a route conflict.

### Eject locally vs. extract a standalone plugin

**Scenario**: You want to add an "Employee ID" column to the built-in Users management page and persist that field in the save-user API.

- **Needed only in this app**: Use `plugin eject` to export only the specific page and API route you need to modify, leaving the rest of the plugin free to follow automatic upgrades:

  ```bash
  # Inspect which pages and API routes the users plugin allows you to eject
  pnpm nocobase plugin eject users --list

  # Export only the required units into client/overrides/ and server/overrides/
  pnpm nocobase plugin eject users settingsUsers usersListUsers
  ```

- **Extract a standalone plugin only when reusing across multiple independent apps**: If a module serves only this single application, keeping it in your app directories is far lighter. Turning it into a separate plugin adds build, versioning, and contract maintenance overhead. See [Overriding plugin source](../capabilities/plugin-eject.md) and [When to write a plugin](../../plugins/start/when-to-write.md).

## Evolve data structures safely

### Never edit committed migrations—always add new ones

**Scenario**: Last week you merged and deployed `202612010001_create_customers.ts`. Today product asks to add a `phone` column to the `customers` table.

- **❌ Mistake**: Open last week's `202612010001_create_customers.ts` and add a `phone` line, or connect with a database client and run `ALTER TABLE` manually.
- **Why it breaks**: Production already recorded `202612010001` as applied, so it will never re-run (no `phone` column gets added) and will raise a checksum warning. Fresh deployments, however, will build the table from the modified file—leaving production and new environments permanently out of sync.
- **✅ Recommended**: **Do not change a single character** in the old migration. Create a new migration sequenced after it (`202612180001_add_customer_phone.ts`) and add the column with `alterCollection`.

> [!TIP]
> You may edit a migration in place and run `pnpm nocobase db redo` **only for a brand-new, unmerged migration** that has only been tested locally on your machine.

### Enforce concurrency invariants with database constraints

**Scenario**: Business rules state that customer `code` must be unique.

- **❌ Mistake**: Check in server code whether `code` already exists, and insert if not found. When two requests arrive simultaneously, both see "not found" and both succeed—leaving duplicate customer codes in the database.
- **✅ Recommended**: Declare the unique constraint directly in the migration so the database rejects concurrent duplicates, then catch the conflict in the server and return HTTP 409 to the client:

```ts
// Declare the unique constraint directly in the migration
collection.string('code', { length: 32 }).notNull();
collection.unique('code');
```

Two more data-modeling habits that prevent subtle bugs:

- **Wrap multi-table updates in a single transaction**: Operations such as "create an order and deduct inventory" belong inside `database.transaction(...)` so either everything commits or everything rolls back—never leaving an order created without deducting stock.
- **Store calendar-only dates as `YYYY-MM-DD` strings**: For dates without time components (such as contract expiration dates or birthdays), store plain strings rather than timezone-aware timestamps so users in different timezones never see dates shift by a day. See [Migrations and seeds](../database/migrations-and-seeds.md).

## Enforce security boundaries on the server

### Every API route must enforce its own authorization

**Scenario**: You added permission checks to the Customers page—support agents do not see the "Delete customer" button and cannot open certain menu items.

- **❌ Mistake**:
  1. Assuming routes mounted under `/api` automatically block unauthenticated callers (**they do not**—any route without `auth.required()` is public).
  2. Hiding buttons only in the UI without checking permissions on the server route.
  3. Querying the entire table on the server and filtering by `ownerId` in route code or the browser (slow, and easy to forget on total counts or detail endpoints).
- **✅ Recommended**: Guard every protected endpoint explicitly—authenticate first, enforce action authorization second, and attach the user's row-level policy directly to the database repository:

```ts
router.get(
  '/',
  auth.required(),                 // 1. Return 401 if not signed in
  authz.guard(CUSTOMERS_VIEW),     // 2. Return 403 if missing action permission
  describeRoute({ /* ... */ }),
  async (c) => {
    // 3. Bind row-level scope to the query so the database returns only visible rows and totals
    const policy = await c.var.authz.policy(CUSTOMERS_VIEW);
    const repo = connection.repository('customers').withPolicy(policy);
    const [rows, total] = await Promise.all([repo.findMany(), repo.count()]);
    return c.json({ data: rows, meta: { total } });
  },
);
```

See [Auth, permissions, and data scopes](../server/auth-permissions-and-data-scopes.md).

### Assign business roles deliberately

**Scenario**: After finishing the Customers module, you want testers or admins to see the menu right away, so in a regular seed you assign the "Sales Specialist" role to all signed-in users or add customer permissions directly to the default `member` role.

- **Why it breaks**: Every future external visitor, newly registered account, or employee who should only see personal data will automatically gain access to all customer pages—or even modify business records—without anyone noticing.
- **✅ Recommended**:
  - In production, assign business roles explicitly to specific people under **System settings › Users**.
  - Put test accounts and mock customer data needed for local demos into optional sample seeds (`sample: true`), which never run automatically in production.

### Restrict high-risk actions to humans

**Scenario**: A single NocoBase application can be called in three ways: an employee in a browser, an external script using an API key, or an Online Agent inside a chat.

- **Routine queries and standard business endpoints** (such as listing customers): After verifying they are safe, explicitly opt in to `auth.required({ scopedKeys: true })` so scoped API keys can call them (omitting it allows browser sessions only).
- **High-risk actions** (such as resetting someone else's password, modifying role permissions, deleting core records, or approving large payouts): Mark the action `humanOnly` in its permission definition. Even if an API key or Online Agent acts on behalf of an administrator account, the server rejects the call and requires direct human confirmation in the UI.

### Make write endpoints idempotent

**Scenario**: A salesperson on a flaky mobile connection taps "Create customer", the UI pauses for two seconds, and they tap again—or the client retries automatically after a timeout.

- **❌ Mistake**: Only disabling the button in the frontend. If a network timeout triggers a retry, the server receives `POST /api/customers` twice and inserts duplicate records anyway.
- **✅ Recommended**: Submit from the client using the template's `useSubmission` hook (which automatically attaches an `Idempotency-Key` header and reuses the same key across retries), and handle writes on the server with `executeIdempotentMutation`. When a duplicate request arrives with the same key, the server replays the original success response without writing to the database a second time.

## Deliver a consistent user interface

### Reuse the standard page scaffolding

**Scenario**: You build a customer list page where clicking "New" opens a form dialog and submitting returns to the list.

- **❌ Mistake**: Managing dialog open state with `useState(false)` and hand-coding `<table>` markup and pagination state. If a user filters by "Status = Active, Page 3", opens the dialog, and refreshes the browser, their filters, page number, and dialog state all disappear.
- **✅ Recommended**:
  - Build pages with `#components/page-container`, `#components/page-header`, and `#components/data-table` to keep spacing, sorting, mobile cards, and dark mode consistent.
  - Implement create and edit dialogs as child routes (for example, `/customers/new`) with `RouteDialog`, keeping filters and pagination in URL query parameters so closing dialogs or refreshing the page preserves state. See [UI components and interactions](../client/ui-components-and-interactions.md).

### Stay compatible with plain HTTP intranets

**Scenario**: You build a "Copy link" button and temporary ID generator on `http://localhost:13000` and everything works locally—then colleagues try it on the company intranet at `http://192.168.1.20:13000` and it crashes on click.

- **Why**: Browsers treat non-HTTPS LAN IPs as insecure contexts and disable native `crypto.randomUUID()` and `navigator.clipboard`.
- **✅ Recommended**: Always use the framework's compatible helpers so code works on both intranet HTTP and public HTTPS:

```ts
// ❌ Throws immediately on intranet http://192.168.x.x
const id = crypto.randomUUID();
await navigator.clipboard.writeText(shareUrl);

// ✅ Works on both intranet HTTP and public HTTPS
import { copyText, createUuid } from '@nocobase/app-client';

const id = createUuid();
await copyText(shareUrl);
```

### Surface missing prerequisites inline

**Scenario**: You built an Expense Approval module where expenses over 5,000 require review by a "Finance Approver" role, but in a fresh deployment no user has been assigned that role yet.

- **❌ Mistake**: Show no warning until an employee fills out a long form, clicks Submit, and hits a cryptic error—or block sign-in with a full-screen "System Setup Wizard".
- **✅ Recommended**: Render a lightweight inline banner at the top of the Expenses page explaining **what is missing and what breaks because of it** (for example, "No members are assigned to the Finance Approver role yet; high-value claims cannot enter review"). Administrators with permission see a direct link to role assignment, while regular employees see only the reason without leaking a list of colleagues.

## Protect long-term maintainability

### Layer configuration by environment

**Scenario**: You change the log level in `config.yml` to `debug`, restart, and see it is still `info` with no obvious clue why.

- **Why**: NocoBase 3 evaluates configuration in a strict override order where later layers always win—an environment variable such as `APP_LOG_LEVEL=info` is almost certainly overriding `config.yml`:

  ```text
  Code defaults < Deployment file (config.yml) < Dynamic database store < Environment variables < Runtime injection
  ```

- **✅ Recommended**:
  - Don't guess why a setting didn't apply—inspect the effective value and whether an environment variable shadows it:
    ```bash
    pnpm nocobase config get logging.level --explain
    ```
  - Never hardcode or commit database passwords or third-party secrets in plaintext; reference environment variables instead:
    ```bash
    pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
    ```
  - Lock critical production parameters under `config.locked` in the deployment file so administrators cannot accidentally change them in the UI. See [Configuration and secrets](../engineering/configuration-and-secrets.md).

### Place dependencies by runtime side

**Scenario**: You install a chart or calendar component via the `shadcn` CLI. `pnpm dev` works fine locally, yet `pnpm check` fails before commit.

- **Why**: Vite bundles frontend code into static assets, so production servers do not install frontend packages. Server code is not bundled, and production installs packages directly from `dependencies` in `package.json`.
- **✅ Recommended**:
  - Packages directly imported by `server/`, `database/`, or `cli/` (plus enabled plugins) belong in `dependencies`.
  - UI libraries used only by `client/`, test and build tools, and preinstalled unregistered plugins belong in `devDependencies`.
  - Run `pnpm check:packages` after every package installation to catch misplaced entries immediately. See [Project structure](project-structure.md#installing-third-party-packages-dependencies-and-devdependencies).

### Never hand-edit generated files

The following files are auto-generated by tooling or replaced during template upgrades—**manual edits will eventually be wiped out**:

| Do not hand-edit | Why | What to do instead |
| --- | --- | --- |
| `.agents/skills/` | Resynced and overwritten on every `pnpm install` | Put your project's own development conventions in `.agents/rules/` |
| `database/<conn>/collections/` | Read-only snapshot generated after migrations; editing it does not alter tables | Create a new migration and run `pnpm nocobase db apply` |
| `client/overrides/index.ts`, `server/overrides/index.ts` | Generated and maintained by `plugin eject` | Run `pnpm nocobase plugin eject --sync` after changing override files |
| `client/locales/system/` | Replaced as a whole during template upgrades | Override individual keys in `client/locales/en-US.ts` or `zh-CN.ts` |

Finally, the single highest-leverage habit: **run `pnpm check` before every commit or merge** so automation catches dependency placement, API specifications, permission consistency, and build issues instead of relying on memory.

## Next steps

- Put these principles into daily collaboration with a Coding Agent: [Collaborating with Agents](agent-engineering.md)
- Haven't walked through a complete vertical slice yet? Follow [Build your first feature](build-a-feature.md)
- Dive deeper as needed: [Migrations and seeds](../database/migrations-and-seeds.md), [Auth, permissions, and data scopes](../server/auth-permissions-and-data-scopes.md), [UI components and interactions](../client/ui-components-and-interactions.md), [Configuration and secrets](../engineering/configuration-and-secrets.md)
