---
title: 数据库配置与版本兼容
metaDescription: 为 NocoBase 3 应用配置 SQLite、PostgreSQL、MySQL、MariaDB、SQL Server、Oracle、达梦、人大金仓与 OceanBase 数据库，掌握驱动依赖、方言限制、运行环境与跨平台部署要求。
---

NocoBase 3 提供 8 种数据库方言，涵盖开源驱动与商业驱动。本篇说明如何选择数据库、配置应用主数据库连接、核对驱动与版本要求，以及升级与跨平台部署的注意事项。

本篇配置的是应用的主数据库，应用启动时会初始化所需数据表。如需配置额外的受管理连接或读取外部业务表，请参见[多数据库连接与接入已有数据库](multiple-and-existing-databases.md)。修改连接配置不会自动迁移已有数据。

## 支持的数据库与驱动

方言是连接配置中 `dialect` 的取值，用于选择对应的数据库驱动；MariaDB 与 MySQL 共用 `mysql` 方言。官方方言包安装到应用的生产 `dependencies` 并在配置中声明后，应用会在启动的 `resolveDatabaseConfig()` 阶段自动按需加载，无需在 `database.drivers` 中显式注册；仅自定义方言需要显式注册。

### 开源数据库驱动

| 数据库 | 驱动包 | 底层驱动 | `dialect` | 默认端口 | 常见默认值与关键字段 |
| --- | --- | --- | --- | --- | --- |
| SQLite | `@nocobase/db-sqlite` | `better-sqlite3` | `sqlite` | 无 | YAML 中使用 `database`，TypeScript 中使用 `filename`；相对路径解析到 `storage/` 下 |
| PostgreSQL | `@nocobase/db-postgres` | `pg` | `postgres` | 5432 | `database`、`schema`（默认 `public`）、`ssl`（默认 `false`） |
| MySQL、MariaDB | `@nocobase/db-mysql` | `mysql2` | `mysql` | 3306 | `database`、`charset`（默认 `utf8mb4`）、`ssl`，或使用 `socketPath` |
| Microsoft SQL Server | `@nocobase/db-mssql` | `tedious` | `mssql` | 1433 | `database`、`encrypt`、`trustServerCertificate` |
| Oracle Database | `@nocobase/db-oracle` | `oracledb` | `oracle` | 1521 | `serviceName`（如 `FREEPDB1`），对象存放于账号对应 schema |

默认应用模板以 SQLite 为代码默认值，本地开发无需单独安装数据库服务。默认模板在 `devDependencies` 中预装了上述 5 个开源驱动；首次执行 `pnpm nocobase config init --dialect <dialect> --json` 时，CLI 会将所选预装驱动提升到 `dependencies` 并更新锁文件。部署前，最终生效配置中用到的每个官方方言都必须位于应用的生产 `dependencies` 中。

### 商业数据库驱动

| 数据库 | 驱动包 | 底层驱动 | `dialect` | 默认端口 | 使用条件 |
| --- | --- | --- | --- | --- | --- |
| 达梦<br><span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span> | `@nocobase/db-dameng` | `dmdb` | `dameng` | 5236 | 实验性驱动，使用前需在目标达梦版本上验证；使用 `schema`（也支持 `connectString`） |
| 人大金仓 KingbaseES<br><span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span> | `@nocobase/db-kingbase` | `pg` | `kingbase` | 54321 | PostgreSQL 兼容模式（`DB_MODE=pg`） |
| OceanBase CE<br><span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span> | `@nocobase/db-oceanbase` | `mysql2` | `oceanbase` | 2881 | MySQL 兼容租户；支持 `socketPath` 或 `host` 与 `port` |

这三个驱动属于 NocoBase Pro 商业包，需要相应的商业授权及 Pro 私有仓库访问权限。安装前请先配置私有源和只读令牌，详见[开发概览](../../index.md)。

## 准备数据库连接信息与项目

数据库服务可以部署在本机、独立服务器或云平台上，无需使用 Docker。为新应用准备独立的空数据库或 schema，账号需能连接、读写数据，并在应用使用的范围内创建和修改表、索引等对象。网络数据库应允许应用所在机器访问。

