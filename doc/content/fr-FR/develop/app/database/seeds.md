---
title: Données initiales et données d'exemple
metaDescription: "Écrire des données initiales obligatoires, des données d'exemple de base de données et des données d'exemple applicatives via sampleDataToken dans NocoBase 3, configurer l'exécution automatique, exécuter db apply et db sample, et rédiger des tests d'idempotence."
---

Les données initiales peuplent une application nouvellement installée avec des référentiels par défaut, des rôles intégrés et des paramètres système, ou chargent des enregistrements d'exemple à la demande dans les environnements de développement et de démonstration. Elles ne sont pas chargées de créer des tables, de les modifier ni de faire évoluer le schéma lors des mises à niveau ; ces opérations relèvent des [Migrations de base de données](migrations.md).

## Choisir entre données initiales de base et données d'exemple

NocoBase 3 propose trois mécanismes d'initialisation, à choisir selon la finalité des données et le besoin ou non d'appeler des services métier :

| Mécanisme | Emplacement | Moment d'exécution | Cas d'usage adaptés |
| --- | --- | --- | --- |
| **Données initiales obligatoires (baseline seed)** | `database/<conn>/seeds/`, `defineSeed({ name, run })` | S'exécutent automatiquement avec `db apply` ou au démarrage de l'application, aussi bien en production qu'en développement | Enregistrements par défaut indispensables au fonctionnement normal du système, tels que les référentiels de statuts, les ensembles de permissions intégrés et les réglages système par défaut |
| **Données d'exemple de base de données (sample seed)** | `database/<conn>/seeds/`, `defineSeed({ name, sample: true, run })` | Ignorées par défaut ; s'exécutent uniquement lorsque `app.sampleData` est activé ou via `pnpm nocobase db sample` | Enregistrements de démonstration purement au niveau données (clients fictifs, commandes, lignes de commande) sans dépendance à des services métier |
| **Données d'exemple applicatives** | Enregistrées sur `sampleDataToken` dans `register()` ou `boot()` d'un Provider | S'exécutent une fois tous les Providers prêts ; également déclenchées par `app.sampleData` ou `pnpm nocobase db sample` | Données de démonstration nécessitant l'appel de services métier tels que la gestion des utilisateurs, l'authentification, les validations ou les fichiers |

> **N'écrivez pas dans `defineSeed()` des données de démonstration dépendant de services métier**
>
> `defineSeed()` s'exécute tôt dans la phase de démarrage de la base de données, alors que les Providers métier de niveau supérieur ne sont pas encore prêts, et `SeedContext.container` n'expose que deux tokens d'infrastructure (`idGeneratorToken` et `secretsServiceToken`) ; résoudre un service métier lève immédiatement une erreur. Enregistrez toujours via `sampleDataToken` les comptes de démonstration avec hachages de mot de passe, attributions de portées de rôles ou données exigeant une orchestration métier, et n'assemblez jamais manuellement les tables internes d'authentification dans `defineSeed()` pour contourner les services.

## Écrire des données initiales de base (`defineSeed`)

### Structure des répertoires et conventions essentielles

Placez les fichiers de données initiales (seeds) dans le répertoire `database/<connection>/seeds/` correspondant à la connexion gérée concernée, `main` étant la connexion par défaut :

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    ├── seeds/
    │   ├── 202612010002_default_order_statuses.ts
    │   └── 202612040001_sample_orders.ts
    └── collections/
