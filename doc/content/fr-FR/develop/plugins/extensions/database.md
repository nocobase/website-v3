---
title: Extensions de base de données
metaDescription: "Déclarez des migrations et des données initiales (seeds) sur la connexion par défaut ou des connexions nommées dans les plugins NocoBase 3 via defineServerPlugin, en couvrant l'ordonnancement global par nom, l'immuabilité, les tests describeMigration, l'exposition de Repository et l'empaquetage nocobase-db-manifests."
---

Les plugins contribuent des migrations et des données initiales (seeds) de base de données via `defineServerPlugin({ baseDir, database })`, que l'application hôte applique au démarrage ou via `pnpm nocobase db apply`. Les API principales de modélisation, de requêtage, de migration et d'initialisation de données sont couvertes dans [Collections et champs](../../app/database/collections.md), [Migrations de base de données](../../app/database/migrations.md), [Données initiales et données d'exemple](../../app/database/seeds.md) et [Repositories](../../app/database/repositories.md) ; ce guide se concentre sur **les déclarations propres aux plugins, le ciblage multiconnexion, les manifestes de sommes de contrôle et les frontières de mise à niveau et de désinstallation**.

## Déclarer des ressources de base de données via `defineServerPlugin`

### Connexion par défaut et `connections` nommées

La génération avec `--with database` crée `database/migrations/`, `database/seeds/` (des brouillons `.ts.example` inactifs tant qu'ils ne sont pas renommés en `.ts`) ainsi que le script de génération de manifestes. Les répertoires d'un plugin omettent le sous-dossier `main/` de l'application et déclarent les chemins dans `server/plugin.ts` :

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
    // migrations et seeds de premier niveau ciblent la connexion par défaut de l'application (database.default, pas nécessairement "main")
    migrations: './database/migrations',
    seeds: './database/seeds',
    // Ciblez des connexions nommées de l'application lorsqu'un plugin intervient sur des connexions secondaires :
    // connections: { analytics: { migrations: './database/analytics/migrations' } },
  },
});

