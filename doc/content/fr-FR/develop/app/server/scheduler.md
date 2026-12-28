---
title: Planificateur
metaDescription: "Reliez les tâches planifiées récurrentes de @nocobase/jobs à l'interface d'administration dans NocoBase 3 avec @nocobase/app-plugin-scheduler : découverte automatique via meta, délégation des traitements lourds à JobExecutor, paramètres de rétention en ligne, baux distribués anti-chevauchement, masquage des synthèses, API HTTP de gestion et sondes de disponibilité en cluster."
---

`ScheduleExecutor` dans [Tâches en arrière-plan](jobs.md) exécute à heure fixe les tâches récurrentes définies dans le code, tandis que `@nocobase/app-plugin-scheduler` (préinstallé et activé par défaut) place sous gouvernance les tâches planifiées sélectionnées : il les synchronise automatiquement vers l'interface d'administration, consigne chaque exécution dans l'historique, empêche tout chevauchement multi-instances grâce à des baux distribués et fournit des contrôles d'activation/désactivation ainsi que de déclenchement manuel, plutôt que d'agir comme un moteur de planification distinct.

> [!TIP]
> Pour les instructions administrateur permettant de consulter, activer/désactiver ou lancer manuellement des tâches dans l'interface, consultez [Tâches planifiées](../../../manual/foundation/schedules.md). Pour les options de base des règles de planification (`cron`, `every`, `tz`, `triggerNow`) et l'écriture de tâches ponctuelles en arrière-plan, consultez [Tâches en arrière-plan](jobs.md).

## Connecter des tâches récurrentes à l'interface d'administration

### Découverte automatique des tâches visibles via meta

Une application ou tout plugin enregistre simplement sa tâche récurrente comme d'habitude via `jobExecutorServiceToken` issu de `@nocobase/app-server/jobs` et définit `meta.visibility` à `'business'` ou `'system'`. `@nocobase/app-plugin-scheduler` la synchronise alors automatiquement dans **System settings › Automation › Schedules** (`/settings/automation/schedules`) et enregistre son historique d'exécution :

```ts
// server/providers/daily-summary.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { APP_NS } from '@nocobase/i18n';
import type { ScheduleExecutor } from '@nocobase/jobs';
import { ServiceProvider } from '@nocobase/service-provider';

export default class DailySummaryProvider extends ServiceProvider<Application> {
  readonly name = 'app/daily-summary';
  private schedule?: ScheduleExecutor;

  override async boot(): Promise<void> {
    if (!this.app.container.has(jobExecutorServiceToken)) return;
    const jobs = this.app.container.resolve(jobExecutorServiceToken);
    this.schedule = jobs.getScheduleExecutor('@my-app/reports');

    await this.schedule.addJob({
      name: 'generate-summary',
      options: { cron: '0 2 * * *', tz: 'UTC' },
      payload: {},
      meta: {
        visibility: 'business',
        title: { key: 'schedules.dailySummary.title', ns: APP_NS },
        description: { key: 'schedules.dailySummary.description', ns: APP_NS },
        overlap: 'skip',
        pausable: true,
        manualTrigger: true,
      },
      execute: async (context) => {
        context.signal.throwIfAborted();
        const processed = await runDailySummary(context.signal);
        return { processedOrders: processed };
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

Gardez trois comportements par défaut à l'esprit lorsque vous déclarez `meta` :

- **Visibilité et limite de fréquence** : `meta.visibility` vaut `'internal'` par défaut (exclu de la page d'administration et de l'historique d'exécution) ; définissez `'business'` ou `'system'` pour placer la tâche sous gestion. Les tâches de polling à haute fréquence dont l'intervalle est inférieur à 60 secondes ne doivent pas être exposées comme tâches visibles, afin de ne pas gonfler la table d'historique (un avertissement est journalisé à l'enregistrement).
- **Contrôles d'exploitation désactivés par défaut** : `meta.pausable` et `meta.manualTrigger` valent tous deux `false` par défaut. Sauf activation explicite, les endpoints d'activation/désactivation et d'exécution manuelle renvoient `403 SCHEDULE_OPERATION_DISABLED`. Si le code repasse ultérieurement `pausable` de `true` à `false`, la synchronisation au démarrage suivant réactive automatiquement la tâche planifiée.
- **Valeur de retour de synthèse d'exécution** : `execute` peut renvoyer de manière optionnelle un objet simple (tel que `{ processedOrders: processed }`), que le plugin assainit automatiquement, enregistre dans le journal des occurrences et affiche dans l'interface.

### Modèle recommandé : déléguer les traitements lourds à JobExecutor

Les gestionnaires de tâches planifiées s'exécutent dans une fenêtre de battement de cœur (heartbeat) d'un bail en base de données et ne sont pas conçus pour de longues exécutions exclusives ni pour des calculs lourds partitionnés. Le modèle recommandé consiste à laisser la tâche planifiée vérifier les préconditions, mettre en file une tâche ponctuelle en arrière-plan et renvoyer le reçu en synthèse, en déléguant le traitement long aux [Tâches ponctuelles en arrière-plan](jobs.md#tâches-ponctuelles-en-arrière-plan) :

```ts
// Résoudre l'exécuteur de tâches métier dans le boot() du même Provider
const reportJobs = jobs.getJobExecutor('@my-app/reports');