向数据库管理员或云服务提供方取得以下信息：

| 信息 | 用途 |
| --- | --- |
| 主机和端口 | 数据库服务地址；云服务使用提供的连接端点和端口 |
| 数据库名、schema 或服务名 | 指定应用的数据存放位置，字段因数据库而异 |
| 用户名和密码 | 使用为应用分配的账号 |
| TLS 要求 | 是否要求加密连接，以及是否需要专用 CA 证书 |

准备 Node.js 24 或更高版本与 pnpm 11（Windows 使用 WSL，并在 Bash 等 POSIX shell 中执行命令）。创建项目后，先不要执行 SQLite 初始化步骤：

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
```

创建工具会生成 `my-app` 并安装依赖。NocoBase 3 处于 beta 阶段，`PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` 仅让这次创建命令可以安装刚发布的包。

## 安装驱动并配置数据库

以下操作均在 `my-app` 目录执行，按所用数据库选择一个小节。`config init --json` 以非交互方式生成 `config.yml`、`secrets.keys` 首个密钥和待填写的连接参数，不会尝试连接数据库。先按示例填写连接信息和 TLS 配置，再执行连接检查。

每个示例给出完整的 `database` 分区。初始化后请保留文件中的 `secrets` 与其他配置，不要用片段覆盖整个 `config.yml`。`db.example.com`、端口、`my_app`、账号和密码均需按实际服务替换。

`config.yml` 不提交到 Git。也可以通过 CLI 安全写入配置，避免在命令历史中留下明文密码：

```bash
pnpm nocobase config set database.connections.main.host=db.example.com database.connections.main.username=app_user --json
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD --json
```

默认模板同时支持通过进程环境变量 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD`、`DB_SSL` 和 `DB_FILENAME` 覆盖 `main` 连接配置。不要在 YAML 中写 `${DB_PASSWORD}`，它不会被变量替换，`config check` 也会对字面量 `${NAME}` 发出警告。完整覆盖优先级见[配置参考](../../reference/configuration.md)。

已有 `config.yml` 时，在 `dependencies` 中安装所需驱动后直接调整连接分区并保留原有密钥。驱动版本需与应用依赖范围兼容；下列 `@beta` 命令适用于新建 beta 应用。

### SQLite

默认模板已包含 SQLite 驱动，直接初始化：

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

YAML 中的 `database` 表示文件路径，相对路径按应用的 `storage/` 目录解析（也支持绝对路径和 `:memory:`）。如果改用 `filename` 或 `DB_FILENAME`，需移除 `database` 并确认没有 `DB_DATABASE` 覆盖，否则规范化时仍优先使用 `database`。连接检查前请确保父目录存在且运行账号有写权限，并在重新部署时持久化保存该文件。

### PostgreSQL

准备 PostgreSQL 数据库和可使用目标 schema 的账号：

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

`database` 为数据库名，`schema` 默认可用 `public`，也可改为管理员已准备并授权的 schema。示例启用 TLS；不使用 TLS 的服务改为 `ssl: false`。如服务使用专用 CA，将 `ssl` 改为对象，在 `ssl.ca` 中填写 PEM 格式证书内容，而不是证书文件路径。

### MySQL 与 MariaDB

MySQL 和 MariaDB 共用驱动与 `mysql` 方言：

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

数据库需已存在并支持应用需要的字符集（示例为 `utf8mb4`）。不使用 TLS 时改为 `ssl: false`，专用 CA 通过 `ssl.ca` 提供 PEM 格式证书内容。如需使用 Unix Socket 连接，可用 `socketPath` 替代 `host` 和 `port`（并清理旧的 host 与 port 覆盖项）。MariaDB 仍填写 `dialect: mysql`，不要改成 `mariadb`。

### Microsoft SQL Server

准备数据库和已获该数据库访问、读写及结构管理权限的 SQL 登录账号：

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

