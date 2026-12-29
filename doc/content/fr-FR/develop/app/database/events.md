---
title: Événements de modification de données
metaDescription: "S'abonner aux événements de modification au niveau des lignes de Repository dans NocoBase 3 (y compris les écritures de relations imbriquées) avec connection.onRepositoryMutation : enregistrement dans le cycle de vie, sémantique de inTransaction et afterCommit, optimisation des écritures en masse avec keys: false, propagation de meta et values, et limites multi-nœuds."
---

Une seule écriture Repository peut modifier simultanément un enregistrement racine, des enregistrements cibles associés et des tables de jonction plusieurs-à-plusieurs. `connection.onRepositoryMutation()` permet aux modules intéressés par certaines Collections de s'abonner de manière centralisée à ces modifications au niveau des lignes sans émettre manuellement de notifications à chaque point d'écriture. Si vous avez seulement besoin d'un nettoyage post-validation pour un unique point d'écriture connu, préférez le mécanisme plus léger [`afterCommit` d'une transaction](transactions.md).

## Abonnement et structure des événements

### Enregistrement, options et gestion du cycle de vie

Dans une application ou un plugin, résolvez généralement `databaseManagerToken` dans le hook `boot()` ou `ready()` d'un [ServiceProvider](../server/services-and-container.md) pour enregistrer vos abonnements, puis appelez la fonction de désabonnement retournée dans `shutdown()` afin de libérer les écouteurs :

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderEventsProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-events';
  private off?: () => void;

  override async boot(): Promise<void> {
    if (!this.app.container.has(databaseManagerToken)) return;
    const db = this.app.container.resolve(databaseManagerToken);

    this.off = db.connection('main').onRepositoryMutation(
      {
        id: 'order-change-watcher',
        collections: ['orders', 'orderItems'],
      },
      {
        afterCommit: async (events) => {
          for (const event of events) {
            if (event.granularity !== 'rows') continue;
            for (const change of event.changes) {
              console.log(change.collection, change.kind, change.key);
            }
          }
        },
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.off?.();
    this.off = undefined;
  }
}
```

Options d'abonnement :

| Option | Valeur par défaut | Description |
| --- | --- | --- |
| `collections` | Obligatoire | Tableau non vide de noms logiques de Collections ; se déclenche dès qu'une des Collections listées est touchée |
| `id` | Aucun | Identifiant de diagnostic affiché dans les contextes de callback d'erreur et dans la sortie de `explainRepositoryEvents()` |
| `keys` | `true` | Indique si les écritures en masse doivent collecter les clés au niveau des lignes ; passez à `false` lorsque vous avez seulement besoin de savoir qu'une table a changé, afin d'éviter le coût de verrouillage des lignes |
| `values` | `false` | Indique si les modifications `created` / `updated` incluent les valeurs logiques normalisées écrites (attention à l'exposition de champs sensibles ; activez-la uniquement si nécessaire) |

Les abonnements s'attachent à la connexion racine et sont partagés par toutes les connexions transactionnelles et les connexions `withPolicies()` qui en dérivent, tandis que des connexions nommées distinctes restent indépendantes (les gestionnaires restreints issus de `restrict()` n'exposent pas `onRepositoryMutation()`). Lorsqu'aucun abonnement correspondant n'existe sur une Collection, les écritures Repository n'introduisent aucun surcoût.

### Charge utile d'événement et modifications au niveau des lignes

L'exécution d'une mise à jour d'une ligne unique sur `orders` (`updateOne({ filter: { id: 'order-1' }, values: { status: 'paid' } })`) transmet le tableau d'événements suivant à `afterCommit` :

```json
[
  {
    "operationId": "8f2b8a34-4a62-4e7d-9b30-1f8e7a5a1c20",
    "connection": "main",
    "collection": "orders",
    "operation": "updateOne",
    "scope": "connection",
    "meta": {},
    "granularity": "rows",
    "changes": [
      {
        "collection": "orders",
        "kind": "updated",
        "key": { "id": "order-1" },
        "fields": ["status"]
      }
    ]
  }
]
```

- **Champs communs** : `operationId` identifie l'appel de manière unique (les écritures chaînées déclenchées depuis un écouteur incluent aussi `parentOperationId`) ; `collection` est la Collection racine d'entrée ; `operation` est le nom de la méthode d'écriture Repository ; `scope` indique si l'écriture s'est exécutée dans une transaction explicite (`'transaction'`) ou lors d'un appel implicite isolé (`'connection'`).
- **Deux granularités** : `granularity === 'rows'` transporte `changes: RowChange[]` ; `granularity === 'count'` ne transporte que le nombre de lignes affectées `count`. Vérifiez toujours `event.granularity === 'rows'` avant d'accéder à `event.changes`.
- **`key` et `fields`** : `key` provient de la clé primaire de la table ou de sa première contrainte d'unicité entièrement non nulle ; `fields` liste les noms logiques des champs écrits lors de l'appel (incluant le champ de version lorsque le verrouillage optimiste est activé) ; les modifications `deleted` omettent `fields` et `values`.

### Correspondance des événements pour les écritures de relations imbriquées

Lorsqu'une écriture sur une ligne modifie plusieurs relations ensemble, toutes les lignes racine, enfants et de table de jonction touchées sont agrégées dans le tableau `changes` du même événement :

| Type de relation | Action de relation | `RowChange` dans l'événement |
| --- | --- | --- |
| `belongsTo` | `connect` / `disconnect` | Champ de clé étrangère source enregistré comme `updated` (table cible non modifiée) |
| `belongsTo` | `create` / `delete` | Table cible enregistrée comme `created` / `deleted` ; champ de clé étrangère source enregistré comme `updated` |
| `hasOne` / `hasMany` | `create` / `delete` | Table cible enregistrée comme `created` / `deleted` |
| `hasOne` / `hasMany` | `connect` / `disconnect` / `set` | Champ de clé étrangère cible enregistré comme `updated` |
| `belongsToMany` | `connect` / `create` | Ligne de table de jonction enregistrée comme `created` (la mise à jour de champs additionnels sur un lien existant produit `updated`) ; `create` enregistre également `created` sur la cible |
| `belongsToMany` | `disconnect` / retraits de `set` | Ligne de table de jonction enregistrée comme `deleted` |
| `belongsToMany` | `delete` | Ligne cible et lignes de table de jonction qui la référencent toutes enregistrées comme `deleted` |

> [!NOTE]
> - **Règle de `key` sur les tables de jonction plusieurs-à-plusieurs** : la clé `key` d'une table de jonction est toujours composée des deux clés étrangères (par exemple `{ orderId, tagId }`), que la table de jonction définisse ou non sa propre clé primaire.
> - **Correspondance et filtrage d'abonnement** : la correspondance évalue la Collection racine ainsi que chaque Collection effectivement écrite dans `changes`. Par exemple, `customer: { connect }` modifie uniquement `orders.customerId` sans écrire dans `customers`, et ne déclenche donc pas un écouteur abonné uniquement à `customers`. Pour observer les changements de liens commande-étiquette, abonnez-vous à la table de jonction `orderTags` et filtrez `event.changes` selon `change.collection` dans votre écouteur.

## `inTransaction` et `afterCommit`

Fournissez au moins l'un de `inTransaction` ou `afterCommit` lors de l'enregistrement d'un abonnement. Plusieurs abonnements d'une même phase sont attendus séquentiellement dans leur ordre d'enregistrement :

| Phase | Moment d'exécution et arguments | Conséquence d'une erreur | Cas d'usage typiques |
| --- | --- | --- | --- |
| `inTransaction(event, tx)` | Une fois l'écriture de l'appel terminée, avant la fin de la transaction ; reçoit un événement unique et la **connexion transactionnelle courante** | Interrompt les écouteurs suivants, annule `afterCommit` pour cet appel et annule la transaction | Lignes d'audit dans la même transaction, tables dérivées, enregistrements *outbox* ou validation d'invariants post-écriture |
| `afterCommit(events, rootConn)` | Après la validation de la transaction la plus externe ; reçoit un tableau de tous les événements correspondants de cette transaction et la **connexion racine** | N'annule pas les données validées et n'affecte pas les autres abonnements ; transmise à `onRepositoryEventError` | Invalidation de cache partagé, déclenchement de tâches en arrière-plan, notifications push en temps réel |

### Validation post-écriture, audit dans la même transaction et diffusion après validation

Utilisez `inTransaction` pour valider l'état post-écriture et lever une erreur afin d'annuler la transaction, ou pour écrire des journaux d'audit de manière atomique avec la mutation métier :

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-audit-and-guard', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      if (event.granularity !== 'rows') return;

      for (const change of event.changes) {
        if (change.collection !== 'orders') continue;

        // Validation post-écriture : refuse la suppression d'une commande tant qu'il reste des lignes en attente
        if (change.kind === 'deleted') {
          const hasPendingItems = await tx.repository('orderItems').exists({
            filter: { orderId: String(change.key.id), status: 'pending' },
          });
          if (hasPendingItems) {
            throw new Error(`La commande ${String(change.key.id)} comporte encore des articles en attente.`);
          }
        }
      }

      // Enregistre les lignes d'audit dans la même transaction que l'écriture métier
      await tx.repository('auditLogs').createMany({
        values: event.changes.map((change) => ({
          operationId: event.operationId,
          collection: change.collection,
          kind: change.kind,
          recordKey: change.key,
          fields: change.fields ?? [],
        })),
      });
    },
  },
);
```

`@nocobase/db` ne propose volontairement ni phase `before` ni hooks d'événements modifiant `values` : les valeurs par défaut, les codecs et les listes blanches d'écriture relèvent des définitions de Collections et des [politiques](repositories.md#associer-des-politiques-et-des-listes-blanches-décriture). Lorsque vous devez rejeter une écriture, inspectez l'état post-écriture dans `inTransaction` et levez une erreur ; ni les suppressions unitaires, ni `deleteMany` en masse, ni les suppressions imbriquées depuis une table parente ne peuvent le contourner.

Utilisez `afterCommit` pour les notifications asynchrones post-validation ou la mise en file de tâches ; plusieurs écritures dans une même transaction externe sont regroupées dans un unique tableau `events` ordonné :

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-search-sync', collections: ['orders', 'orderItems'] },
  {
    afterCommit: async (events) => {
      const ids = new Set<string>();
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders') ids.add(String(change.key.id));
        }
      }
      for (const orderId of ids) {
        await jobExecutor.addJob(new ReindexOrderJob({ orderId }));
      }
    },
  },
);
```

### Transactions, politiques et règles de récursion

- **Annulations et points de sauvegarde** : lorsqu'une transaction externe est annulée, `afterCommit` ne s'exécute pas ; lorsqu'un point de sauvegarde `tx.transaction()` imbriqué est annulé, seuls les événements produits dans ce point de sauvegarde sont écartés. Dans une transaction explicite, n'interceptez jamais une exception de `inTransaction` avec `try / catch` pour poursuivre la validation (le SQL exécuté serait tout de même validé alors que `afterCommit` a déjà été annulé) ; encapsulez plutôt les étapes facultatives dans un point de sauvegarde `tx.transaction()` imbriqué.
- **Pas d'héritage des politiques de l'appelant** : les écritures réalisées via `withPolicies()` ou `restrict()` émettent bien des événements, mais le `tx` et le `rootConn` transmis aux écouteurs ne portent **pas** les restrictions de politique de l'appelant ; appelez explicitement `tx.withPolicies(...)` ou `tx.restrict(...)` si les écritures d'un écouteur doivent appliquer des politiques.
- **Prévention des boucles de rétroaction** : lorsque des écouteurs sur deux Collections s'écrivent mutuellement de manière récursive au-delà de la limite de profondeur (`8` par défaut), l'écriture suivante est rejetée avant exécution avec `REPOSITORY_EVENT_RECURSION`.
- **Callback d'erreur et limite de profondeur** : `db.transaction()` attend la fin de tous les écouteurs `afterCommit` avant de se résoudre ; déléguez donc les traitements longs aux [Tâches en arrière-plan](../server/jobs.md). Configurez la limite de récursion et le callback d'erreur `afterCommit` sous la connexion cible dans `server/config/database.ts` :

```ts
// server/config/database.ts -> connections.main
repositoryEventMaxDepth: 8,
onRepositoryEventError(error, { subscriptionId, operationIds }) {
  console.error('Échec de l’écouteur d’événements Repository :', subscriptionId, operationIds, error);
},
```

> [!TIP]
> Lorsque vous écrivez à nouveau en base de données depuis un écouteur, utilisez toujours l'argument `tx` ou `rootConn` passé au callback au lieu de le contourner via un `db.repository(...)` externe, sinon vous perdez le suivi de `parentOperationId` et la protection de profondeur de récursion. N'oubliez pas non plus que la transaction initiale est terminée au moment où `afterCommit` s'exécute : ne réutilisez jamais la connexion transactionnelle d'origine.

## Optimisation des écritures en masse (`keys: false`) et diagnostics

Les écritures sur une seule ligne connaissent naturellement la clé de la ligne, leur granularité vaut donc toujours `rows`. Pour les écritures en masse (`updateMany`, `deleteMany`, `createMany`), conserver la valeur par défaut `keys: true` impose d'obtenir chaque clé primaire affectée : `updateMany` et `deleteMany` verrouillent d'abord les lignes afin de collecter les clés avant d'écrire par lots, et `createMany` avec clés primaires générées par la base entraîne également un surcoût de récupération des clés.

- **Désactiver `keys` pour les notifications au niveau table** : lorsqu'un écouteur a seulement besoin de savoir qu'une table a été modifiée pour invalider une entrée de cache globale, définissez explicitement `keys: false` afin de rester sur un chemin à instruction unique (en recevant `granularity: 'count'`) et d'éviter le coût de verrouillage des lignes :

```ts
db.connection('main').onRepositoryMutation(
  { id: 'tags-cache-invalidator', collections: ['tags', 'orderTags'], keys: false },
  {
    afterCommit: async () => {
      await cache.delete('tags:all');
    },
  },
);
```

- **Règle de table partagée** : si **au moins un** abonnement correspondant sur la même Collection conserve `keys: true` par défaut (ou si l'appel passe `select` pour renvoyer des enregistrements), l'écriture en masse emprunte le chemin avec collecte de clés et chaque abonnement correspondant reçoit `granularity: 'rows'`.
- **Inspecter les chemins d'exécution** : pour diagnostiquer les performances d'écriture en masse, appelez `await db.connection('main').explainRepositoryEvents({ collection: 'orderItems', operation: 'updateMany' })` afin d'inspecter les abonnements actifs, la `strategy` d'exécution, la granularité et l'ouverture éventuelle d'une transaction implicite.

## Transmettre le contexte (`meta`) et les valeurs écrites (`values`)

### Transmettre un contexte métier avec `meta`

Par défaut, les événements n'indiquent ni qui a déclenché une écriture ni pourquoi. Pour propager les auteurs d'audit, la source de requête ou tout autre contexte métier, déclarez un descripteur typé par espace de noms avec `defineRepositoryEventMeta<T>(namespace)`, transmettez-le dans le tableau `meta` de l'appel d'écriture, puis lisez-le avec `.read(event)` dans les écouteurs :

```ts
import { defineRepositoryEventMeta } from '@nocobase/db';

