---
title: Requêtes bas niveau avec Query
metaDescription: "Écrire des requêtes SQL et des écritures portables multi-bases avec @nocobase/db QueryAdapter : selectFrom, expressions where, jointures, agrégations et regroupements, garde-fous contre les écritures sur table entière, réutilisation immuable et inspection de compilation, et règles de précision BIGINT/DECIMAL."
---

**Query** (`QueryAdapter`) est le générateur de requêtes de la couche base de données de `@nocobase/db`, doté d'une API inspirée de Kysely pour écrire des requêtes SQL et des mutations portables sur plusieurs moteurs de base de données. Privilégiez [Repository](repositories.md) pour les enregistrements et relations de Collections ordinaires ; recourez à Query lorsque vous avez besoin de rapports multi-tables complexes sans relations déclarées, de résultats regroupés paginés, de sous-requêtes ou de rattrapages de données en masse dans les migrations.

## Points d'entrée et limites de couche

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const query = db.query(); // Connexion par défaut ; utilisez db.query('analytics') pour une connexion nommée

await db.transaction(async (tx) => {
  // Note : db.query() est une méthode en dehors des transactions, alors que tx.query est une propriété dans les transactions
  await tx.query.selectFrom('orders').selectAll().limit(10).execute();
});
```

Avant d'utiliser Query, gardez clairement à l'esprit ses frontières par rapport à Repository :

- **Ne lit pas les métadonnées des Collections** : ignore les relations déclarées, les surcharges de nommage au niveau Collection (`collection.naming(...)`) et les champs de verrouillage optimiste.
- **N'applique pas automatiquement les politiques d'autorisation** : ne dispose pas de `withPolicy()` ; l'appelant doit écrire explicitement dans `where` et `select` l'isolation multi-tenant, les filtres de visibilité et les projections de champs.
- **N'émet pas d'événements de modification de données** : les écritures effectuées via `query` ne déclenchent pas les [Événements de modification de données](events.md).
- **Pas de point d'entrée SQL brut** : uniquement lorsqu'une syntaxe propre à un dialecte est inévitable (comme la création concurrente d'index sous PostgreSQL), récupérez le client du pilote sous-jacent via `await connection.client()`, sans garantie de portabilité multi-bases.

## Interroger des données

### Sélection de champs et méthodes terminales

`selectFrom(table)` accepte des tableaux de noms de colonnes, des callbacks d'expression et `selectAll()`, ainsi que `distinct()` pour la déduplication :

```ts
const rows = await db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount', 'createdAt'])
  .where('status', '=', 'paid')
  .orderBy('createdAt', 'desc')
  .limit(20)
  .execute();
```

Méthodes terminales courantes :

| Méthode terminale | Valeur de retour |
| --- | --- |
| `execute()` | Tableau de toutes les lignes correspondantes |
| `executeTakeFirst()` | Première ligne correspondante ou `undefined` |
| `executeTakeFirstOrThrow()` | Première ligne correspondante ; lève une erreur si rien ne correspond |
| `value(column)` | Valeur unique de la colonne spécifiée issue de la première ligne |
| `pluck(column)` | Tableau des valeurs de la colonne spécifiée sur toutes les lignes correspondantes |
| `exists()` | `boolean` |

### Conditions et construction d'expressions

Les conditions simples utilisent `where(lhs, op, rhs)` à **trois arguments** avec les opérateurs portables `=`, `!=`, `<>`, `>`, `>=`, `<`, `<=`, `in`, `not in`, `is`, `is not`, `like` et `not like`. Query n'est pas Knex ; n'utilisez **pas** `where(col, val)` à deux arguments ni d'assistants comme `orWhere`, `whereIn` ou `whereNull`.

Construisez des conditions booléennes complexes, des motifs `LIKE` échappés et des sous-requêtes avec la forme par callback `where((eb) => ...)` :

```ts
const matched = await db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount'])
  .where((eb) =>
    eb.and([
      eb('status', 'in', ['paid', 'shipped']),
      eb.or([
        eb('amount', '>=', '500.00'),
        // escapedLike utilise ! comme caractère d'échappement, correspondant au préfixe littéral vip_ et non à un joker d'un caractère
        eb.fn.escapedLike(eb.fn.lower('orderNo'), eb.val('vip!_%')),
      ]),
      eb.exists(
        eb
          .selectFrom('orderItems')
          .select('id')
          .whereRef('orderItems.orderId', '=', 'orders.id'),
      ),
    ]),
  )
  .execute();
```

`eb.between(col, start, end)`, `eb.not(...)`, `eb.parens(...)` et `whereRef(lhs, op, rhs)` sont également portables entre les bases de données.

### Jointures multi-tables

Query prend en charge `innerJoin`, `leftJoin`, `rightJoin` et `crossJoin`, en acceptant soit une paire de colonnes de jointure, soit un callback pour les conditions de jointure composées :

```ts
const report = await db
  .query()
  .selectFrom('orders')
  .innerJoin('customers', 'customers.id', 'orders.customerId')
  .select([
    'orders.id',
    'orders.orderNo',
    'orders.amount',
    'customers.name',
  ])
  .where('orders.paid', '=', true)
  .execute();
