---
title: Database
metaDescription: "Learn which eight databases and connection modes NocoBase 3 supports, how to browse logical definitions and physical table structures read-only in System settings, and how permissions and agent schema workflows work."
---

In NocoBase 3, creating tables, altering columns, and adding indexes happen in code through migrations written by your local agent rather than through browser-based schema edits. **System settings › Database** (`/settings/database-explorer`) provides a **read-only** schema browser (backed by the default-enabled `@nocobase/app-plugin-database-explorer` plugin) so administrators can inspect configured connections, logical table definitions, and physical database structures when verifying agent changes or troubleshooting production databases.

- **Entry**: **System settings › Database** (`/settings/database-explorer`)

## Supported databases and connection modes

NocoBase 3 officially supports eight database dialects, covering both quick local development and enterprise database environments:

- **Open-source databases (5)**: SQLite (built into the default template for local development and lightweight single-instance setups), PostgreSQL, MySQL and MariaDB, Microsoft SQL Server, and Oracle Database.
- **Commercial databases (3, Professional+)**: Dameng, KingbaseES, and OceanBase.

An application can connect to multiple databases at once, with each connection declaring who owns its schema:

| Connection mode | Who owns the schema | Typical use |
| --- | --- | --- |
| **Managed by the application** (`managed`) | This application, via migrations and seeds | The application's primary database or an app-owned analytics database |
| **Managed externally** (`external`) | An external ERP, CRM, or legacy system | Connecting to an existing database while skipping migrations and DDL so external schemas stay untouched |

**Managed externally** defines schema ownership, not a read-only data lock. Whether business code can read or write rows still depends on the database account's privileges and application authorization. For driver installation and connection parameters, see [Database configuration and compatibility](../../develop/app/database/database-configuration-and-compatibility.md) and [Multiple and existing databases](../../develop/app/database/multiple-and-existing-databases.md).

## Browsing database structures

### Switching connections and searching tables

Open **System settings › Database**. The left panel lets you switch connections and browse every table, view, and materialized view on the selected connection:

- **Connection summary**: The top dropdown lists all configured connections with their dialect, **Default** badge, and management mode (plus target schemas for dialects that support schemas). Listing connections reads configuration only without opening a database, so one unreachable external database never breaks the connection list.
- **Table and view search**: Filter tables, views, and materialized views by name or title. If a large connection hits the traversal limit or stops loading early, the page clearly notes that search covers only the loaded entries.
- **Refresh cache**: Clicking **Refresh** at the top right clears the server's cached metadata for that connection and re-reads live definitions, so schema changes from migrations or external tools appear without restarting the app.

### Logical definition and physical structure

Selecting any table on the left lets you switch between **Logical definition** and **Physical structure** on the right:

![System settings › Database logical definition view showing the connection summary and table list on the left, and mailFolders fields, primary key, types, nullability, references, and indexes on the right](/assets/manual/foundation/database-logical.webp)

- **Logical definition (default)**: Displays the resolved NocoBase model, including logical and physical table names, comments, field search (by name, title, description, or type), field types and attributes (primary key, length, precision, default, auto-increment, unique, enum count), nullability, and foreign-key or relation references (many to one, one to one, one to many, many to many). Below the field table you can inspect logical indexes, constraints, and read-only SQL definitions for views (with one-click copy). When a dialect does not report certain metadata, an expandable **inspection notes** summary appears at the top right.

![System settings › Database physical structure view for mailFolders showing actual database columns, foreign-key cascade rules, and all physical indexes](/assets/manual/foundation/database-physical.webp)

- **Physical structure (loaded on demand)**: Runs a separate physical inspection only when you switch to this tab, showing the exact **Columns** (native names and types, primary key, nullability, defaults), **Foreign keys** (with `ON DELETE` and `ON UPDATE` actions), **Indexes** (unique, primary key, partial, and validity status), and **Unique and check constraints** stored in the database.

## Read-only boundaries and permissions

To protect infrastructure details and keep production schemas safe, Database Explorer enforces three boundaries:

- **Allow-listed connection summaries**: Endpoints report only structural metadata (connection name, dialect, management mode, and target schemas). They never expose hosts, ports, usernames, passwords, SQLite file paths, TLS material, or pool settings. Failed reads log only the error classification rather than raw driver messages, and every response disables caching (`private, no-store`).
- **Exact read-only boundary**: The plugin exposes no write, migration, or row-query endpoints (business data lives on business pages, and schema changes go through migrations). On a **managed** connection, a first read may initialize the framework's internal metadata bookkeeping tables while leaving all business tables and rows completely untouched; external connections store metadata on disk and create no tables in the external database.
- **Separate page and read permissions**: Under **System settings** in [Roles & permissions](roles-and-permissions.md), access is split into two grants:

| Permission | Action | What it allows |
| --- | --- | --- |
| **Database** (page access) | Access page | See and open **System settings › Database** |
| **Database explorer** (`databaseExplorer`) | **Read** | Call read-only endpoints to inspect connections and table structures |

Non-administrator roles browsing the page in a browser need both grants; restricted [API keys](api-keys.md) need only **Database explorer › Read** to inspect schemas.

## Designing schemas and connecting databases with natural language

When you want to create new business tables, adjust columns or indexes, switch the primary database, or attach an existing external database, describe the goal to your local agent in plain language:

```prompt
Design two business tables for Contracts and Payment records:
Contracts should have a unique contract number, customer name, total amount, signing date, and status.
Payment records should reference Contracts, prevent deleting a contract that already has payments, and include an index on contract and payment date.
Write the migrations and apply them to the current database.
```

```prompt
Connect our existing read-only external PostgreSQL CRM database as a secondary connection named externalCrm.
Skip all migrations and table changes on it, and set up its own environment variable prefix so deployment credentials can be injected cleanly.
```

After the agent applies the changes, open **System settings › Database**, click **Refresh**, and inspect both **Logical definition** and **Physical structure** to confirm columns, foreign keys, and indexes match your requirements.

## Related docs

- Grant database browsing permissions to roles or API keys: [Roles & permissions](roles-and-permissions.md) and [API keys](api-keys.md)
- Check active configuration sources and environment overrides: [Configuration](../operations/configuration.md)
- Install drivers and configure open-source or commercial databases: [Database configuration and compatibility](../../develop/app/database/database-configuration-and-compatibility.md)
- Configure multiple connections and attach existing databases: [Multiple and existing databases](../../develop/app/database/multiple-and-existing-databases.md)
- Developer guide for migrations, seeds, and sample data: [Migrations and seeds](../../develop/app/database/migrations-and-seeds.md)
