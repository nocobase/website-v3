---
title: 数据库连接配置
metaDescription: 为 NocoBase 3 应用配置或切换主数据库：一览开源与商业支持的 8 种数据库、驱动依赖、config.yml 与环境变量写法、各数据库特有字段差异、版本限制与连接排查。
---

本篇说明 NocoBase 3 支持哪些数据库、如何为应用配置或切换**主数据库**（`database.connections.main`），以及各数据库的驱动依赖、特有字段和版本限制。

默认应用模板使用本地 SQLite，无需安装独立数据库服务即可开发；上线或团队协作时，可随时切换为 PostgreSQL、MySQL、MariaDB、SQL Server、Oracle 或国产商业数据库。如需同时连接多个数据库或读取已有外部业务表，见 [多数据库与外部数据库](external-databases.md)。

## 支持的数据库

连接配置中通过 `dialect` 字段指定数据库类型（例如 `postgres`、`mysql`）。将对应驱动包安装到应用的生产 `dependencies` 中后，应用启动时会按 `dialect` 自动加载驱动，无需额外手动注册。

### 开源数据库

| 数据库 | `dialect` | 驱动包 | 默认端口 | 关键连接字段 |
| --- | --- | --- | --- | --- |
| SQLite | `sqlite` | `@nocobase/db-sqlite` | 无 | `database`（相对路径解析到 `storage/` 下） |
| PostgreSQL | `postgres` | `@nocobase/db-postgres` | 5432 | `database`、`schema`（默认 `public`）、`ssl` |
| MySQL、MariaDB | `mysql` | `@nocobase/db-mysql` | 3306 | `database`、`charset`（默认 `utf8mb4`）、`ssl` 或 `socketPath` |
| Microsoft SQL Server | `mssql` | `@nocobase/db-mssql` | 1433 | `database`、`encrypt`、`trustServerCertificate` |
| Oracle Database | `oracle` | `@nocobase/db-oracle` | 1521 | `serviceName`（如 `FREEPDB1`，对象存于账号对应 schema） |

*(MariaDB 与 MySQL 共用驱动包和 `dialect: mysql`。)*

### 商业数据库

| 数据库 | `dialect` | 驱动包 | 默认端口 | 适用前提与关键字段 |
| --- | --- | --- | --- | --- |
| 达梦<br><span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span> | `dameng` | `@nocobase/db-dameng` | 5236 | 实验性驱动，需在目标版本验证；使用 `schema`（支持 `connectString`） |
| 人大金仓 KingbaseES<br><span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span> | `kingbase` | `@nocobase/db-kingbase` | 54321 | 需运行在 PostgreSQL 兼容模式（`DB_MODE=pg`）；使用 `database` 与 `schema` |
| OceanBase CE<br><span class="edition-badge professional" title="适用于专业版和企业版">专业版+</span> | `oceanbase` | `@nocobase/db-oceanbase` | 2881 | 需使用 MySQL 兼容租户；用户名包含租户信息，支持 `socketPath` |

上述三个驱动属于商业包，安装前请先登录 **NocoBase Customer Portal** 获取商业授权并配置私有仓库访问权限。

## 配置或切换主数据库

为应用准备一个独立的空数据库或 schema，确保所用账号具备连接、读写以及建表、改表和建索引权限。以下操作均在应用根目录执行。

### 第 1 步：准备驱动并初始化配置

- **新项目首次初始化（开源数据库）**：默认模板已在 `devDependencies` 中预装上述 5 个开源驱动。直接运行初始化命令，CLI 会自动把所选驱动提升到生产 `dependencies`、更新锁文件，并生成 `config.yml` 和第一把加密主密钥 `secrets.keys`：

```bash
# 交互式选择数据库、填写连接信息并测试连通性
pnpm nocobase config init

# 或直接指定数据库类型（sqlite / postgres / mysql / mssql / oracle）
pnpm nocobase config init --dialect postgres
```

- **已有 `config.yml` 切换数据库，或使用商业数据库**：先将目标驱动安装到生产 `dependencies`（打包 `pnpm build` 只会携带 `dependencies` 中的驱动），再直接修改现有 `config.yml` 的 `database` 分区并**保留原有 `secrets.keys`**（修改连接不会自动搬迁旧库数据）：

```bash
# 例如安装商业驱动或补充其他驱动到 dependencies
pnpm add @nocobase/db-kingbase
```

### 第 2 步：填写连接参数（`config.yml` 或环境变量）

按下一节的对应数据库格式填写 `config.yml` 中的 `database.connections.main`（保留文件中的 `secrets` 等其他分区，不要覆盖整个文件）。

- **不要将 `config.yml` 提交到 Git**，也**不要在 YAML 中写 `${DB_PASSWORD}`**（YAML 不会做变量展开，`config check` 会告警）。
- 推荐通过环境变量覆盖主连接参数：`DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD`、`DB_SSL`、`DB_FILENAME`（或使用 CLI 安全写入，避免密码留在命令历史中）：

```bash
pnpm nocobase config set database.connections.main.host=db.example.com database.connections.main.username=app_user
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
```

### 第 3 步：校验连通性并启动

```bash
pnpm nocobase config check --connect
pnpm dev
```

默认 `pnpm nocobase config check` 会校验非 SQLite 数据库连通性；加 `--connect` 同时检查 SQLite，加 `--no-connect` 仅离线校验格式与依赖，加 `--strict` 将警告也视为失败。首次连接空库启动时会自动执行迁移和初始化。

## 各数据库 `config.yml` 配置示例

将下方示例中的主机、端口、库名、账号和密码替换为实际环境值。

