---
title: Migrations de base de données
metaDescription: "Écrire et exécuter des migrations de base de données dans NocoBase 3 : structure des répertoires et defineMigration, modifications de schéma sûres et rattrapages de données historiques, opérations CLI et configuration, empreintes et verrous de concurrence, et tests up/down en boucle fermée."
---

Dans NocoBase 3, les **Migrations** prennent en charge l'évolution persistante du schéma ainsi que les rattrapages de données historiques lors des mises à niveau. Chaque modification de schéma correspond à un fichier de migration immuable exécuté par ordre de nom et enregistré dans une table d'historique.

Avant de commencer, consultez les guides associés selon leur responsabilité :

- Syntaxe complète de déclaration des champs, index, contraintes, relations et vues : [Collections et champs](collections.md).
- Enregistrements par défaut à l'installation et données de démonstration de développement : [Données initiales et données d'exemple](seeds.md).
- Générateur de requêtes bas niveau utilisé pour les rattrapages par lots dans les migrations : [Requêtes bas niveau avec Query](query.md).
- Configurations multi-connexions et bases externes en lecture seule : [Connecter des bases de données externes](external-databases.md).

## Écrire votre première migration

### Structure des répertoires et conventions essentielles

Les migrations applicatives sont organisées dans des répertoires par connexion pour les connexions de base de données gérées, avec `main` comme connexion par défaut :

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    │   ├── 202612010001_create_order_statuses.ts
    │   └── 202612050001_add_order_status_description.ts
    ├── seeds/
    └── collections/  # Cache de Collections généré automatiquement après les migrations (déjà dans .gitignore)
```

> Les noms de répertoires doivent correspondre aux noms des connexions gérées configurées dans `server/config/database.ts` ; créer un répertoire n'enregistre pas automatiquement une connexion. Les connexions externes marquées `schemaManagement: 'external'` n'autorisent pas l'exécution de migrations (`--all` les ignore automatiquement). Conservez `database/tsconfig.json` issu du modèle afin que les fichiers de migration restent inclus dans la vérification de types.

Gardez quatre conventions essentielles à l'esprit lors de la rédaction de migrations :

- **Export par défaut et correspondance exacte du nom** : chaque fichier doit utiliser `export default defineMigration({ ... })`. `name` doit correspondre exactement au nom du fichier sans son extension, et les valeurs de `name` sur l'ensemble de l'application et de tous les plugins d'une même connexion doivent être globalement uniques. Ne placez pas de fichiers utilitaires directement à la racine de `migrations/`.
- **Ordre global par nom** : les migrations de l'application et de tous les plugins activés sur la même connexion sont fusionnées et exécutées dans l'ordre lexicographique de `name`, **indépendamment de l'ordre d'enregistrement des plugins**. Utilisez un préfixe horodaté de longueur fixe (tel que `202612010001_<slug>`) pour garantir un ordre déterministe.
- **Exactement l'un de `down` ou `irreversible: true`** : chaque migration doit soit fournir une fonction de retour en arrière `down(context)`, soit déclarer explicitement `irreversible: true` ; vous ne pouvez ni omettre les deux, ni définir les deux simultanément.
- **Les fichiers déjà exécutés sont immuables** : une fois une migration fusionnée dans la branche principale ou exécutée dans un environnement partagé, ne modifiez plus sa logique sur place et n'insérez pas un horodatage antérieur hors séquence ; ajoutez toujours une nouvelle migration avec un horodatage ultérieur pour les changements suivants.

### `defineMigration()` et options

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612010001_create_order_statuses',
  async up({ builder }) {
    await builder.createCollection('orderStatuses', (collection) => {
      collection.string('code', { length: 32 }).primary().notNull();
      collection.string('title', { length: 100 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orderStatuses');
  },
});
```

Toutes les options prises en charge par `defineMigration()` :

