---
title: Database configuration and compatibility
metaDescription: Configure NocoBase 3 applications for SQLite, PostgreSQL, MySQL, MariaDB, SQL Server, Oracle, Dameng, KingbaseES, and OceanBase, with driver requirements, dialect limits, and runtime compatibility guidance.
---

NocoBase 3 supports eight database dialects across open-source and commercial drivers. Use this guide to choose a supported database, configure the application's main connection, check driver and version requirements, and handle platform and upgrade boundaries.

This page configures the application's main database, whose tables are initialized on startup. To add secondary managed databases or read existing externally owned tables, see [Multiple and existing databases](multiple-and-existing-databases.md). Changing connection settings does not migrate existing data between databases.

## Supported databases and drivers

A dialect is the `dialect` value in connection configuration, which selects the database driver. MariaDB shares the `mysql` dialect with MySQL. Official dialect packages load automatically at startup via `resolveDatabaseConfig()` once installed in production `dependencies`; explicit registration in `database.drivers` is optional and only required for custom dialects.

### Open-source database drivers

| Database | Driver package | Underlying driver | `dialect` | Default port | Notable defaults and fields |
| --- | --- | --- | --- | --- | --- |
| SQLite | `@nocobase/db-sqlite` | `better-sqlite3` | `sqlite` | None | `database` in YAML or `filename` in TypeScript; relative paths resolve under `storage/` |
| PostgreSQL | `@nocobase/db-postgres` | `pg` | `postgres` | 5432 | `database`, `schema` (`public`), `ssl` (`false` by default) |
| MySQL, MariaDB | `@nocobase/db-mysql` | `mysql2` | `mysql` | 3306 | `database`, `charset` (`utf8mb4`), `ssl`, or `socketPath` |
| Microsoft SQL Server | `@nocobase/db-mssql` | `tedious` | `mssql` | 1433 | `database`, `encrypt`, `trustServerCertificate` |
| Oracle Database | `@nocobase/db-oracle` | `oracledb` | `oracle` | 1521 | `serviceName` (for example `FREEPDB1`), account schema |

The default application template uses SQLite as its code default, so local development needs no separate database server. The default template preinstalls these five open-source drivers in `devDependencies`; first-time `pnpm nocobase config init --dialect <dialect> --json` promotes the selected preinstalled driver into `dependencies` and updates the lockfile. Every dialect selected in effective configuration must be a direct production dependency for deployment.

### Commercial database drivers

| Database | Driver package | Underlying driver | `dialect` | Default port | Requirements |
| --- | --- | --- | --- | --- | --- |
| Dameng<br><span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span> | `@nocobase/db-dameng` | `dmdb` | `dameng` | 5236 | Experimental driver; verify against your target Dameng version before use. Uses `schema` (or `connectString`) |
| KingbaseES<br><span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span> | `@nocobase/db-kingbase` | `pg` | `kingbase` | 54321 | PostgreSQL-compatible mode (`DB_MODE=pg`) |
| OceanBase CE<br><span class="edition-badge professional" title="Available in Professional and Enterprise editions">Professional+</span> | `@nocobase/db-oceanbase` | `mysql2` | `oceanbase` | 2881 | MySQL-compatible tenant; supports `socketPath` or `host` and `port` |

These three drivers are NocoBase Pro commercial packages requiring an appropriate license and authenticated access to the Pro registry. Configure the private registry and read token first; see [Develop overview](../../index.md).

## Prepare database connection details and project

The database server can run locally, on a separate server, or on a cloud platform. Docker is not required. Prepare a dedicated empty database or schema for the new application. Its account must be able to connect, read and write data, and create and alter tables, indexes, and other objects within the application's scope. Network databases must allow access from the application machine.

Obtain these details from your database administrator or cloud provider:

| Information | Purpose |
| --- | --- |
| Host and port | The database address; use the endpoint and port supplied by a cloud service |
| Database name, schema, or service name | Where the application stores data; the field depends on the database |
| Username and password | The account assigned to the application |
| TLS requirements | Whether encryption is required and whether a custom CA certificate is needed |

Prepare Node.js 24 or later and pnpm 11 (on Windows, use WSL and a POSIX shell such as Bash). Create the project without initializing SQLite yet:

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
```

The creation tool generates `my-app` and installs dependencies. NocoBase 3 is in beta; `PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` allows newly published packages for this creation command only.

## Install a driver and configure the database

Run the commands below in `my-app`, choosing one database section. `config init --json` generates `config.yml`, a first key under `secrets.keys`, and connection placeholders non-interactively without attempting a database connection. Fill in actual connection details and TLS settings before running the connection check.

Each YAML snippet shows a complete `database` section. Preserve `secrets` and other sections in `config.yml` rather than replacing the entire file. Replace `db.example.com`, the port, `my_app`, the account, and the password to match your service.

Keep `config.yml` out of Git. To apply settings from the CLI without placing secrets in shell history, use `config set`:

```bash
pnpm nocobase config set database.connections.main.host=db.example.com database.connections.main.username=app_user --json
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD --json
```

The default template also accepts process environment variables such as `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSL`, and `DB_FILENAME` for the `main` connection, overriding `config.yml`. Do not write `${DB_PASSWORD}` in YAML: it is not interpolated, and `config check` warns on literal `${NAME}` values. See [Configuration reference](../../reference/configuration.md) for full override precedence.

If `config.yml` already exists, install the required driver in `dependencies` and edit the connection section while preserving existing secrets. Driver versions must satisfy the application's dependency ranges; the `@beta` commands below are for a new beta application.

### SQLite

The default template already includes the SQLite driver. Initialize it directly:

```bash
mkdir -p storage
pnpm nocobase config init --dialect sqlite --json
```

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
```