```

Gardez quatre conventions essentielles à l'esprit avant de rédiger des seeds :

- **Export par défaut et correspondance exacte du nom** : chaque fichier doit utiliser `export default defineSeed({ ... })`, `name` doit correspondre exactement au nom du fichier sans son extension, et les valeurs de `name` sur l'ensemble de l'application et de tous les plugins d'une même connexion doivent être globalement uniques. Ne placez pas de fichiers utilitaires directement à la racine de `seeds/`.
- **Migrations d'abord, puis ordre par nom** : sur une même connexion, toutes les migrations en attente s'exécutent toujours en premier ; les seeds fournis par l'application et les plugins sont ensuite fusionnés et exécutés dans l'ordre lexicographique de `name`, indépendamment de l'ordre d'enregistrement des plugins.
- **Ajout uniquement, sans retour en arrière** : les seeds publiés ne doivent pas être modifiés sur place ni insérés hors séquence, et aucun mécanisme de retour en arrière ou de `down()` n'est prévu. Pour ajouter ou corriger des données par défaut, ajoutez un nouveau fichier seed avec un horodatage ultérieur.
- **Transaction isolée par seed** : `transaction` vaut `'auto'` par défaut, ce qui exécute chaque seed dans sa propre transaction afin que les écritures de données et l'entrée d'historique soient validées ou annulées ensemble. Un seed qui échoue interrompt immédiatement les seeds suivants, et une relance après correction reprend au point d'échec. Ne définissez explicitement `transaction: false` que pour des cas particuliers comme des insertions massives par lots (auquel cas vous devez garantir vous-même la sûreté des reprises).

### Écrire des données idempotentes et répétables

Ne confondez pas le fait que « le système ignore les fichiers déjà exécutés grâce à `__nocobase_seeds` » avec une logique d'écriture idempotente. Même si la table d'historique est réinitialisée ou si les scripts sont rejoués, le code d'un seed doit pouvoir s'exécuter de manière répétée sans risque.

Créez d'abord une contrainte d'unicité sur la clé métier naturelle de chaque table dans une migration, puis choisissez une stratégie d'écriture selon que les administrateurs pourront ou non modifier ces enregistrements par la suite dans l'interface :

- **Enregistrements par défaut que les administrateurs peuvent modifier ensuite** (tels que les libellés de statuts ou les catégories par défaut) : vérifiez l'existence par clé métier avant d'insérer et ignorez les enregistrements existants afin de ne pas écraser les personnalisations en place.
- **Métadonnées intégrées imposées par le système ou permissions associées** : synchronisez par clé métier unique à l'aide de `repository.upsertOne()`.

Exemple d'insertion si absent (ignore les enregistrements existants) :

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612010002_default_order_statuses',
  async run({ repository }) {
    const statuses = repository('orderStatuses');
    for (const values of [
      { code: 'draft', title: 'Brouillon' },
      { code: 'paid', title: 'Payée' },
      { code: 'cancelled', title: 'Annulée' },
    ]) {
      if (await statuses.findOne({ filter: { code: values.code } })) continue;
      await statuses.createOne({ values });
    }
  },
});
```

Synchronisation d'enregistrements intégrés et écriture directe de relations avec `upsertOne()` sans gérer manuellement les tables de jonction :

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612030001_default_roles',
  async run({ repository }) {
    await repository('roles').upsertOne({
      filter: { key: 'member' },
      create: {
        key: 'member',
        title: 'Membre',
        permissions: {
          connect: [{ key: 'orders:read' }, { key: 'orders:comment' }],
        },
      },
      update: { title: 'Membre' },
    });
  },
});
```

Les données écrites via `context.repository()` n'émettent pas d'[Événements de modification de données](events.md), ce qui évite que le résultat de l'initialisation ne dépende des effets de bord d'écouteurs métier non démarrés ou facultatifs.

### Capacités et limites de `SeedContext`

Les seules propriétés facultatives de `defineSeed()` sont `sample` (`false` par défaut) et `transaction` (`'auto'` par défaut, accepte `true`, `false` ou `'auto'`). `SeedContext`, transmis à `run(context)`, offre les capacités suivantes :

| Propriété | Description |
| --- | --- |
| `repository(name)` | Choix recommandé par défaut. Lié à la connexion ou transaction courante ; gère automatiquement l'encodage/décodage des champs, les horodatages et les écritures de relations sans émettre d'événements de modification de données |
| `query` | Requêtes et écritures bas niveau au niveau des lignes ; à utiliser uniquement pour opérer sur des tables physiques dépourvues de Collection enregistrée |
| `connection` | Informations de connexion restreintes (`name`, `driver`, `dialect`, `capabilities`, `client()`, `notifySchemaChange()`) ; n'expose pas `collections` |
| `config` | Instantané en lecture seule de la configuration applicative accessible via `config.get(key)` |
| `container` | Autorise uniquement `idGeneratorToken` (pour générer explicitement des clés primaires Snowflake) et `secretsServiceToken` ; résoudre `databaseManagerToken` ou tout service métier lève immédiatement une erreur |

`SeedContext` omet intentionnellement `builder`. Si les tables, colonnes ou contraintes d'unicité cibles n'existent pas encore, rédigez d'abord des [Migrations de base de données](migrations.md).

## Écrire des données d'exemple facultatives

### Données d'exemple de base de données (`sample: true`)

Placez les enregistrements fictifs ne nécessitant aucun service métier (commandes, clients, tickets, etc.) dans le même répertoire `database/<connection>/seeds/` et ajoutez `sample: true` :

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612040001_sample_orders',
  sample: true,
  async run({ repository }) {
    const orders = repository('orders');
    if (await orders.findOne({ filter: { orderNo: 'SO-DEMO-001' } })) return;

    await orders.createOne({
      values: {
        orderNo: 'SO-DEMO-001',
        amount: '199.00',
        currency: 'USD',
        status: 'draft',
        paid: false,
        createdAt: new Date(),
      },
    });
  },
});
```

