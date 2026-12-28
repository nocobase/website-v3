---
title: Machines à états
metaDescription: "Construisez étape par étape des machines à états serveur code-first dans NocoBase 3 avec @nocobase/lifecycle et la coordination multi-workflows Pro : lancez une machine à états minimale en trois étapes, ajoutez des effets asynchrones et des déclencheurs temporisés, gérez le versionnement et les instantanés de paramètres, prenez en charge les interventions administrateur et exécutez des tests unitaires à horloge virtuelle."
---

Lorsqu'un enregistrement métier s'étend sur plusieurs requêtes et progresse au fil d'actions humaines, de rappels externes et de délais d'expiration (comme le paiement et l'expédition d'une commande, une note de frais ou un ticket de support), utilisez le moteur de machines à états code-first de NocoBase 3, `@nocobase/lifecycle`. Pendant les phases d'attente, seule la colonne d'état de la table métier doit être persistée : aucune tâche résidente en arrière-plan n'est nécessaire.

> [!TIP]
> Pour des validations visuelles basées sur des formulaires, avec cosignature et ajout de valideurs conçus pour les administrateurs métier, utilisez le plugin de validations (`@nocobase/app-plugin-approvals`, consultez [Présentation](../../../manual/foundation/approvals/overview.md)). Pour consulter les diagrammes de workflow et les enregistrements en cours dans l'interface d'administration, consultez [Cycles de vie des enregistrements](../../../manual/foundation/lifecycles.md).

`@nocobase/lifecycle` ne fournit aucun `ServiceToken` cœur intégré ; les applications et plugins l'assemblent à la demande à partir de quatre points d'entrée :

- `@nocobase/lifecycle` : définitions de machines à états, runtime, adaptateur de stockage `@nocobase/db`, correspondance des erreurs standard et magasin de paramètres ;
- `@nocobase/lifecycle/jobs` : `createLifecycleJobs`, pour intégrer les effets asynchrones et les balayages périodiques avec [Tâches en arrière-plan](jobs.md) ;
- `@nocobase/lifecycle/react` : `createLifecycleClient`, `useLifecycle` et `createLifecycleHook` ;
- `@nocobase/lifecycle/testing` : `createLifecycleTestKit`, `MemoryLifecycleStore` et `InProcessDispatcher`.

Lorsque vous créez un plugin, déclarez toujours `@nocobase/lifecycle` dans `peerDependencies` afin d'éviter le chargement de plusieurs copies de ses classes entre packages, ce qui casserait les vérifications `instanceof LifecycleError` ou `instanceof EffectFailure`.

## Démarrage rapide : construire votre première machine à états en trois étapes

Commencez par un flux de commande synchrone minimal pour boucler le cycle complet : **déclarer la machine à états → relier la base de données et le runtime → créer des enregistrements et faire avancer l'état dans un endpoint**.

### Étape 1 : déclarer une machine à états minimale (`defineLifecycle`)

Utilisez `defineLifecycle()` pour déclarer la collection métier, le tableau des états et les règles de transition. Le framework exécute immédiatement une validation statique du graphe au chargement de la définition (chaque état doit être atteignable depuis `initial`, les états `final: true` ne peuvent pas avoir de transition sortante, les états non finaux doivent avoir au moins une transition sortante, et les identifiants doivent correspondre à `/^[A-Za-z][A-Za-z0-9_.:-]*$/`) :