In YAML, `database` is a file path resolved under the application's `storage/` directory (absolute paths and `:memory:` are also accepted). If you prefer `filename` or `DB_FILENAME`, remove `database` and ensure `DB_DATABASE` is not set, because `database` takes precedence during normalization. Create the parent directory before checking the connection, grant write permission to the application account, and persist the file across redeployments.

### PostgreSQL

Prepare a PostgreSQL database and an account authorized to use the target schema:

```bash
pnpm add @nocobase/db-postgres@beta
pnpm nocobase config init --dialect postgres --json
```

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

`database` is the database name. Use `public` for `schema`, or a schema your administrator has prepared and authorized. The example enables TLS; use `ssl: false` for a service without TLS. For a custom CA, change `ssl` to an object and put PEM certificate contents in `ssl.ca`, not a file path.

### MySQL and MariaDB

MySQL and MariaDB share the driver and the `mysql` dialect:

```bash
pnpm add @nocobase/db-mysql@beta
pnpm nocobase config init --dialect mysql --json
```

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

The database must already exist and support the character set your application needs (`utf8mb4` in the example). Use `ssl: false` without TLS, or supply PEM contents in `ssl.ca` for a custom CA. For Unix socket connections, use `socketPath` instead of `host` and `port` (and remove old host and port overrides). For MariaDB, keep `dialect: mysql`; do not change it to `mariadb`.

### Microsoft SQL Server

Prepare a database and a SQL login authorized to access it, read and write data, and manage its schema:

```bash
pnpm add @nocobase/db-mssql@beta
pnpm nocobase config init --dialect mssql --json
```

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

`database` is the database name. For a named instance, supply a reachable host and TCP port as well. The example encrypts the connection and validates the server certificate. For a local test server with a self-signed certificate, `trustServerCertificate: true` skips certificate validation; use a verifiable certificate in production.

### Oracle Database

Prepare the Oracle service name and an application user with the required schema permissions and tablespace quota:

```bash
pnpm add @nocobase/db-oracle@beta
pnpm nocobase config init --dialect oracle --json
```

```yaml
database:
  default: main
  connections:
    main:
      dialect: oracle
      host: db.example.com
      port: 1521
      serviceName: APPPDB
      username: app_user
      password: "replace-with-your-password"
```

Set `serviceName` to the service supplied by the administrator, such as the target PDB service (not a SID or regular database name). Application objects use the account's schema; do not substitute MySQL's `database` field.

### Dameng

The Dameng driver requires a NocoBase Pro commercial license and Pro registry access. Configure registry authentication first; see [Develop overview](../../index.md). The driver is experimental; verify it against the target database version before use.

```bash
pnpm add @nocobase/db-dameng@beta
pnpm nocobase config init --dialect dameng --json
```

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

Use the assigned schema name in `schema`, preserving its case (`connectString` can also replace `host` and `port`). Initialization does not generate a `database` field; do not put the schema name in that field.

### KingbaseES

Confirm the server uses PostgreSQL-compatible mode (`DB_MODE=pg`) and prepare the database and schema. Installation requires a NocoBase Pro commercial license and Pro registry authentication; see [Develop overview](../../index.md).

```bash
pnpm add @nocobase/db-kingbase@beta
pnpm nocobase config init --dialect kingbase --json
```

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

Set `schema` to an authorized schema. TLS follows the PostgreSQL configuration (`ssl: false` without TLS, or PEM contents in `ssl.ca`). Even in PostgreSQL-compatible mode, install `@nocobase/db-kingbase` and use `dialect: kingbase`.

### OceanBase

Use an OceanBase CE MySQL-compatible tenant and prepare a database and account within that tenant. Installation requires a NocoBase Pro commercial license and Pro registry authentication; see [Develop overview](../../index.md).

```bash
pnpm add @nocobase/db-oceanbase@beta
pnpm nocobase config init --dialect oceanbase --json
```

```yaml
database:
  default: main
  connections:
    main:
      dialect: oceanbase
      host: db.example.com
      port: 2881
      database: my_app
      username: app_user
      password: "replace-with-your-password"
      charset: utf8mb4
      ssl: true
```

Use the actual connection host and port (when connecting through a proxy, use its endpoint rather than assuming the direct port) or `socketPath`. Supply the full username including any tenant suffix required by the service. Match TLS (`ssl: false` or `ssl.ca`) to the service.

## Check the connection and start the application

Save `config.yml`, verify configuration and connectivity, and start the application only after the check passes:

```bash
pnpm nocobase config check --connect
pnpm dev
```