| Option | Obligatoire | Description |
| --- | --- | --- |
| `name` | Oui | Identifiant unique de la migration ; doit correspondre exactement au nom du fichier sans son extension |
| `up` | Oui | Logique de mise à niveau avec la signature `(ctx: MigrationContext) => Promise<void>` |
| `down` | Soit `down`, soit `irreversible` | Logique de retour en arrière ; lorsque `down` est déclaré, `irreversible: true` ne doit pas être défini |
| `irreversible` | Soit `down`, soit `irreversible` | Définissez à `true` et omettez `down` pour une suppression ou restructuration irréversible de données ; annuler un lot contenant cette migration échoue et bloque l'exécution |
| `transaction` | Non (`'auto'` par défaut) | Accepte `true`, `false` ou `'auto'` ; définissez explicitement à `false` pour les instructions DDL que la base de données interdit dans une transaction |
| `shouldRun` | Non | Vérification préalable en lecture seule pour les migrations en attente ; renvoyer `false` ignore l'exécution sans écrire dans la table d'historique |

### Capacités et limites de `MigrationContext`

`MigrationContext`, transmis à `up()`, `down()` et `shouldRun()`, fournit les capacités restreintes suivantes :

| Propriété | Description |
| --- | --- |
| `builder` | Unique point d'entrée pour toute création ou modification de table, suppression de colonne, gestion d'index, de contraintes, de relations et de vues |
| `query` | Point d'entrée par défaut pour les rattrapages de données historiques et les transformations par lots ; suit les règles de nommage de la connexion sans couplage aux évolutions futures des Collections |
| `repository(name)` | Repository lié à la connexion de migration courante ; n'émet pas d'événements de modification de données. À utiliser avec parcimonie dans `up()` uniquement lorsque `query` ne peut pas exprimer l'écriture, et ne vous appuyez pas dessus dans `down()` |
| `connection` | Objet de connexion restreint (`name`, `driver`, `dialect`, `capabilities`, `client()`, `notifySchemaChange()`) ; n'expose pas `collections` |
| `config` | Instantané en lecture seule de la configuration applicative accessible via `config.get(key)` |
| `container` | Résolveur de services restreint **n'autorisant que deux tokens d'infrastructure** : `idGeneratorToken` (génération de clés primaires distribuées) et `secretsServiceToken` (rechiffrement de secrets) ; résoudre `databaseManagerToken` ou tout service métier lève immédiatement une erreur |

## Modèles courants de modification de schéma et de rattrapage de données

### Ajouter, modifier et supprimer des colonnes et des index

Pour ajouter des champs ou des index lors d'itérations ultérieures, créez une nouvelle migration et appelez `builder.alterCollection()` :

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612050001_add_order_status_description',
  async up({ builder }) {
    await builder.alterCollection('orderStatuses', (collection) => {
      collection.text('description').nullable();
      collection.integer('sortOrder').notNull().defaultTo(0);
      collection.index(['sortOrder'], { name: 'idx_order_statuses_sort' });
    });
  },
  async down({ builder }) {
    await builder.alterCollection('orderStatuses', (collection) => {
      collection.dropIndex('idx_order_statuses_sort');
      collection.dropFields('description', 'sortOrder');
    });
  },
});
```

### Ajouter des colonnes non nulles, rattraper des données et renommer des champs

Lorsque vous ajoutez une colonne obligatoire (`notNull()`) à une table qui contient déjà des lignes, n'ajoutez jamais directement une colonne non nulle sans valeur par défaut, et **n'appelez pas** à nouveau `collection.string(...)` après le rattrapage (cela émettrait un second `ADD COLUMN` et échouerait avec une erreur de colonne en double).

Suivez le modèle standard en trois étapes : **ajoutez d'abord la colonne comme nullable, remplissez rétroactivement les lignes existantes avec `query`, puis appelez `builder.alterField()` pour la rendre non nulle avec une valeur par défaut** :

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612060001_add_order_currency',
  async up({ builder, query }) {
    // 1. Ajouter d'abord le champ comme colonne nullable
    await builder.alterCollection('orders', (collection) => {
      collection.string('currency', { length: 16 }).nullable();
    });

    // 2. Rattraper la valeur par défaut pour les lignes existantes
    await query
      .updateTable('orders')
      .set({ currency: 'USD' })
      .where('currency', 'is', null)
      .execute();

    // 3. Passer en non nul et définir une valeur par défaut avec alterField (ne pas rappeler collection.string)
    await builder.alterField('orders', 'currency', {
      type: 'string',
      length: 16,
      nullable: false,
      defaultValue: 'USD',
    });
  },
  async down({ builder }) {
    await builder.dropField('orders', 'currency');
  },
});
```

