---
title: Files d'attente
metaDescription: "Guide étape par étape de @nocobase/queue et queueServiceToken dans NocoBase 3 : consommation et publication par canal en deux étapes, délai, priorité et déduplication via jobIdProducer, diffusion multi-gestionnaires, limitation de débit et annulation à l'exécution, consommation en worker thread et backend Redis Enterprise."
---

Lorsque votre charge de travail requiert davantage qu'une exécution basique en arrière-plan — comme une **livraison différée, des priorités de messages, des clés de déduplication personnalisées, une limitation de débit globale inter-instances ou l'annulation active de tâches en cours** — utilisez le service de files d'attente intégré de NocoBase 3 (`@nocobase/queue` et `@nocobase/app-server/queue`).

Le modèle par défaut enregistre déjà `QueueServiceProvider` (fournissant `queueServiceToken`) dans `server/app.ts` et préconfigure un backend `inMemory` mono-processus prêt à l'emploi dans `server/config/queue.ts`. **Aucune configuration supplémentaire n'est nécessaire en développement : écrivez vos consommateurs et producteurs et lancez-les immédiatement.**

> [!TIP]
> Privilégiez [Tâches en arrière-plan](jobs.md) pour les tâches ponctuelles ordinaires et les tâches planifiées récurrentes. Pour les événements asynchrones devant être validés atomiquement avec les transactions métier en base de données (Outbox / Inbox), consultez [Courtier de messages](message-broker.md).

## Quand utiliser les files d'attente

| Capacité | [Tâches en arrière-plan](jobs.md) (`@nocobase/jobs`) | Files d'attente (`@nocobase/queue`, cette page) |
| --- | --- | --- |
| Livraison différée (`delay`) et priorité des messages (`priority`) | Non pris en charge | Pris en charge |
| Déduplication personnalisée `jobIdProducer` et publication par lots (`publishMany`) | Non pris en charge | Pris en charge |
| Limitation de débit globale inter-instances (`rateLimit`) et `configure` / `drain` à l'exécution | Non pris en charge | Pris en charge |
| Annulation active de tâches en cours d'exécution (`cancelJob` / `cancelAllJobs`) | Non pris en charge | Pris en charge |
| Diffusion parallèle multi-gestionnaires par canal (`withChannel`) au sein d'une instance consommatrice | Non pris en charge | Pris en charge |
| Publication transactionnelle d'événements et déduplication idempotente à la consommation | Voir [Courtier de messages](message-broker.md) | Voir [Courtier de messages](message-broker.md) |

## Démarrage rapide : consommer et publier

Dans NocoBase 3, les files d'attente s'organisent autour d'un **nom de file logique (`queue`) et d'un canal de message (`channel`)**. Les consommateurs doivent être enregistrés avant la fin du démarrage de l'application (`ServiceProvider.boot()`), et le code métier publie les messages une fois l'application prête.

### Étape 1 : Enregistrer un consommateur dans un Provider

