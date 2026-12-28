---
title: Database connections and dialects
metaDescription: "Configure or switch the main database for a NocoBase 3 application: overview of all 8 open-source and commercial databases, driver dependencies, config.yml and environment variable settings, dialect-specific field differences, version limits, and connection troubleshooting."
---

This guide explains which databases NocoBase 3 supports, how to configure or switch an application's **main database** (`database.connections.main`), and each database's driver dependencies, dialect-specific fields, and version limits.

The default application template uses local SQLite so you can develop without installing a separate database server. When moving to team collaboration or production, you can switch at any time to PostgreSQL, MySQL, MariaDB, SQL Server, Oracle, or a supported commercial database. To connect to multiple databases simultaneously or read existing external business tables, see [Connecting external databases](external-databases.md).

## Supported databases

Specify the database type in connection configuration using the `dialect` field (such as `postgres` or `mysql`). Once the corresponding driver package is installed in the application's production `dependencies`, the application automatically loads the driver at startup based on `dialect` without requiring manual registration.

### Open-source databases

| Database | `dialect` | Driver package | Default port | Key connection fields |
| --- | --- | --- | --- | --- |
| SQLite | `sqlite` | `@nocobase/db-sqlite` | None | `database` (relative paths resolve under `storage/`) |
| PostgreSQL | `postgres` | `@nocobase/db-postgres` | 5432 | `database`, `schema` (default `public`), `ssl` |
| MySQL, MariaDB | `mysql` | `@nocobase/db-mysql` | 3306 | `database`, `charset` (default `utf8mb4`), `ssl` or `socketPath` |
| Microsoft SQL Server | `mssql` | `@nocobase/db-mssql` | 1433 | `database`, `encrypt`, `trustServerCertificate` |
| Oracle Database | `oracle` | `@nocobase/db-oracle` | 1521 | `serviceName` (such as `FREEPDB1`; objects are stored in the account's schema) |

*(MariaDB shares both the driver package and `dialect: mysql` with MySQL.)*

### Commercial databases

| Database | `dialect` | Driver package | Default port | Prerequisites and key fields |
| --- | --- | --- | --- | --- |
| Dameng<br><span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span> | `dameng` | `@nocobase/db-dameng` | 5236 | Experimental driver; verify against your target version. Uses `schema` (also supports `connectString`) |
| KingbaseES<br><span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span> | `kingbase` | `@nocobase/db-kingbase` | 54321 | Requires PostgreSQL-compatible mode (`DB_MODE=pg`); uses `database` and `schema` |
| OceanBase CE<br><span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span> | `oceanbase` | `@nocobase/db-oceanbase` | 2881 | Requires a MySQL-compatible tenant; username includes tenant info; supports `socketPath` |

These three drivers are commercial packages. Before installing them, sign in to the **NocoBase Customer Portal** to obtain a commercial license and configure access to the private registry.

## Configure or switch the main database

Prepare a dedicated empty database or schema for the application, and ensure the account has permissions to connect, read and write data, and create and alter tables and indexes. Run all commands below from the application root directory.

### Step 1: Prepare the driver and initialize configuration

- **First-time initialization on a new project (open-source databases)**: The default template already preinstalls the five open-source drivers in `devDependencies`. Run the init command and the CLI automatically promotes the chosen driver to production `dependencies`, updates the lockfile, and generates `config.yml` along with the initial master encryption key in `secrets.keys`:

```bash
# Interactively choose a database, fill in connection details, and test connectivity
pnpm nocobase config init

# Or specify the dialect directly (sqlite / postgres / mysql / mssql / oracle)
pnpm nocobase config init --dialect postgres
```

- **Switching databases with an existing `config.yml`, or using a commercial database**: First install the target driver into production `dependencies` (`pnpm build` bundles only drivers listed in `dependencies`), then edit the `database` section of your existing `config.yml` directly while **preserving your existing `secrets.keys`** (changing connection settings does not migrate data from the previous database):

```bash
# For example, install a commercial driver or add another driver to dependencies
pnpm add @nocobase/db-kingbase
```

### Step 2: Fill in connection parameters (`config.yml` or environment variables)

Fill in `database.connections.main` in `config.yml` using the matching format from the next section (preserve `secrets` and other sections in the file rather than overwriting the entire file).

- **Do not commit `config.yml` to Git**, and **do not write `${DB_PASSWORD}` in YAML** (YAML does not expand variables, and `config check` warns on literal placeholders).
- Overriding main connection parameters via environment variables is recommended: `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSL`, and `DB_FILENAME` (or write values safely with the CLI so passwords stay out of shell history):

```bash
pnpm nocobase config set database.connections.main.host=db.example.com database.connections.main.username=app_user
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
```

### Step 3: Verify connectivity and start

```bash
pnpm nocobase config check --connect
pnpm dev
```

By default, `pnpm nocobase config check` verifies connectivity for non-SQLite databases; pass `--connect` to check SQLite as well, `--no-connect` to validate format and dependencies offline only, or `--strict` to treat warnings as failures. Starting the application against an empty database for the first time automatically runs migrations and initialization.

## `config.yml` examples by database

Replace the host, port, database name, username, and password in the examples below with your actual environment values.

### SQLite

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
```

- In YAML, use `database` for the file path; relative paths resolve under `storage/` (absolute paths and `:memory:` are also supported). Ensure `storage/` exists and is writable by the application process before startup, and persist the file across redeployments.

### PostgreSQL

```yaml
database:
  default: main
  connections:
    main:
      dialect: postgres
      host: db.example.com
      port: 5432
      database: my_app
      schema: public
      username: app_user
      password: "replace-with-your-password"
      ssl: true
```

- `schema` defaults to `public`, or can be set to an authorized dedicated schema. Set `ssl: false` when not using TLS. When using a custom CA, change `ssl` to an object and put the **PEM certificate content** (not a file path) in `ssl.ca`.

### MySQL and MariaDB

```yaml
database:
  default: main
  connections:
    main:
      dialect: mysql
      host: db.example.com
      port: 3306
      database: my_app
      username: app_user
      password: "replace-with-your-password"
      charset: utf8mb4
      ssl: true
```

- MariaDB also uses `dialect: mysql` (do not write `mariadb`). Set `ssl: false` without TLS, or pass PEM certificate content in `ssl.ca` for a custom CA. For Unix socket connections, use `socketPath` instead of `host` and `port`.

### Microsoft SQL Server

```yaml
database:
  default: main
  connections:
    main:
      dialect: mssql
      host: db.example.com
      port: 1433
      database: my_app
      username: app_user
      password: "replace-with-your-password"
      encrypt: true
      trustServerCertificate: false
```

- Named instances also require a directly reachable host and TCP port. In local test environments with self-signed certificates, you may temporarily set `trustServerCertificate` to `true`, but production environments should keep it `false` with a trusted certificate.

### Oracle Database

```yaml
database:
  default: main
  connections:
    main:
      dialect: oracle
      host: db.example.com
      port: 1521
      serviceName: FREEPDB1
      username: app_user
      password: "replace-with-your-password"
```

- Oracle uses `serviceName` (the target PDB service name, not a SID); do **not** set the `database` field. Confirm that the account has been granted tablespace quota.

### Dameng (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: dameng
      host: db.example.com
      port: 5236
      schema: APP_USER
      username: APP_USER
      password: "replace-with-your-password"
```

- Preserve the exact letter case of the assigned schema name in `schema` (you can also use `connectString` instead of `host` and `port`); do **not** set the `database` field. This driver is experimental, so verify thoroughly against your target Dameng version before going live.

### KingbaseES (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: kingbase
      host: db.example.com
      port: 54321
      database: my_app
      schema: public
      username: app_user
      password: "replace-with-your-password"
      ssl: true
```

- Requires PostgreSQL-compatible mode (`DB_MODE=pg`), yet you must still install `@nocobase/db-kingbase` and set `dialect: kingbase`. TLS configuration matches PostgreSQL.

### OceanBase (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: oceanbase
      host: db.example.com
      port: 2881
      database: my_app
      username: app_user@tenant_name
      password: "replace-with-your-password"
      charset: utf8mb4
      ssl: true
```

- Uses a MySQL-compatible tenant. When connecting through a proxy (OBProxy), use the actual proxy endpoint and supply the full username including tenant information; `socketPath` is also supported.

## Version limits, native dependencies, and cross-platform builds

- **MySQL and MariaDB**: JSON filtering relies on `JSON_OVERLAPS` (requires **MySQL >= 8.0.17** or **MariaDB >= 10.9**); TEXT expression defaults require **MySQL >= 8.0.13** or **MariaDB >= 10.2.1**.
- **OceanBase**: Does not support defaults on TEXT or JSON columns (the driver automatically skips JSON defaults with a warning during table creation and alteration, so inserts must provide values explicitly). When adding a `NOT NULL` column to an existing table, add it as nullable first, backfill existing rows, and then tighten it to `NOT NULL`.
- **Native drivers and cross-platform deployment**:
  - `better-sqlite3` (SQLite) uses prebuilt binaries by default on mainstream Linux (glibc / musl), macOS, and Windows on x64 and arm64 (`allowBuilds` in `pnpm-workspace.yaml` defaults to `better-sqlite3: false`); on other platforms, prepare a C++ toolchain, change that setting to `true`, and reinstall.
  - If `oracledb` is missing its binary, check `allowBuilds` and run `pnpm rebuild oracledb`.
  - When deploying across operating systems or CPU architectures, rebuild for the target platform from the source directory (such as `pnpm build --target linux-x64`) instead of copying your local `node_modules` (see [Build](../build.md)).
- **Official integration test reference versions** (for reference only, not a complete lower-bound compatibility list): PostgreSQL 16, MySQL 8.4, MariaDB 10.11, SQL Server 2022, Oracle Free 23, Dameng DM8, KingbaseES V9R1C1B30, and OceanBase CE 4.4.2-lts.

## Common connection troubleshooting

| Symptom | What to check |
| --- | --- |
| Missing database driver | Confirm the matching `@nocobase/db-*` package is in production `dependencies` (commercial drivers require private registry auth first), and rerun `pnpm build` after adding a driver |
| Connection timed out or refused | From the application host, verify hostname, port, database listen address, firewall rules, and cloud allowlists |
| Invalid username or password | Verify account credentials and allowed source hosts; for OceanBase, verify the full username including tenant info |
| Database, schema, or service does not exist | Confirm the target database is created and schema permissions are granted; for Oracle, verify `serviceName` |
| TLS or certificate error | Verify server encryption requirements, certificate hostname, and CA trust; `ssl.ca` must contain PEM text, not a file path |
| `config check` passes but startup migration fails | Inspect the first migration error and verify permissions to create or alter tables and indexes; for Oracle, also check tablespace quota |
| Edited `config.yml` still connects to the old database | Check whether `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, or other environment variables override the file (inspect with `pnpm nocobase config get database --explain`) |
| SQLite cannot open file | Check that the `storage/` parent directory exists and that the runtime user has write permissions |

## Related documentation

- Multi-database connections and reading existing external databases: [Connecting external databases](external-databases.md)
- Modeling, migrations, and initial data: [Collections and fields](collections.md), [Database migrations](migrations.md), [Seeds and sample data](seeds.md)
- Complete configuration precedence, environment variables, and key rotation: [Manual > Configuration](../../../manual/operations/configuration.md), [Configuration reference](../../reference/configuration.md)
- Cross-platform builds and production deployment: [Build](../build.md), [Manual > Production deployment overview](../../../manual/operations/deployment/overview.md)