```ts
// server/lifecycles/order.ts
import {
  defineLifecycle,
  type LifecycleRecord,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderRecord extends LifecycleRecord {
  id: string;
  status: 'pending' | 'paid' | 'shipped' | 'cancelled';
  statusChangedAt: string;
  lifecycleVersion: number;
  amountCents: number;
  cancelReason?: string;
  cancelledBy?: string;
}

export interface OrderLifecycleTypes extends LifecycleTypes {
  state: OrderRecord['status'];
  record: OrderRecord;
}

export const orderLifecycleV1 = defineLifecycle<OrderLifecycleTypes>({
  name: 'order_v1',
  key: 'order',
  version: 1,
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  states: [
    { name: 'pending', title: 'En attente de paiement' },
    { name: 'paid', title: 'Payée' },
    { name: 'shipped', title: 'Expédiée', final: true },
    { name: 'cancelled', title: 'Annulée', final: true },
  ],
  transitions: {
    pay: {
      from: 'pending',
      to: 'paid',
      guard: ({ record }) =>
        record.amountCents > 0
          ? true
          : {
              code: 'ZERO_AMOUNT',
              message: 'Le montant de la commande doit être supérieur à 0',
              kind: 'precondition',
            },
    },
    ship: { from: 'paid', to: 'shipped' },
    cancel: {
      from: ['pending', 'paid'],
      to: 'cancelled',
      accept: ['cancelReason'], // Noms de champs autorisés à être copiés directement depuis input vers l'enregistrement
      validate: (input) =>
        typeof input.cancelReason === 'string' && input.cancelReason.length > 200
          ? [{ field: 'cancelReason', message: 'Le motif d’annulation ne peut pas dépasser 200 caractères' }]
          : null,
      set: ({ actor }) => ({ cancelledBy: actor.id }), // Champs dérivés côté serveur écrits de manière atomique
    },
  },
});
```