- **Renommage de champ** : `CollectionBuilder` ne possède pas de méthode autonome `renameField`. Pour renommer une colonne tout en préservant les données historiques, appliquez le même modèle : ajoutez la colonne cible nullable, copiez les valeurs de l'ancienne colonne vers la nouvelle, rendez-la non nulle avec `alterField()` si nécessaire, puis supprimez l'ancienne colonne avec `dropField()` (les mises à jour de table entière sans clause `where` doivent chaîner explicitement `.allowAllRows()` sur `query.updateTable()`). Pour les fusions de données ou suppressions de colonnes irréversibles, définissez `irreversible: true` et omettez `down()`.
- **Générer des clés primaires distribuées** : lorsqu'un rattrapage a besoin d'identifiants Snowflake, obtenez le générateur via `container.resolve(idGeneratorToken)` (importé depuis `@nocobase/app-server/id-generator`).

### Choisir entre `query` et `repository()`

| Critère | `query` (recommandé par défaut) | `repository(name)` (selon le besoin) |
| --- | --- | --- |
| Stabilité à long terme | Ne dépend que des règles de nommage de la connexion et non des définitions futures des Collections, préservant la robustesse des montées de version | Résout les champs et relations à partir des définitions de Collection à l'exécution ; les évolutions ultérieures du schéma peuvent diverger des hypothèses d'anciennes migrations |
| Cas d'usage adaptés | Rattrapages de données historiques, conversions de valeurs de statut, nettoyages par lots et mises à jour inter-tables | Encodage/décodage multi-bases de valeurs (tels que `json`, `boolean` et dates/heures) ou écritures de relations |
| Utilisation dans `down()` | Autorisée | **Déconseillée** (lors d'un retour en arrière, les définitions actuelles de Collection ne correspondent souvent plus à l'état historique) |
| Événements de modification de données | N'en émet pas | **N'en émet pas non plus** (les écouteurs métier peuvent ne pas être démarrés pendant les migrations ; voir [Événements de modification de données](events.md)) |

### DDL non transactionnel et saut conditionnel (`shouldRun`)

Certaines bases de données imposent des restrictions particulières sur le DDL à l'intérieur des transactions :

- **Instructions interdites dans une transaction par PostgreSQL** : par exemple, `CREATE INDEX CONCURRENTLY` et `ALTER TYPE ... ADD VALUE` doivent déclarer `transaction: false`.
- **Validations implicites dans MySQL et Oracle** : ces deux bases valident implicitement la transaction active sur la plupart des instructions DDL ; même lorsque les transactions sont activées, le DDL précédent ne peut pas être annulé si une étape ultérieure échoue.