// Définir dans un module partagé ; des espaces de noms distincts évitent les collisions entre plugins
export const auditMeta = defineRepositoryEventMeta<{
  actorId: string;
  reason?: string;
}>('audit');

// Transmettre au point d'écriture
await db.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: { status: 'cancelled' },
  meta: [auditMeta({ actorId: currentUser.id, reason: 'Demande client' })],
});

// Lire dans les écouteurs
db.connection('main').onRepositoryMutation(
  { id: 'order-audit', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      const audit = auditMeta.read(event);
      await tx.repository('auditLogs').createOne({
        values: {
          operationId: event.operationId,
          actorId: audit?.actorId ?? 'system',
          reason: audit?.reason ?? null,
        },
      });
    },
  },
);
```

- **Couvre les écritures imbriquées, sans héritage entre écouteurs** : le `meta` transmis à un appel accompagne toutes les modifications imbriquées touchées par cet appel, mais les nouvelles écritures déclenchées dans un écouteur n'héritent pas automatiquement de `meta` ; transmettez-le de nouveau explicitement si la propagation est souhaitée.
- **Différence avec `context`** : l'option `context` de Repository sert uniquement à évaluer les variables de filtre et d'écriture et n'entre jamais dans les événements ; `meta` est strictement destiné aux écouteurs d'événements et n'influence pas les décisions d'autorisation.

### Activer `values` à la demande

Par défaut, `RowChange` n'inclut que les noms des champs écrits (`fields`), sans valeurs concrètes. Lorsqu'un écouteur a réellement besoin des valeurs écrites, activez `values: true` dans les options d'abonnement :

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-paid-notifier', collections: ['orders'], values: true },
  {
    afterCommit: async (events) => {
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders' && change.values?.status === 'paid') {
            await notifyOrderPaid(String(change.key.id));
          }
        }
      }
    },
  },
);
```

