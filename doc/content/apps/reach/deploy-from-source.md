---
title: Deploy from the source code
description: Build NocoReach from its source code and deploy it to a server, set the administrator, encryption keys and access address, and run it on PostgreSQL or MySQL.
---

Deploy from the source code when you have changed NocoReach's code. Otherwise [Deploy with Docker](docker.md) is simpler.

## Build and deploy

Deploy NocoReach as you would any other NocoBase application; see [Production deployment overview](../../manual/operations/deployment/overview.md). The recommended way is [Deploy with PM2 (app-installer)](../../manual/operations/deployment/pm2.md); behind Nginx or another proxy, see [Configure reverse proxy and HTTPS](../../manual/operations/deployment/reverse-proxy.md). You can also hand this to a coding agent.

A system for real use starts on a new database without the demo data, so do not set `APP_SAMPLE_DATA`.

NocoReach runs as a single application process. Don't start several processes on one database, on PostgreSQL or MySQL either.

## Configure before going live

Set these in the application's `config.yml` or through the matching environment variables:

- **Initial administrator** (`users.initialAdmin`, or `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`): the account you sign in with the first time. Replace the example password.
- **Encryption keys** (`secrets.keys`, or `SECRETS_KEYS`): NocoReach uses them to encrypt the credentials it stores, such as model keys, the Google authorization and each data source's tokens. Set them before going live, and keep them unchanged when you upgrade.
- **Access address** (`APP_PUBLIC_ORIGIN` and `APP_BASE_PATH`): the domain and path people actually open. The callback address for Google authorization is built from it, and local agents connect through it.

The server must be able to reach the data sources you connect. If it has to go through a proxy, see [Proxy and outbound access](projects-network-schedules.md#proxy-and-outbound-access).

## Use PostgreSQL or MySQL

NocoReach stores its data in SQLite by default and also runs on PostgreSQL and MySQL. The repository's database tests use PostgreSQL 16 and MySQL 8.4. Choose the database before the first start: changing it later does not move the data, and the new database starts empty.

1. Create an empty database and an account that can create tables in it. For MySQL, use the `utf8mb4` character set.
2. In the NocoReach directory, generate the configuration for that database:

   ```bash
   pnpm nocobase config init --dialect postgres   # or mysql
   ```

   If `config.yml` already exists, don't generate it again: change only the database connection and keep the original `secrets.keys`.
3. Fill in the connection in `config.yml` as described in [Database connection configuration](../../develop/app/database/connections-and-dialects.md#postgresql), then check it with `pnpm nocobase config check`. On a server, the environment variables `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` and `DB_SSL` override `config.yml`.
4. Start NocoReach, or build and deploy it. The tables are created on the first start.

The build includes the SQLite and PostgreSQL drivers. For MySQL, make sure before building that `@nocobase/db-mysql` is under `dependencies` in `package.json`, not only under `devDependencies`.