`database` 是数据库名；命名实例也应提供可连接的主机和 TCP 端口。示例启用加密并验证服务端证书。连接本地测试服务的自签名证书时，可按测试需要设置 `trustServerCertificate: true` 以跳过证书验证；生产环境应使用可验证的证书。

### Oracle Database

准备 Oracle 服务名、应用用户及其 schema 所需的权限和表空间配额：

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

`serviceName` 填管理员提供的服务名（如目标 PDB 服务名），它不是 SID 或普通数据库名。账号对应的 schema 用于存放应用对象，不要套用 MySQL 的 `database` 字段。

### 达梦

达梦驱动需要 NocoBase Pro 商业授权和 Pro registry 访问权限，请先完成仓库认证（见[开发概览](../../index.md)）。该驱动目前为实验性，需在目标数据库版本上验证后使用。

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

`schema` 使用实际分配的模式名并保留大小写（也可使用 `connectString` 替代 `host` 和 `port`）。初始化不会生成 `database` 字段，不要把 schema 名填写到该字段中。

### 人大金仓 KingbaseES

确认服务运行在 PostgreSQL 兼容模式（`DB_MODE=pg`），并准备数据库及 schema。安装前需具备 NocoBase Pro 商业授权并配置 Pro registry 认证（见[开发概览](../../index.md)）。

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

`schema` 填已授权的模式名。TLS 配置与 PostgreSQL 一致（不使用时改为 `ssl: false`，专用 CA 在 `ssl.ca` 中填写 PEM 内容）。虽然使用 PostgreSQL 兼容模式，仍需安装 `@nocobase/db-kingbase` 并填写 `dialect: kingbase`。

### OceanBase

使用 OceanBase CE 的 MySQL 兼容租户，准备该租户下的数据库和账号。安装前需具备 NocoBase Pro 商业授权并配置 Pro registry 认证（见[开发概览](../../index.md)）。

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

使用实际的连接端点（通过代理连接时填写代理端点，不要固定沿用直连端口）或 `socketPath`。用户名使用包含租户信息的完整形式，并按服务要求设置 `ssl` 或 `ssl.ca`。

## 检查连接并启动应用

保存 `config.yml` 后，先检查配置与连通性，确认通过后再启动：

```bash
pnpm nocobase config check --connect
pnpm dev
```

默认执行 `pnpm nocobase config check` 会连接除 SQLite 外的数据库；加 `--connect` 包含 SQLite 连接检查，加 `--no-connect` 则只校验配置、密钥和驱动依赖而不发起网络连接。检查失败时返回非零退出码和 `CONFIG_INVALID`，并列出问题项与修复建议。该检查不执行迁移，也不能替代启动后的功能验证。

