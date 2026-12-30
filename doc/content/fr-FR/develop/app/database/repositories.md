---
title: Lire et écrire avec Repository
metaDescription: "Lire et écrire des enregistrements métier avec @nocobase/db Repository : filtrage de requêtes et pagination par curseur, itération asynchrone en flux, agrégation et regroupement, CRUD et écritures de relations imbriquées, verrouillage optimiste et association de politiques."
---

**Repository** constitue la couche d'accès aux données principale du code serveur de l'application. Bâti sur les métadonnées des Collections, il gère automatiquement les noms de champs logiques, les correspondances de nommage, les quatre types de relations, le verrouillage optimiste et les politiques d'autorisation. Les exemples ci-dessous s'appuient sur les modèles `customers`, `orders`, `orderItems`, `tags` et `orderTags` définis dans [Collections et champs](collections.md).

## Obtenir un Repository et choisir la bonne couche

Résolvez `databaseManagerToken` depuis le conteneur dans une route serveur ou un service métier, puis demandez un Repository par son nom logique de Collection :

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const orders = db.repository('orders');
const analyticsOrders = db.connection('analytics').repository('orders');
```

À l'intérieur d'un callback de transaction, obtenez toujours vos instances depuis le paramètre `tx.repository(...)` plutôt que depuis `db.repository(...)` externe (voir [Transactions](transactions.md)).

| Cas d'usage | Point d'entrée recommandé |
| --- | --- |
| CRUD d'enregistrements métier, lecture de relations, écritures de relations imbriquées | **Repository** |
| Politiques d'autorisation par ligne/champ (`withPolicy`), verrouillage optimiste, événements de modification | **Repository** |
| Jointures analytiques complexes sans relations déclarées, sous-requêtes ou rattrapages en masse dans les migrations | [Requêtes bas niveau avec Query](query.md) |
| Création ou modification de tables, ajout d'index et de clés étrangères | [CollectionBuilder](collections.md) dans les migrations |

## Interroger des enregistrements

### Méthodes de requête courantes

| Méthode | Description et remarques |
| --- | --- |
| `findOne(options)` | Renvoie le premier enregistrement correspondant ou `null` ; requiert `filter` ou un `sort` non vide |
| `findMany(options)` | Renvoie un `RepositoryQuery<T>` que l'on peut attendre directement avec `await` pour obtenir un tableau ou parcourir en flux avec `for await` |
| `count(options?)` | Compte les enregistrements correspondants ; les requêtes de liste et de décompte total doivent partager exactement le même `withPolicy` et le même `filter` |
| `exists(options?)` | Renvoie un `boolean` indiquant s'il existe au moins un enregistrement correspondant |

### Filtrage, sélection de champs et lecture de relations

Pour les prédicats d'égalité simples, passez directement un objet simple (par exemple `orders.findOne({ filter: { orderNo: 'SO-2026-001' } })`). Pour les conditions complexes, la projection de champs et la lecture de relations, utilisez la forme par fonction de rappel typée :

```ts
const keyword = 'SO-2026';

const list = await orders.findMany({
  filter: (f) => {
    const conditions = [f.string('status').eq('paid')];
    if (keyword) {
      conditions.push(f.string('orderNo').includes(keyword));
    }
    return f.and(conditions);
  },
  select: (s) =>
    s
      .fields('id', 'orderNo', 'amount', 'createdAt')
      .include('customer', (c) => c.fields('id', 'name'))
      .include('items', (items) =>
        items
          .fields('id', 'productId', 'quantity')
          .sort((sort) => sort.field('id').asc())
          .limit(20),
      ),
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  limit: 20,
  offset: 0,
});
```

- `select` énumère explicitement les champs à renvoyer ; les clauses relationnelles `include()` sont également soumises aux politiques d'autorisation et n'exposent jamais de champs non autorisés sur les Collections cibles.
- Lorsque vous avez besoin d'une ligne représentative dédupliquée selon des champs spécifiques, passez `distinct` et combinez-le avec la pagination.

### Tri, pagination et itération en flux

- **Pagination par décalage (`limit` + `offset`)** : adaptée à la navigation classique par numéro de page dans les vues d'administration ; placez toujours la clé primaire en dernier dans `sort` afin de garantir un ordre de page stable.
- **Pagination par curseur (`cursor` + `direction`)** : adaptée à la pagination profonde et aux insertions ou suppressions concurrentes, en reprenant à partir d'une borne exclusive sur les valeurs de tri (mutuellement exclusive avec `offset`) :

```ts
const nextPage = await orders.findMany({
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  cursor: { createdAt: lastRow.createdAt, id: lastRow.id },
  direction: 'forward', // Passez 'backward' pour paginer en arrière tout en conservant l'ordre de tri initial
  limit: 20,
});
```

La pagination par curseur exige un `sort` explicite et non vide composé uniquement de champs scalaires non nuls de la table courante et incluant une clé primaire ou une clé unique complète. Les clés de `cursor` doivent correspondre exactement aux champs de tri.

- **Itération en flux (streaming)** : `findMany()` ne possède pas de méthode `stream()` distincte ; itérez directement avec `for await (const row of orders.findMany(...))` pour consommer les enregistrements à la demande sans charger en mémoire de grands ensembles de résultats d'un seul coup. Notez qu'une instance de `RepositoryQuery` ne peut être consommée qu'une seule fois (sa réutilisation lève `QUERY_ALREADY_CONSUMED`) et que les requêtes créées dans une transaction doivent être entièrement consommées avant la fin de celle-ci.

### Agrégation et regroupement

Pour les analyses courantes, utilisez directement `aggregate()` et `groupBy()` sans redescendre au SQL brut :

```ts
const summary = await orders.aggregate({
  filter: { status: 'paid' },
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
    avgAmount: a.avg('amount'),
    maxAmount: a.max('amount'),
  }),
});

