---
title: Deploy from the source code
description: Build NocoITAM from its source code and deploy it to a server, set the language, administrator, encryption keys and address, and run it on PostgreSQL or MySQL.
---

Deploy from the source code when you have changed NocoITAM's code. Otherwise [Deploy with Docker](docker.md) is simpler.

## Build and deploy

Deploy NocoITAM as you would any other NocoBase application; see [Production deployment overview](../../manual/operations/deployment/overview.md). The recommended way is [Deploy with PM2 (app-installer)](../../manual/operations/deployment/pm2.md); behind Nginx or another proxy, see [Configure reverse proxy and HTTPS](../../manual/operations/deployment/reverse-proxy.md). You can also hand this to a coding agent.

A system for real use starts on a new database without the demo data, so do not set `APP_SAMPLE_DATA`. To run on PostgreSQL or MySQL, set it up before you build; see [Use PostgreSQL or MySQL](#use-postgresql-or-mysql).

## Configure before going live

Before the first start, set these in the application's `config.yml` or through the matching environment variables:

- **Default language** (`i18n.defaultLocale`, or `APP_DEFAULT_LOCALE`): the language the starting data is written in. It is English unless you set it; set `zh-CN` to have the starting data written in Simplified Chinese.
- **Initial administrator** (`users.initialAdmin`, or `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`): the account you sign in with the first time. Replace the example password.
- **Encryption keys** (`secrets.keys`, or `SECRETS_KEYS`): NocoITAM uses them to encrypt the model keys and MDM credentials it stores. Set them before going live, back them up safely, and keep them unchanged when you upgrade. If they are lost, those credentials have to be entered again.
- **Public address** (`app.publicOrigin`, or `APP_PUBLIC_ORIGIN`): the address the system is reached at, without a path. Without it, saving from the browser is refused.

## Use PostgreSQL or MySQL

NocoITAM stores its data in SQLite by default and also runs on PostgreSQL and MySQL (MariaDB uses the MySQL driver). Choose the database before the first start: changing it later does not move the data, and the new database starts empty.

1. Create an empty database and an account that can create tables in it. For MySQL, use the `utf8mb4` character set.
2. In the NocoITAM folder, generate the configuration for that database:

   ```bash
   pnpm nocobase config init --dialect postgres   # or mysql
   ```

   A build carries the SQLite and PostgreSQL drivers; the MySQL driver is installed for development and tests only, and `--dialect mysql` also moves it into the dependencies a build carries. If `config.yml` already exists, `--force` replaces it, together with its encryption keys, so do this before you store any keys.
3. Fill in the connection in `config.yml` as in [Database connections and dialects](../../develop/app/database/connections-and-dialects.md#postgresql), then check it with `pnpm nocobase config check`. On a server, the environment variables `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` and `DB_PASSWORD` override `config.yml`.
4. Start NocoITAM, or build and deploy it. The first start creates the tables.
