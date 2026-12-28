---
title: Services et conteneur
metaDescription: "Découvrez étape par étape les services métier côté serveur et l'injection de dépendances dans NocoBase 3 : quatre concepts clés, créer et appeler votre premier service en quatre étapes, tokens intégrés fréquemment utilisés, pièges des hooks de cycle de vie, ainsi que les politiques, transactions et la réutilisation multi-points d'entrée."
---

Placer directement la logique métier dans les routes HTTP empêche rapidement de la réutiliser dans les commandes CLI de l'application, les tâches en arrière-plan et les tests d'intégration. Rattacher des services à des variables globales au niveau du module ne permet pas d'accéder aux dépendances de base de données, de journalisation et de plugins câblées à l'exécution, provoque des contaminations croisées entre plusieurs applications ou tests concurrents, et ne laisse aucun nettoyage ordonné des ressources à l'arrêt.

Les fonctions utilitaires pures ou les calculs sans état (tels que le formatage ou la validation pure) peuvent simplement être importés via un `export` TypeScript standard, **sans** être placés dans le conteneur. Lorsqu'une capacité métier dépend de services du framework ou de plugins, doit être réutilisée entre routes, commandes CLI et tâches en arrière-plan, ou nécessite une initialisation et un nettoyage au démarrage et à l'arrêt, encapsulez-la dans un service métier géré par `@nocobase/service-provider`. Le framework repose sur des objets `ServiceToken` explicites, sans aucun décorateur ; chaque `Application` maintient son propre `ServiceContainer` de singletons paresseux, sans portée implicite par requête.

> [!TIP]
> Cette page se concentre sur le développement pratique d'applications côté serveur. Pour approfondir la machine à quatre états du conteneur, le fractionnement d'identité des tokens entre paquets, les barrières de phase complètes et l'ordre de démarrage des trois environnements d'exécution, consultez [Conteneur d'injection de dépendances](../../framework/dependency-injection.md) et [Cycle de vie au démarrage](../../framework/startup-lifecycle.md).

## Quatre concepts clés

Avant d'écrire du code, clarifiez le rôle de chacun de ces quatre concepts :

| Concept | Rôle | Modèle type |
| --- | --- | --- |
| **Service** | Classe TypeScript standard encapsulant une logique métier concrète | `class OrderService { ... }` |
| **ServiceToken** | Clé de recherche fortement typée pour un service, préservant intégralement les types lors de l'enregistrement et de la résolution | `createServiceToken<OrderService>('app/order-service')` |
| **ServiceContainer** | Registre de singletons de portée applicative gérant les instances et la résolution des dépendances | `container.singleton(...)` / `container.resolve(...)` |
| **ServiceProvider** | Enregistre les services dans le conteneur et s'accroche aux cycles de vie de démarrage et d'arrêt de l'application | `class OrdersProvider extends ServiceProvider<Application>` |

Le flux de bout en bout ne demande que quatre étapes : **définir le Service et son Token -> l'enregistrer dans `register()` du Provider -> ajouter le Provider dans `server/providers/index.ts` -> appeler `resolve(token)` dans les routes, commandes ou tâches**.

## Démarrage rapide : créer et appeler votre premier service

L'exemple minimal ci-dessous met en place un service métier de bout en bout, sans encore y ajouter l'autorisation, les transactions ni les annotations OpenAPI.

### Étape 1 : Écrire la classe de service et le token

Créez `server/services/order-service.ts`, recevez les dépendances à longue durée de vie (comme `DatabaseManager`) dans le constructeur, et exportez le `ServiceToken` correspondant depuis le même module :

```ts
import type { DatabaseManager } from '@nocobase/db';
import { createServiceToken } from '@nocobase/service-provider';

export class OrderService {
  constructor(private readonly db: DatabaseManager) {}

  async getOrderSummary(orderId: string) {
    return this.db.repository('orders').findOne({
      filter: { id: orderId },
      select: (s) => s.fields('id', 'orderNo', 'status', 'amount'),
    });
  }
}

export const orderServiceToken =
  createServiceToken<OrderService>('app/order-service');
```

### Étape 2 : Enregistrer le service dans un ServiceProvider

Créez `server/providers/orders.ts` et enregistrez `OrderService` en tant que singleton paresseux dans la méthode synchrone `register()` (le paramètre `resolver` de la fabrique est une vue en lecture seule permettant de résoudre d'autres tokens du framework ou métier) :

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { OrderService, orderServiceToken } from '../services/order-service.js';

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app/orders';

  override register(): void {
    this.app.container.singleton(
      orderServiceToken,
      (resolver) => new OrderService(resolver.resolve(databaseManagerToken)),
    );
  }
}
```

Le champ `name` de chaque provider doit être unique dans l'application ; tout doublon lève immédiatement une erreur lors de l'enregistrement. Lorsque des services dépendent les uns des autres, appelez simplement `resolver.resolve(otherServiceToken)` dans la fabrique. Pour des tests unitaires purs, contournez directement le conteneur avec `new OrderService(fakeDb)` (voir [Tests](../testing.md)).

### Étape 3 : Ajouter le provider à la liste des providers de l'application

Ajoutez `OrdersProvider` dans `server/providers/index.ts` tout en conservant les providers intégrés du modèle par défaut :

```ts
import TestDataProvider from '../test-data/provider.js';
import ConversationSharingProvider from './conversation-sharing.js';
import OrdersProvider from './orders.js';
import SubmissionProvider from './submission.js';
import type { ApplicationServiceProviderConstructor } from '@nocobase/app-server/application';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  TestDataProvider,
  OrdersProvider,
];