Lorsque vous écrivez une migration avec `transaction: false` ou un DDL en plusieurs étapes, combinez `IF NOT EXISTS` ou une inspection d'état via `builder.getCollection()` afin qu'une relance après interruption reste sûre :

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612090001_create_orders_status_index_concurrently',
  transaction: false,
  async up({ connection }) {
    if (connection.dialect !== 'postgres') return;
    const knex = await connection.client<import('knex').Knex>();
    await knex.raw(
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_status_created ON orders (status, created_at)',
    );
  },
  async down({ connection }) {
    if (connection.dialect !== 'postgres') return;
    const knex = await connection.client<import('knex').Knex>();
    await knex.raw(
      'DROP INDEX CONCURRENTLY IF EXISTS idx_orders_status_created',
    );
  },
});
```

Si une migration ne doit s'exécuter que lorsqu'une condition précise est vérifiée, déclarez `shouldRun(context)` :

- Évaluée uniquement pour les migrations en attente avant le démarrage de la transaction `up` ; elle doit renvoyer un `boolean` strict et n'effectuer que des vérifications en lecture seule (aucune écriture de table ni modification de schéma).
- Renvoyer `false` ignore la migration **sans écrire dans la table d'historique ni incrémenter le numéro de lot**, de sorte qu'elle sera réévaluée lors de l'exécution suivante.
- `--dry-run` n'exécute pas `shouldRun()` (la migration figure donc toujours dans la liste en attente), et `rollback` ignore également `shouldRun()`.

## Commandes CLI et configuration

### Commandes CLI courantes

```bash
# 1. Valider la configuration et prévisualiser les tâches en attente avant publication (--dry-run est strictement en lecture seule : aucun verrou, aucune création de table)
pnpm nocobase config check
pnpm nocobase db apply --connection main --dry-run

# 2. Appliquer les migrations en attente et les données initiales obligatoires sur la connexion par défaut ou toutes les connexions gérées
pnpm nocobase db apply
pnpm nocobase db apply --all

