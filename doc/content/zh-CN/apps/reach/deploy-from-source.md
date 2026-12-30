---
title: 从源码部署
description: 从源码构建 NocoReach 并部署到服务器，设置管理员、加密密钥和访问地址，使用 PostgreSQL 或 MySQL。
---

改过 NocoReach 的代码时，从源码部署。否则[用 Docker 部署](docker.md)更简单。

## 构建和部署

像部署其他 NocoBase 应用一样部署 NocoReach，见[生产部署概览](../../manual/operations/deployment/overview.md)。推荐[使用 PM2 部署（app-installer）](../../manual/operations/deployment/pm2.md)；放在 Nginx 或其他代理后面时，见[配置反向代理与 HTTPS](../../manual/operations/deployment/reverse-proxy.md)。也可以交给编程 Agent 完成。

正式使用的系统在一个新的数据库上启动，不带演示数据，所以不要设置 `APP_SAMPLE_DATA`。

NocoReach 以单个应用进程运行。换用 PostgreSQL 或 MySQL 后，也不要启动多个进程共用一个数据库。

## 上线前的配置

在应用的 `config.yml` 中，或通过对应的环境变量设置：

- **初始管理员**（`users.initialAdmin`，或 `INITIAL_ADMIN_USERNAME`、`INITIAL_ADMIN_EMAIL`、`INITIAL_ADMIN_PASSWORD`）：你首次登录使用的账号。请替换示例密码。
- **加密密钥**（`secrets.keys`，或 `SECRETS_KEYS`）：NocoReach 用它加密存储的凭据，例如模型密钥、Google 授权和各数据源的 token。请在上线前设置好，并在升级时保持不变。
- **访问地址**（`APP_PUBLIC_ORIGIN`、`APP_BASE_PATH`）：用户实际打开的域名和路径。Google 授权的回调地址由它生成，本地 Agent 也通过它连接。

服务器要能访问你接入的数据来源。需要经过代理时，见[代理与出网](projects-network-schedules.md#代理与出网)。

## 使用 PostgreSQL 或 MySQL

NocoReach 默认把数据存在 SQLite 中，也可以运行在 PostgreSQL 和 MySQL 上。仓库的数据库测试使用 PostgreSQL 16 和 MySQL 8.4。在第一次启动前选定数据库：之后再换不会迁移数据，新数据库从空库开始。

1. 创建一个空数据库，以及一个可以在其中建表的账号。MySQL 使用 `utf8mb4` 字符集。
2. 在 NocoReach 目录中为这个数据库生成配置：

   ```bash
   pnpm nocobase config init --dialect postgres   # 或 mysql
   ```

   如果 `config.yml` 已经存在，不要重新生成：只修改数据库连接部分，保留原来的 `secrets.keys`。
3. 按[数据库连接配置](../../develop/app/database/connections-and-dialects.md#postgresql)在 `config.yml` 中填好连接，再用 `pnpm nocobase config check` 检查。在服务器上，环境变量 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME`、`DB_PASSWORD` 和 `DB_SSL` 会覆盖 `config.yml`。
4. 启动 NocoReach，或构建并部署。第一次启动时会建好数据表。

构建产物带有 SQLite 和 PostgreSQL 驱动。使用 MySQL 时，确认构建前 `@nocobase/db-mysql` 已在 `package.json` 的 `dependencies` 中，而不是只在 `devDependencies` 中。