### Données d'exemple applicatives (`sampleDataToken`)

Lorsque vous devez créer des comptes de démonstration, attribuer des portées de rôles ou appeler des services métier d'autres plugins, résolvez `sampleDataToken` depuis `@nocobase/app-server/sample-data` et enregistrez vos tâches pendant la phase `register()` ou `boot()` d'un `ServiceProvider` :

```ts
import type { Application } from '@nocobase/app-server/application';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server';
import { ServiceProvider } from '@nocobase/service-provider';

export class SalesSampleDataProvider extends ServiceProvider<Application> {
  public override readonly name = 'sales-sample-data';

  public override async boot(): Promise<void> {
    const { container } = this.app;
    const sampleData = container.resolve(sampleDataToken);

    sampleData.register({
      name: 'sales/demo-users',
      packageName: 'my-app',
      run: async () => {
        const users = container.resolve(userManagementServiceToken);
        const existing = await users.list({ search: 'alice@example.com' });
        if (existing.items.some((u) => u.email === 'alice@example.com')) {
          return;
        }

        await users.create({
          name: 'Alice Chen',
          username: 'alice',
          email: 'alice@example.com',
          password: 'demo12345',
          roleScopes: { app: ['sales-engineer'] },
        });
      },
    });
  }
}
```

> `sampleData.register()` interdit les noms en double au sein de l'application ; incluez un préfixe de module ou de paquet dans `name` (tel que `sales/demo-users`).

### Comportements clés et points de vigilance pour les données d'exemple

- **Désactivées par défaut sans écriture d'historique** : `app.sampleData` est désactivé par défaut, ce qui ignore à la fois les tâches `sample: true` et `sampleDataToken` sans écrire d'enregistrements dans `__nocobase_seeds`. Activer l'option ultérieurement ou exécuter `pnpm nocobase db sample` les lance automatiquement.
- **Moment d'exécution et déduplication** : les tâches d'exemple applicatives s'exécutent une fois que tous les Providers ont terminé `ready()`, lorsque toutes les données initiales obligatoires (y compris les rôles et ensembles de permissions) et tous les services métier sont prêts. Une fois réussie, chaque entrée est consignée dans la table `__nocobase_seeds` de la connexion par défaut sous la forme `sample-data:<name>` et ignorée automatiquement lors des démarrages suivants.
- **Échecs isolés par entrée** : les tâches d'exemple applicatives s'exécutent de manière isolée les unes après les autres ; si une entrée lève une exception, le système se contente de journaliser l'erreur et n'écrit pas de ligne d'historique, sans interrompre le démarrage de l'application ni bloquer les autres tâches. Relancez avec `pnpm nocobase db sample` après correction.
- **Attention au prérequis `seeds.autoRun` de la connexion par défaut** : le système n'associe le registre d'historique pour `sampleDataToken` que lorsque la connexion par défaut autorise l'exécution automatique des données initiales (`seeds.autoRun: true`, valeur par défaut). Définir `database.connections.main.seeds.autoRun` sur `false` empêche l'exécution des tâches d'exemple applicatives tant au démarrage que lors de `db sample`.

## Commandes CLI et configuration

### Commandes CLI courantes

```bash
# Prévisualiser et exécuter les migrations ainsi que les données initiales obligatoires (les données d'exemple ne s'exécutent pas par défaut)
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main

# Démarrer le serveur de développement et charger ensemble toutes les données d'exemple en attente (sample: true et sampleDataToken)
APP_SAMPLE_DATA=true pnpm dev

# Exécuter rétroactivement toutes les données d'exemple en attente sur une base de développement existante (environnement de développement source uniquement)
pnpm nocobase db sample
pnpm nocobase db sample --all

# Aligner les empreintes d'historique lorsque la dérive provient uniquement du formatage ou de commentaires (sans réexécuter le code)
pnpm nocobase db repair --dry-run
pnpm nocobase db repair
```