const byStatus = await orders.groupBy({
  by: ['status'],
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
  }),
  having: (f) => f.number('orderCount').gte(2),
  sort: (s) => s.field('orderCount').desc(),
});
```

- `count()` renvoie un entier sûr `number` ; `sum()` et `avg()` renvoient des chaînes pour les colonnes entières et `decimal` afin de préserver la précision, et renvoient `number` pour les colonnes `float` et `double`. Sur un ensemble vide, `count` vaut `0` et tous les autres agrégats valent `null`.
- Dans `groupBy()`, `having` et `sort` s'appliquent uniquement aux champs de `by` et aux alias d'agrégat, et `limit`, `offset` et `cursor` ne sont pas pris en charge (utilisez [Requêtes bas niveau avec Query](query.md) si vous devez paginer des résultats regroupés).

## Écrire des enregistrements et des relations imbriquées

### Méthodes d'écriture courantes

| Méthode | Options principales | Valeur de retour et garde-fous |
| --- | --- | --- |
| `createOne` | `values`, `select?`, `meta?` | Renvoie `{ record, createdTargets, version? }` |
| `createMany` | `values: [...]`, `select?`, `meta?` | Renvoie `{ createdCount, records? }` ; ne prend pas en charge les écritures de relations imbriquées |
| `updateOne` | `filter`, `values`, `ifVersion?`, `select?`, `meta?` | Doit correspondre exactement à 1 ligne dans la portée ; renvoie `{ record, createdTargets, version? }` |
| `updateMany` | `filter`, `values`, `all?`, `select?`, `meta?` | Renvoie `{ updatedCount, records? }` ; rejette par défaut les mises à jour de table entière sans filtre, sauf si `all: true` est passé explicitement |
| `upsertOne` | `filter`, `create`, `update`, `ifVersion?` | `filter` doit être un prédicat d'égalité sur une clé primaire ou unique complète, `create` doit inclure ces valeurs de clé et `ifVersion` ne contraint que la branche de mise à jour ; il n'existe pas de `upsertMany` |
| `deleteOne` | `filter`, `select?`, `meta?` | Doit correspondre exactement à 1 ligne ; renvoie `{ deleted: true, record? }` |
| `deleteMany` | `filter`, `all?`, `select?`, `meta?` | Renvoie `{ deletedCount, records? }` ; rejette par défaut les suppressions de table entière sans filtre |

Exemples courants de création d'un enregistrement, de mise à jour avec verrouillage optimiste et de suppression :

```ts
// 1. Créer un enregistrement et ne renvoyer que les champs requis
const created = await orders.createOne({
  values: { orderNo: 'SO-2026-001', status: 'draft', amount: '199.00' },
  select: (s) => s.fields('id', 'orderNo', 'status', 'version'),
});

// 2. Mettre à jour avec une version de verrouillage optimiste (lève VERSION_CONFLICT / HTTP 409 en cas d'édition concurrente)
await orders.updateOne({
  filter: { id: created.record.id },
  ifVersion: created.version,
  values: { status: 'paid' },
});

