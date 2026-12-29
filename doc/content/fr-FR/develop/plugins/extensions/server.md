---
title: Extensions serveur
metaDescription: "Construisez des plugins serveur NocoBase 3 autour de defineServerPlugin, en couvrant les ServiceTokens, la propriété du cycle de vie des ServiceProviders, les routes et permissions autonomes, les tâches d'arrière-plan, les files d'attente, les messages transactionnels et les tests."
---

Un plugin expose ses capacités serveur via `./server` à l'aide de **`defineServerPlugin()`**, que l'application hôte enregistre explicitement dans `server/plugins.ts`. Les API serveur générales relatives aux conteneurs, routes, autorisations et moteurs d'exécution asynchrones sont couvertes dans la section Développer des applications › Serveur ; ce guide se concentre sur **le contrat `defineServerPlugin()` et les frontières inter-paquets propres aux plugins**.

## Vue d'ensemble de `defineServerPlugin` et points de contribution

Déclarez statiquement toutes les contributions serveur dans `server/plugin.ts` et réexportez la définition ainsi que les contrats publics délibérés depuis `server/index.ts` :

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import routes from './routes/index.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-announcements',
  baseDir: path.resolve(import.meta.dirname, '..'),
  requiredConfigSections: ['announcements'],
  serviceProviders,
  routes,
  database: {
    migrations: './database/migrations',
    seeds: './database/seeds',
  },
  locales,
});