Dans `ServiceProvider.boot()` (avant que `QueueServiceProvider.start()` n'exécute `setup()`), résolvez `queueServiceToken`, filtrez par canal avec `withChannel()` pour enregistrer un gestionnaire de consommation et attendez la fonction de désenregistrement dans `shutdown()` :

```ts
// server/providers/order-queue.ts
import type { Application } from '@nocobase/app-server/application';
import { queueServiceToken } from '@nocobase/app-server/queue';
import { withChannel, type UnregisterHandler } from '@nocobase/queue';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderQueueProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-queue';
  private unregister?: UnregisterHandler;

  override async boot(): Promise<void> {
    const queue = this.app.container.resolve(queueServiceToken);
    this.unregister = queue.consumer('order-sync').consume(
      withChannel('order.export', async (_channel, message, signal) => {
        signal.throwIfAborted();
        await exportOrder(message as { orderId: string; format: string }, signal);
      }),
    );
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
    this.unregister = undefined;
  }
}
```

- **N'appelez jamais `await unregister()` à l'intérieur d'un gestionnaire de consommation** : `unregister()` attend que tous les gestionnaires en cours se terminent, de sorte que l'appeler depuis lui-même provoque un blocage définitif (deadlock). Lorsque le dernier gestionnaire d'une file est désenregistré, la consommation locale se met automatiquement en pause.

### Étape 2 : Publier des messages dans les routes ou services

Une fois l'initialisation de `QueueServiceProvider.start()` terminée, appelez `producer.publish()` ou `publishMany()` depuis des gestionnaires de routes ou des services métier :

```ts
// Dans un gestionnaire de route ou un service métier
import { queueServiceToken } from '@nocobase/app-server/queue';

const queue = app.container.resolve(queueServiceToken);
const producer = queue.producer('order-sync');

// Publication unitaire (prend en charge delay, priority et un générateur personnalisé de clé de déduplication)
const { jobId } = await producer.publish(
  'order.export',
  { orderId: 'order-1', format: 'csv' },
  {
    delay: 5_000,
    priority: 10,
    jobIdProducer: (_queue, _channel, msg) =>
      `export-${(msg as { orderId: string }).orderId}`,
  },
);

// Publication par lots (valide la sérialisation et les options de tous les éléments avant écriture groupée)
await producer.publishMany([
  { channel: 'order.export', message: { orderId: 'order-2', format: 'csv' } },
  { channel: 'order.export', message: { orderId: 'order-3', format: 'csv' } },
]);
```

- **Les identifiants de tâches personnalisés passent uniquement par `jobIdProducer`** : `PublishOptions` applique une validation stricte par liste blanche et ne dispose pas de champ `jobId` ; passer un champ non déclaré lève une `TypeError` à l'exécution.
- **Liaison permanente à la clé de backend** : le premier appel à `producer`, `consumer` ou `manager(queue, configKey?)` lie définitivement ce nom de file logique à la clé de configuration de backend résolue. Tout appel ultérieur pour la même file avec une `configKey` résolvant vers un autre backend lève immédiatement une erreur.

## Sémantique principale et contrôle à l'exécution

### Sémantique de consommation, priorité et limites de déduplication

- **Concurrence entre instances, diffusion parallèle localement** : dans un cluster, chaque message n'est réclamé que par **une seule** instance. Cette instance appelle en parallèle tous les gestionnaires enregistrés sur la file (chacun recevant sa propre copie désérialisée du message). Si l'un des gestionnaires lève une erreur, toute la tâche échoue et **tous les gestionnaires s'exécutent à nouveau lors du réessai**. Si tous les gestionnaires ignorent le canal via `withChannel`, la tâche est considérée comme terminée.
- **Piège de l'ordre de priorité** : conformément à BullMQ, **les tâches sans priorité (`priority: 0` ou omis) s'exécutent en premier**, suivies des tâches priorisées par ordre croissant `1..2097151` (plus le nombre est petit, plus la priorité est élevée).
- **Règles sur les `jobId` personnalisés** : `jobIdProducer` doit renvoyer une chaîne non vide, **ne peut pas être une chaîne purement numérique** (comme `'123'`) et **ne peut pas contenir `:` sauf s'il est composé d'exactement 3 segments séparés par deux-points**. La déduplication ne s'applique que tant que la tâche reste en attente, différée, active ou conservée dans l'historique terminé/échoué (`inMemory` ne conserve pas d'historique après redémarrage).
- **Sérialisation et budget de publication de 10 secondes** : un message racine `undefined` devient `{}`, `Date` est converti en chaîne ISO, et `BigInt` ou une référence circulaire lève une erreur. Chaque publication dispose d'un budget strict de **10 secondes** (incluant l'ouverture paresseuse de la file) ; une erreur de délai dépassé ne garantit pas que le message n'a pas été persisté. Sur Redis, `publishMany` utilise un pipeline qui peut écrire partiellement en cas d'erreur réseau ; associez donc vos relances par lots à un `jobIdProducer` stable.

### Configuration dynamique, vidage, annulation et arrêt gracieux

Pilotez une file à l'exécution via `const manager = queue.manager('order-sync')` :

- **`await manager.configure({ concurrency, rateLimit, attempts, backoff, jobIdProducer, removeOnComplete, removeOnFail })`** : ajuste dynamiquement les paramètres d'exécution. Notez que seul **`rateLimit` prend effet globalement sur toutes les instances** (passez `null` pour effacer une limite enregistrée) ; toutes les autres options ne modifient que l'instance courante.
- **`await manager.drain({ delayed?: boolean })`** : vide les tâches en attente (et éventuellement différées) dans la file physique, affectant toutes les instances partageant cette file physique.
- **`manager.cancelJob(jobId, reason?)` / `manager.cancelAllJobs(reason?)`** (**méthodes synchrones, n'utilisez pas `await`**) : envoie des signaux d'annulation uniquement aux tâches **en cours d'exécution sur cette instance** ; `cancelJob` renvoie un `boolean` indiquant si une tâche active correspondait. Les tâches annulées échouent avec `UnrecoverableError` et ne sont pas réessayées, même si le gestionnaire ignore `signal` et retourne normalement.
- **Arrêt gracieux et remise en file après interruption** : après avoir cessé de réclamer de nouvelles tâches, `queueService.shutdown()` attend la fin des tâches en cours (jusqu'à `shutdownTimeoutMs`, 30 secondes par défaut ; les tâches actives peuvent encore appeler `publish` durant cette fenêtre). Passé ce délai, il envoie une interruption d'arrêt et attend `cancellationGraceMs` (5 secondes par défaut). Les tâches interrompues par l'arrêt sont replacées dans la file d'attente **sans consommer `attempts`** ; si un gestionnaire ignore le signal au-delà de la période de grâce, `shutdown()` rejette.

## Avancé : Consommation en worker thread

Lorsque la logique de consommation implique des calculs intensifs en CPU, utilisez `queue.createWorker(entry, options?)` pour créer de façon synchrone un `ConsumeHandler` s'exécutant dans un Worker Thread Node.js :

```ts
// server/workers/export-order.ts (mode module, export par défaut WorkerConsumeHandler)
import type { WorkerConsumeHandler } from '@nocobase/queue';

const handleExport: WorkerConsumeHandler<{ orderId: string }> = async (
  _channel,
  message,
  signal,
) => {
  signal.throwIfAborted();
  await renderLargeCsv(message.orderId, signal);
};

export default handleExport;
```

```ts
// Enregistrer dans Provider.boot() (utilisez uniquement import type pour éviter tout effet de bord sur le thread principal)
import type handleExport from '../workers/export-order.js';

this.unregister = queue.consumer('order-sync').consume(
  withChannel(
    'order.export',
    queue.createWorker<typeof handleExport>(
      new URL('../workers/export-order.js', import.meta.url),
    ),
  ),
);
```

- Outre le mode module, le mode natif `{ mode: 'native', workerOptions }` est également pris en charge (associé à `defineWorker` ; lorsque vous passez `transferList`, `workerOptions` doit être une fonction renvoyant des options par exécution), avec RPC bidirectionnel via `createWorkerRpc` de `@nocobase/worker-thread`.
- Une fois la période de grâce d'arrêt ou d'annulation expirée, `createWorker` termine directement le worker thread. Gardez à l'esprit qu'une valeur élevée de `concurrency` multiplie le nombre de worker threads par le nombre d'emplacements de concurrence.

## Configuration de production : ajustement et backend Redis Enterprise

### Ajuster la concurrence locale et les réessais (config.yml)

Comme `jobs`, la racine de configuration `queue` n'autorise que `default` et `backends` (les anciennes clés plates à la racine sont rejetées par `validateAppQueueConfig`, et il n'existe pas de variables d'environnement `QUEUE_*` intégrées). **Attention particulière : l'adaptateur mémoire intégré pour les files d'attente s'écrit en camelCase `inMemory`** (et non `memory`).

Le fichier `server/config/queue.ts` du modèle par défaut ne préconfigure que le backend `inMemory` mono-processus (`persistence.path: storage/queue`, `concurrency` et `attempts` tous deux à `1` par défaut). Surchargez au besoin la concurrence, les réessais ou le backoff dans `config.yml` :

```yaml
# Exemple d'ajustement dans config.yml
queue:
  default: memory
  backends:
    memory:
      adapter: inMemory
      namespace: my-app
      concurrency: 4
      attempts: 3
      backoff:
        type: exponential
        delay: 1000
      persistence:
        path: storage/queue
```

Ensemble des options de backend et ordre de priorité (options par publication > `manager.configure()` > configuration du backend > valeurs par défaut) :

| Option | Par défaut | Description |
| --- | --- | --- |
| `adapter` | Requis | `'inMemory'` (intégré) ou `'redis'` (plugin Enterprise) |
| `namespace` | `appName` | Espace de noms physique (non vide, sans caractères de contrôle, 256 octets UTF-8 max) |
| `concurrency` | `1` | Concurrence par instance et par file (entier positif) |
| `rateLimit` | Aucune | `{ max, duration }` (millisecondes, limite de débit globale inter-instances) ; passez `null` pour effacer une limite stockée |
| `attempts` | `1` | Nombre maximal de tentatives en cas d'échec (y compris l'exécution initiale) |
| `backoff` | Aucun | Millisecondes ou `{ type: 'fixed' \| 'exponential', delay?, jitter?: 0..1 }` (stratégies intégrées BullMQ uniquement) |
| `removeOnComplete` / `removeOnFail` | `{ count: 1000 }` / `{ age: 604800 }` | Politique de rétention de l'historique terminé et échoué (`age` en secondes) |
| `jobIdProducer` | Aucun | Configuration dans le code uniquement : `(queue, channel, message) => string` |
| `persistence.path` | `storage/queue` | Réservé à `inMemory` (le passer à d'autres adaptateurs lève une erreur) |
| `setupTimeoutMs` / `shutdownTimeoutMs` / `cancellationGraceMs` | `10000` / `30000` / `5000` | Budgets de démarrage, d'attente d'arrêt et de grâce avant interruption forcée (en millisecondes) |

L'adaptateur intégré `inMemory` interdit `connection` et `queueBackend`. Son fichier d'état n'est écrit dans `<persistence.path>/queue.<base64url>.state.json` que lors d'un arrêt propre ; un plantage perd les changements non vidés sur disque, réservez-le donc strictement au développement mono-processus et aux tests.

### Déploiement multi-instances : basculer vers le backend Redis Enterprise

> [!NOTE]
> Le backend Redis de files d'attente est fourni par le plugin Enterprise `@nocobase/app-plugin-queue-redis` (propulsé par BullMQ). Les modèles Community et Professional n'incluent pas ce plugin ; le modèle Enterprise le préinstalle sans l'activer. Avant de l'utiliser, vous devez donc enregistrer explicitement `@nocobase/app-plugin-queue-redis/server` dans `server/plugins.ts` sur chaque instance.

Après avoir enregistré le plugin, basculez le backend par défaut sur `redis` dans `config.yml` :

```yaml
queue:
  default: redis
  backends:
    redis:
      adapter: redis
      namespace: my-app
      concurrency: 4
      rateLimit:
        max: 20
        duration: 1000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
```

- **Aucun repli silencieux** : choisir un adaptateur non enregistré lève directement une erreur au démarrage et ne bascule jamais silencieusement sur `inMemory`. `setup()` valide toutes les configurations de backends dont les adaptateurs sont enregistrés.
- **Exigences d'exploitation Redis** : activez la persistance et `maxmemory-policy noeviction`. **Redis Cluster et `keyPrefix` d'ioredis ne sont pas pris en charge.** Pour fournir une `BackendFactory` BullMQ personnalisée, enregistrez `new RedisQueueImplementation({ custom: factory })` dans un Provider de l'application et sélectionnez-la via `queueBackend`.

> [!NOTE]
> **Note de migration de l'ancienne déclaration plugin** : l'ancienne déclaration `defineServerPlugin({ queue: { jobs } })` est obsolète et ignorée à l'exécution (le démarrage journalise un avertissement et `pnpm nocobase plugin inspect` signale `SERVER_QUEUE_JOBS_DEPRECATED`). Enregistrez les consommateurs de files via `queueServiceToken` dans `ServiceProvider.boot()`, ou déplacez les traitements standard vers [Tâches en arrière-plan](jobs.md).

## Documentation associée

- [Tâches en arrière-plan](jobs.md) : tâches ponctuelles ordinaires, exécuteurs de tâches planifiées récurrentes et worker threads
- [Courtier de messages](message-broker.md) : événements asynchrones inter-modules adossés à une Outbox transactionnelle et une Inbox idempotente
- [Tokens de services](../../reference/service-tokens.md) : référence rapide des chemins d'import des tokens de services principaux et de plugins
- [Tests](../testing.md) : environnements de test isolés, tests de files mono-nœud et tests d'intégration Redis multi-instances
