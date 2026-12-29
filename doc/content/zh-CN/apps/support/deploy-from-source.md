---
title: 从源码部署
description: 从源码构建 NocoSupport 并部署到服务器，设置管理员、加密密钥和访问地址，使用 PostgreSQL 或 MySQL。
---

改过 NocoSupport 的代码时，从源码部署。否则[用 Docker 部署](docker.md)更简单。

## 构建和部署

像部署其他 NocoBase 应用一样部署 NocoSupport，见[生产部署概览](../../manual/operations/deployment/overview.md)。推荐[使用 PM2 部署（app-installer）](../../manual/operations/deployment/pm2.md)；放在 Nginx 或其他代理后面时，见[配置反向代理与 HTTPS](../../manual/operations/deployment/reverse-proxy.md)。也可以交给编程 Agent 完成。

正式使用的系统在一个新的数据库上启动，不带演示数据，所以不要设置 `APP_SAMPLE_DATA`。要使用 PostgreSQL 或 MySQL，在构建前配置好，见[使用 PostgreSQL 或 MySQL](#使用-postgresql-或-mysql)。

## 上线前的配置

第一次启动前，在应用的 `config.yml` 中，或通过对应的环境变量设置：

- **默认语言**（`i18n.defaultLocale`，或 `APP_DEFAULT_LOCALE`）：设为 `zh-CN`，新成员第一次看到的界面就是简体中文。
- **初始管理员**（`users.initialAdmin`，或 `INITIAL_ADMIN_USERNAME`、`INITIAL_ADMIN_EMAIL`、`INITIAL_ADMIN_PASSWORD`）：你首次登录使用的账号。请替换示例密码。
- **加密密钥**（`secrets.keys`，或 `SECRETS_KEYS`）：NocoSupport 用它加密保存的模型密钥、邮箱密码和各平台连接的凭据。请在上线前设置好并妥善备份，升级时保持不变；丢失后，这些凭据需要重新填写。
- **访问地址**（`app.publicOrigin`，或 `APP_PUBLIC_ORIGIN`）：系统对外的地址，不含路径。不设置时，浏览器中的保存操作会被拒绝；回复中指向帮助中心文章的链接和各平台的回调地址也依赖它。

客户工单中心忘记密码、通知邮件等功能需要能发信的邮件服务，在 `config.yml` 的 `mail.providers` 中配置。

## 使用 PostgreSQL 或 MySQL

NocoSupport 默认把数据存在 SQLite 中，也可以运行在 PostgreSQL 和 MySQL 上（MariaDB 使用 MySQL 驱动）。在第一次启动前选定数据库：之后再换不会迁移数据，新数据库从空库开始。

1. 创建一个空数据库，以及一个可以在其中建表的账号。MySQL 使用 `utf8mb4` 字符集。
2. 在 NocoSupport 目录中为这个数据库生成配置：

   ```bash
   pnpm nocobase config init --dialect postgres   # 或 mysql
   ```

   构建产物自带 SQLite 和 PostgreSQL 驱动；选 MySQL 时，这条命令还会把 MySQL 驱动移入构建会带上的依赖。如果 `config.yml` 已经存在，`--force` 会连同其中的加密密钥一起替换它，所以要在保存任何密钥之前做这一步。
3. 按[数据库连接配置](../../develop/app/database/connections-and-dialects.md#postgresql)在 `config.yml` 中填好连接，再用 `pnpm nocobase config check` 检查。在服务器上，环境变量 `DB_DIALECT`、`DB_HOST`、`DB_PORT`、`DB_DATABASE`、`DB_USERNAME` 和 `DB_PASSWORD` 会覆盖 `config.yml`。
4. 启动 NocoSupport，或构建并部署。第一次启动时会建好数据表。