Comportement de chaque commande de base de données vis-à-vis des données initiales et des données d'exemple :

| Commande | Comportement pour les données initiales obligatoires et les données d'exemple |
| --- | --- |
| `pnpm nocobase db apply` | Exécute les données initiales obligatoires en attente après les migrations sur chaque connexion sélectionnée (prend en charge `--dry-run`). Ignore `sample: true` par défaut ; avec `APP_SAMPLE_DATA=true`, exécute également les seeds de base de données `sample: true`, mais ne démarre pas l'application et n'exécute pas `sampleDataToken` |
| `pnpm nocobase db sample` | **Environnement de développement source uniquement** (une exécution dans un répertoire de déploiement compilé `dist/` échoue avec `DEVELOPMENT_ONLY`). Ignore `app.sampleData`, saute les données initiales obligatoires standard, exécute les seeds `sample: true` en attente sur les connexions sélectionnées, puis initialise l'application en arrière-plan (sans écouter de port HTTP) pour exécuter les tâches `sampleDataToken` ; prend en charge `--connection <name>` et `--all` |
| `pnpm nocobase db rollback` / `redo` | `rollback` n'annule pas et ne réexécute pas les seeds ; `redo` réexécute les migrations puis exécute tous les seeds en attente non enregistrés |
| `pnpm nocobase db repair` | Aligne les empreintes d'historique des fichiers seeds exécutés sur les fichiers source actuels sans réexécuter le code ; n'affecte pas les lignes d'historique écrites par `sampleDataToken` |
| `pnpm nocobase db reset` | Supprime les structures de tables gérées (y compris `__nocobase_seeds`) et réexécute toutes les migrations ainsi que les données initiales obligatoires ; exécute aussi les seeds `sample: true` si `app.sampleData` est activé |
| `pnpm nocobase db unlock` | Inspecte et libère à la fois les verrous de migration et les verrous de seeds sur les connexions sélectionnées (nécessite `--force` pour les verrous actifs) |

### Configuration applicative

Configurez les données initiales par connexion sous `database.connections.<name>.seeds` dans `config.yml` (ou `server/config/database.ts`), et contrôlez l'activation des données d'exemple via `app.sampleData` ou la variable d'environnement `APP_SAMPLE_DATA=true` (gardez toujours cette option désactivée en production) :

```yaml
# config.yml
app:
  # À activer uniquement en développement ou démonstration ; laisser désactivé en production
  sampleData: false

database:
  connections:
    main:
      seeds:
        autoRun: true
        onChecksumMismatch: error
    analytics:
      seeds:
        autoRun: false
        tableName: __analytics_seeds
        lockTableName: __analytics_seed_lock
```

Options de configuration courantes :