export default serviceProviders;
```

Au démarrage, les providers enregistrés par les plugins s'exécutent toujours avant les `serviceProviders` propres à l'application ; les providers de l'application peuvent donc résoudre sans risque les tokens exportés par les plugins officiels.

### Étape 4 : Résoudre et monter le service dans une route HTTP

Créez `server/routes/orders.ts` et résolvez le service via `app.container.resolve(orderServiceToken)` (pour l'authentification, l'autorisation, la validation et les déclarations OpenAPI nécessaires aux routes de production, consultez [Routes](routes.md) et [Autorisation](authorization.md)) :

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineApiRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { orderServiceToken } from '../services/order-service.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const orders = app.container.resolve(orderServiceToken);
  const router = new Hono();

  router.get('/orders/:id/summary', async (c) => {
    const summary = await orders.getOrderSummary(c.req.param('id'));
    return c.json({ data: summary });
  });

  return router;
});
```

Ajoutez ensuite `orderRoutes` au tableau exporté dans `server/routes/index.ts` pour l'activer (accessible sur `/api/orders/:id/summary`) :

```ts
import { orderRoutes } from './orders.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderRoutes,
];

export default routes;
```

## Tokens de services intégrés courants et pièges du cycle de vie

### Tokens serveur intégrés fréquemment injectés

Dans les fabriques de `ServiceProvider` ou les hooks de cycle de vie, importez ces tokens intégrés courants depuis leurs sous-chemins dédiés (pour la référence complète, consultez [Tokens de services](../../reference/service-tokens.md)) :

| Token | Sous-chemin d'import recommandé | Rôle |
| --- | --- | --- |
| `databaseManagerToken` | `@nocobase/db` | Connexions de base de données, Repositories et gestion des transactions |
| `loggingToken` | `@nocobase/app-server/logging` | Journaux structurés par module (`getLogger('orders')`) |
| `cachingToken` | `@nocobase/app-server/caching` | Cache applicatif, compteurs et filtres de Bloom |
| `driveManagerToken` | `@nocobase/app-server/drive` | Pilotes de stockage de fichiers local, S3, OSS et autres |
| `jobExecutorServiceToken` | `@nocobase/app-server/jobs` | Enregistrement et planification de tâches asynchrones en arrière-plan et récurrentes |
| `authenticationToken` | `@nocobase/app-plugin-authentication/server` | Instance d'authentification et middlewares de garde de routes (`required()` / `optional()`) |
| `authorizationToken` | `@nocobase/app-plugin-authorization/server` | Middlewares de garde d'autorisation serveur et évaluation des politiques de données |

### Choisir les hooks de cycle de vie et éviter les pièges