export default plugin;
```

| Champ | Requis | Responsabilité et lecture complémentaire |
| --- | --- | --- |
| `packageName` | Oui | Nom de paquet avec scope correspondant à `package.json#name` ; protège contre les enregistrements en double et définit les espaces de noms par défaut |
| `baseDir` | Oui | Répertoire de base absolu (`path.resolve(import.meta.dirname, '..')`) ; pointe vers la racine du paquet en source et vers `dist/` une fois compilé |
| `serviceProviders` | Non | Tableau de constructeurs `ServiceProvider` pour les services, catalogues de permissions, tâches, consommateurs de files d'attente et nettoyage |
| `routes` | Non | Contributions `defineApiRoutes()`, `defineRootRoutes()` et `defineRepositoryApiRoutes()` |
| `database` | Non | Répertoires de migrations et de données initiales (connexion par défaut et `connections` nommées) ; voir [Extensions de base de données](database.md) |
| `locales` | Non | Manifeste serveur différé en 12 locales ; voir [Extensions d'internationalisation](i18n.md) |
| `requiredConfigSections` / `configVariants` | Non | Sections de configuration requises et variantes dynamiques d'entrées ; voir [Extensions de configuration](configuration.md) |

> [!NOTE]
> L'ancien champ `queue: { jobs }` est déprécié et ignoré au démarrage. Enregistrez les tâches d'arrière-plan, les consommateurs de files d'attente et les gestionnaires de broker de messages au sein de `serviceProviders`.

## Contrats de service, `ServiceToken` et cycle de vie

### Exporter les Tokens d'origine et des services indépendants de HTTP

Lorsqu'une capacité d'un plugin est partagée avec des routes de l'hôte, des commandes CLI ou d'autres plugins, déclarez l'interface et le `ServiceToken` d'origine dans `server/tokens.ts` et exportez-les depuis `server/index.ts` (conservez `@nocobase/service-provider` et `@nocobase/app-server` dans `peerDependencies`) :

```ts
// server/tokens.ts
import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

export interface AnnouncementPreview {
  readonly text: string;
  readonly length: number;
}

export interface AnnouncementPreviewService {
  preview(text: string): AnnouncementPreview;
}

export const announcementPreviewToken: ServiceToken<AnnouncementPreviewService> =
  createServiceToken<AnnouncementPreviewService>(
    '@nocobase/app-plugin-announcements/preview',
  );
```

Les consommateurs doivent importer l'objet Token d'origine depuis l'export `./server` du fournisseur : appeler de nouveau `createServiceToken()` avec la même chaîne crée une identité distincte qui ne résoudra pas la liaison. Placez les implémentations métier dans `server/services/` sans aucun contexte Hono ni code de statut HTTP, en passant l'identité par appel, les politiques et les transactions en arguments de méthode plutôt que de les stocker dans des champs du singleton.

### Enregistrer, initialiser et arrêter proprement dans les `ServiceProvider`

Implémentez des classes `ServiceProvider<AppPluginApplication>` sous `server/providers/` et exportez par défaut des tableaux de constructeurs depuis `server/providers/index.ts` (n'instanciez jamais les providers dans le tableau) :

```ts
// server/providers/preview.ts
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { DefaultAnnouncementPreviewService } from '../services/preview.js';
import { announcementPreviewToken } from '../tokens.js';

export class AnnouncementPreviewProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = '@nocobase/app-plugin-announcements/preview';

  public override register(): void {
    this.app.container.singleton(
      announcementPreviewToken,
      () => new DefaultAnnouncementPreviewService(),
    );
  }

  public override async shutdown(): Promise<void> {
    const service = this.app.container.resolveIfCreated(announcementPreviewToken);
    if (service) {
      // Libérer uniquement les ressources créées et détenues par ce Provider
    }
  }
}
```

Respectez strictement les frontières de propriété du cycle de vie de l'hôte (voir [Services et conteneur](../../app/server/services-and-container.md) pour la séquence complète de démarrage) :

- **Gardez `register()` synchrone et sans effets de bord** : enregistrez uniquement des singletons/instances ou des fabriques d'extension ; n'effectuez aucune E/S réseau et ne lisez pas les sections de configuration `writable` (ce qui émet `CONFIG_READ_BEFORE_STORE`).
- **Utilisez `boot()` pour l'initialisation et les déclarations** : lisez la configuration modifiable en ligne, abonnez-vous aux changements de configuration à chaud, définissez les ressources d'autorisation et enregistrez les consommateurs de files d'attente ou de broker de messages.
- **Utilisez `start()` / `ready()` pour les workers actifs** : démarrez les exécuteurs, écouteurs ou minuteurs propres au plugin sans supposer que le port HTTP externe écoute déjà pendant `ready()`.
- **N'outrepassez jamais votre périmètre dans `shutdown()`** : protégez le nettoyage avec `resolveIfCreated()` afin que l'arrêt n'instancie jamais de singletons paresseux, et **n'arrêtez jamais** les services partagés de l'hôte tels que `DatabaseManager`, la journalisation, le cache, les files d'attente ou les tâches.

## Routes HTTP et frontières de sécurité

### Contribuer des routes avec `defineApiRoutes` et `defineRootRoutes`

Contribuez les endpoints `/api` via `defineApiRoutes()` et les endpoints racine (tels que des webhooks ou des téléchargements) via `defineRootRoutes()`, en les transmettant à `defineServerPlugin({ routes })`. Appliquez quatre contraintes inter-paquets (voir [Routes](../../app/server/routes.md)) :

- **Maîtrisez la frontière de sécurité de chaque route** : ne dépendez jamais du middleware ni de l'ordre d'enregistrement d'un autre plugin. Attachez explicitement l'authentification (`authenticationToken`) et l'autorisation (`authorizationToken`) sur les routes protégées, ou déclarez `security: []` et testez l'accès anonyme pour les frontières protocolaires publiques.
- **Préfixez les chemins personnalisés avec un espace de noms en camelCase** : placez les endpoints personnalisés sous `/<namespace>/...`, renvoyez `{ data }`, levez `ApiError` avec des codes `reason` stables, validez les entrées avec `apiValidator()` et documentez chaque route avec `describeRoute()`. Utilisez `defineRepositoryApiRoutes()` pour le CRUD de collection (voir [Extensions de base de données](database.md)).
- **Résolvez les services hôtes dans la fabrique de routes** : récupérez les Tokens via `app.container.resolve()` à l'intérieur de `defineApiRoutes((app) => ...)` plutôt que de construire des clients au niveau supérieur du module.
- **Suivez les règles d'éjection lors de l'ouverture à la reprise de source** : enregistrez les routes éjectables dans `package.json#nocobase.ejectable.server` indexées par `operationId` (voir [Personnalisation du code source](../delivery/source-customization.md)).

### Enregistrer des catalogues de permissions et appliquer les politiques de données

Intégrez-vous directement au service d'autorisation de l'hôte au lieu de créer des tables de permissions personnalisées (voir [Autorisation](../../app/server/authorization.md)) :

1. Exportez les constantes partagées `pageAccess(...)` et `actionAccess(...)` depuis `shared/access.ts` en utilisant `@nocobase/authorization/core`.
2. Dans `ServiceProvider.boot()`, résolvez `authorizationToken` et appelez `authz.resources.define(...)` (en omettant `collection` pour les ressources booléennes, en déclarant `collection` pour les ressources monotables, ou `collections` avec `objectSlot` pour les ressources multitables) avec des descripteurs `{ ns: '<packageName>', key }` pour `title`, `description` et `humanOnly`.
3. Protégez les routes dans l'ordre `authentication` → `authz.guard(check)` → `apiValidator()`, puis appliquez les politiques de données dans les gestionnaires avec `ctx.require(check)`, `ctx.policy(check)` ou `ctx.policies(check)`. N'activez `authentication.required({ scopedKeys: true })` que sur les routes qui ne sont pas marquées `humanOnly`.
4. Annotez les endpoints modifiant l'état avec `describeAudit()` depuis `@nocobase/audit`, en gardant les secrets hors des métadonnées d'audit.

## Tâches d'arrière-plan, files d'attente et messages transactionnels

Les plugins réutilisent toujours les moteurs d'exécution asynchrones gérés par l'hôte et configurés par l'application (`memory` / `inMemory` en local, `redis` / `rabbitmq` en production) et ne surchargent jamais les paramètres globaux de backend. Consultez [Tâches d'arrière-plan](../../app/server/jobs.md), [Planificateur](../../app/server/scheduler.md), [Files d'attente](../../app/server/queues.md) et [Broker de messages](../../app/server/message-broker.md) pour la sémantique complète d'exécution.

### Cycle de vie de `JobExecutor` et `ScheduleExecutor`

Respectez ces règles de propriété lors de l'enregistrement de tâches ponctuelles (`JobExecutor`) ou de tâches planifiées récurrentes (`ScheduleExecutor`) :

- **Préfixez les noms et portées de tâches avec le nom de votre paquet** : par exemple `static readonly jobName = '@acme/app-plugin-announcements/summary'`, en conservant un `jobName` stable au fil des refactorisations afin que les tâches déjà en file survivent aux déploiements.
- **Conservez des charges utiles strictement JSON et injectez les services par fermeture (closure)** : passez des identifiants plutôt que des instances actives ou des identifiants d'accès, vérifiez `context.signal.throwIfAborted()` et rendez les écritures idempotentes dans un modèle de livraison au moins une fois.
- **Enregistrez les tâches avant `setup()`, acceptez-en après `setup()`, arrêtez en premier dans `shutdown()`** : résolvez `jobExecutorServiceToken` dans `ServiceProvider.start()`, enregistrez chaque classe de tâche avant `executor.setup()`, et refusez toute nouvelle mise en file avant d'attendre `executor.shutdown()`. Ne supprimez jamais les tâches planifiées persistantes pendant `shutdown()`, et n'arrêtez jamais le `jobExecutorServiceToken` de l'hôte.

```ts
// server/jobs/provider.ts (squelette essentiel du cycle de vie)
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { JobClass, JobExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export class AnnouncementJobsProvider extends ServiceProvider<AppPluginApplication> {
  private executor?: JobExecutor;
  private accepting = false;

  public override async start(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    const SummaryJob: JobClass<{ id: string }> = createSummaryJob(/* injecter les services */);
    this.executor = jobs.getJobExecutor('@nocobase/app-plugin-announcements');
    // Enregistrer chaque classe de tâche avant setup() afin que les tâches reprises trouvent leur gestionnaire
    this.executor.registerJob(SummaryJob);
    await this.executor.setup();
    this.accepting = true;
  }

  public override async shutdown(): Promise<void> {
    this.accepting = false;
    const executor = this.executor;
    this.executor = undefined;
    await executor?.shutdown();
  }
}
```

### Consommateurs de files d'attente et outbox / inbox transactionnels

- **Files d'attente (`@nocobase/queue`)** : résolvez `queueServiceToken` (`@nocobase/app-server/queue`) dans `boot()`, enregistrez les gestionnaires via `queue.consumer('<packageName>/...').consume(withChannel(...))`, et attendez la fonction de désabonnement retournée dans `shutdown()`.
- **Broker de messages (`@nocobase/message-broker`)** : résolvez `messageBrokerServiceToken` (`@nocobase/app-server/message-broker`) dans `boot()`, abonnez-vous avec `inbox: true` pour une consommation idempotente et désabonnez-vous dans `shutdown()`. Publiez au sein des transactions métier via `publish(message, { transaction })` avec un `messageId` stable.

## Vérification et tests

Testez les exports serveur de production avec `@nocobase/app-testing/server`, de vrais conteneurs et de vraies contributions de routes (voir [Tests de plugin](../delivery/testing.md)) :

- **Tests de conteneur et de Token** : vérifiez la création paresseuse des singletons, l'identité partagée des Tokens et le nettoyage via `resolveIfCreated()`.
- **Tests de routes de production** : invoquez `apiRoutes.createRouter(app)` pour couvrir les requêtes non authentifiées, les rôles non autorisés, les identifiants devinés, les rejets `humanOnly`, les clés API à portée limitée et la validation OpenAPI (`findUndeclaredApiRoutes()` et `findApiDocumentSchemaProblems()`).
- **Contrôles statiques et de workspace** :

```bash
pnpm --filter @nocobase/app-plugin-announcements check
pnpm nocobase authorization check
pnpm nocobase openapi check
```

## Documentation associée

- API serveur principales : [Services et conteneur](../../app/server/services-and-container.md), [Routes](../../app/server/routes.md), [Autorisation](../../app/server/authorization.md), [Tâches en arrière-plan](../../app/server/jobs.md)
- Guides d'extension de plugin dédiés : [Extensions de base de données](database.md), [Extensions de configuration](configuration.md), [Extensions d'internationalisation](i18n.md)
- Structure et API éjectables : [Structure d'un plugin](../start/plugin-structure.md), [Personnalisation du code source](../delivery/source-customization.md)