### SQLite

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
```

- YAML 中统一用 `database` 指定文件路径，相对路径按 `storage/` 目录解析（也支持绝对路径和 `:memory:`）；启动前确认 `storage/` 目录存在且进程有写权限，重新部署时需持久化该文件。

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

- `schema` 默认 `public`，也可改为已授权的独立 schema；不使用 TLS 时改为 `ssl: false`。使用专用 CA 时，将 `ssl` 改为对象并在 `ssl.ca` 中填写 **PEM 证书正文**（而非证书文件路径）。

### MySQL 与 MariaDB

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

- MariaDB 同样填写 `dialect: mysql`（不要写成 `mariadb`）。不使用 TLS 时设为 `ssl: false`，专用 CA 通过 `ssl.ca` 传 PEM 证书正文；走 Unix Socket 时可用 `socketPath` 替代 `host` 与 `port`。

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

- 命名实例同样需提供可直连的主机与 TCP 端口。本地自签名测试环境可临时将 `trustServerCertificate` 设为 `true`，生产环境应保持 `false` 并使用可信证书。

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

- Oracle 使用 `serviceName`（目标 PDB 服务名，不是 SID），**不要**填写 `database` 字段；确认账号已分配表空间配额。

### 达梦（专业版+）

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

- `schema` 按实际分配的模式名保留大小写（也可使用 `connectString` 替代 `host` 和 `port`），**不要**填写 `database` 字段。该驱动为实验性，上线前需在目标达梦版本充分验证。

### 人大金仓 KingbaseES（专业版+）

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

- 需使用 PostgreSQL 兼容模式（`DB_MODE=pg`），但仍必须安装 `@nocobase/db-kingbase` 并填写 `dialect: kingbase`；TLS 用法与 PostgreSQL 相同。

### OceanBase（专业版+）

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

- 使用 MySQL 兼容租户；通过代理（OBProxy）连接时填写实际代理端点，用户名使用包含租户信息的完整形式，也可改用 `socketPath`。

## 版本限制、原生依赖与跨平台构建

- **MySQL 与 MariaDB**：JSON 过滤依赖 `JSON_OVERLAPS`（需 **MySQL ≥ 8.0.17** 或 **MariaDB ≥ 10.9**）；TEXT 表达式默认值需 **MySQL ≥ 8.0.13** 或 **MariaDB ≥ 10.2.1**。
- **OceanBase**：不支持为 TEXT 和 JSON 列设置默认值（驱动建表与改表时会自动跳过 JSON 默认值并输出警告，写入记录需显式传值）。给已有数据表新增 `NOT NULL` 列时，请先按可空列创建并回填历史数据，再收紧为 `NOT NULL`。
- **原生驱动与跨平台部署**：
  - `better-sqlite3`（SQLite）在主流 Linux（glibc / musl）、macOS 和 Windows 的 x64 / arm64 平台上默认使用预编译二进制（`pnpm-workspace.yaml` 中 `allowBuilds` 默认设为 `better-sqlite3: false`）；其他平台需备齐 C++ 工具链并将该项改为 `true` 后重装。
  - `oracledb` 若缺少二进制文件，检查 `allowBuilds` 后执行 `pnpm rebuild oracledb`。
  - 跨操作系统或 CPU 架构部署时，务必在源码目录按目标平台重新构建（如 `pnpm build --target linux-x64`），切勿直接复制本机 `node_modules`（详见 [构建](../build.md)）。
- **官方集成测试参考版本**（仅作参考，不代表完整兼容下限）：PostgreSQL 16、MySQL 8.4、MariaDB 10.11、SQL Server 2022、Oracle Free 23、达梦 DM8、人大金仓 V9R1C1B30、OceanBase CE 4.4.2-lts。

## 常见连接问题排查

| 现象 | 检查方向 |
| --- | --- |
| 提示缺少数据库驱动 | 确认对应 `@nocobase/db-*` 已写入应用生产 `dependencies`（商业驱动需先完成私有源认证），新增驱动后重新执行 `pnpm build` |
| 连接超时或被拒绝 | 从应用所在机器验证主机、端口、数据库监听地址、防火墙与云服务白名单 |
| 用户名或密码错误 | 核对账号、密码与允许来源主机；OceanBase 需核对包含租户信息的完整用户名 |
| 数据库、schema 或服务不存在 | 确认目标库已创建、schema 已授权；Oracle 核对 `serviceName` |
| TLS 或证书报错 | 核对服务端加密要求、证书域名与 CA；`ssl.ca` 需填写 PEM 正文而非文件路径 |
| `config check` 通过但启动迁移失败 | 查看首条迁移报错，检查账号建表、改表、建索引权限；Oracle 额外检查表空间配额 |
| 改了 `config.yml` 仍连旧库 | 检查 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE` 等环境变量是否覆盖了文件（可用 `pnpm nocobase config get database --explain` 排查） |
| SQLite 无法打开文件 | 检查 `storage/` 父目录是否存在及运行账号写权限 |

## 相关文档

- 多数据库连接与读取已有外部库：[多数据库与外部数据库](external-databases.md)
- 建模、迁移与初始数据：[数据表与字段](collections.md)、[数据库迁移](migrations.md)、[初始数据与示例数据](seeds.md)
- 完整配置优先级、环境变量与密钥轮换：[使用手册 › 应用配置](../../../manual/operations/configuration.md)、[配置项参考](../../reference/configuration.md)
- 跨平台构建与上线部署：[构建](../build.md)、[使用手册 › 生产部署概览](../../../manual/operations/deployment/overview.md)