Au-delà de `register()`, `ServiceProvider` exécute des barrières de phase dans l'ordre : `boot()` -> *(montage des routes HTTP)* -> `start()` -> `ready()`, puis exécute `shutdown()` dans **l'ordre inverse d'enregistrement** à l'arrêt ou en cas d'échec au démarrage (pour la séquence complète et les invariants du conteneur, consultez [Cycle de vie au démarrage](../../framework/startup-lifecycle.md) et [Conteneur d'injection de dépendances](../../framework/dependency-injection.md)). Évitez quatre pièges courants en développement applicatif :

- **`register()` est strictement synchrone ; proscrivez les E/S et les lectures anticipées de configuration modifiable** : n'enregistrez ici que des liaisons `singleton()` / `instance()`. Placez l'initialisation dépendant de la base de données, de la configuration complète ou des abonnements aux événements dans `boot()`, et les composants actifs à l'exécution tels que les consommateurs de files d'attente ou les planificateurs dans `start()`.
- **N'invoquez pas de composants initialisés uniquement dans `start()` au niveau racine des fabriques de routes** : comme `defineApiRoutes` s'exécute après `boot()` et avant `start()`, les fabriques de routes peuvent résoudre les services métier au niveau racine, mais les capacités démarrées dans `start()` doivent être appelées lors du traitement des requêtes.
- **La recherche repose sur l'identité d'objet du token, et les singletons ne doivent jamais stocker d'état de requête** : importez toujours exactement le même token depuis un module unique (n'appelez jamais `createServiceToken('same-name')` deux fois). Les singletons étant partagés entre toutes les requêtes concurrentes, l'utilisateur courant, la transaction `tx` et la `RepositoryPolicy` doivent être passés en arguments de méthode.
- **`shutdown()` doit être idempotent et utiliser `resolveIfCreated()` pour libérer ses propres ressources** : si le démarrage échoue en cours de route, le système appelle `shutdown()` dans l'ordre inverse pour chaque provider atteint. N'appelez jamais `resolve()` dans `shutdown()` (ce qui déclencherait une instanciation paresseuse), et ne fermez jamais de services partagés empruntés au framework :

```ts
override async boot(): Promise<void> {
  // Placez dans boot() l'initialisation qui dépend de la base de données ou du store de configuration monté
}

override async shutdown(): Promise<void> {
  const service = this.app.container.resolveIfCreated(orderServiceToken);
  if (!service) return;
  await service.close();
}
```

## Modèles de production et réutilisation multi-points d'entrée

### Frontières de responsabilité entre services et points d'entrée

Conservez les **règles métier réutilisables** dans la couche de services et les **détails de transport et de protocole** dans la couche des points d'entrée :

| Couche | Responsabilités | Hors périmètre |
| --- | --- | --- |
| **Point d'entrée (route / CLI / tâche en arrière-plan)** | Authentification, analyse des paramètres de requête ou des options de commande, évaluation des politiques d'autorisation, correspondance des codes HTTP ou de la sortie CLI | Validation métier multi-tables, orchestration de transactions, assemblage direct des écritures en base |
| **Service métier** | Lectures et écritures de données, validation des états métier, gestion des transactions et de `afterCommit`, levée d'erreurs métier sémantiques | Dépendance à `Context` de Hono, mise en cache d'état par requête, construction d'objets HTTP `Response` |

### Transmettre les politiques d'autorisation, les transactions et les erreurs métier

Passez le **contexte par appel** (comme l'identifiant de l'acteur `actorId` et une `policy` optionnelle) en arguments de méthode, appliquez `withPolicy()` à l'intérieur d'une transaction et levez des exceptions métier découplées de HTTP :

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export class OrderServiceError extends Error {
  constructor(
    readonly code: 'ORDER_NOT_FOUND' | 'ORDER_ALREADY_CONFIRMED',
    message: string,
  ) {
    super(message);
    this.name = 'OrderServiceError';
  }
}

export class OrderService {
  constructor(private readonly db: DatabaseManager) {}

