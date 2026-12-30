---
title: Database extensions
metaDescription: Declare default and named-connection migrations and seeds in NocoBase 3 plugins via defineServerPlugin, covering global name ordering, immutability, describeMigration tests, Repository exposure, and nocobase-db-manifests packaging.
---

Plugins contribute database migrations and seeds through `defineServerPlugin({ baseDir, database })`, which the host App applies on startup or via `pnpm nocobase db apply`. Core modeling, query, migration, and seeding APIs are covered in [Collections and fields](../../app/database/collections.md), [Database migrations](../../app/database/migrations.md), [Seeds and sample data](../../app/database/seeds.md), and [Repositories](../../app/database/repositories.md); this guide focuses on **plugin-specific declarations, multi-connection targeting, checksum manifests, and upgrade/uninstall boundaries**.

## Declare database resources via `defineServerPlugin`

### Default connection and named `connections`

Scaffolding with `--with database` generates `database/migrations/`, `database/seeds/` (inactive `.ts.example` drafts until renamed to `.ts`), and the manifest build script. Plugin directories omit the App's `main/` subfolder and declare paths in `server/plugin.ts`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-notice-data',
  baseDir: path.resolve(import.meta.dirname, '..'),
  database: {
    // Top-level migrations / seeds target the App's default connection (database.default, not guaranteed to be "main")
    migrations: './database/migrations',
    seeds: './database/seeds',
    // Target named App connections when a plugin participates in secondary connections:
    // connections: { analytics: { migrations: './database/analytics/migrations' } },
  },
});

export default plugin;
```

- Top-level `migrations` and `seeds` always target `database.default`; omit `seeds` when no initial records are needed.
- Use `database.connections` to target named App connections (empty entries default to `database/<connection>/{migrations,seeds}` relative to `baseDir`).

### Source vs compiled `baseDir` resolution

`baseDir` must be an absolute path, and resource paths must begin with `./` without parent traversal:
- From source (`server/plugin.ts`), `baseDir` resolves to the plugin root (`database/migrations/`, `database/seeds/`).
- From compiled output (`dist/server/plugin.js`), `baseDir` resolves to `dist/` (`dist/database/migrations/`, `dist/database/seeds/`), with **no fallback** between source and compiled copies.

Directory existence, plugin declaration, App registration (`server/plugins.ts`), and task execution (`db apply`) are distinct steps; declaring database resources never opens CRUD routes or menus automatically.

## Write immutable migrations and deterministic seeds

### Cross-plugin ordering and immutability

```ts
// database/migrations/202611040020_notice_data_create_categories.ts
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202611040020_notice_data_create_categories',
  async up({ builder }) {
    await builder.createCollection('noticeCategories', (c) => {
      c.string('code', { length: 32 }).primary().notNull();
      c.string('title', { length: 100 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('noticeCategories');
  },
});

export default migration;
```

Follow three strict rules for plugin migrations:

- **Globally unique names and global ordering**: tasks from the App and every plugin on a connection are merged and **ordered globally by `name`** (`packageName` records provenance only and does not affect ordering or identity). Match the filename to the exported `name`, prefixed with timestamp and plugin identifier.
- **Merged or released migrations are immutable**: checksums hash source text (SHA-256). Once merged or shipped in any release (beta included), never edit the file in place—even reformatting or comment changes alter the checksum. Always add a newer migration instead.
- **Keep migrations self-contained**: never import live mutable schema definitions into historical migrations; use `CollectionBuilder` or wrap native DDL in `connection.notifySchemaChange()`.

### Required seeds vs optional sample data (`sample` / `sampleDataToken`)

- **Required seeds**: include only stable initial records required for the plugin to operate, using fixed IDs and idempotent replay logic that never overwrites administrator edits. Never create schema or repeatedly seed records inside `ServiceProvider` boot hooks.
- **Optional sample data**: place demonstration data in separate `sample: true` seeds controlled by first-boot setup and `app.sampleData`. When sample generation must invoke other plugin services, register a plugin-namespaced generator on `sampleDataToken` during `ServiceProvider.boot()`.

## Query in server code and expose Repositories over HTTP

- **Server queries**: resolve `databaseManagerToken` (`@nocobase/db`) and use `database.repository<T>(collection, connection?)` for logical collection metadata and table-prefix handling (`database.query()` bypasses collection metadata).
- **HTTP exposure (`defineRepositoryApiRoutes`)**: exposes allowlisted actions at `POST /api/{name}/{action}` with two key boundaries:
  - The exposure `name` must be a camelCase collection segment (`/^[a-z][a-zA-Z0-9]*$/`), **never** the plugin namespace.
  - `defineRepositoryApiRoutes()` **installs no authentication or authorization**: attach `authenticationToken` and server-owned policies (`buildRepositoryPolicy()` or `authz.database.authorizeRepository`) explicitly; omitted policy nodes deny by default, and always bound `findMany.maxLimit`.

## Test installation, upgrades, and manifest delivery

### Test with `describeMigration` and `createDatabaseTest`

Test migrations against a real database under `tests/database/` using `@nocobase/app-testing/server`:

```ts
import { fileURLToPath } from 'node:url';
import { describeMigration } from '@nocobase/app-testing/server';
import metadata from '../../package.json' with { type: 'json' };

describeMigration('202611040020_notice_data_create_categories', {
  sources: [
    {
      packageName: metadata.name,
      directory: fileURLToPath(
        new URL('../../database/migrations/', import.meta.url),
      ),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('noticeCategories').toHaveField('code', {
      type: 'string',
      nullable: false,
      length: 32,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('noticeCategories').not.toExist();
  },
});
```

`describeMigration()` applies prerequisite migrations, runs `up()`, checks physical and logical schema consistency, rolls back `down()`, and reapplies. Include prerequisite plugin migration directories in `sources` when referencing their collections. Use `createDatabaseTest()` from the same entry for seed, repository, and HTTP integration tests.

### `nocobase-db-manifests`, packaging, and uninstall boundaries

- **Keep `nocobase-db-manifests` in the plugin build**: after TypeScript compiles, `nocobase-db-manifests` marks each compiled task and emits `.manifest.json` (`sourceChecksum` and `artifactChecksum`) so source and compiled tasks share one identity. Never hand-edit manifests; missing or mismatched manifests fail loading without falling back to source.
- **Tarball boundaries**: ship `dist/database/` with its `.manifest.json` files and keep raw `database/` source out of published tarballs so it cannot shadow compiled output.
- **Uninstalling never drops tables**: `plugin unregister` and `remove` preserve schema and data; `db rollback` rolls back App-wide batches across plugins and is not a plugin uninstall command.

## Related documentation

- Core database guides: [Collections and fields](../../app/database/collections.md), [Database migrations](../../app/database/migrations.md), [Seeds and sample data](../../app/database/seeds.md), [Reading and writing with Repository](../../app/database/repositories.md)
- Server plugin entry and route authorization: [Server extensions](server.md)
- Structure, testing, and publishing: [Plugin structure](../start/plugin-structure.md), [Testing](../delivery/testing.md), [Build and publish](../delivery/build-and-publish.md)