// 3. Supprimer un enregistrement unique
await orders.deleteOne({
  filter: { id: created.record.id },
});
```

### Écritures de relations imbriquées

Dans `values` sur `createOne`, `updateOne` et `upsertOne`, vous pouvez modifier directement les relations déclarées ; l'ensemble de l'appel s'exécute de manière atomique au sein d'une transaction :

```ts
await orders.updateOne({
  filter: { id: orderId },
  values: {
    customer: { connect: { id: customerId } },
    items: {
      create: [{ productId: 101, quantity: 2 }],
      delete: [{ id: removedItemId }],
    },
    tags: {
      connect: [{ id: tagId, through: { note: 'VIP' } }],
    },
  },
  select: (s) => s.fields('id', 'status'),
});
```

Les actions de relation prises en charge incluent `connect`, `disconnect`, `create`, `update`, `upsert`, `delete` et `set` (remplace l'ensemble complet des cibles). Lors du traitement de requêtes externes, restreignez toujours strictement les actions autorisées et les champs imbriqués via la liste blanche `relations` de votre politique d'autorisation.

### Verrouillage optimiste, métadonnées d'événement et pré-validation

- **Verrouillage optimiste (`ifVersion`)** : sur les Collections déclarant `optimisticLock('version')`, passez la version courante via `ifVersion` lors d'une mise à jour ; si une autre écriture a modifié l'enregistrement entre-temps, Repository lève `VERSION_CONFLICT` (HTTP `409`).
- **Métadonnées d'événement (`meta`)** : toutes les méthodes d'écriture acceptent `meta`, qui fonctionne avec `defineRepositoryEventMeta()` pour transmettre l'auteur ou la provenance de la requête aux écouteurs d'[Événements de modification de données](events.md).
- **Capacités avancées (couches d'API génériques)** : lors de la construction de formulaires génériques ou de couches d'endpoints, utilisez `describeMutation()` pour inspecter les cardinalités des relations et les actions autorisées, et `validateMutation()` pour valider la structure des entrées avant d'écrire en base (sans se substituer aux contraintes de la base de données ni aux contrôles d'autorisation).

## Associer des politiques et des listes blanches d'écriture

Par défaut, Repository **ne déduit pas automatiquement l'utilisateur courant ni ses permissions**. Lors du traitement de requêtes externes, obtenez d'abord une `RepositoryPolicy` et associez les portées de lignes et listes blanches de champs avec `withPolicy()`.

### Travailler avec la couche d'autorisation (recommandé)

Dans les routes serveur, passez directement à `withPolicy()` la politique produite par le garde d'autorisation au lieu d'assembler manuellement des objets de règles (voir [Autorisation](../server/authorization.md)) :

```ts
const policy = await c.var.authz.policy(ORDERS_VIEW);
const scopedOrders = db.repository('orders').withPolicy(policy);

const rows = await scopedOrders.findMany({ limit: 20 });
```

### Construction manuelle et politiques au niveau de la connexion

Dans les tâches autonomes, les tests ou les scénarios qui restreignent davantage l'accès selon des conditions métier, vous pouvez également passer manuellement un objet de politique :

```ts
const scopedOrders = db.repository('orders').withPolicy({
  read: { scope: { customerId }, fields: ['id', 'orderNo', 'status', 'amount', 'version'] },
  create: {
    scope: { customerId },
    defaults: { customerId },
    fields: ['orderNo', 'amount'],
  },
  update: { scope: { customerId }, fields: ['status', 'amount'] },
  delete: false,
});
```

Respectez quatre règles de sécurité fondamentales lors de l'association de politiques :

- **Déclarez explicitement les quatre opérations** : `read`, `create`, `update` et `delete` doivent chacun être déclarés (`true`, `false` ou un objet avec `scope`) ; `fields` et `relations` fonctionnent en liste blanche, leur omission refuse donc l'accès.
- **Aucune fuite d'existence** : les lignes situées hors de `scope` se comportent exactement comme des lignes absentes (`findOne` renvoie `null`, et `updateOne` / `deleteOne` lèvent `RECORD_NOT_FOUND`, HTTP `404`).
- **Vérification de portée post-écriture et contrôle des champs** : les enregistrements créés ou mis à jour doivent toujours satisfaire `scope`, sans quoi l'écriture est annulée et lève `SCOPE_VIOLATION` ; tout accès à un champ ou une relation non autorisé lève immédiatement une erreur `403` (accès interdit).
- **Dérivation uniquement restrictive** : une fois liée, une instance `ScopedRepository` n'expose plus `withPolicy()` et n'autorise qu'un resserrement supplémentaire via `narrow(patch)` ; pour les écritures internes ponctuelles exigeant des restrictions supplémentaires sur les champs ou actions relationnelles, passez `writePolicy` dans les options de la méthode d'écriture.

Lorsqu'une même requête accède à plusieurs tables et opère sur plusieurs Repositories au sein d'une transaction, associez directement une table de correspondance de politiques au niveau de la connexion :

- **`connection.withPolicies(policies, principal)`** : propage automatiquement les politiques associées par table dans les transactions tout en conservant les capacités bas niveau de la connexion.
- **`connection.restrict(policies, principal)`** : renvoie un gestionnaire de base de données restreint qui n'autorise l'accès qu'aux Collections listées dans la table de politiques, adapté aux modules isolés ou non fiables.

## Documentation associée

- Définir les collections logiques, types de champs et associations : [Collections et champs](collections.md)
- Écrire des jointures personnalisées, CTE et agrégations analytiques : [Requêtes bas niveau avec Query](query.md)
- Transactions atomiques, verrouillage optimiste et événements de changement : [Transactions](transactions.md), [Événements de modification de données](events.md)
- Générer les politiques de portée de lignes et de champs depuis les gardes : [Autorisation](../server/authorization.md)
