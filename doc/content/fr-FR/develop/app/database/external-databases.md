---
title: Connecter des bases de données externes
metaDescription: "Configurer plusieurs connexions de base de données et connecter des bases externes existantes dans NocoBase 3 : comparer les modes managed et external, ajouter des connexions nommées avec config.yml et connectionEnvironment(), rédiger des métadonnées et des correspondances de nommage pour les bases externes, et sélectionner explicitement les connexions dans les services et les routes HTTP."
---

Une même application NocoBase 3 peut se connecter simultanément à plusieurs bases de données : vous pouvez rattacher des bases gérées supplémentaires dont les schémas appartiennent à l'application (`managed`), ou vous connecter à des bases existantes dont les schémas sont maintenus par des systèmes externes tels qu'un CRM ou un ERP (`external`). Les noms de connexion correspondent aux répertoires `database/<connection>/` uniquement pour organiser les tâches de base de données et les Collections ; ce ne sont ni des noms de modules métier ni des règles d'isolation multi-tenant.

## Deux modes de connexion : `managed` et `external`

Chaque connexion déclare la propriété de son schéma via `schemaManagement` :

| Mode | Propriété du schéma | Comportement à l'exécution et en CLI |
| --- | --- | --- |
| `managed` (par défaut) | Détenu par cette application | Maintient les migrations et les données initiales dans `database/<connection>/migrations/` et `seeds/`. Une seule connexion gérée peut cibler une base de données ou un schéma physique donné ; les cibles en double sont rejetées |
| `external` | Détenu par un système externe | Le framework lit les structures de tables physiques existantes et superpose des métadonnées écrites à la main depuis `database/<connection>/metadata/`. Le démarrage et `db apply --all` ignorent automatiquement cette connexion ; exécuter explicitement des migrations, des seeds ou du DDL Builder lève une erreur |

> [!IMPORTANT] `external` n'est pas un interrupteur de permission en lecture seule
> `schemaManagement: 'external'` empêche uniquement l'application de modifier les structures de tables physiques (DDL) ; il ne bloque pas les écritures de données. Pour imposer un accès en lecture seule à une base de données externe, restreignez à la fois les privilèges du compte de base de données (n'accordez que `SELECT`), les politiques d'autorisation de l'application et les opérations API exposées.

## Ajouter des connexions nommées

Les noms de connexion ne peuvent contenir que des lettres, des chiffres, des tirets bas (`_`) ou des traits d'union (`-`), par exemple `analytics` ou `externalCrm`.

### 1. Déclarer les connexions dans `config.yml`

