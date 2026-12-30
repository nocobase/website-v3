---
title: Deploy from the source code
description: Build NocoSupport from its source code and deploy it to a server, set the administrator, encryption keys and public address, and run it on PostgreSQL or MySQL.
---

Deploy from the source code when you have changed NocoSupport's code. Otherwise [Deploy with Docker](docker.md) is simpler.

## Build and deploy

Deploy NocoSupport as you would any other NocoBase application; see [Production deployment overview](../../manual/operations/deployment/overview.md). The recommended way is [Deploy with PM2 (app-installer)](../../manual/operations/deployment/pm2.md); behind Nginx or another proxy, see [Configure reverse proxy and HTTPS](../../manual/operations/deployment/reverse-proxy.md). You can also hand this to a coding agent.

A system for real use starts on a new database without the demo data, so do not set `APP_SAMPLE_DATA`. To run on PostgreSQL or MySQL, set it up before you build; see [Use PostgreSQL or MySQL](#use-postgresql-or-mysql).

## Configure before going live

Before the first start, set these in the application's `config.yml` or through the matching environment variables:

- **Default language** (`i18n.defaultLocale`, or `APP_DEFAULT_LOCALE`): the language new members see first. It is English unless you set it, for example to `zh-CN` for Simplified Chinese.
- **Initial administrator** (`users.initialAdmin`, or `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`): the account you sign in with the first time. Replace the example password.
- **Encryption keys** (`secrets.keys`, or `SECRETS_KEYS`): NocoSupport uses them to encrypt the model keys, mailbox passwords and platform connection credentials it stores. Set them before going live, back them up safely, and keep them unchanged when you upgrade. If they are lost, these credentials must be entered again.
- **Public address** (`app.publicOrigin`, or `APP_PUBLIC_ORIGIN`): the system's address as others reach it, without a path. Without it, saving in the browser is refused; links to help center articles in replies and the callback addresses of each platform also depend on it.

Password recovery in the customer portal, notification emails and similar features need a mail service that can send, configured under `mail.providers` in `config.yml`.

## Use PostgreSQL or MySQL

NocoSupport stores its data in SQLite by default and also runs on PostgreSQL and MySQL (MariaDB uses the MySQL driver). Choose the database before the first start: changing it later does not move the data, and the new database starts empty.

1. Create an empty database and an account that can create tables in it. For MySQL, use the `utf8mb4` character set.
2. In the NocoSupport folder, generate the configuration for that database:

   ```bash
   pnpm nocobase config init --dialect postgres   # or mysql
   ```

   A build carries the SQLite and PostgreSQL drivers; for MySQL, this command also moves its driver into the dependencies a build carries. If `config.yml` already exists, `--force` replaces it, together with its encryption keys, so do this before you store any keys.
3. Fill in the connection in `config.yml` as in [Database connections and dialects](../../develop/app/database/connections-and-dialects.md#postgresql), then check it with `pnpm nocobase config check`. On a server, the environment variables `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` and `DB_PASSWORD` override `config.yml`.
4. Start NocoSupport, or build and deploy it. The first start creates the tables.