首次启动会执行待运行的迁移和必要初始化。看到终端输出 `Local:` 地址后，打开完整地址并保留末尾的应用路径（例如 `/main/`），按[登录说明](../../../getting-started/develop-your-first-app.md#创建并启动应用)登录。

### 常见连接问题

| 现象 | 检查方法 |
| --- | --- |
| 提示缺少数据库驱动 | 在应用 `dependencies` 中安装对应 `@nocobase/db-*` 包；商业驱动还需检查授权和 Pro 私有仓库认证，并重新构建部署包 |
| 连接超时或被拒绝 | 从应用所在机器检查主机、端口、数据库监听地址、防火墙及云服务访问白名单 |
| 用户名或密码错误 | 核对账号、密码及允许的来源地址；OceanBase 还需核对租户和完整用户名 |
| 数据库、schema 或服务不存在 | 确认数据库已创建、schema 已授权；Oracle 核对 `serviceName` |
| TLS 或证书错误 | 核对服务端加密要求、主机名和 CA 信任，并按对应方言字段配置 |
| 连接检查通过，启动时迁移失败 | 查看第一条迁移错误，核对建表、修改表和索引等权限；Oracle 还需检查表空间配额 |
| 修改文件后仍连接旧数据库 | 检查 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE` 等环境变量是否覆盖 `config.yml` |
| SQLite 无法打开文件 | 检查解析后的文件路径、父目录及运行账号的写权限 |

如已初始化过其他数据库，请保留旧库和密钥并单独规划数据迁移；重新执行 `config init` 不会搬迁已有数据。

## 数据库版本与功能限制

下表是驱动集成测试配置使用的数据库版本，不代表完整的兼容版本范围或最低版本要求：

| 数据库 | 集成测试目标版本 |
| --- | --- |
| PostgreSQL | 16 |
| MySQL | 8.4 |
| MariaDB | 10.11 |
| Microsoft SQL Server | 2022 |
| Oracle Database | Oracle Free 23 |
| OceanBase CE | 4.4.2-lts |

选择部署版本时，还需满足应用使用的功能要求：

- **MySQL 与 MariaDB**：JSON 过滤使用 `JSON_OVERLAPS`，要求 MySQL 8.0.17 及以上或 MariaDB 10.9 及以上。TEXT 字段默认值使用的表达式语法要求 MySQL 8.0.13 及以上或 MariaDB 10.2.1 及以上。详见 [MySQL 驱动说明](https://github.com/nocobase/nocobase/blob/09646a97a60ce0758b3635454cb483cb3f1a57c3/packages/libs/db-mysql/README.md)。
- **OceanBase**：OceanBase 不支持为 TEXT 和 JSON 列设置默认值（包括 MySQL 表达式默认值）。使用 `oceanbase` 方言时，驱动在编译 `CREATE TABLE` 和 `ALTER TABLE` 时会跳过 JSON 列默认值并输出警告，运行时也不会在插入记录时自动回填被跳过的 JSON 默认值。写入记录时需显式提供字段值；给已有数据的表新增 `NOT NULL` 列时，应先按可空列创建、回填历史数据，再收紧为 `NOT NULL`。
- **SQLite 与原生二进制依赖**：原生模块需匹配 Node.js 版本、操作系统和 CPU 架构。生成的应用在 `pnpm-workspace.yaml` 的 `allowBuilds` 中默认配置 `better-sqlite3: false`，在 Linux（glibc 与 musl）、macOS 和 Windows 的 x64 与 arm64 平台上直接加载预编译二进制，无需 C++ 工具链；在其他平台需要安装 C++ 工具链、改为 `better-sqlite3: true` 并清理后重装。若 `oracledb` 缺少二进制，检查 `allowBuilds` 后执行 `pnpm rebuild oracledb`。

人大金仓和 OceanBase 需使用[支持的数据库与驱动](#支持的数据库与驱动)中指定的兼容模式，并在目标数据库上验证应用的查询、迁移和事务。

## 运行环境、包版本与跨平台部署

| 项目 | 要求与查看方式 |
| --- | --- |
| Node.js | 24 或更高版本 |
| pnpm | 使用应用 `package.json` 中 `packageManager` 指定的版本 |
| 应用模板 | 查看 `package.json` 的 `nocobase.defaultTemplateVersion` |
| Core、数据库驱动和插件 | 按各包的依赖范围及 `peerDependencies` 配套安装，保留锁文件 |

NocoBase 各个包独立编号，包的主版本号不等同于 NocoBase 产品版本。查看当前环境和已安装的包版本：

```bash
node --version
pnpm --version
pnpm list @nocobase/app-client @nocobase/app-server @nocobase/app-cli @nocobase/db --depth 0
```

升级前备份数据库、运行配置和密钥并保留锁文件，按[构建与升级](../engineering/build-and-upgrade.md)更新模板和依赖，并在独立环境中验证迁移、查询、事务及权限。回退代码不会自动撤销数据库结构变更，需同时准备数据恢复方案。

跨操作系统或 CPU 架构部署时，应为目标平台重新构建（如 `pnpm build --target linux-x64`），避免直接复制本机原生依赖。数据库驱动需安装在应用的生产 `dependencies` 中，并在新增驱动后重新构建部署包。构建参数见[命令行参考](../../reference/cli.md)，部署步骤见[部署指南](../../../manual/operations/deployment/overview.md)。