By default, `pnpm nocobase config check` connects to all non-SQLite databases; pass `--connect` to include SQLite, or `--no-connect` to validate configuration, secrets, and installed drivers without opening network connections. A failing check exits non-zero with `CONFIG_INVALID` and lists each finding and suggested fix. The check does not run migrations or replace functional verification after startup.

On first startup, the application runs pending migrations and required initialization. When the terminal prints a `Local:` URL, open the full address including its application path (such as `/main/`) and follow the [sign-in instructions](../../../getting-started/develop-your-first-app.md#create-and-start-the-application).

### Common connection problems

| Symptom | What to check |
| --- | --- |
| Missing database driver | Install the corresponding `@nocobase/db-*` package in `dependencies`. For commercial drivers, check licensing and Pro registry authentication. Rebuild deployment packages |
| Connection timeout or refusal | From the application machine, check host, port, database listening address, firewall, and cloud access allowlist |
| Invalid username or password | Check credentials and allowed source addresses. For OceanBase, also check the tenant and full username |
| Missing database, schema, or service | Confirm the database exists and schema permissions are granted. For Oracle, check `serviceName` |
| TLS or certificate error | Check encryption requirements, hostname, and CA trust using the dialect's TLS fields |
| Connection check passes but startup migration fails | Inspect the first migration error and permissions to create or alter tables and indexes. For Oracle, check tablespace quota |
| File edits still connect to the old database | Check whether `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, or other environment variables override `config.yml` |
| SQLite cannot open the file | Check the resolved file path, parent directory, and write permissions of the application account |

If the application has already initialized another database, preserve that database and its secrets and plan a data migration separately. Running `config init` again does not move existing data.

## Database versions and feature limitations

The following versions are configured as driver integration test targets. They are not a complete compatibility range or a list of minimum supported versions:

| Database | Integration test target |
| --- | --- |
| PostgreSQL | 16 |
| MySQL | 8.4 |
| MariaDB | 10.11 |
| Microsoft SQL Server | 2022 |
| Oracle Database | Oracle Free 23 |
| OceanBase CE | 4.4.2-lts |

Your deployment version must also support the features your application uses:

- **MySQL and MariaDB**: JSON filters use `JSON_OVERLAPS`, requiring MySQL 8.0.17+ or MariaDB 10.9+. Expression syntax for TEXT defaults requires MySQL 8.0.13+ or MariaDB 10.2.1+. See the [MySQL driver notes](https://github.com/nocobase/nocobase/blob/09646a97a60ce0758b3635454cb483cb3f1a57c3/packages/libs/db-mysql/README.md).
- **OceanBase**: OceanBase rejects defaults on TEXT and JSON columns, including MySQL expression defaults. With the `oceanbase` dialect, JSON column defaults are skipped during `CREATE TABLE` and `ALTER TABLE` with a warning, and the runtime does not automatically fill skipped JSON defaults on insert. Supply these values explicitly when inserting records; when adding a `NOT NULL` column to a populated table, add it as nullable, backfill existing rows, then enforce `NOT NULL`.
- **SQLite and native binaries**: Native modules must match the Node.js version, operating system, and CPU architecture. Generated applications set `better-sqlite3: false` under `allowBuilds` in `pnpm-workspace.yaml` so it loads prebuilt binaries for Linux (glibc and musl), macOS, and Windows on x64 and arm64 without a C++ toolchain; on other platforms, install a C++ toolchain, set `better-sqlite3: true`, and reinstall cleanly. If `oracledb` is missing its binary, check `allowBuilds` and run `pnpm rebuild oracledb`.

KingbaseES and OceanBase require the compatible modes listed under [Supported databases and drivers](#supported-databases-and-drivers). Verify application queries, migrations, and transactions against the target database before deployment.

## Runtime, package versions, and cross-platform deployment

| Item | Requirement or where to check |
| --- | --- |
| Node.js | 24 or later |
| pnpm | Use the version specified by `packageManager` in the application's `package.json` |
| Application template | Check `nocobase.defaultTemplateVersion` in `package.json` |
| Core, database drivers, and plugins | Install versions that satisfy each package's dependency ranges and `peerDependencies`; preserve the lockfile |

NocoBase packages have independent version numbers. A package's major version does not identify the NocoBase product version. Inspect your environment and installed packages with:

```bash
node --version
pnpm --version
pnpm list @nocobase/app-client @nocobase/app-server @nocobase/app-cli @nocobase/db --depth 0
```

Before upgrading, back up the database, runtime configuration, and secrets, and preserve the lockfile. Follow [Build and upgrade](../engineering/build-and-upgrade.md) to update the template and dependencies, and verify migrations, queries, transactions, and permissions in an isolated environment. Reverting code does not undo database schema changes, so prepare a data recovery plan as well.

When deploying to another operating system or CPU architecture, rebuild for the target platform (for example `pnpm build --target linux-x64`) instead of copying local native dependencies. Install database drivers in the application's production `dependencies` and rebuild the deployment package after adding a driver. See [CLI reference](../../reference/cli.md) for build options and [Deployment](../../../manual/operations/deployment/overview.md) for deployment steps.
