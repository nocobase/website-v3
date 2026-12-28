---
title: Tâches en arrière-plan
metaDescription: "Guide étape par étape des tâches en arrière-plan côté serveur dans NocoBase 3 : exécuter des tâches asynchrones ponctuelles en trois étapes, construire des planifications récurrentes jusqu'à l'interface d'administration, appliquer trois règles de fiabilité, déporter les calculs lourds sur des worker threads, configurer Redis Enterprise en multi-instances et écrire des tests unitaires."
---

Lorsqu'un endpoint API doit effectuer un traitement long (comme exporter de volumineux rapports, générer des documents par lots ou synchroniser des API externes lentes) ou exécuter des tâches selon un calendrier récurrent, vous ne devez pas bloquer les requêtes HTTP ; confiez plutôt le traitement à une exécution asynchrone en arrière-plan.

NocoBase 3 intègre un moteur de tâches en arrière-plan propulsé par `@nocobase/jobs` et `@nocobase/app-server/jobs`. Le modèle par défaut enregistre déjà `JobExecutorServiceProvider` dans `server/app.ts` et préconfigure un backend `memory` mono-processus prêt à l'emploi dans `server/config/jobs.ts`. **Vous pouvez écrire votre code métier et exécuter des tâches immédiatement sans aucune configuration préalable.**