| Option | Valeur par défaut | Description |
| --- | --- | --- |
| `autoRun` | `true` pour la connexion par défaut, `false` pour les autres | Indique s'il faut exécuter automatiquement les données initiales pour cette connexion au démarrage |
| `directory` | `database/<connection>/seeds` | Chemin personnalisé du répertoire des seeds (résolu relativement à la racine de l'application) ; mutuellement exclusif avec `sources` |
| `sources` | Non défini | Déclare explicitement plusieurs sources de seeds ; mutuellement exclusif avec `directory` |
| `onChecksumMismatch` | `'warn'` | Politique appliquée lorsque l'empreinte source d'un seed exécuté change (`'warn'` ou `'error'`) |
| `tableName` | `'__nocobase_seeds'` | Nom personnalisé de la table d'historique des seeds |
| `lockTableName` | `'__nocobase_seed_lock'` | Nom personnalisé de la table de verrou de concurrence des seeds |
| `packageName` | `name` dans le `package.json` de l'application | Nom du paquet source enregistré dans la table d'historique |
| `extensions` | `['.js', '.mjs', '.cjs', '.ts']` | Extensions de fichiers autorisées au chargement |

> Contrairement aux migrations, les seeds permettent aux entrées d'historique de plugins actuellement désactivés de rester dans la table d'historique (ce qui facilite l'activation et la désactivation de plugins), raison pour laquelle il n'existe pas d'option `onMissingSource`. En revanche, si `directory` ou `sources` est explicitement configuré et que le répertoire cible n'existe pas, la planification au démarrage échoue immédiatement.

## Fonctionnement interne et tests

### Table d'historique, empreintes et verrous de concurrence

- **Table d'historique dédiée** : par défaut, les seeds enregistrent le nom du paquet source, le nom, l'empreinte et l'horodatage d'exécution dans `__nocobase_seeds` ; les fichiers seeds consignent leur nom de fichier sans extension, tandis que les tâches d'exemple applicatives consignent `sample-data:<name>`. Comme les seeds ne prennent pas en charge le retour en arrière par lot, la notion de `batch` propre aux migrations n'existe pas ici.
- **Empreintes et verrous de concurrence** : la vérification d'artefact `.manifest.json` pour les fichiers seeds, la gestion de `onChecksumMismatch`, `db repair` et la protection contre la réentrance concurrente via `__nocobase_seed_lock` fonctionnent de manière identique aux [Migrations de base de données](migrations.md).
- **API programmatique** : dans des scripts personnalisés ou des tests, utilisez `database.createSeeder(options)` (ou `createSeeder()`) pour appeler `run()`, `runSamples()`, `history()`, `repair()`, `lock()` et `unlock()`, ou appelez `validateSeeds()` pour valider statiquement les exports et le nommage des fichiers seeds sans connexion à une base de données.

### Écrire des tests

Utilisez `createDatabaseTest()` de `@nocobase/app-testing/server` pour vérifier quatre propriétés essentielles : la validité statique des fichiers, l'omission de `sample: true` par défaut, une véritable idempotence d'écriture sans écraser les modifications utilisateur lors d'une réexécution sur une table d'historique vierge, ainsi que l'exécution à la demande via `runSamples()` :

```ts
import path from 'node:path';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { validateSeeds } from '@nocobase/db';
import { describe, expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');
const seedsDir = path.resolve('database/main/seeds');

const test = createDatabaseTest({
  migrations: [{ packageName: 'my-app', directory: migrationsDir }],
});

describe('seeds de commandes', () => {
  test('valide statiquement les fichiers seeds', async () => {
    const loaded = await validateSeeds({
      directory: seedsDir,
      packageName: 'my-app',
    });
    expect(loaded.length).toBeGreaterThan(0);
  });

  test('écrit les valeurs par défaut une fois et reste idempotent sans historique', async ({
    database,
    connection,
  }) => {
    const seeder = database.createSeeder({
      directory: seedsDir,
      packageName: 'my-app',
      sample: { enabled: false },
    });

    // 1. Première exécution : exécute uniquement les seeds obligatoires et ignore sample: true
    const first = await seeder.run();
    expect(first.executed).toContain('202612010002_default_order_statuses');
    expect(first.skippedSamples).toContain('202612040001_sample_orders');

    // Simule un administrateur modifiant le libellé du statut dans l'interface
    await connection
      .repository('orderStatuses')
      .updateOne({ filter: { code: 'draft' }, values: { title: 'En brouillon' } });

    // 2. Réexécution avec une table d'historique vierge : confirme l'idempotence et la préservation des personnalisations
    const replay = database.createSeeder({
      directory: seedsDir,
      packageName: 'my-app',
      tableName: '__seed_replay_check',
      sample: { enabled: false },
    });
    await replay.run();

    const draft = await connection
      .repository('orderStatuses')
      .findOne({ filter: { code: 'draft' } });
    expect(draft?.title).toBe('En brouillon');

    // 3. Exécute les données d'exemple à la demande
    const samples = await seeder.runSamples();
    expect(samples.executed).toContain('202612040001_sample_orders');
  });
});
```

Pour tester de bout en bout des tâches `sampleDataToken` dépendant de services métier, utilisez `createAppTest({ createServer, config: { app: { sampleData: true } } })` de `@nocobase/app-testing/server` afin de démarrer une application de test isolée, puis vérifiez à la fois les enregistrements métier via le service et la ligne d'historique `sample-data:<name>` via `seeder.history()`.

Exécutez la même suite de tests sur différents moteurs de base de données en changeant `NOCOBASE_TEST_DB_DIALECT=postgres pnpm test ...`. Pour d'autres utilitaires de test, consultez [Tests](../testing.md).

## Documentation associée

- Gérer les évolutions de schéma, sommes de contrôle et verrous de migration : [Migrations de base de données](migrations.md)
- Définir les collections logiques, champs et relations utilisés par les seeds : [Collections et champs](collections.md)
- Effectuer des lectures et écritures idempotentes via l’API Repository : [Lire et écrire avec Repository](repositories.md)
- Environnements de test isolés et organisation des tests applicatifs : [Tests](../testing.md)