```

### Agrégation, regroupement, tri et pagination

Combinez `select((eb) => [...])` et `eb.fn` (`count`, `countAll`, `sum`, `avg`, `min`, `max`, prenant chacun en charge `.as(alias)` et `.distinct()`) avec `groupBy`, `having`, `orderBy`, `limit` et `offset` pour des rapports analytiques complexes :

```ts
const stats = await db
  .query()
  .selectFrom('orders')
  .select((eb) => [
    'status',
    eb.fn.countAll().as('orderCount'),
    eb.fn.sum('amount').as('totalAmount'),
  ])
  .groupBy('status')
  .having((eb) => eb(eb.fn.countAll(), '>=', 5))
  .orderBy('orderCount', 'desc')
  .limit(10)
  .offset(0)
  .execute();
```

## Écrire des données et garde-fous de sécurité

```ts
// insertInto().values() accepte un objet unique ou un tableau d'objets
await db
  .query()
  .insertInto('orders')
  .values({ orderNo: 'SO-1001', amount: '99.50', status: 'draft', paid: false })
  .execute();

await db
  .query()
  .updateTable('orders')
  .set({ status: 'paid', paid: true })
  .where('orderNo', '=', 'SO-1001')
  .execute();

await db
  .query()
  .deleteFrom('orders')
  .where('status', '=', 'cancelled')
  .execute();
```

- **Valeurs de retour et upsert** : `insertInto`, `updateTable` et `deleteFrom` renvoient des objets de résultat contenant le nombre de lignes affectées (`insertedCount`, `updatedCount`, `deletedCount`). Query ne fournit pas d'upsert multi-bases ; utilisez `upsertOne()` sur [Repository](repositories.md) lorsque vous avez besoin d'un upsert.
- **Garde-fou d'écriture sur table entière** : `updateTable()` et `deleteFrom()` rejettent l'exécution lorsqu'ils sont appelés sans clause `where` afin de prévenir les mises à jour ou suppressions accidentelles de toute une table ; ne chaînez explicitement `.allowAllRows()` que lorsque vous souhaitez volontairement affecter toutes les lignes.
- **Rattrapages en masse dans les migrations** : lors de l'écriture de [Migrations de base de données](migrations.md), exécutez les rattrapages historiques ensemblistes directement via `up({ query })` afin d'éviter de coupler les migrations à des définitions de Collections susceptibles d'évoluer ; les mises à jour de table entière sans filtre nécessitent toujours `.allowAllRows()`.

## Réutilisation de requêtes, débogage de compilation et précision numérique

### Réutilisation immuable et inspection de compilation

Les générateurs Query sont immuables : vous pouvez donc dériver sans risque une requête de détail et une requête de comptage depuis une base partagée (avec prise en charge de `clearSelect()`, `clearWhere()`, `clearJoins()`, `clearOrderBy()`, `clearLimit()` et `clearOffset()`). Appelez `.compile()` pour inspecter le `{ sql, parameters }` généré à des fins de débogage ou d'assertions de test :

```ts
const base = db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount'])
  .where('status', '=', 'paid')
  .orderBy('createdAt', 'desc');

const rows = await base.limit(20).offset(0).execute();

const countQuery = base
  .clearSelect()
  .clearOrderBy()
  .select((eb) => [eb.fn.countAll().as('total')]);

const { sql, parameters } = countQuery.compile();
const totalRow = await countQuery.executeTakeFirst();
```

### Normalisation de nommage et précision BIGINT / DECIMAL

- **Normalisation de nommage au niveau de la connexion** : Query accepte des identifiants logiques relatifs à la connexion (tels que `orders` et `orderNo`) et applique automatiquement les paramètres `underscored` et `tablePrefix` de la connexion. N'ajoutez pas manuellement le préfixe de la connexion, et notez que Query ne lit pas les surcharges locales `tablePrefix` au niveau Collection.
- **`BIGINT` renvoie des chaînes** : avec les pilotes par défaut, les colonnes physiques `BIGINT` (y compris les alias et colonnes jointes) sont systématiquement renvoyées sous forme de chaînes exactes afin que les valeurs supérieures à `Number.MAX_SAFE_INTEGER` ne perdent jamais en précision. Sous SQLite, les colonnes `INTEGER` auto-incrémentées ne peuvent pas être distinguées en tant que `bigInt` logique dans la couche Query ; utilisez Repository lorsque le décodage selon les types logiques de Collection est nécessaire.
- **`DECIMAL` renvoie des chaînes** : les colonnes `DECIMAL` et les résultats d'agrégats sont systématiquement renvoyés sous forme de chaînes ou `null` (sans imposer un format uniforme de zéros finaux, si bien que `'42.00'` et `'42'` sont numériquement égaux). Évitez de convertir aveuglément des valeurs monétaires avec `Number()`.

## Documentation associée

- CRUD métier standard avec chargement des relations et politiques d’accès : [Lire et écrire avec Repository](repositories.md)
- Exécuter plusieurs requêtes au sein d’une transaction de base de données : [Transactions](transactions.md)
- Différences de dialectes, pilotes de connexion et requêtes sur bases externes : [Connexions et dialectes de base de données](connections-and-dialects.md), [Connecter des bases de données externes](external-databases.md)