# 3. Vérifier que le cache local généré des Collections correspond à la base de données
pnpm nocobase collections generate --connection main --check
pnpm nocobase collections doctor --connection main
```

Ensemble des commandes opérationnelles de base de données (`--connection <name>` et `--all` sont mutuellement exclusifs) :

| Commande | Rôle | Options courantes |
| --- | --- | --- |
| `pnpm nocobase db apply` | Exécute dans l'ordre les migrations en attente et les données initiales obligatoires ; valide d'abord les dépendances de pilotes des connexions configurées | `--connection <name>`, `--all`, `--dry-run`, `--no-collections` |
| `pnpm nocobase db rollback` | Annule toutes les migrations du **dernier lot**, en exécutant `down()` dans l'ordre inverse (il n'existe pas d'option `--steps`) | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db redo` | Annule le dernier lot de migrations, puis réexécute les migrations en attente et les données initiales | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db repair` | Aligne les empreintes d'historique divergentes des migrations et des données initiales sur les fichiers source actuels **sans exécuter le code de migration ni modifier le schéma** | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db reset` | Supprime tous les objets de schéma gérés (y compris les tables d'historique) sur les connexions gérées sélectionnées, puis réexécute toutes les migrations et données initiales sur une base vide | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db unlock` | Inspecte et libère les verrous de migration et de données initiales ; libère par défaut les verrous expirés, et `--force` libère de force les verrous actifs | `--connection <name>`, `--all`, `--force` |

> Dans les terminaux interactifs, `rollback`, `redo`, `repair` et `reset` affichent les connexions et la liste des migrations concernées et demandent une confirmation ; dans les environnements non interactifs comme la CI, omettre `--force` rejette immédiatement l'exécution afin d'éviter toute modification accidentelle.

### Gestion des dérives d'empreinte et limites du retour en arrière

Lorsque le fichier source d'une migration déjà exécutée change, l'exécution suivante signale une dérive d'empreinte (checksum). Choisissez la commande adaptée au scénario :

| Scénario | Action recommandée | Effet réel |
| --- | --- | --- |
| Seuls le formatage du code, les commentaires ou les imports de types ont changé, avec **zéro modification de la sémantique de schéma ou de données** | `pnpm nocobase db repair` | Inspectez d'abord la liste avec `--dry-run`, puis alignez les empreintes d'historique sur les empreintes actuelles des sources sans exécuter `up()` ni `down()` |
| Logique du dernier lot de migrations révisée sur une **branche de développement non fusionnée** nécessitant une réexécution | `pnpm nocobase db redo` | Annule d'abord le dernier lot, puis réexécute les migrations et les données initiales en attente (les seeds déjà enregistrés ne sont pas réexécutés) |
| Migration **déjà fusionnée dans la branche principale ou exécutée dans un environnement partagé ou de production**, et de nouveaux changements sont nécessaires | Ajouter un nouveau fichier de migration + `pnpm nocobase db apply` | Garde les migrations historiques immuables et fait évoluer le schéma vers l'avant via une nouvelle migration |

Gardez deux limites à l'esprit lorsque vous utilisez les commandes de retour en arrière et de réinitialisation :

- **`db rollback` annule tout un lot d'un bloc** : toutes les migrations exécutées au cours d'un même `apply` (incluant celles de l'application et des plugins dans ce lot) partagent un même numéro `batch` et exécutent `down()` ensemble dans l'ordre inverse. Si une migration du lot n'a plus de fichier source, définit `irreversible: true` ou omet `down()`, l'ensemble du retour en arrière est interrompu avant l'exécution du moindre `down()`. Un retour en arrière ne réexécute pas les données initiales.
- **`db reset` est réservé au développement et aux tests** : il supprime directement les objets de schéma gérés sans appeler `down()`. Avec `--all`, si une connexion ultérieure échoue, les connexions déjà réinitialisées ne sont pas rétablies.

### Configuration applicative et bonnes pratiques de déploiement dev/prod

Configurez les migrations par connexion sous `database.connections.<name>.migrations` dans `config.yml` (ou `server/config/database.ts`) :

```yaml
# config.yml
database:
  connections:
    main:
      migrations:
        # Désactivez l'exécution automatique au démarrage lorsque les déploiements multi-réplicas en production exécutent db apply explicitement dans un pipeline
        autoRun: false
        onChecksumMismatch: error
        onMissingSource: warn
    analytics:
      migrations:
        # Les connexions gérées autres que celle par défaut sont à false par défaut ; activez selon le besoin
        autoRun: true
        tableName: __analytics_migrations
        lockTableName: __analytics_migration_lock
```

Options de configuration courantes :

| Option | Valeur par défaut | Description |
| --- | --- | --- |
| `autoRun` | `true` pour la connexion par défaut, `false` pour les autres | Indique s'il faut exécuter automatiquement les migrations pour cette connexion au démarrage |
| `directory` | `database/<connection>/migrations` | Chemin personnalisé du répertoire des migrations (résolu relativement à la racine de l'application) ; mutuellement exclusif avec `sources` |
| `sources` | Non défini | Déclare explicitement plusieurs sources de migrations ; mutuellement exclusif avec `directory` |
| `onChecksumMismatch` | `'warn'` | Politique appliquée lorsque l'empreinte source d'une migration exécutée change (`'warn'` ou `'error'`) |
| `onMissingSource` | `'warn'` | Politique appliquée lorsqu'une migration exécutée d'un paquet participant n'a plus de fichier source (`'warn'` ou `'error'`) |
| `tableName` | `'__nocobase_migrations'` | Nom personnalisé de la table d'historique des migrations |
| `lockTableName` | `'__nocobase_migration_lock'` | Nom personnalisé de la table de verrou de concurrence des migrations |
| `packageName` | `name` dans le `package.json` de l'application | Nom du paquet source enregistré dans la table d'historique |
| `extensions` | `['.js', '.mjs', '.cjs', '.ts']` | Extensions de fichiers autorisées au chargement |

Comportement au démarrage et bonnes pratiques de mise en production :

- **Ordre d'exécution et fusion des plugins** : au démarrage, la connexion par défaut s'exécute en premier, suivie des autres connexions gérées par ordre alphabétique de nom de connexion. Pour chaque connexion, toutes les migrations en attente s'exécutent avant les données initiales en attente, et les migrations fournies par l'application et les plugins fusionnent automatiquement.
- **Mode développement et cache `collections/`** : conserver `autoRun: true` sur la connexion par défaut fonctionne immédiatement en local. Lorsque `pnpm dev` ou l'exécution depuis le répertoire source de `db apply`, `rollback`, `redo` ou `reset` modifie le schéma, NocoBase rafraîchit automatiquement `database/<connection>/collections/` (passez `--no-collections` pour ignorer cette étape).
- **Déploiements en production** : pour les déploiements multi-réplicas ou les environnements de production soumis à un contrôle des changements, passez `autoRun` à `false` et exécutez explicitement `pnpm nocobase db apply --dry-run` puis `pnpm nocobase db apply` dans une étape de pipeline avant déploiement. Les répertoires de déploiement compilés (`dist/`) n'écrivent jamais de fichiers de cache `collections/`.

## Fonctionnement interne et sécurité concurrentielle

### Table d'historique et transactions par migration

- **Table d'historique** : après la réussite de chaque migration, le moteur insère une ligne dans la table d'historique par défaut `__nocobase_migrations` au sein de la même transaction, en enregistrant le nom du paquet source, le nom de la migration, le numéro de lot `batch`, l'empreinte SHA-256 sur 64 caractères et la durée d'exécution. `batch` s'incrémente de 1 dès qu'au moins une nouvelle migration s'exécute.
- **Transactions isolées par migration** : lorsque `transaction` vaut `'auto'` (par défaut) ou `true`, chaque migration s'exécute dans sa propre transaction isolée afin que le DDL et sa ligne d'historique soient validés ou annulés ensemble. Si la deuxième migration d'un lot échoue, les modifications validées et l'historique de la première restent intacts, le moteur invalide automatiquement le cache de schéma et une relance après correction reprend à partir de la deuxième migration. Avec `transaction: false`, les instructions exécutées avant un échec ne sont pas annulées automatiquement.

### Empreintes, artefacts de build et protection contre le retour à une version antérieure

En mode source (`.ts`), l'empreinte SHA-256 est calculée directement à partir du contenu du fichier de migration. Les paquets de plugins compilés et publiés génèrent un fichier `.manifest.json` dans leur répertoire de sortie afin de vérifier l'intégrité des artefacts compilés avant chargement tout en comparant l'empreinte source d'origine à la table d'historique, garantissant des empreintes identiques entre le développement et les builds de production.

| Scénario d'exception | `'warn'` (par défaut) | `'error'` | Blocages stricts non contournables |
| --- | --- | --- | --- |
| Dérive d'empreinte source (`onChecksumMismatch`) | Journalise un avertissement et poursuit | Lève une erreur et interrompt l'exécution en invitant à vérifier puis exécuter `db repair` | Sous `'error'`, `rollback` bloque uniquement une dérive présente dans le lot cible du retour en arrière |
| Source manquante pour une migration exécutée (`onMissingSource`) | Conserve l'historique, journalise un avertissement et poursuit | Lève une erreur et interrompt l'exécution | 1. Si le préfixe horodaté d'une entrée d'historique est **plus récent que la dernière source actuelle du paquet**, une erreur `The database is newer than the code` est systématiquement levée pour bloquer les retours à une version antérieure. 2. `rollback` lève toujours une erreur si un fichier source du lot cible est manquant |

### Verrous de concurrence et dépannage

Lorsque plusieurs instances démarrent simultanément ou que des pipelines de déploiement se chevauchent, le moteur s'appuie sur la table de verrou par défaut `__nocobase_migration_lock` pour garantir qu'une seule migration s'exécute à la fois par connexion : l'acquisition du verrou attend jusqu'à 30 secondes par défaut et renouvelle périodiquement un signal de vie (heartbeat) tant qu'il est détenu ; si le processus précédent est arrêté brutalement et que le signal de vie expire (environ 30 secondes), l'exécution suivante reprend automatiquement le verrou obsolète.

Pour inspecter l'état du verrou ou libérer manuellement un verrou résiduel :

```bash
# Inspecter l'état actuel du verrou ; libère automatiquement les verrous expirés ou signale le détenteur actif
pnpm nocobase db unlock --connection main

# N'utilisez --force qu'après avoir confirmé que le processus de migration initial s'est complètement arrêté
pnpm nocobase db unlock --connection main --force
```

> N'exécutez jamais `db unlock --force` tant qu'un autre processus de migration est encore actif, au risque que deux processus modifient simultanément la même base de données.

Pour piloter les migrations par programmation dans des scripts personnalisés ou des tests, utilisez `database.createMigrator(options)` (ou `createMigrator()`) afin d'appeler `latest()`, `upTo()`, `rollback()`, `repair()`, `history()`, `lock()` et `unlock()`, ou appelez `validateMigrations()` pour valider statiquement les fichiers de migration sans connexion à une base de données.

## Tester les migrations

### Tests up/down en boucle fermée avec `describeMigration()`

`describeMigration(name, options)` issu de `@nocobase/app-testing/server` exécute automatiquement une vérification en boucle fermée en 5 étapes sur une base de test isolée :

1. Exécute toutes les migrations préalables ordonnées avant `name`.
2. Capture un instantané logique du schéma de toutes les tables physiques actuelles et exécute `before()` pour insérer des données de test préexistantes.
3. Exécute la migration cible `name`, vérifie que les métadonnées correspondent aux tables physiques et exécute les assertions `up()`.
4. Annule automatiquement la migration, vérifie que l'instantané du schéma physique correspond exactement à l'étape 2 et exécute les assertions `down()`.
5. Réexécute la migration cible et relance les assertions `up()` afin de confirmer la stabilité de la réapplication.

```ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');

describeMigration('202612060001_add_order_currency', {
  sources: [{ packageName: 'my-app', directory: migrationsDir }],

  async before({ connection }) {
    await connection.query
      .insertInto('orders')
      .values({ orderNo: 'SO-001', amount: '120.00' })
      .execute();
  },

  async up({ connection, expectCollection }) {
    await expectCollection('orders').toHaveField('currency', {
      type: 'string',
      nullable: false,
      length: 16,
    });

    const row = await connection.query
      .selectFrom('orders')
      .select(['orderNo', 'currency'])
      .where('orderNo', '=', 'SO-001')
      .executeTakeFirst();
    expect(row?.currency).toBe('USD');
  },

  async down({ expectCollection }) {
    await expectCollection('orders').not.toHaveField('currency');
  },
});
```

Pour les migrations déclarant `irreversible: true`, passez `reversible: false` afin d'ignorer le retour en arrière et la réapplication. Pour déclencher manuellement la même vérification en boucle fermée dans un cas de test personnalisé, appelez `await verifyMigration(name, options)`.

### Scénarios complexes et vérification multi-bases

- Pour tester les retours en arrière multi-lots, la réparation d'empreintes ou la contention de verrou, combinez `createDatabaseTest()` et `expectCollection()` de `@nocobase/app-testing/server` avec `validateMigrations()` et `database.createMigrator()` de `@nocobase/db`.
- `expectCollection(name)` vérifie les structures de tables physiques via le modèle logique, en faisant abstraction des différences de casse et de nommage entre les bases de données, et prend en charge `toExist()`, `toHaveField()`, `toHaveIndex()`, `toHaveForeignKey()` ainsi que les assertions inversées avec `.not`.
- Les tests de migration s'exécutent sur SQLite par défaut sans aucun service externe ; changez les variables d'environnement pour lancer exactement les mêmes tests sur PostgreSQL, MySQL ou tout autre moteur cible :

```bash
# Exécuter avec SQLite par défaut
pnpm test tests/database/migrations.test.ts

# Basculer vers une base de données cible
NOCOBASE_TEST_DB_DIALECT=postgres pnpm test tests/database/migrations.test.ts
```

Pour découvrir d'autres fixtures de test et modes d'isolation, consultez [Tests](../testing.md).

## Documentation associée

- Définir les collections logiques, types de champs, index et relations : [Collections et champs](collections.md)
- Initialiser de manière idempotente les données de référence et d’exemple : [Données initiales et données d'exemple](seeds.md)
- Frontières transactionnelles, contraintes d’unicité et verrous de concurrence : [Transactions](transactions.md)
- Fixtures de test de base isolées et tests multi-dialectes : [Tests](../testing.md)