Déclarez les connexions supplémentaires directement sous `database.connections` dans `config.yml` (le pilote de base de données correspondant doit déjà être installé dans les `dependencies` de production de l'application ; voir [Connexions et dialectes de base de données](connections-and-dialects.md)) :

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
      schemaManagement: managed

    # Scénario A : Base supplémentaire gérée par cette application (ex. analytique)
    analytics:
      dialect: postgres
      host: analytics-db.example.com
      port: 5432
      database: app_analytics
      username: analytics_user
      # Mot de passe injecté via la variable d'environnement DB_ANALYTICS_PASSWORD
      schemaManagement: managed
      migrations:
        autoRun: false
      seeds:
        autoRun: false

    # Scénario B : Base existante dont le schéma est maintenu par un système externe
    externalCrm:
      dialect: postgres
      host: crm-db.example.com
      port: 5432
      database: legacy_crm
      username: crm_reader
      # Mot de passe injecté via la variable d'environnement DB_EXTERNAL_CRM_PASSWORD
      schemaManagement: external
      naming:
        underscored: true
        tablePrefix: crm_
```

### 2. Associer des variables d'environnement dédiées dans `server/config/database.ts` (selon les besoins)

Par défaut, `connectionEnvironment('main')` associe les variables d'environnement `DB_*` uniquement à `main`. Si vous avez besoin de préfixes de variables d'environnement dédiés pour des connexions supplémentaires (tels que `DB_ANALYTICS_*` ou `DB_EXTERNAL_CRM_*`) ou de valeurs par défaut dans le code, modifiez `server/config/database.ts` :

```ts
import {
  connectionEnvironment,
  defineAppDatabaseConfig,
} from '@nocobase/app-server/database';

export default defineAppDatabaseConfig(
  ({ paths }) => ({
    default: 'main',
    connections: {
      main: {
        dialect: 'sqlite',
        filename: paths.storage('database.sqlite'),
        schemaManagement: 'managed',
      },
    },
  }),
  {
    env: {
      ...connectionEnvironment('main'),
      ...connectionEnvironment('analytics', 'DB_ANALYTICS'),
      ...connectionEnvironment('externalCrm', 'DB_EXTERNAL_CRM'),
    },
  },
);
```

Gardez trois règles fondamentales à l'esprit lorsque vous configurez plusieurs connexions :

- **Ne modifiez pas `database.default` uniquement pour interroger une autre base** : les migrations des plugins, les tables intégrées ainsi que les lectures et écritures par défaut sans nom de connexion explicite suivent toutes `database.default`.
- **Deux connexions `managed` ne doivent jamais pointer vers la même base ou le même schéma physique** : les alias de nom d'hôte, les liens symboliques ou le changement de nom de table d'historique de migration n'isolent pas la propriété des Collections. Les connexions `external` ne sont pas soumises à ce contrôle.
- **Validez la configuration après modification** : exécutez `pnpm nocobase config check` pour vérifier les dépendances de pilotes et la connectivité de toutes les nouvelles connexions.

## Scénario 1 : Connecter une base de données externe existante (`external`)

Supposons que la base de données CRM externe contienne déjà deux tables physiques :

- `crm_customers` : `id`, `display_name`, `email`
- `crm_orders` : `id`, `order_no`, `customer_id` (référençant `crm_customers.id`)

Effectuez l'intégration en trois étapes :

### Étape 1 : Configurer la correspondance de nommage (`naming`)

La configuration `naming: { underscored: true, tablePrefix: 'crm_' }` sur `externalCrm` mappe automatiquement la table physique `crm_orders` vers la Collection logique `orders` et la colonne physique `customer_id` vers le champ logique `customerId`. Les fichiers de métadonnées et les requêtes Repository ultérieurs utilisent ces noms logiques de manière cohérente.

### Étape 2 : Rédiger des métadonnées manuelles (`metadata/`)

À l'exécution, l'application lit par défaut `database/<connection>/metadata/<logical-collection>.json` pour compléter les titres, descriptions et relations logiques absents de la base physique (vous pouvez personnaliser ce chemin avec une option `metadataStore` au niveau de la connexion, tant qu'elle ne pointe pas vers le répertoire généré `collections/`). Les fichiers de métadonnées **décrivent uniquement la structure existante et ne créent jamais de tables, de colonnes ni de clés étrangères** ; commitez-les dans Git.

Créez `database/externalCrm/metadata/customers.json` :

```json
{
  "version": 1,
  "name": "customers",
  "title": "Clients CRM",
  "fields": {
    "displayName": { "title": "Nom du client" },
    "email": { "title": "Adresse e-mail" }
  }
}
```

Créez `database/externalCrm/metadata/orders.json` (`foreignKey` et `targetKey` utilisent les noms de champs logiques mappés) :

```json
{
  "version": 1,
  "name": "orders",
  "title": "Commandes CRM",
  "fields": {
    "orderNo": { "title": "Numéro de commande" }
  },
  "relations": {
    "customer": {
      "type": "belongsTo",
      "target": "customers",
      "foreignKey": "customerId",
      "targetKey": "id",
      "title": "Client"
    }
  }
}
```

### Étape 3 : Générer les vues de Collection et rafraîchir après un changement de schéma externe

```bash
pnpm nocobase collections generate --connection externalCrm
pnpm nocobase collections generate --connection externalCrm --check
```

Cette commande fusionne la structure physique de la base externe avec vos métadonnées manuelles et écrit le résultat dans `database/externalCrm/collections/` (ne modifiez pas manuellement les fichiers générés sous `collections/`).

> [!TIP] Comment synchroniser après une modification des tables par le système externe
> Lorsque le système externe ajoute ou supprime des tables ou des colonnes, mettez à jour `database/externalCrm/metadata/*.json` si nécessaire, relancez `pnpm nocobase collections generate --connection externalCrm` et redémarrez l'application en cours d'exécution pour actualiser les caches en mémoire. Les colonnes manquantes doivent être gérées par le responsable du système externe ; n'ajoutez pas de migrations applicatives sur une connexion `external`.

## Scénario 2 : Gérer une base de données applicative supplémentaire (`managed`)

Pour les bases supplémentaires gérées par cette application (comme `analytics`), créez un répertoire dédié portant le même nom que la connexion :

```text
database/
├── main/
│   ├── migrations/
│   └── seeds/
└── analytics/
    ├── migrations/
    └── seeds/
```

Les noms de répertoires doivent correspondre aux noms de connexions configurés ; les connexions sans tâches n'ont pas besoin de répertoire vide. Les migrations et les données initiales suivent exactement la même syntaxe que pour la base principale (voir [Migrations de base de données](migrations.md) et [Données initiales et données d'exemple](seeds.md)) ; précisez la connexion cible avec `--connection` lors de l'exécution des commandes CLI :

```bash
# Prévisualiser et appliquer les migrations et données initiales uniquement pour analytics (sans toucher à main)
pnpm nocobase db apply --connection analytics --dry-run
pnpm nocobase db apply --connection analytics

# Vérifier la vue de Collection générée pour cette connexion
pnpm nocobase collections generate --connection analytics --check

# Appliquer toutes les connexions gérées dans l'ordre (connexion par défaut d'abord, puis ordre alphabétique ; ignore automatiquement les connexions externes et s'arrête au premier échec)
pnpm nocobase db apply --all
```

Au démarrage de l'application, la connexion par défaut (`main`) exécute automatiquement les migrations et les données initiales, tandis que les autres connexions utilisent `autoRun: false` par défaut. L'exécution manuelle de `db apply` ignore `autoRun`.

## Sélectionner explicitement les connexions dans le code métier et les API

### Interroger dans le code serveur

Résolvez `databaseManagerToken` depuis le conteneur applicatif, sélectionnez explicitement la connexion via `db.connection('<connection>')` (ou le raccourci `db.repository('orders', 'externalCrm')`), puis associez la politique d'autorisation de la requête `RepositoryPolicy` :

```ts
import { databaseManagerToken, type RepositoryPolicy } from '@nocobase/db';
import type { Application } from '@nocobase/app-server/application';

export async function listCrmOrders(
  app: Application,
  policy: RepositoryPolicy,
) {
  const db = app.container.resolve(databaseManagerToken);

  return db
    .connection('externalCrm')
    .repository('orders')
    .withPolicy(policy)
    .findMany({
      select: (s) =>
        s
          .fields('id', 'orderNo')
          .include('customer', (c) => c.fields('id', 'displayName')),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
}
```

- **Passez toujours explicitement le nom de connexion** : l'omettre fait retomber sur `database.default`, ce qui risque d'interroger la mauvaise base lorsque deux bases partagent des noms de tables. N'instanciez jamais de `DatabaseManager` ni de pool de connexions temporaire dans un gestionnaire de requête.
- **Vérification d'autorisation sur les relations** : `include('customer', ...)` n'accorde pas automatiquement un accès en lecture à la Collection associée ; la `policy` fournie doit autoriser à la fois les champs de la commande et les champs inclus du client (voir [Lire et écrire avec Repository](repositories.md)).

### Exposer explicitement une connexion externe dans les API HTTP

Ajouter une connexion ou un fichier de métadonnées n'expose jamais automatiquement de endpoints HTTP. Pour exposer des endpoints de requête standard, utilisez `defineRepositoryApiRoutes()` afin de déclarer explicitement `connection`, les actions autorisées et une politique en lecture seule (notez que cet utilitaire n'inclut pas de Middleware d'authentification ; combinez-le avec l'authentification et l'autorisation avant toute exposition en production ; voir [Routes](../server/routes.md) pour l'usage complet) :

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const crmOrderRoutes = defineRepositoryApiRoutes({
  repositories: [
    {
      name: 'crmOrders',
      collection: 'orders',
      connection: 'externalCrm',
      policy: {
        read: { scope: true, fields: ['id', 'orderNo', 'customerId'] },
        create: false,
        update: false,
        delete: false,
      },
      actions: {
        findMany: { maxLimit: 100 },
        findOne: {},
        count: {},
      },
    },
  ],
});
```

## Limites inter-connexions

- **Les transactions ne couvrent pas plusieurs connexions** : une transaction ne porte que sur sa propre connexion (par exemple `db.connection('analytics').transaction(...)`). Écrire dans `analytics` à l'intérieur d'une transaction `main` n'est pas atomique entre les deux bases ; utilisez plutôt une compensation explicite ou une synchronisation asynchrone (voir [Transactions](transactions.md)).
- **Aucune requête relationnelle inter-connexions** : ne configurez pas des Collections appartenant à différentes connexions comme relations pour un `include()` direct. Interrogez chaque connexion séparément dans votre couche de service, puis composez les résultats.
- **Appliquez systématiquement l'autorisation métier** : qu'une connexion soit `managed` ou `external`, imposez toujours les politiques d'authentification et d'autorisation de l'application lorsque vous l'exposez à des clients ou à des appelants externes.

## Documentation associée

- Pilotes de la base principale, paramètres de connexion et limites de version : [Connexions et dialectes de base de données](connections-and-dialects.md)
- Définitions de schéma, migrations et données initiales : [Collections et champs](collections.md), [Migrations de base de données](migrations.md), [Données initiales et données d'exemple](seeds.md)
- Lectures/écritures Repository, politiques d'autorisation et transactions : [Lire et écrire avec Repository](repositories.md), [Transactions](transactions.md)
- Exposition des API de données et configuration serveur : [Routes](../server/routes.md), [Serveur › Configuration](../server/configuration.md)