Gardez trois limites à l'esprit avant de l'activer :

- **Isolé par abonnement** : les autres abonnements sur la même table qui ne définissent pas `values: true` ne recevront pas `values`.
- **Contient uniquement les valeurs normalisées écrites lors de cet appel** : `values` n'est pas un instantané avant écriture (vous ne pouvez donc pas comparer directement l'ancienne et la nouvelle valeur), et n'inclut pas non plus les valeurs par défaut de la base de données, les valeurs modifiées par des déclencheurs ni les numéros de version incrémentés par le verrouillage optimiste.
- **Risque lié aux champs sensibles** : `values: true` place tels quels dans les événements les hachages de mots de passe, tokens et autres champs sensibles écrits. Activez `values: true` avec parcimonie ; lorsque vous avez besoin d'une vue complète et maîtrisée après écriture, privilégiez la relecture ciblée des champs via `change.key` dans `inTransaction`.

## Limites et déploiement multi-nœuds

### Écritures qui n'émettent pas d'événements

| Chemin d'écriture | Cause et recommandation |
| --- | --- |
| `query` ou `connection.client()` bas niveau | Contourne la couche d'écriture Repository ; utilisez les méthodes d'écriture Repository lorsque des événements doivent être émis |
| Lignes enfants modifiées par clé étrangère `ON DELETE CASCADE` / `SET NULL` en base | Exécutées en interne par le moteur de base de données et invisibles pour la couche applicative ; supprimez explicitement les enregistrements enfants via Repository si une observation est requise |
| Toutes les écritures dans les [Migrations de base de données](migrations.md) et [Données initiales et données d'exemple](seeds.md) | Les services métier peuvent ne pas encore être prêts pendant l'exécution, les événements sont donc désactivés de force ; écrivez explicitement les données dérivées dans les migrations ou les seeds |
| Appels ne correspondant à aucune ligne ou échouant (par exemple `RECORD_NOT_FOUND`, `VERSION_CONFLICT`) | Aucune modification réelle de ligne n'a eu lieu |
| Écritures effectuées depuis d'autres processus Node.js ou des outils externes sur la même base | Les événements ne sont délivrés que dans le processus ayant exécuté l'écriture ; consultez les recommandations multi-nœuds ci-dessous |

### Déploiement multi-nœuds et choix de fiabilité

Les événements de modification Repository ne sont délivrés **qu'au sein du processus courant ayant exécuté l'écriture** : ils ne sont ni diffusés entre processus ni persistés. Choisissez l'approche adaptée aux déploiements multi-nœuds selon l'action effectuée par votre écouteur :

| Action effectuée par l'écouteur | Statut multi-nœuds | Remarques |
| --- | --- | --- |
| `inTransaction` écrit dans des tables d'audit, de synthèse ou *outbox* | Valide | Écrit de manière atomique avec les données métier dans la même base de données partagée |
| `afterCommit` déclenche des [Tâches en arrière-plan](../server/jobs.md) | Valide (au mieux) | Consommées une fois depuis la file partagée ; si une livraison résistante aux pannes est requise, écrivez une ligne *outbox* dans `inTransaction` et réconciliez via des tâches en arrière-plan |
| `afterCommit` invalide un [Cache](../server/cache.md) partagé (tel que Redis) | Valide | Le cache est partagé entre nœuds, et l'association avec `keys: false` évite le coût de verrouillage des lignes |
| `afterCommit` diffuse des messages [Temps réel](../server/realtime.md) | Dépend du déploiement | Atteint tous les clients connectés lorsque le service temps réel est configuré avec une distribution inter-nœuds |
| `afterCommit` vide un cache mémoire interne au processus | Invalide | Ne prend effet que sur le nœud ayant traité l'écriture tandis que les autres nœuds conservent des entrées obsolètes ; basculez sur un cache partagé |

## Documentation associée

- Frontières de transaction et callbacks `afterCommit` / `afterRollback` : [Transactions](transactions.md)
- Méthodes d’écriture Repository qui déclenchent les événements de changement : [Lire et écrire avec Repository](repositories.md)
- Déléguer de façon fiable les traitements post-commit aux tâches ou au courtier de messages : [Tâches en arrière-plan](../server/jobs.md), [Courtier de messages](../server/message-broker.md)
- Invalider le cache partagé et diffuser des mises à jour temps réel après validation : [Cache](../server/cache.md), [Temps réel](../server/realtime.md)
