---
title: Database
metaDescription: Learn which 8 databases NocoBase supports, how multi-database and existing external database connections work, how versioned migrations evolve schemas, and how to inspect tables read-only in System settings.
---

NocoBase keeps your application free from database lock-in: it officially supports 8 open-source and commercial database engines, lets one app connect to multiple databases or existing ERP/CRM databases without altering their schemas, manages schema evolution via versioned migrations in code, and includes a read-only schema explorer for verification and troubleshooting.

## Supported databases and connection modes

Local development starts out of the box on SQLite; to switch to another database, simply tell your coding agent:

- **Open-source (5)**: SQLite, PostgreSQL, MySQL / MariaDB, SQL Server, and Oracle.
- **Commercial (3, Pro+)**: Dameng, KingbaseES, and OceanBase.

An application can connect to multiple databases at once, each configured with one of two schema ownership modes:

| Mode | Schema maintained by | Typical use |
| --- | --- | --- |
| **Managed** (`managed`) | This app via versioned migrations and seeds | Primary application database or dedicated analytics database |
| **External** (`external`) | Existing ERP, CRM, or upstream system | Connect to an existing database while skipping migrations and DDL |

**External** defines schema ownership, not data read-only access; whether business code can read or write rows still depends on database user privileges and app permissions.

## Manage databases with Coding Agent

Table creation, column changes, and indexes live as versioned migrations in your repository—reviewed in Git, tested, and deployed cleanly rather than edited live in the browser. Migrations run with a **migration lock** (only one runs at a time) and **checksum verification** (tampered history is rejected automatically). You can also package managed databases and files into a single **SHA-256 verified backup archive**—restores snapshot the current state first, reject incompatible archives, and roll back automatically on failure:

```prompt
Design two tables, Contracts and Payments: Contracts have a unique contract number, customer, total amount, sign date, and status. Payments reference Contracts, deleting a contract with existing payments must be blocked, and add an index on contract + payment date. Write and run the migration.
```

```prompt
Connect an external read-only PostgreSQL customer database named externalCrm. Do not run any migrations or DDL against it, and wire its connection parameters through a dedicated environment variable prefix.
```

## Inspect schemas read-only in System settings

Open **System settings › Database** (`/main/settings/database-explorer`), pick a connection and table, and switch between **Logical definition** and **Physical structure** to verify models or inspect production schemas (click **Refresh** after running migrations or upstream changes to reload metadata without restarting):

- **Logical definition (default)**: Shows NocoBase's parsed model—logical and physical table names, field types and attributes (primary key, length, precision, defaults, unique, enums), relations, logical indexes, and view SQL.

![Logical definition view for the orders table showing primary key, unique constraint, defaults, and field types](https://static-docs.nocobase.com/v3/manual/start/first-feature-db-v2.webp)

- **Physical structure (on demand)**: Queries the underlying database directly on switch to show real **physical columns**, **foreign keys** (with `ON DELETE` / `ON UPDATE` rules), **physical indexes**, and constraints.

![Physical structure view for the orders table showing native columns, indexes, and constraints](https://static-docs.nocobase.com/v3/manual/foundation/database-physical-v2.webp)

## Security and permission boundaries

- **Sanitized metadata only**: Endpoints return connection names, dialects, ownership modes, and schemas—never hosts, ports, credentials, SQLite paths, TLS certificates, or pool settings. Listing connections does not dial databases, so one unreachable external database never blocks inspecting others.
- **Strictly read-only**: No write, migration, or row-query endpoints exist. External connections read catalog metadata only and never create tables in external databases.
- **Split permissions**: [Roles & permissions](roles-and-permissions.md) separates **Database** (page access) and **Database explorer › View** (`databaseExplorer`); browser viewing requires both, while scoped [API keys](api-keys.md) only need View.

## Related documentation

- Assign database explorer page and view permissions: [Roles and permissions](roles-and-permissions.md)
- Manage `config.yml` connection layers and database environment variables: [Configuration](../operations/configuration.md)
- Multi-database configuration: [Develop › Database connections and dialects](../../develop/app/database/connections-and-dialects.md), [Connecting external databases](../../develop/app/database/external-databases.md)
- Versioned migrations and seeds: [Develop › Database migrations](../../develop/app/database/migrations.md)