> [!TIP]
> Pour relier vos tâches récurrentes à l'interface d'administration, à l'historique d'exécution et à la protection anti-chevauchement inter-instances, consultez [Planificateur](scheduler.md). Pour la livraison différée, les priorités de messages, la déduplication personnalisée ou la limitation de débit globale, consultez [Files d'attente](queues.md). Pour les événements asynchrones devant être validés de façon atomique avec les transactions métier en base de données, consultez [Courtier de messages](message-broker.md).

## Quand utiliser les tâches en arrière-plan

| Scénario courant | Approche recommandée | Différence clé |
| --- | --- | --- |
| Exports de rapports, génération par lots, synchronisation externe lente | Tâches ponctuelles en arrière-plan (`JobExecutor`, cette page) | Classes de tâches dédiées, suivi de progression (`0..100`), reprise après interruption lors d'un arrêt gracieux |
| Consolidations quotidiennes, contrôles de santé périodiques, nettoyage d'éléments expirés | Exécuteur de tâches planifiées récurrentes (`ScheduleExecutor`, cette page) + [Planificateur](scheduler.md) | Règles cron/intervalle persistantes ; déclarer `meta` relie automatiquement l'interface d'administration et l'historique d'exécution |
| Exécution différée, ordre de priorité, déduplication, limites de débit globales ou annulation active | [Files d'attente](queues.md) | Contrôle fin d'ordonnancement en file et canaux multi-gestionnaires |
| Les écritures en base et les événements asynchrones doivent être validés atomiquement, ou plusieurs modules consomment indépendamment | [Courtier de messages](message-broker.md) | L'Outbox transactionnelle et l'Inbox idempotente garantissent qu'aucun événement n'est perdu après commit |

## Tâches ponctuelles en arrière-plan

Exécuter une tâche ponctuelle en arrière-plan demande trois étapes : **définir une classe de tâche, enregistrer et démarrer l'exécuteur dans un Provider, puis mettre la tâche en file depuis votre code métier**.

### Étape 1 : Définir une classe de tâche

Étendez `Job<TPayload>` depuis `@nocobase/jobs`, déclarez un champ statique `jobName` et lisez les paramètres de la tâche depuis `this.payload` dans `execute()` :

```ts
// server/jobs/export-orders.ts
import { Job, type JobExecutionContext } from '@nocobase/jobs';

export interface ExportOrdersPayload {
  reportId: string;
  branch: string;
}

export class ExportOrdersJob extends Job<ExportOrdersPayload> {
  static readonly jobName = 'export-orders';

  async execute(_context: JobExecutionContext): Promise<void> {
    const { reportId, branch } = this.payload;
    await buildOrderReport(reportId, branch);
  }
}
```

- `static readonly jobName` doit être déclaré sur la sous-classe **elle-même** (un `jobName` hérité d'une classe parente est rejeté) et ne peut contenir ni espace ni `:`. Le constructeur accepte uniquement un argument `payload`.

### Étape 2 : Enregistrer et démarrer l'exécuteur dans un Provider

Résolvez `jobExecutorServiceToken` depuis `@nocobase/app-server/jobs` dans un `ServiceProvider` applicatif, en gérant l'exécuteur dans l'ordre du cycle de vie : enregistrez les classes de tâches dans `boot()`, démarrez la consommation dans `start()` et arrêtez proprement dans `shutdown()` :

```ts
// server/providers/report-jobs.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { JobExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';
import { ExportOrdersJob } from '../jobs/export-orders.js';

export default class ReportJobsProvider extends ServiceProvider<Application> {
  readonly name = 'app/report-jobs';
  private executor?: JobExecutor;

  override async boot(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.executor = jobs.getJobExecutor('@my-app/reports');
    this.executor.registerJob(ExportOrdersJob);
  }

  override async start(): Promise<void> {
    // Passez { consume: false } sur les instances productrices uniquement qui ne consomment pas de tâches
    await this.executor?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.executor?.shutdown();
  }
}
```

- **Recommandations de nommage de `scope`** : utilisez `@nom-app/nom-module` (comme `'@my-app/reports'`) ou un nom sans `/` (comme `'app.reports'`). Le framework impose d'exclure `:`, `\` et les espaces de `scope`, et interdit `.` ou `..` comme segments de chemin. Un unique `/` n'est autorisé qu'au format `@scope/name` (écrire directement `'app/reports'` lève une erreur de validation).

### Étape 3 : Mettre en file les tâches dans les routes ou services

Appelez `jobs.getJobExecutor('@my-app/reports')` avec le **même `scope`** : le framework renvoie exactement l'instance d'exécuteur déjà enregistrée et démarrée par `ReportJobsProvider`. Appelez `executor.addJob(...)` pour mettre la tâche en file de manière asynchrone et recevoir immédiatement un reçu de tâche :

```ts
// Dans un gestionnaire de route ou un service métier
const jobs = app.container.resolve(jobExecutorServiceToken);
const executor = jobs.getJobExecutor('@my-app/reports');

const receipt = await executor.addJob(
  new ExportOrdersJob({ reportId: 'rpt_001', branch: 'north' }),
);
// receipt : { jobId, jobName: 'export-orders', enqueuedAt }
```

### Améliorations courantes : suivi de progression et écouteurs d'événements

Pour les tâches longues qui doivent remonter leur avancement dans les journaux ou vers le frontend, appelez `await context.reportProgress(value)` (`0..100`) dans `execute(context)` :

```ts
async execute(context: JobExecutionContext): Promise<void> {
  context.signal.throwIfAborted();
  await context.reportProgress(30);
  await buildOrderReport(this.payload.reportId, this.payload.branch);
  await context.reportProgress(100);
}
```

À l'extérieur, appelez `const off = executor.subscribe(listener)` pour vous abonner aux événements locaux du cycle de vie sur cette instance : `JobStart`, `JobProgress` (incluant `progress`), `JobEnd` et `JobError` (`reason` : `'handler-not-registered' | 'execute-failed' | 'interrupted'`). Si une instance n'a pas enregistré la classe de tâche correspondante, la tâche échoue immédiatement sans nouvel essai.

## Exécuteur de tâches planifiées récurrentes

Pour exécuter du code selon une expression cron ou un intervalle fixe, utilisez `jobs.getScheduleExecutor(scope)`. Commencez par une tâche planifiée récurrente minimale, puis raccordez-la à l'interface d'administration lorsque nécessaire.

### Étape 1 : Enregistrer une tâche récurrente minimale

Déclarez la tâche planifiée récurrente dans un `ServiceProvider` en suivant le cycle de vie : enregistrement dans `boot()`, consommation dans `start()` et arrêt gracieux dans `shutdown()` :

```ts
// server/providers/daily-summary.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export default class DailySummaryProvider extends ServiceProvider<Application> {
  readonly name = 'app/daily-summary';
  private schedule?: ScheduleExecutor;

  override async boot(): Promise<void> {
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.schedule = jobs.getScheduleExecutor('@my-app/reports');

    await this.schedule.addJob({
      name: 'daily-order-summary',
      options: { cron: '0 2 * * *', tz: 'UTC' },
      payload: { branch: 'all' },
      execute: async (context) => {
        context.signal.throwIfAborted();
        await generateDailySummary(context.signal);
      },
    });
  }

  override async start(): Promise<void> {
    await this.schedule?.setup({ consume: true });
  }

  override async shutdown(): Promise<void> {
    await this.schedule?.shutdown();
  }
}
```

Chaque règle doit spécifier exactement un des deux paramètres `cron` ou `every` (en millisecondes). Voici l'ensemble des champs de `ScheduleJobOption` :

| Champ | Description |
| --- | --- |
| `cron` / `every` | Exactement un requis : une expression cron ou un intervalle en millisecondes |
| `tz` | Fuseau horaire IANA (`'UTC'` par défaut) |
| `limit` | Nombre maximal de déclenchements planifiés (les exécutions manuelles `triggerNow` ne sont pas décomptées de cette limite) |
| `startDate` / `endDate` | Fenêtre temporelle active ; `startDate` ne peut pas être combiné avec `immediately: true` ; `endDate <= Date.now()` supprime toute règle existante sans en créer de nouvelle |
| `immediately` | Indique s'il faut exécuter une fois immédiatement lors de la première création de la règle (ignoré lors de la mise à jour d'une règle existante) |

Remarque : le framework **interdit** de passer `enabled`, `retry`, `retries`, `attempts`, `timeout` ou `concurrency` sur `job` ou `job.options` et lève immédiatement une erreur si l'un de ces champs est présent (utilisez plutôt `meta.pausable`, `attempts` du backend, `AbortSignal` et `meta.overlap`).

### Étape 2 : Ajouter meta pour l'interface d'administration et la protection contre les chevauchements

Par défaut, les tâches récurrentes enregistrées sont internes (`visibility: 'internal'`) et n'apparaissent pas dans l'interface d'administration. Ajouter `meta` à `addJob(...)` et renvoyer un objet simple de synthèse depuis `execute` connecte automatiquement la tâche au [Planificateur](scheduler.md) (`@nocobase/app-plugin-scheduler`), la faisant apparaître dans **System settings › Automation › Schedules** avec l'historique d'exécution et la protection anti-chevauchement inter-instances :

```ts
import { APP_NS } from '@nocobase/i18n';

await this.schedule.addJob({
  name: 'daily-order-summary',
  options: { cron: '0 2 * * *', tz: 'UTC' },
  payload: { branch: 'all' },
  meta: {
    visibility: 'business', // 'internal' (par défaut) | 'system' | 'business'
    title: { key: 'schedules.dailySummary.title', ns: APP_NS },
    description: { key: 'schedules.dailySummary.description', ns: APP_NS },
    overlap: 'skip', // Par défaut : un bail distribué en base empêche le chevauchement ; définissez 'allow' pour des exécutions concurrentes
    pausable: true, // Autorise les administrateurs à mettre en pause / reprendre depuis l'interface (false par défaut)
    manualTrigger: true, // Autorise les administrateurs à déclencher manuellement depuis l'interface (false par défaut)
  },
  execute: async (context) => {
    context.signal.throwIfAborted();
    const count = await generateDailySummary(context.signal);
    return { summarizedOrders: count }; // Automatiquement assaini et enregistré comme synthèse d'exécution
  },
});
```

### Déclenchement manuel, inspection et suppression des règles

- **Déclencher immédiatement** : `await schedule.triggerNow('daily-order-summary', { jobId?, payload? })` met en file une exécution immédiate et renvoie un `ScheduleTriggerReceipt`. Notez qu'il s'agit d'une **mise en file asynchrone** qui n'attend pas la fin de `execute` ; abonnez-vous via `schedule.subscribe(...)` et écoutez `ScheduleEnd` pour détecter la fin (`attempts: 1` fixe ; le backend `memory` exige que l'exécuteur soit en cours de consommation ; sur Redis, un `jobId` en doublon dans la fenêtre de rétention est silencieusement dédupliqué).
- **Inspecter et supprimer les règles** : utilisez `getJob(name)`, `listJob(start, end)` et `countJob()` pour inspecter les règles enregistrées, et `removeJob(name)` pour supprimer une règle persistante (lors de l'arrêt de l'application, appelez uniquement `shutdown()` sans jamais supprimer les règles ; vous devez tout de même réenregistrer les gestionnaires au redémarrage).
- **Abonnement aux événements** : `schedule.subscribe(...)` permet d'écouter `ScheduleStart`, `ScheduleEnd`, `ScheduleError` et `ScheduleSkipped`.

## Trois règles pour écrire des tâches fiables

Pour passer du développement local à une exécution fiable en production, appliquez systématiquement ces trois règles dans vos implémentations `Job` et `ScheduleJob` :

1. **Ne passez que des données JSON simples dans les payloads** : lors de la mise en file, le framework effectue une validation stricte par copie profonde JSON sur `payload`, rejetant `undefined`, `NaN` / `Infinity`, `BigInt`, `Symbol`, les fonctions, `Date` ou instances de classes, les références circulaires, les tableaux creux et les accesseurs. Transmettez des données simples comme des identifiants de clé primaire et des horodatages en chaîne plutôt que des entités ORM ou des objets `Date`.
2. **Gardez la logique des tâches idempotente** : les réessais après échec, les reprises après arrêt et les soumissions en double peuvent exécuter votre code métier plusieurs fois. Protégez vos écritures en base avec des contraintes d'unicité ou des clés d'idempotence, et générez les fichiers en écrivant d'abord dans un fichier temporaire avant un remplacement atomique. `addJob()` ne participe pas à votre transaction métier en base de données ; si vous avez besoin d'une émission d'événement garantie sans perte après commit d'une transaction, utilisez l'Outbox transactionnelle du [Courtier de messages](message-broker.md).
3. **Réagissez à `context.signal` pour une interruption et une reprise gracieuses** : `context.attempt` suit le nombre réel d'exécutions. L'appel à `executor.shutdown()` lors de l'arrêt de l'application annule `context.signal` :
   - si la tâche détecte l'annulation et appelle `context.signal.throwIfAborted()` ou lève `JobInterruptedError` (uniquement lorsque `signal.aborted === true`), l'exécution est enregistrée comme `'interrupted'` et remise en file pour reprendre au démarrage suivant **sans consommer `attempts`** ;
   - si la tâche a déjà validé ses résultats métier, terminez normalement au lieu de lever une interruption par la suite ;
   - suivez cet ordre d'arrêt : fermez d'abord `ScheduleExecutor`, cessez d'accepter de nouvelles soumissions de tâches et fermez `JobExecutor` en dernier (`JobExecutorServiceProvider.shutdown()` agit comme filet de sécurité pour fermer tout exécuteur restant).

## Avancé : Déporter les tâches gourmandes en CPU sur des worker threads

Lorsqu'une tâche en arrière-plan comporte un calcul intensif en CPU tel que l'analyse de gros fichiers, le traitement d'images ou la compression, l'exécuter sur le thread principal bloque les requêtes HTTP. Utilisez `jobs.createWorker()` (associé à `@nocobase/jobs/worker`) pour déporter le calcul dans un Worker Thread Node.js :

```ts
// server/workers/build-report.ts (mode module)
import type { JobExecutionContext } from '@nocobase/jobs';
import { WorkerJob } from '@nocobase/jobs/worker';

export default class BuildReportWorker extends WorkerJob<{ rows: number }> {
  static readonly jobName = 'build-report';

  async execute(context: JobExecutionContext): Promise<void> {
    await context.reportProgress(50);
    // Exécuter le calcul intensif en CPU
    await context.reportProgress(100);
  }
}
```

```ts
// Créer et enregistrer la tâche worker-thread dans Provider.boot()
const jobs = this.app.container.resolve(jobExecutorServiceToken);
const executor = jobs.getJobExecutor('@my-app/reports');
const BuildReportJob = await jobs.createWorker<typeof BuildReportWorker>(
  new URL('../workers/build-report.js', import.meta.url),
  { abortTimeout: 5_000 },
);
executor.registerJob(BuildReportJob);
```

- En plus du mode module (`WorkerJob` / `WorkerScheduleJob` plus RPC bidirectionnel via `createWorkerRpc`), le mode natif est également pris en charge : `jobs.createWorker(entry, { mode: 'native', type: 'job' | 'schedule', name, ... })` (si vous utilisez `transferList`, `workerOptions` doit être une fonction renvoyant des options par exécution).
- `abortTimeout` vaut `5000` ms par défaut (`0` termine immédiatement le worker thread lors d'une annulation). Les modules worker étant rechargés dans le thread enfant, utilisez toujours `import type` lorsque vous importez des types depuis des modules hôtes afin d'éviter de déclencher des effets de bord.

## Configuration de production : ajustement et backend Redis Enterprise

La configuration par défaut fonctionne immédiatement pour le développement mono-nœud. Lorsque vous devez ajuster la concurrence et le nombre de réessais, ou préparer un déploiement multi-instances en production, configurez la section `jobs` dans `config.yml`.

### Ajuster la concurrence locale et les réessais (config.yml)

La section de configuration `jobs` applique une **validation racine stricte** : seules les clés `default` et `backends` sont autorisées à la racine. Toute ancienne clé racine (comme `jobs.memory` ou `jobs.redis`), même non sélectionnée, lève directement une erreur lors de la validation au démarrage.

Le fichier `server/config/jobs.ts` du modèle par défaut utilise `validateAppJobsConfig` pour préconfigurer le backend `memory` mono-processus (chemin de persistance par défaut `storage/jobs`, `concurrency` et `attempts` tous deux à `1` par défaut, `backends.*.connection.password` et `url` automatiquement marqués comme secrets, sans variables d'environnement `JOBS_*` intégrées). Ajustez-le selon vos besoins dans `config.yml` :

```yaml
# Exemple d'ajustement dans config.yml
jobs:
  default: memory
  backends:
    memory:
      adapter: memory
      namespace: my-app
      concurrency: 2
      attempts: 3
      persistence:
        path: storage/jobs
```

| Option | Par défaut | Description |
| --- | --- | --- |
| `adapter` | Requis | `'memory'` (intégré) ou `'redis'` (plugin Enterprise) |
| `namespace` | `appName` | Espace de noms d'isolation physique ; utilisé comme préfixe BullMQ sur Redis |
| `concurrency` | `1` | Concurrence locale au sein d'une seule instance d'exécuteur (entier positif, non un plafond global au cluster) |
| `attempts` | `1` | Nombre maximal de tentatives pour les échecs ordinaires (y compris l'exécution initiale, entier positif) |
| `persistence.path` | `storage/jobs` | Répertoire des fichiers d'état utilisé uniquement par `memory` |

**Ordre de résolution des backends et limites de `memory` mono-processus** :

1. le `name` explicite passé à `getJobExecutor(scope, name?)` (s'il diffère de `'default'` et est déclaré dans `jobs.backends`) ;
2. `jobs.default` (**lève directement une erreur** s'il pointe sur un nom absent de `jobs.backends`) ;
3. repli sur `memory` intégré (journalise un avertissement hors environnements `develop` / `development`).

Le backend `memory` mono-processus ne vide son état sur disque dans `storage/jobs/` que lors d'un arrêt gracieux. Un arrêt brutal du processus peut perdre des tâches ou en rejouer d'anciennes, et **plusieurs processus ne doivent jamais partager le même répertoire d'état**. Au sein d'un même processus, deux configurations `memory` pointant vers le même fichier d'état de tâches ponctuelles partagent un seul exécuteur et lèvent une erreur si leurs `concurrency` ou `attempts` diffèrent.

### Déploiement multi-instances : basculer vers le backend Redis Enterprise

> [!NOTE]
> Le backend d'exécution Redis est fourni par le plugin Enterprise `@nocobase/app-plugin-jobs-redis`. Les modèles Community et Professional n'incluent pas ce plugin ; le modèle Enterprise le préinstalle sans l'activer. Avant de l'utiliser, vous devez donc enregistrer explicitement `@nocobase/app-plugin-jobs-redis/server` dans `server/plugins.ts` sur chaque instance productrice et consommatrice.

Après avoir enregistré le plugin, basculez le backend par défaut sur `redis` dans `config.yml` :

```yaml
jobs:
  default: redis
  backends:
    redis:
      adapter: redis
      namespace: my-app
      concurrency: 4
      attempts: 3
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
      removeOnComplete:
        count: 1000
      removeOnFail:
        age: 604800
```

- **Aucun repli silencieux** : choisir `adapter: redis` sans avoir enregistré le plugin Redis lève `JobsBackendNotRegisteredError` et ne bascule jamais silencieusement sur `memory`.
- **Exigences d'exploitation Redis** : activez la persistance et définissez `maxmemory-policy noeviction`. La connexion à Redis Cluster est déconseillée (si nécessaire, incluez un `{hash-tag}` dans `namespace`). `removeOnComplete` vaut `{ count: 1000 }` par défaut et `removeOnFail` vaut `{ age: 604800 }` (7 jours, en secondes).

## Tests unitaires

Dans les tests unitaires, appelez l'utilitaire synchrone `createTestJobExecutorService()` exporté depuis `@nocobase/jobs/testing` pour créer un service de test adossé à un répertoire temporaire isolé sans démarrer toute l'application. Pour tester des tâches récurrentes, appelez `schedule.triggerNow()` et attendez l'événement `ScheduleEnd` via `schedule.subscribe(...)` avant de réaliser vos assertions :

```ts
import { createTestJobExecutorService } from '@nocobase/jobs/testing';
import { afterEach, expect, it } from 'vitest';

let cleanup: (() => Promise<void>) | undefined;

afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

it('exécute une tâche planifiée via triggerNow', async () => {
  const harness = createTestJobExecutorService({ attempts: 2 });
  cleanup = harness.cleanup;

  const schedule = harness.service.getScheduleExecutor('@my-app/reports');
  let runs = 0;

  let resolveDone!: () => void;
  const done = new Promise<void>((resolve) => {
    resolveDone = resolve;
  });

  schedule.subscribe(async (event) => {
    if (event.name === 'ScheduleEnd' && event.jobName === 'ping') {
      resolveDone();
    }
  });

  await schedule.addJob({
    name: 'ping',
    options: { cron: '0 0 1 1 *', tz: 'UTC' },
    payload: {},
    execute: async () => {
      runs += 1;
    },
  });
  await schedule.setup({ consume: true });
  await schedule.triggerNow('ping');
  await done;

  expect(runs).toBe(1);
});
```

La consommation concurrente multi-instances et la reprise après basculement doivent être vérifiées sur un véritable environnement Redis avec `@nocobase/app-plugin-jobs-redis` (voir [Tests](../testing.md)).

## Documentation associée

- [Planificateur](scheduler.md) : interface d'administration des tâches planifiées, baux distribués anti-chevauchement, historique d'exécution et configuration en ligne
- [Files d'attente](queues.md) : files de tâches prenant en charge les délais, priorités, déduplication et limitation de débit globale
- [Courtier de messages](message-broker.md) : événements asynchrones inter-modules adossés à une Outbox transactionnelle et une Inbox idempotente
- [Tokens de services](../../reference/service-tokens.md) : référence rapide des chemins d'import des tokens de services principaux et de plugins
- [Tests](../testing.md) : environnements de test isolés et organisation des tests d'intégration