  async confirmOrder(
    orderId: string,
    actorId: string,
    policy?: RepositoryPolicy,
  ) {
    return this.db.transaction(async (tx) => {
      const repo = tx.repository('orders');
      const orders = policy ? repo.withPolicy(policy) : repo;
      const order = await orders.findOne({ filter: { id: orderId } });
      if (!order) {
        throw new OrderServiceError('ORDER_NOT_FOUND', 'Commande introuvable.');
      }
      if (order.status !== 'draft') {
        throw new OrderServiceError(
          'ORDER_ALREADY_CONFIRMED',
          'Seules les commandes en brouillon peuvent être confirmées.',
        );
      }
      return orders.updateOne({
        filter: { id: orderId },
        values: { status: 'confirmed', confirmedBy: actorId },
      });
    });
  }
}
```

Dans les routes HTTP, résolvez `authenticationToken` (`auth`) et `authorizationToken` (`authz`), calculez la `policy` de la requête courante pour la transmettre au service, et convertissez de façon homogène les erreurs métier en `ApiError` exportée depuis `@nocobase/app-server/router` (pour les transactions et les hooks post-commit, consultez [Transactions](../database/transactions.md) et [Événements de modification de données](../database/events.md)) :

```ts
// Résolvez auth / authz depuis le conteneur via authenticationToken / authorizationToken
// Importez ApiError depuis @nocobase/app-server/router
router.post('/orders/:id/confirm', auth.required(), authz.guard(ORDERS_CONFIRM), async (c) => {
  const { user } = c.get('auth')!;
  const policy = await c.var.authz.policy(ORDERS_CONFIRM);

  try {
    const result = await orders.confirmOrder(c.req.param('id'), user.id, policy);
    return c.json({ data: result });
  } catch (error) {
    if (error instanceof OrderServiceError) {
      throw new ApiError({
        status: error.code === 'ORDER_NOT_FOUND' ? 'NOT_FOUND' : 'FAILED_PRECONDITION',
        reason: error.code,
        domain: 'orders',
        message: error.message,
      });
    }
    throw error;
  }
});
```

### Réutiliser les services dans les commandes CLI et les tâches en arrière-plan

- **Commandes CLI applicatives** (voir [Écrire des commandes d'application](../cli/app-commands.md)) : créez une application à la demande avec `this.withApp(async ({ app }) => ...)` afin que le nettoyage s'exécute automatiquement lorsque le callback se termine ou lève une erreur. Appelez `app.registerProviders()` si vous n'avez besoin que de services légers ou d'une configuration statique, ou `await app.start()` si vous avez besoin de la base de données et de l'ensemble des services d'exécution :

```ts
await this.withApp(async ({ app }) => {
  await app.start();
  const orders = app.container.resolve(orderServiceToken);
  // Les commandes de maintenance système peuvent omettre policy ; construisez et passez explicitement une RepositoryPolicy pour agir avec les permissions d'un utilisateur donné
  await orders.confirmOrder(orderId, 'cli-operator');
});
```

- **Tâches en arrière-plan** (voir [Tâches en arrière-plan](jobs.md)) : les tâches en arrière-plan ne disposent d'aucun contexte de requête HTTP. En règle générale, vous résolvez `jobExecutorServiceToken` dans `boot()` d'un provider pour enregistrer les gestionnaires de tâches et démarrez l'exécuteur dans `start()`. Lorsqu'une tâche doit appliquer les permissions d'un utilisateur donné, appelez explicitement `authz.for(identity)` et transmettez `subjects` (voir [Autorisation](authorization.md)).

## Documentation associée

- Machine à états bas niveau du conteneur, identité des tokens et doublures de test : [Conteneur d'injection de dépendances](../../framework/dependency-injection.md)
- Barrières de phase de `ServiceProvider` et ordre de démarrage/arrêt des trois environnements d'exécution : [Cycle de vie au démarrage](../../framework/startup-lifecycle.md)
- Index complet des tokens du framework et des plugins officiels : [Tokens de services](../../reference/service-tokens.md)
- Enregistrement de services côté client et abonnements d'état : [Services et conteneur côté client](../client/services-and-container.md)
- Définitions de routes HTTP, validation et gardes d'autorisation : [Routes](routes.md), [Autorisation](authorization.md)