export default plugin;
```

- Les champs `migrations` et `seeds` de premier niveau ciblent toujours `database.default` ; omettez `seeds` lorsqu'aucun enregistrement initial n'est nécessaire.
- Utilisez `database.connections` pour cibler des connexions nommées de l'application (les entrées vides utilisent par défaut `database/<connection>/{migrations,seeds}` relativement à `baseDir`).

### Résolution de `baseDir` : source vs compilé

`baseDir` doit être un chemin absolu, et les chemins de ressources doivent commencer par `./` sans remontée parente :
- Depuis les sources (`server/plugin.ts`), `baseDir` pointe vers la racine du plugin (`database/migrations/`, `database/seeds/`).
- Depuis la sortie compilée (`dist/server/plugin.js`), `baseDir` pointe vers `dist/` (`dist/database/migrations/`, `dist/database/seeds/`), **sans aucun basculement de secours** entre les copies sources et compilées.

L'existence des répertoires, la déclaration du plugin, son enregistrement dans l'application (`server/plugins.ts`) et l'exécution des tâches (`db apply`) sont des étapes distinctes ; déclarer des ressources de base de données n'ouvre jamais automatiquement de routes CRUD ni de menus.

## Écrire des migrations immuables et des données initiales déterministes

### Ordonnancement inter-plugins et immuabilité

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

Respectez trois règles strictes pour les migrations de plugin :

- **Noms globalement uniques et ordonnancement global** : les tâches issues de l'application et de chaque plugin sur une même connexion sont fusionnées et **ordonnées globalement par `name`** (`packageName` enregistre uniquement la provenance et n'affecte ni l'ordre ni l'identité). Faites correspondre le nom du fichier au `name` exporté, préfixé par un horodatage et l'identifiant du plugin.
- **Les migrations fusionnées ou publiées sont immuables** : les sommes de contrôle hachent le texte source (SHA-256). Une fois fusionnée ou livrée dans une version (y compris bêta), ne modifiez jamais le fichier sur place : même un reformatage ou la modification d'un commentaire altère la somme de contrôle. Ajoutez toujours une nouvelle migration à la place.
- **Gardez les migrations autonomes** : n'importez jamais de définitions de schéma évolutives dans des migrations historiques ; utilisez `CollectionBuilder` ou encadrez tout DDL natif par `connection.notifySchemaChange()`.

### Données initiales requises vs données d'exemple optionnelles (`sample` / `sampleDataToken`)

- **Données initiales requises** : n'incluez que les enregistrements initiaux stables indispensables au fonctionnement du plugin, avec des identifiants fixes et une logique de rejeu idempotente qui n'écrase jamais les modifications effectuées par un administrateur. Ne créez jamais de schéma et n'insérez jamais de données initiales à répétition dans les hooks `boot()` d'un `ServiceProvider`.
- **Données d'exemple optionnelles** : placez les données de démonstration dans des fichiers de données initiales séparés marqués `sample: true`, contrôlés par l'initialisation au premier démarrage et `app.sampleData`. Lorsque la génération de données d'exemple doit invoquer d'autres services de plugin, enregistrez un générateur préfixé par le nom du plugin sur `sampleDataToken` pendant `ServiceProvider.boot()`.

## Requêter côté serveur et exposer des Repositories en HTTP

- **Requêtes côté serveur** : résolvez `databaseManagerToken` (`@nocobase/db`) et utilisez `database.repository<T>(collection, connection?)` afin de bénéficier des métadonnées logiques de collection et de la gestion des préfixes de tables (`database.query()` contourne les métadonnées de collection).
- **Exposition HTTP (`defineRepositoryApiRoutes`)** : expose des actions sur liste blanche à l'adresse `POST /api/{name}/{action}` selon deux règles clés :
  - Le `name` exposé doit être un segment de collection en camelCase (`/^[a-z][a-zA-Z0-9]*$/`), **jamais** l'espace de noms du plugin.
  - `defineRepositoryApiRoutes()` **n'installe ni authentification ni autorisation** : attachez explicitement `authenticationToken` et des politiques contrôlées côté serveur (`buildRepositoryPolicy()` ou `authz.database.authorizeRepository`) ; les nœuds de politique omis refusent l'accès par défaut, et bornez toujours `findMany.maxLimit`.

## Tester l'installation, les mises à niveau et la livraison des manifestes

### Tester avec `describeMigration` et `createDatabaseTest`

Testez les migrations sur une véritable base de données sous `tests/database/` à l'aide de `@nocobase/app-testing/server` :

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

`describeMigration()` applique les migrations prérequises, exécute `up()`, vérifie la cohérence entre schéma physique et schéma logique, annule via `down()`, puis réapplique la migration. Incluez les répertoires de migrations des plugins prérequis dans `sources` lorsque vous référencez leurs collections. Utilisez `createDatabaseTest()` issu du même point d'entrée pour les tests d'intégration de données initiales, de Repository et HTTP.

### `nocobase-db-manifests`, empaquetage et frontières de désinstallation

- **Conservez `nocobase-db-manifests` dans le build du plugin** : après la compilation TypeScript, `nocobase-db-manifests` marque chaque tâche compilée et génère `.manifest.json` (`sourceChecksum` et `artifactChecksum`) afin que les tâches sources et compilées partagent une identité unique. Ne modifiez jamais les manifestes à la main ; des manifestes absents ou incohérents font échouer le chargement sans repli vers les sources.
- **Frontières de l'archive tarball** : livrez `dist/database/` avec ses fichiers `.manifest.json` et excluez les sources brutes `database/` des archives publiées afin qu'elles ne puissent pas masquer la sortie compilée.
- **La désinstallation ne supprime jamais les tables** : `plugin unregister` et `remove` préservent le schéma et les données ; `db rollback` annule des lots globaux à l'échelle de l'application sur l'ensemble des plugins et ne constitue pas une commande de désinstallation de plugin.

## Documentation associée

- Guides principaux de base de données : [Collections et champs](../../app/database/collections.md), [Migrations de base de données](../../app/database/migrations.md), [Données initiales et données d'exemple](../../app/database/seeds.md), [Lire et écrire avec Repository](../../app/database/repositories.md)
- Point d'entrée de plugin serveur et autorisation des routes : [Extensions serveur](server.md)
- Structure, tests et publication : [Structure d'un plugin](../start/plugin-structure.md), [Tests](../delivery/testing.md), [Build et publication](../delivery/build-and-publish.md)