- **Rôles de `accept`, `validate` et `set`** : `accept` liste uniquement les noms de champs autorisés à être copiés directement depuis `input` ; la validation des entrées appartient à `validate(input)` ; les champs calculés côté serveur appartiennent à `set()` (si un nom de champ figure dans les deux, `set` l'emporte sur `accept`). Aucun de ces trois mécanismes — pas plus que les valeurs initiales passées à `create` — ne peut modifier les champs gérés par le cycle de vie (`stateField`, `changedAtField`, `versionField`, `definitionField`, `dueAtField`, etc.).
- Pour exporter un diagramme de workflow, appelez `toMermaid(describeLifecycle(orderLifecycleV1))`.

### Étape 2 : connecter la base de données et enregistrer le runtime

`@nocobase/lifecycle` ne livre pas de fichiers de migration de base de données. Votre application doit ajouter `stateField`, `changedAtField` et `versionField` (ainsi que `definitionField` et `dueAtField` selon les besoins) à la table métier dans ses migrations, et créer les tables de support :

- Deux tables principales exportées dans `LIFECYCLE_COLLECTIONS` : `lifecycleTransitions` (historique des transitions) et `lifecycleEffectRuns` (exécutions des effets asynchrones) ;
- Lorsque vous utilisez `runtime.create(..., { requestId })` pour la création idempotente, créez également `lifecycleCreationRequests` (personnalisable via `new LifecycleRuntime({ creationRequestsCollection })`).

Assemblez `LifecycleRuntime` dans un `ServiceProvider` et enregistrez-le dans le conteneur :

```ts
// server/providers/order-lifecycle.ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
} from '@nocobase/lifecycle';
import { ServiceProvider, createServiceToken } from '@nocobase/service-provider';
import { orderLifecycleV1 } from '../lifecycles/order.js';

export const orderLifecycleRuntimeToken = createServiceToken<LifecycleRuntime>(
  'app/order-lifecycle-runtime',
);

export default class OrderLifecycleProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-lifecycle';

  override boot(): void {
    const database = this.app.container.resolve(databaseManagerToken);
    const store = createRepositoryLifecycleStore(database);
    const runtime = new LifecycleRuntime({ store });

    runtime.register(orderLifecycleV1);
    this.app.container.instance(orderLifecycleRuntimeToken, runtime);
  }
}
```

- **Point de vigilance sur les interblocages SQLite** : si vos gardes ou hooks transactionnels interrogent la base de données via `services`, passez toujours une fonction fabrique `services: (txHandle) => ({ ... })` lors de l'enregistrement afin que les requêtes réutilisent la connexion transactionnelle active. Réentrer par la connexion `database` externe à l'intérieur d'une transaction SQLite provoque un interblocage (deadlock).

### Étape 3 : créer des enregistrements et déclencher des transitions dans les endpoints

Appelez `runtime.create()` et `runtime.fire()` dans vos routes ou services métier, et associez-les à `lifecycleErrorFields(error)` pour convertir les rejets métier en réponses `ApiError` standard (consultez [Routes](routes.md)) :

```ts
import { ApiError } from '@nocobase/app-server/router';
import {
  LifecycleError,
  lifecycleErrorFields,
  type LifecycleRuntime,
} from '@nocobase/lifecycle';

export async function createAndPayOrder(
  runtime: LifecycleRuntime,
  userId: string,
  createKey: string,
  payKey: string,
) {
  try {
    // 1. Crée l'enregistrement dans l'état initial (passez requestId pour une création idempotente)
    const { record } = await runtime.create(
      'order_v1',
      { amountCents: 19_900 },
      { actor: { id: userId }, requestId: createKey },
    );

    // 2. Déclenche la transition (manual: true rejette les transitions système marquées manual: false)
    const moved = await runtime.fire('order_v1', record.id, 'pay', {
      actor: { id: userId },
      manual: true,
      requestId: payKey,
    });
    return moved.record;
  } catch (error) {
    if (error instanceof LifecycleError) {
      // Les bogues serveur (définition invalide, écriture set interdite, etc.) retournent undefined ; relancez pour obtenir 500
      const fields = lifecycleErrorFields(error);
      if (fields) {
        throw new ApiError({ ...fields, domain: 'orders' });
      }
    }
    throw error;
  }
}
```

- **Correspondance des codes d'erreur** : `GUARD_REJECTED` correspond à `PERMISSION_DENIED` (`403`) par défaut ; lorsque chaque blocage porte `kind: 'precondition'`, il correspond à `FAILED_PRECONDITION` (`400`).
- **Règles d'idempotence pour `requestId`** : les valeurs ne doivent pas commencer par `'$'` (réservé aux clés de version internes). Rejouer un même `requestId` avec une charge utile différente lève `REQUEST_REUSED` (`400`) dans `create()` / `fire()`, et `CONFLICT` (`409`) dans `management.manage()`.

## Ajouter les capacités avancées à la demande

### Branchement multi-cibles, gardes transversaux et hooks transactionnels

- **Branchement multi-cibles et transitions système** : lorsque `to` est un tableau d'états cibles (comme `to: ['paid', 'cancelled']`), fournissez `route({ record, input })` pour choisir dynamiquement la destination. Les transitions pilotées exclusivement par du code serveur ou des rappels d'effets peuvent déclarer `manual: false` afin de bloquer les déclenchements manuels directs. D'autres plugins peuvent ajouter des gardes transversaux à l'exécution via `runtime.addGuard(lifecycle, transitions, guard)`.
- **Ordre d'exécution des hooks transactionnels** : utilisez des hooks d'état ou de transition lorsque vous devez écrire dans des tables associées au sein de la même transaction (toute exception levée dans un hook annule la transition ; n'effectuez jamais de requêtes réseau externes dans les hooks transactionnels) :
  1. `onLeaveState` (d'abord le hook propre à l'état, puis le hook au niveau du cycle de vie) ;
  2. `onEnterState` (d'abord le hook propre à l'état, puis le hook au niveau du cycle de vie ; peut enregistrer `afterEntry()`) ;
  3. `onTransition` (hook de la transition courante) ;
  4. Persistance des enregistrements d'exécution des effets asynchrones déclarés dans `onEnter` de l'état cible ;
  5. Exécution des callbacks `afterEntry()` enregistrés à l'étape 2.

### Effets asynchrones, déclencheurs temporisés et planification en arrière-plan

Pour les passerelles de paiement externes ou les e-mails, déclarez des effets asynchrones avec `defineEffect()` et associez-les via `onEnter` au niveau racine (ou `effects` au niveau d'une transition) dans `defineLifecycle`. Déclarez l'avancement automatique après délai d'expiration via la **table d'objets** racine `triggers` :

```ts
// server/lifecycles/order-payment.ts
import {
  EffectFailure,
  defineEffect,
  defineLifecycle,
  type LifecycleRecord,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderPaymentRecord extends LifecycleRecord {
  id: string;
  status: 'pending' | 'paying' | 'paid' | 'shipped' | 'cancelled';
  statusChangedAt: string;
  lifecycleVersion: number;
  amountCents: number;
  paidAmountCents?: number;
}

export interface OrderPaymentTypes extends LifecycleTypes {
  state: OrderPaymentRecord['status'];
  record: OrderPaymentRecord;
  services: {
    paymentGateway: {
      createCharge(orderId: string, amountCents: number): Promise<{ chargeId: string }>;
    };
  };
  parameters: { paymentTimeoutMinutes: number };
}

export const createPaymentCharge = defineEffect<OrderPaymentTypes>({
  name: 'createPaymentCharge',
  timeoutMs: 30_000, // Délai maximal par tentative ; le bail de concurrence leaseMs se configure dans LifecycleRuntimeOptions (5 minutes par défaut)
  retry: { attempts: 3, backoffMs: 2_000, factor: 2 },
  onSuccess: 'confirmPayment',
  onFailure: 'cancel',
  async run({ record, services }) {
    if (record.amountCents > 50_000_000) {
      // EffectFailure vaut retry: false par défaut, ce qui stoppe immédiatement les tentatives et bascule sur onFailure
      throw new EffectFailure('AMOUNT_LIMIT_EXCEEDED', 'Dépasse la limite de paiement unitaire');
    }
    const charge = await services.paymentGateway.createCharge(
      record.id,
      record.amountCents,
    );
    return { paidAmountCents: record.amountCents, chargeId: charge.chargeId };
  },
});

export const orderPaymentV1 = defineLifecycle<OrderPaymentTypes>({
  name: 'order_payment_v1',
  key: 'order_payment',
  version: 1,
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  parameters: { paymentTimeoutMinutes: 30 },
  states: [
    { name: 'pending', title: 'En attente de paiement' },
    { name: 'paying', title: 'Paiement en cours' },
    { name: 'paid', title: 'Payée' },
    { name: 'shipped', title: 'Expédiée', final: true },
    { name: 'cancelled', title: 'Annulée', final: true },
  ],
  onEnter: {
    paying: [createPaymentCharge],
  },
  transitions: {
    startPayment: { from: 'pending', to: 'paying' },
    confirmPayment: {
      from: 'paying',
      to: ['paid', 'cancelled'],
      manual: false,
      route: ({ record, input }) =>
        Number(input.paidAmountCents) >= record.amountCents ? 'paid' : 'cancelled',
      set: ({ input }) => ({ paidAmountCents: Number(input.paidAmountCents) }),
    },
    ship: { from: 'paid', to: 'shipped' },
    cancel: { from: ['pending', 'paying'], to: 'cancelled' },
  },
  triggers: {
    expireUnpaidOrder: {
      when: 'pending',
      after: (parameters) => parameters.paymentTimeoutMinutes * 60_000,
      transition: 'cancel',
    },
  },
});
```

Reliez la distribution des effets asynchrones et les balayages périodiques toutes les 60 secondes (récupération des baux `reclaim` → déclencheurs temporisés `runTriggers` → nettoyage `onSweep`) à [Tâches en arrière-plan](jobs.md) à l'aide de `createLifecycleJobs` depuis `@nocobase/lifecycle/jobs` dans un `ServiceProvider` :

```ts
// server/providers/order-payment-lifecycle.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { databaseManagerToken } from '@nocobase/db';
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
} from '@nocobase/lifecycle';
import {
  createLifecycleJobs,
  type LifecycleJobs,
} from '@nocobase/lifecycle/jobs';
import { ServiceProvider } from '@nocobase/service-provider';
import { orderPaymentV1 } from '../lifecycles/order-payment.js';

export default class OrderPaymentLifecycleProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-payment-lifecycle';
  private runtime?: LifecycleRuntime;
  private lifecycleJobs?: LifecycleJobs;

  override boot(): void {
    const database = this.app.container.resolve(databaseManagerToken);
    const jobsService = this.app.container.resolve(jobExecutorServiceToken);
    const store = createRepositoryLifecycleStore(database);

    this.lifecycleJobs = createLifecycleJobs({
      jobs: jobsService.getJobExecutor('@my-app/orders-lifecycle'),
      schedule: jobsService.getScheduleExecutor('@my-app/orders-lifecycle'),
      jobName: 'orders/lifecycle-effect',
      sweepEveryMs: 60_000,
      onSweep: async () => {
        const cutoff = new Date(Date.now() - 30 * 86_400_000);
        await this.runtime?.prune({ olderThan: cutoff });
      },
    });

    this.runtime = new LifecycleRuntime({
      store,
      dispatcher: this.lifecycleJobs,
    });
    this.runtime.register(orderPaymentV1, {
      services: (txHandle) => ({
        paymentGateway: createPaymentGateway(txHandle),
      }),
    });
  }

  override async start(): Promise<void> {
    if (this.runtime && this.lifecycleJobs) {
      await this.lifecycleJobs.start(this.runtime);
    }
  }

  override async shutdown(): Promise<void> {
    await this.lifecycleJobs?.shutdown();
  }
}
```

- **`Error` classique vs `EffectFailure`** : les exceptions classiques sont relancées avec temporisation exponentielle selon `retry` ; `EffectFailure` vaut `retry: false` par défaut, interrompant immédiatement les tentatives pour déclencher `onFailure` (passez explicitement `{ retry: true }` lorsque des nouvelles tentatives sont souhaitées).
- **Compensation des continuations en attente** : si le déclenchement de `onSuccess` ou `onFailure` à l'issue d'un effet échoue pour cause de contention de verrou, le moteur persiste une continuation en attente et la relance automatiquement avec temporisation (jusqu'à 10 tentatives par défaut ; au-delà de cette limite, les opérateurs peuvent encore reprendre manuellement via `runtime.continueRun()`). `runtime.prune()` ne purge par défaut que les exécutions `succeeded` et `cancelled`, et ne supprime jamais les enregistrements portant une continuation en attente.

## Avancé : versionnement, gestion en cours d'exécution et coordination multi-workflows

### Définitions multi-versions et instantanés de paramètres

Lorsque les règles subissent un changement incompatible, ne modifiez jamais la définition existante en place. Ajoutez une nouvelle définition partageant le même `key` avec une `version` incrémentée (par exemple `order_payment_v2`), sur la même table métier et le même `definitionField`. Les nouveaux enregistrements s'attachent à la dernière version tandis que les enregistrements déjà en cours poursuivent jusqu'à leur terme sous leur version d'origine.

Lorsque les opérateurs doivent ajuster des paramètres dynamiquement **sans affecter les enregistrements déjà en cours**, déclarez `parameterConfiguration` sur la définition (si des `triggers` sont aussi présents, **`dueAtField` doit obligatoirement être déclaré**, sinon le chargement lève `INVALID_DEFINITION`, et le balayage s'appuie sur l'index `(stateField, dueAtField)` ; sans `parameterConfiguration`, `runTriggers()` lit uniquement les paramètres synchrones et calcule les échéances depuis `changedAtField`). Après avoir créé les 6 tables de paramètres issues de `LIFECYCLE_PARAMETER_COLLECTIONS` dans vos migrations, enregistrez la définition avec `StoredLifecycleParameters` :

```ts
import { StoredLifecycleParameters } from '@nocobase/lifecycle';

const paramStore = new StoredLifecycleParameters(store);
runtime.register(orderPaymentV2, {
  parameterConfiguration: {
    store: paramStore,
    scope: (context) => String(context.record?.tenantId ?? 'default'),
  },
});
```

### Gestion administrateur en cours d'exécution et intégration frontend temps réel

- **Gestion en cours d'exécution (`management`)** : déclarer une politique `management` expose les actions protégées par permission `suspend` / `resume` (appeler `tx.fire()` dans `onResume` est interdit) et `reset` / `restartAt` (associées à `onReenter` pour le nettoyage et la réinitialisation). `runtime.history()` filtre automatiquement les enregistrements administrateur `$manage` ; consultez les détails et l'historique d'administration via `await runtime.managementDetails(key, recordId, actor, authorize)`.
- **Point de vigilance sur l'événement de mise à jour sans modification** : lors de l'acquisition d'un verrou de ligne dans une transaction, le moteur exécute un `UPDATE` neutre qui ne modifie aucun champ métier, ce qui déclenche le callback `updated` de [Événements de modification de données](../database/events.md). Les écouteurs métier doivent vérifier si des champs significatifs ont réellement changé avant d'exécuter leur logique en aval.
- **Rafraîchissement temps réel et intégration frontend** : reliez `runtime.onChange(filter, listener)` à un topic [Temps réel](realtime.md) pour rafraîchir immédiatement le frontend. Côté client, consommez les endpoints standard via `@nocobase/lifecycle/react` (`createLifecycleClient`, `useLifecycle`, `createLifecycleHook`) et réutilisez le composant `#components/lifecycle-diagram` du modèle par défaut pour afficher les diagrammes d'états.

### Coordination multi-workflows Pro

Lorsqu'un enregistrement parent dans un état d'attente doit lancer plusieurs workflows enfants (par exemple, une commande entrant dans `fulfilling` déclenche simultanément des enregistrements enfants de préparation en entrepôt et de contrôle anti-fraude) et avancer automatiquement dès que les résultats des enfants satisfont une règle, utilisez le plugin Pro `@nocobase/app-plugin-lifecycle-coordination` (préinstallé mais désactivé par défaut dans les modèles Professional et Enterprise ; enregistrez-le explicitement dans `server/plugins.ts` avant utilisation) :

- **État d'attente et liaison des enfants** : déclarez l'état d'attente du parent via `LifecycleCoordinator.waitingState(resolveCoordinator, stateName, key, planner)`. Les tables enfants doivent réserver une colonne JSON nommée `coordination`.
- **Protection des transitions de conclusion** : les transitions de conclusion du parent doivent déclarer `manual: false`, et vous devez appeler `coordinator.protect(parentLifecycle, [...])` après l'enregistrement afin d'empêcher tout appelant externe de contourner le coordinateur.
- **Agrégation et branches restantes** : prend en charge un seuil de réussite `required` ou des stratégies personnalisées enregistrées via `coordinator.registerStrategy(...)`. Les états terminaux des enfants appellent `coordinator.complete()`, et les branches sœurs non terminées suivent `remaining: 'retain' | 'cancel'`.
- **Réentrée et reprise** : lorsque le parent expose `reset` / `restartAt`, vous devez raccorder `waitingState.onReenter` dans `management.onReenter`. Appelez `coordinator.recover()` au démarrage de l'application et dans `onSweep` de `createLifecycleJobs`, et enveloppez les transactions métier touchant le registre de coordination dans `coordinator.transaction()` pour relancer automatiquement en cas de conflit de concurrence.

## Tests unitaires

`@nocobase/lifecycle/testing` inclut un magasin en mémoire, une horloge virtuelle et un répartiteur synchrone intra-processus, ce qui vous permet de tester la temporisation de reprise d'effet et l'annulation automatique après expiration de `orderPaymentV1` sans véritable base de données ni file d'attente :

```ts
import { createLifecycleTestKit } from '@nocobase/lifecycle/testing';
import { describe, expect, it } from 'vitest';
import { orderPaymentV1 } from '../server/lifecycles/order-payment.js';

describe('cycle de vie de paiement de commande', () => {
  it('relance le débit échoué et expire les commandes impayées', async () => {
    const kit = createLifecycleTestKit(orderPaymentV1, {
      now: '2026-06-01T00:00:00Z',
      services: {
        paymentGateway: {
          createCharge: async (orderId) => ({ chargeId: `chg_${orderId}` }),
        },
      },
      parameters: { paymentTimeoutMinutes: 15 },
    });

    const order = await kit.start({ amountCents: 12_000 }, { actor: 'customer-1' });

    // Simule un échec de paiement externe et vérifie la nouvelle tentative après temporisation
    kit.failEffect('createPaymentCharge', { times: 1 });
    await kit.fire(order, 'startPayment', {}, { actor: 'customer-1' });

    kit.advance({ seconds: 5 });
    expect(await kit.runDue()).toBe(1);
    expect(kit.get(order).status).toBe('paid');

    // Vérifie l'annulation automatique à l'expiration du délai
    const unpaid = await kit.start({ amountCents: 8_000 }, { actor: 'customer-2' });
    kit.advance({ minutes: 16 });
    expect(await kit.runTriggers()).toBe(1);
    expect(kit.get(unpaid).status).toBe('cancelled');
  });
});
```

## Documentation associée

- [Tâches en arrière-plan](jobs.md) : utilisation de `jobExecutorServiceToken`, `JobExecutor` et `ScheduleExecutor`
- [Temps réel](realtime.md) : relier `runtime.onChange()` aux abonnements frontend en direct
- [Routes](routes.md) : réponses d'erreur `ApiError` standard et conventions d'endpoints d'écriture idempotents
- [Transactions](../database/transactions.md) et [Événements de modification de données](../database/events.md) : périmètres transactionnels et précautions sur les écouteurs de mutation Repository
- [Cycles de vie des enregistrements](../../../manual/foundation/lifecycles.md) et [Présentation](../../../manual/foundation/approvals/overview.md) : consultation des workflows dans l'interface d'administration et choix entre cycles de vie et plugin de validations
- [Tests](../testing.md) : structuration d'environnements de test applicatifs isolés