await this.schedule.addJob({
  name: 'dispatch-daily-export',
  options: { cron: '0 3 * * *', tz: 'UTC' },
  payload: {},
  meta: {
    visibility: 'business',
    title: { key: 'schedules.dailyExport.title', ns: APP_NS },
    overlap: 'skip',
    pausable: true,
    manualTrigger: true,
  },
  execute: async (context) => {
    const receipt = await reportJobs.addJob(
      new ExportOrdersJob({ reportId: `daily-${context.jobId}`, branch: 'all' }),
    );
    return { queuedJobId: receipt.jobId };
  },
});
```

## Configuration, permissions de page et personnalisation

### server/config/scheduler.ts et variables d'environnement

Le modèle par défaut appelle déjà `defineSchedulerConfig()` (issu de `@nocobase/app-plugin-scheduler/server`) dans `server/config/scheduler.ts`. Deux paramètres de rétention prennent effet à chaud sans redémarrage, tandis que les deux autres paramètres de déploiement nécessitent un redémarrage :

| Clé de configuration | Variable d'environnement | Valeur par défaut et plage | Mode d'application et remarques |
| --- | --- | --- | --- |
| `scheduler.retentionDays` | `SCHEDULER_RETENTION_DAYS` | `90` (entier `1..3650`) | À chaud (`read-on-use`), appliqué au prochain nettoyage |
| `scheduler.maxOccurrencesPerSchedule` | `SCHEDULER_MAX_OCCURRENCES_PER_SCHEDULE` | `1000` (entier `100..50000`) | À chaud (`read-on-use`), appliqué au prochain nettoyage |
| `scheduler.jobs` | `SCHEDULER_JOBS` | Non défini (suit `jobs.default`) | Redémarrage requis, lecture seule dans l'interface ; contrôle uniquement le backend utilisé par la tâche de maintenance propre au plugin (`prune-occurrences`), et indiquer un nom absent de `jobs.backends` bloque le démarrage |
| `scheduler.autoPrune` | `SCHEDULER_AUTO_PRUNE` | `true` | Redémarrage requis, lecture seule dans l'interface ; détermine si les anciennes tâches issues de scopes non enregistrés sont archivées au démarrage |

Lorsque vous modifiez `retentionDays` ou `maxOccurrencesPerSchedule` (ou passez `restore: true` pour restaurer les valeurs par défaut) via l'onglet **Configuration** ou `PATCH /api/scheduler/config`, vous devez inclure le numéro de révision lu depuis `settings.revision` dans `GET /api/scheduler/schedules`. Les conflits de concurrence renvoient `409 CONFIG_REVISION_CONFLICT`.

### Page d'administration, frontières de permissions et personnalisation du code source

Le plugin client enregistre automatiquement **System settings › Automation › Schedules** (`/settings/automation/schedules`, identifiant de route `@nocobase/app-plugin-scheduler:schedules`) avec trois onglets : **Tasks**, **Runs** et **Configuration** :

- **Permission de page** : `page:settings.schedules/access` (`pageAccess('settings.schedules')`).
- **Permissions d'action API (indépendantes les unes des autres, appliquées avant la validation des paramètres)** :
  - `scheduler.schedules/read` : consulter les listes de tâches planifiées et l'historique d'exécution (renvoie `403 SCHEDULE_ACCESS_REQUIRED` si manquante) ;
  - `scheduler.schedules/manage` (`risk: 'high'`) : activer/désactiver, déclencher manuellement, relancer des exécutions et mettre à jour les paramètres de rétention (renvoie `403 SCHEDULE_MANAGE_REQUIRED` si manquante).
- **Personnaliser les pages et routes** : remplacez `@nocobase/app-plugin-scheduler:schedules` via `routeComponentOverrides`, ou exécutez `pnpm nocobase plugin eject scheduler --list` pour éjecter la page client `schedules` et l'ensemble des 9 unités de routes serveur (voir [Personnalisation du code source](../../plugins/delivery/source-customization.md)).

## Avancé : Gouvernance distribuée et garde-fous d'exploitation

### Baux anti-chevauchement inter-instances et limites d'exécution

- **Bail de 60 secondes + battement de cœur de 20 secondes** : pour les tâches planifiées en `overlap: 'skip'` (par défaut), chaque déclenchement réclame d'abord atomiquement `schedule_definitions.activeLeaseToken` via une mise à jour conditionnelle (tout en vérifiant `enabled = true`) et renouvelle le bail toutes les 20 secondes pendant l'exécution. Si une autre instance exécute déjà la tâche ou si la tâche est en pause, le déclenchement est proprement ignoré et émet `ScheduleSkipped`. Si le détenteur du bail plante et manque les renouvellements au-delà de 60 secondes, l'instance suivante prend le relais et marque l'exécution précédente comme `interrupted` (`reason: 'lease-expired'`) ; toute écriture tardive de statut provenant de l'instance expirée est bloquée par la vérification conditionnelle du jeton de bail.
- **Sémantique de concurrence et de réessai** : `overlap: 'allow'` utilise des baux par occurrence pour autoriser des exécutions concurrentes. Lorsque le backend réessaie (`attempts > 1`), il réutilise le même `jobId` et met à jour l'enregistrement d'occurrence en incrémentant `attempt`. Les baux distribués ne remplacent pas l'idempotence métier ; continuez de protéger vos écritures à l'aide de `context.jobId`.
- **Comptabilisation de `limit`** : seuls les déclenchements planifiés (`trigger: 'scheduled'`) consomment `options.limit` ; les déclenchements manuels par les administrateurs ne sont pas décomptés de la limite restante.

### Synchronisation automatique, archivage et précautions lors des mises à niveau progressives

Au démarrage, `SchedulerProvider` attache le gouverneur au service interne de planification du framework et maintient automatiquement les tables `schedule_definitions` et `schedule_occurrences` :

- **Sûreté fail-closed** : avant de lire ou d'écrire dans `schedule_definitions`, le gouverneur effectue jusqu'à 3 tentatives. Si la base de données est injoignable, il lève `SchedulerUnavailableError`, n'écrit ni n'exécute aucune tâche visible, afin que des tâches mises en pause par les administrateurs ne soient jamais réactivées par erreur.
- **États d'archivage automatique** : si `meta.visibility` est retiré du code pour une tâche auparavant visible dans un `scope`, celle-ci est archivée en `definition_hidden` (tandis que la règle sous-jacente continue de s'exécuter). Si la tâche est totalement supprimée du code, elle est archivée en `definition_removed` et sa règle persistante côté backend est supprimée automatiquement.
- **Désactivez `autoPrune` pendant les mises à niveau progressives** : `scheduler.autoPrune` vaut `true` par défaut. Une fois le démarrage prêt, il archive les scopes laissés par des plugins déchargés (`plugin_removed`) et ouvre un exécuteur `{ consume: false }` pour nettoyer les règles orphelines. **Lors de déploiements canaris multi-versions ou de nœuds hétérogènes, définissez toujours `SCHEDULER_AUTO_PRUNE=false`** afin que les anciens nœuds ou des sous-ensembles de nœuds n'archivent pas par erreur des tâches appartenant à d'autres nœuds ; réactivez-le une fois tout le cluster aligné.

### Masquage des synthèses et nettoyage automatique quotidien

- **Masquage automatique et troncature de taille** : les valeurs `reason` en cas d'échec sont ramenées sur une seule ligne, purgées des mentions `Bearer` / `Basic` / `password=` / `token:` et des identifiants d'URL, puis tronquées à **255 caractères**. Le `resultSummary` renvoyé par `execute` masque récursivement en `'[redacted]'` les champs dont le nom contient des termes sémantiques tels que `password`, `passwd`, `secret`, `token`, `key`, `authorization` ou `cookie` (profondeur maximale 8, maximum 100 éléments de tableau, maximum **16 384 octets UTF-8** de JSON, remplacé par `{ truncated: true, bytes, limit }` en cas de dépassement).
- **Nettoyage automatique quotidien** : la tâche système intégrée `prune-occurrences` (exécutée chaque jour à `04:00` UTC) clôture les occurrences `running` obsolètes dont le bail a expiré ainsi que les déclenchements manuels `pending` qui n'ont pas démarré depuis plus de 24 heures (`never-started`), supprime les enregistrements terminés plus anciens que `retentionDays` et élague l'historique excédentaire par tâche au-delà de `maxOccurrencesPerSchedule` (les enregistrements `failed` et `interrupted` dans la fenêtre de rétention sont conservés en priorité).

## Référence : API HTTP de gestion et sonde de disponibilité en cluster

Tous les endpoints de gestion renvoient `Cache-Control: private, no-store`, et tous les endpoints d'écriture consignent des journaux d'audit :

| Action | Endpoint (`operationId`) | Permission requise |
| --- | --- | --- |
| Lister les tâches planifiées et la vue d'ensemble | `GET /api/scheduler/schedules` (`schedulerListSchedules`) | `read` |
| Détails d'une tâche planifiée et 3 prochaines exécutions | `GET /api/scheduler/schedules/:scheduleId` (`schedulerGetSchedule`) | `read` |
| Historique d'exécution par tâche (pagination par curseur) | `GET /api/scheduler/schedules/:scheduleId/occurrences` (`schedulerListOccurrences`) | `read` |
| Historique d'exécution de toute l'application | `GET /api/scheduler/occurrences` (`schedulerListAllOccurrences`) | `read` |
| Activer / désactiver une tâche planifiée | `POST /api/scheduler/schedules/:scheduleId/enable`, `.../disable` (`schedulerEnableSchedule` / `schedulerDisableSchedule`) | `manage` |
| Déclencher immédiatement | `POST /api/scheduler/schedules/:scheduleId/run` (`schedulerRunSchedule`) | `manage` |
| Relancer une occurrence échouée ou interrompue | `POST /api/scheduler/occurrences/:occurrenceId/retry` (`schedulerRetryOccurrence`) | `manage` |
| Mettre à jour la configuration de rétention | `PATCH /api/scheduler/config` (`schedulerUpdateConfig`) | `manage` |

- **Codes d'erreur métier courants** : `400 SCHEDULE_INACTIVE` / `INVALID_SETTINGS`, `403 SCHEDULE_OPERATION_DISABLED`, `404 SCHEDULE_NOT_FOUND` / `OCCURRENCE_NOT_FOUND`, `409 SCHEDULE_ALREADY_RUNNING` / `OCCURRENCE_NOT_RETRYABLE` / `CONFIG_REVISION_CONFLICT`, `503 SCHEDULER_UNAVAILABLE`.
- **Sonde de disponibilité en cluster** : pour vérifier la connectivité au backend de planification, résolvez `schedulerReadinessToken` depuis `@nocobase/app-plugin-scheduler/server` et appelez `await readiness.probe()` (délai d'expiration de 3 secondes), qui renvoie `{ status: 'reachable' | 'unreachable' | 'unverified', evidence, configuration, adapter, multiInstance, checkedAt }`.

> [!NOTE]
> **Note de migration des anciennes API** : `schedulerServiceToken`, `registerTarget()` et `defineSchedule()` issus de `@nocobase/app-plugin-scheduler/server/tokens`, ainsi que `pnpm nocobase scheduler sync`, sont obsolètes. Enregistrez toutes vos nouvelles tâches récurrentes via `jobExecutorServiceToken.getScheduleExecutor(scope).addJob({ ..., meta })`.

## Documentation associée

- [Tâches en arrière-plan](jobs.md) : tâches ponctuelles (`JobExecutor`), options des règles `ScheduleExecutor`, worker threads, backend Redis et tests unitaires
- [Tâches planifiées](../../../manual/foundation/schedules.md) : guide administrateur pour consulter, activer/désactiver et exécuter manuellement des tâches planifiées dans l'interface
- [Personnalisation du code source](../../plugins/delivery/source-customization.md) : éjection de la page d'administration et des routes serveur du planificateur pour personnalisation du code source
- [Tokens de services](../../reference/service-tokens.md) : référence rapide des chemins d'import des tokens de services principaux et de plugins
- [Tests](../testing.md) : environnements de test isolés et organisation des tests d'intégration applicatifs
