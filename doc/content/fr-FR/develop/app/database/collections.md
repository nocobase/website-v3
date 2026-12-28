---
title: Collections et champs
metaDescription: "Référence CollectionBuilder de NocoBase 3 : modèle à deux couches et règles de nommage automatique, création et modification de tables, 19 types de champs avec correspondances physiques multi-bases, modificateurs, contraintes et index, quatre types de relations, vues et vues matérialisées, matrice des capacités multi-bases et commandes de cache local."
---

Dans NocoBase 3, une **Collection** représente le modèle logique d'une table de données métier, et `CollectionBuilder` est le générateur unifié permettant de déclarer et de faire évoluer les tables, champs, contraintes, index, relations et vues. Les évolutions persistantes du schéma doivent figurer dans les [Migrations de base de données](migrations.md) et s'exécuter via le `builder` fourni par le contexte de migration.

Si vous connaissez le Schema Builder de Knex.js, gardez trois différences majeures à l'esprit avant d'utiliser `CollectionBuilder` :

1. **Des noms logiques partout** : passez des noms logiques (tels que `orderItems` et `customerId`) pour tous les noms de tables, de champs, de cibles de contraintes, de clés de relations et de vues structurées ; les règles de nommage dérivent de manière déterministe les noms physiques des tables et des colonnes.
2. **Modèle à deux couches (schéma physique + métadonnées complémentaires)** : les tables physiques, colonnes, clés primaires, contraintes d'unicité, clés étrangères et index prennent la base de données comme source de vérité ; les informations que la base ne peut pas exprimer complètement — comme les types de champs logiques (`enum`, `datetimeTz`, `json`), les définitions de relations, le verrouillage optimiste, `title` et `description` — sont stockées dans des métadonnées complémentaires et synchronisées automatiquement par le Builder.
3. **Prise en compte des capacités multi-bases et prévisualisations** : chaque méthode de mutation renvoie un `BuilderResult` prenant en charge nativement `dryRun`, `previewSql`, `warnings` (avis de rétrogradation ou d'omission de capacité), `impact` (niveaux de gravité de l'impact) et le mode `strict`.

## Modèle central et conventions de nommage

### Modèle à deux couches et règles de nommage

Lors de la résolution d'une Collection à l'exécution, NocoBase fusionne la structure de la table physique sous-jacente, les métadonnées complémentaires et les règles de nommage de la connexion ou de la Collection en une définition logique complète :

- **La table physique est l'unique source de vérité pour l'existence** : lorsque la table physique n'existe pas, `collections.get(name)` renvoie toujours `undefined`, même si des enregistrements résiduels subsistent dans les métadonnées.
- **Correspondance de nommage automatique** (valeurs par défaut : `underscored: true`, `tablePrefix: ''`) :
  - Les noms logiques de tables et de champs sont automatiquement convertis en `snake_case`, et les noms de tables sont automatiquement préfixés par le `tablePrefix` défini au niveau de la connexion ou de la Collection.
  - Les noms d'index générés automatiquement (`idx_...`) et les noms de clés étrangères (`fk_...`) dépassant 63 caractères sont automatiquement tronqués avec un suffixe de hachage stable. Pour les index et contraintes importants dans les migrations de production, il reste recommandé de spécifier `name` explicitement.
- **Aucune surcharge directe des noms physiques** : passer `tableName`, `columnName` ou une `namingStrategy` personnalisée dans une définition n'est pas pris en charge et lève immédiatement une erreur. Les clés étrangères, les relations et les vues structurées résolvent les noms physiques en utilisant **le nommage effectif de la table cible** (notez que les [Requêtes bas niveau avec Query](query.md) appliquent uniquement le nommage au niveau de la connexion et ne lisent pas les surcharges `naming` au niveau de la Collection).

### Obtenir `builder` et trois styles de déclaration

Dans les migrations, déstructurez directement `up({ builder })` ; dans des scripts utilitaires ou des tests d'intégration, utilisez `db.connection('main').builder` (ou `db.builder('main')`). `CollectionBuilder` prend en charge trois styles de déclaration :

| Style | Point d'entrée | Usage recommandé |
| --- | --- | --- |
| **Fluent DSL** | `builder.createCollection('orders', (c) => { ... })` | Migrations et tests TypeScript écrits à la main (style par défaut dans ce guide) |
| **Object DSL** | `builder.createCollection('orders', { fields: [...], indexes: [...] })` | Objets de configuration, charges utiles d'API ou définitions de tables générées dynamiquement |
| **Operation DSL** | `builder.apply(operations, options)` | Plans de modification nécessitant une sérialisation, des prévisualisations `dryRun` par lots et un audit |

## Créer, modifier et supprimer des tables

Toutes les méthodes de mutation de `CollectionBuilder` sont asynchrones, renvoient `Promise<BuilderResult>` et acceptent des options d'exécution facultatives en dernier paramètre :

| Méthode | Description |
| --- | --- |
| `createCollection(name, input, options?)` | Crée une table unique et synchronise les métadonnées ; passez `{ ifNotExists: true }` pour ignorer l'opération si la table existe déjà (ne réconcilie pas une table existante avec la nouvelle définition) |
| `createCollections(items, options?)` | Crée plusieurs tables en un seul appel dans l'ordre du tableau ; **n'effectue pas de tri topologique automatique**, de sorte que les tables parentes référencées par des clés étrangères doivent apparaître en premier |
| `alterCollection(name, input, options?)` | Applique plusieurs modifications à une table existante en un seul appel : ajout, modification ou suppression de colonnes, ajout ou suppression d'index et de contraintes, ou mise à jour du verrouillage optimiste |
| `dropCollection(name, options?)` | Supprime la table physique et retire ses métadonnées (`impact` est marqué `destructive`) ; accepte `{ ifExists: true }` |
| `renameCollection(oldName, newName, options?)` | Renomme une table standard ; ne prend pas en charge les vues et refuse de s'exécuter s'il existe des références externes ou si les métadonnées complémentaires ne peuvent pas être migrées de manière atomique |
| `hasCollection(name)` / `getCollection(name)` | Vérifie si une Collection existe ou lit un instantané de sa définition complète actuelle (à utiliser avec parcimonie, par exemple pour assurer la transition d'anciens noms d'index générés automatiquement) |
| Méthodes raccourcies à changement unique | Appelez directement `addField`, `alterField`, `dropField`, `addIndex`, `dropIndex`, `addConstraint` ou `dropConstraint` sans les encapsuler dans `alterCollection()` |
| `apply(operations, options?)` | Exécute ou prévisualise un lot structuré de `CollectionOperation[]` ; toutes les méthodes de haut niveau délèguent en interne à `apply()` |

### Exemple de création de table et d'attributs de Collection

Le builder par fonction de rappel prend en charge `naming({ underscored?, tablePrefix? })`, `dbSchema(schema)`, `title(text)`, `description(text)` et `optimisticLock(field)` (pris en charge uniquement sur les tables standard, où le champ spécifié doit être un **`integer` ou `bigInt` non nul**) :

```ts
await builder.createCollection('orders', (collection) => {
  collection.title('Commandes');
  collection.increments('id');
  collection.string('orderNo', { length: 64 }).notNull().unique({
    name: 'uk_orders_order_no',
  });
  collection.decimal('amount', { precision: 12, scale: 2 }).notNull().defaultTo(0);
  collection
    .enum('status', { values: ['draft', 'paid', 'cancelled'] })
    .notNull()
    .defaultTo('draft');
  collection.boolean('isUrgent').notNull().defaultTo(false);
  collection.json('metadata').nullable();
  collection.integer('version').notNull().defaultTo(1);
  collection.optimisticLock('version');
  collection.datetimeTz('createdAt').notNull();

  collection.index(['status', 'createdAt'], {
    name: 'idx_orders_status_created_at',
  });
});
```

### Méthodes spécifiques à la modification

À l'intérieur d'un callback `alterCollection()`, l'appel aux méthodes de champ, aux méthodes de relation ou à `index()`, `unique()`, `foreignKey()` et `primary()` **ajoute** toujours de nouveaux éléments. Utilisez les méthodes suivantes pour modifier ou supprimer des éléments existants :

```ts
await builder.alterCollection('orders', (collection) => {
  collection.datetimeTz('paidAt').nullable();
  collection.alterField('amount', { precision: 14, scale: 2 });
  collection.dropFields('legacyCode'); // Pour un seul champ, dropField('legacyCode') fonctionne aussi
  collection.index(['paidAt'], { name: 'idx_orders_paid_at' });
  collection.dropIndex('idx_orders_old');
  collection.dropConstraint('uk_orders_legacy');
  collection.clearOptimisticLock(); // Désactive le verrouillage optimiste si nécessaire
});
```

- Lors de la suppression d'une relation qui ne possède pas de colonne physique (`hasOne`, `hasMany`, `belongsToMany`, ou un `belongsTo` réutilisant une colonne scalaire existante), `dropField` supprime uniquement les métadonnées et n'émet pas de `DROP COLUMN`.
- `CollectionBuilder` **ne dispose pas de méthode autonome `renameField`**. Pour le modèle de migration en trois étapes permettant de renommer un champ ou d'ajouter une colonne non nulle à une table déjà remplie, consultez [Migrations de base de données](migrations.md).

### Options d'exécution, prévisualisations et limites

```ts
// Prévisualise le SQL, les avertissements multi-bases et l'impact destructif avec dryRun sans modifier la base
const preview = await builder.apply(operations, {
  dryRun: true,
  previewSql: true,
  strict: true,
});
console.log(preview.sql, preview.warnings, preview.impact);

// Exécute réellement après validation ; strict: true lève immédiatement une erreur en cas de rétrogradation de capacité multi-bases
await builder.apply(operations, { strict: true });
```

- **Options courantes** : `dryRun` (compile et planifie sans modifier la base de données ; ne lève pas d'erreur même lorsque `strict: true` est activé), `previewSql` (renvoie un tableau des instructions DDL générées), `strict` (lève `UnsupportedCapabilityError` en cas de rétrogradation ou d'omission de capacité lors de l'exécution réelle ; ce n'est pas un interrupteur de confirmation de suppression, vérifiez donc `result.impact` pour les changements destructifs), ainsi que `ifNotExists` / `ifExists`.
- **Limites transactionnelles** : `builder` ne démarre pas de transaction lui-même. Pour exécuter du DDL dans une transaction en dehors d'une migration, utilisez `db.transaction(async (tx) => { await tx.builder.createCollection(...); })`.
- **Restriction des connexions externes** : exécuter du DDL réel sur une connexion configurée avec `schemaManagement: 'external'` lève `SchemaManagementNotAllowedError`. Pour intégrer des bases de données externes existantes, consultez [Connecter des bases de données externes](external-databases.md).

## Types de champs et modificateurs

Choisissez des types de champs portables en fonction de la sémantique métier plutôt que de deviner des méthodes raccourcies inexistantes issues d'autres ORM.

### Raccourcis non pris en charge (à ne pas deviner)

| Syntaxe non prise en charge | Syntaxe NocoBase 3 correcte |
| --- | --- |
| `collection.timestamp()` | Utilisez `datetimeTz()` pour un instant exact, ou `datetime()` pour une date-heure calendaire locale |
| `collection.timestamps()` | Déclarez explicitement les champs `createdAt` et `updatedAt` |
| `collection.bigIncrements()` | Utilisez `collection.bigInt('id').primary().autoIncrement()` |
| `collection.binary()` | Utilisez `collection.blob()` |
| `collection.jsonb()` | Utilisez `collection.json()`, ou `collection.native('col', 'jsonb')` uniquement si le projet est lié exclusivement à PostgreSQL |

### Référence rapide des 19 types de champs scalaires

En plus des méthodes raccourcies ci-dessous, vous pouvez utiliser `collection.field({ name, type, ... })` et continuer à chaîner les modificateurs :

| Groupe | Méthode et signature | Usage et remarques |
| --- | --- | --- |
| **Auto-incrément et entiers** | `increments(name)` | Clé primaire entière auto-incrémentée ; **`name` est obligatoire** (ne prend pas `id` par défaut) et définit toujours la clé primaire et l'auto-incrément |
| | `integer(name)` | Entier signé sur 32 bits, adapté aux compteurs, ordres de tri ou clés étrangères standard |
| | `bigInt(name)` | Grand entier sur 64 bits, adapté aux identifiants Snowflake ; combinez-le avec `.primary().autoIncrement()` pour obtenir une clé primaire auto-incrémentée sur 64 bits |
| **Décimaux** | `decimal(name, { precision?, scale? })` | Décimal exact à virgule fixe ; **utilisez-le systématiquement pour les montants monétaires et les taux de taxe**, en spécifiant explicitement `precision` et `scale` |
| | `float(name)` / `double(name)` | Nombres à virgule flottante approchés en simple ou double précision, réservés aux coordonnées, poids ou valeurs tolérant les erreurs d'arrondi |
| **Texte et énumération** | `string(name, { length? })` | Chaîne courte de longueur variable ; longueur par défaut `255` |
| | `char(name, { length })` | Chaîne de longueur fixe ; **`length` est un entier positif obligatoire**. La gestion des espaces en fin de chaîne varie selon les bases de données : préférez `string()` pour le texte général |
| | `text(name)` | Corps de texte long ; OceanBase ne prend pas en charge les valeurs par défaut sur les colonnes `TEXT`, évitez donc `defaultTo()` sur `text()` pour garantir la portabilité multi-bases |
| | `enum(name, { values, length? })` | Énumération logique sur un ensemble fixe de chaînes, stockée physiquement comme colonne de chaîne et strictement validée dans la couche Repository |
| **Booléen** | `boolean(name)` | Valeur booléenne ; `.notNull().defaultTo(false)` est recommandé. Repository accepte strictement `true` ou `false` sans conversion implicite de `1`/`0` |
| **Date et heure** | `date(name)` | Date calendaire uniquement (sans heure ni fuseau horaire), renvoie `YYYY-MM-DD` |
| | `time(name)` | Heure de la journée uniquement (sans date ni fuseau horaire), renvoie `HH:mm:ss.SSS` |
| | `datetime(name)` | Date et heure calendaires locales (sans fuseau horaire), renvoie `YYYY-MM-DDTHH:mm:ss.SSS` |
| | `datetimeTz(name)` | Instant exact (normalisé en UTC), renvoie `YYYY-MM-DDTHH:mm:ss.SSSZ`, adapté à `createdAt` et aux horodatages similaires |
| **Structuré et autres** | `json(name)` | Document JSON structuré ; accepte des objets ou des tableaux dans `defaultTo()` (OceanBase ne prend pas en charge les valeurs par défaut JSON, elles sont donc ignorées avec un avertissement) |
| | `blob(name, { length? })` | Petites données binaires ; utilisez [Stockage de fichiers](../server/file-storage.md) pour les fichiers volumineux tels que les images et les pièces jointes |
| | `uuid(name)` | Identifiant UUID, adapté aux clés primaires distribuées ou aux clés d'idempotence |
| | `native(name, nativeType, options?)` | Déclare un type SQL natif d'une base de données (tel que `inet` ou `jsonb` sous PostgreSQL) ; les dialectes qui ne le prennent pas en charge (comme SQLite) émettent un avertissement et le rétrogradent vers un type portable (`text` par défaut) |

Portez une attention particulière à trois règles lors de l'utilisation des types de champs sensibles :

- **Règles pour `enum`** : `values` doit contenir entre 1 et 256 chaînes distinctes non vides, et `defaultTo()` doit correspondre à un membre valide. La version actuelle **interdit d'utiliser `enum` comme clé primaire, colonne de contrainte d'unicité, colonne auto-incrémentée ou clé de jointure de relation**, et ne prend pas en charge le tri direct ni `min`/`max` dans Repository. Lors de l'évolution d'un enum via `alterField`, seuls l'ajout de nouveaux membres et la réorganisation des membres existants sont autorisés ; les membres existants ne peuvent pas être supprimés ni renommés directement.
- **Règles pour les dates et heures** : les colonnes temporelles utilisent uniformément une précision à la milliseconde sur 3 chiffres et acceptent les années `1000–9999`. La version actuelle **n'autorise aucun des quatre types temporels comme clé de jointure de relation**, et Oracle n'autorise pas `datetimeTz` comme clé primaire ou colonne de contrainte d'unicité.
- **Correspondance des clés étrangères multi-bases** : sur MySQL et OceanBase, `increments()` génère `int unsigned`. Chaînez toujours `.unsigned()` sur les colonnes de clé étrangère entières qui y font référence, sinon la création de la clé étrangère échoue avec une erreur d'incompatibilité de type.

### Modificateurs chaînables courants

Chaque méthode de déclaration de champ scalaire prend en charge les modificateurs chaînables suivants :

| Groupe | Modificateurs | Description |
| --- | --- | --- |
| **Clé primaire et numérique** | `primary(options?)`, `autoIncrement()`, `unsigned()` | Déclare une clé primaire sur une seule colonne, une colonne auto-incrémentée ou une colonne numérique non signée (utilisez `collection.primary([...])` au niveau de la table pour les clés primaires composites) |
| **Nullabilité et valeurs par défaut** | `notNull()`, `nullable()`, `defaultTo(value)` | Configure la nullabilité et les valeurs par défaut physiques ; appliquez le modèle de migration en trois étapes pour ajouter une colonne non nulle à une table déjà peuplée |
| **Unicité et index** | `unique(options?)`, `index(options?)` | Crée une contrainte d'unicité ou un index de requête sur une colonne unique, avec prise en charge d'options telles que `name` et `predicate` |
| **Clé étrangère physique uniquement** | `references({ collection, field \| fields })` | **Crée uniquement une clé étrangère physique en base de données sans enregistrer de relation Repository** ; son appel sur un champ de relation lève une erreur |
| **Métadonnées et options de dialecte** | `title(text)`, `description(text)`, `dbComment(text)`, `db(options)` | Les deux premiers inscrivent des métadonnées au niveau applicatif ; les deux derniers inscrivent des commentaires de colonne physiques ou des options d'extension spécifiques au dialecte |

### Correspondance des types physiques multi-bases

Le tableau ci-dessous présente les types de colonnes physiques compilés par le Builder sur l'ensemble des bases de données open source et commerciales (KingbaseES s'aligne sur PostgreSQL et OceanBase sur MySQL) :

| Type logique | SQLite | PostgreSQL / KingbaseES<br><span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span> | MySQL / OceanBase<br><span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span> | SQL Server | Oracle | Dameng<br><span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span> |
| --- | --- | --- | --- | --- | --- | --- |
| `increments` | `integer primary key autoincrement` | `serial primary key` | `int unsigned auto_increment primary key` | `int identity(1,1) primary key` | `integer generated by default as identity` | `integer identity(1,1) primary key` |
| `bigInt` + `autoIncrement` | `integer primary key autoincrement` | `bigserial` | `bigint unsigned auto_increment` | `bigint identity(1,1)` | `number(20, 0) generated by default as identity` | `bigint identity(1,1)` |
| `integer` | `integer` | `integer` | `int` | `int` | `number(10, 0)` | `integer` |
| `bigInt` | `bigint` | `bigint` | `bigint` | `bigint` | `number(18, 0)` | `bigint` |
| `decimal(p, s)` | `float` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` |
| `float` | `float` | `real` | `float(8, 2)` | `float` | `binary_float` | `binary_float` |
| `double` | `float` | `double precision` | `double` | `float` | `binary_double` | `binary_double` |
| `string(n)` | `varchar(n)` | `varchar(n)` | `varchar(n)` | `nvarchar(n)` | `varchar2(n)` | `varchar(n)` |
| `char(n)` | `char(n)` | `char(n)` | `char(n)` | `nchar(n)` | `char(n char)` | `char(n)` |
| `text` | `text` | `text` | `text` | `nvarchar(max)` | `clob` | `clob` |
| `enum(n)` | `varchar(n)` | `varchar(n)` | `varchar(n)` | `nvarchar(n)` | `varchar2(n char)` | `varchar(n)` |
| `boolean` | `boolean` | `boolean` | `boolean` (`tinyint(1)`) | `bit` | `number(1, 0)` (avec contrôle `0`/`1`) | `number(1, 0)` |
| `date` | `text` | `date` | `date` | `date` | `date` | `date` |
| `time` | `text` | `time(3)` | `time(3)` | `time(3)` | `varchar2(18)` | `time(3)` |
| `datetime` | `text` | `timestamp(3) without time zone` | `datetime(3)` | `datetime2(3)` | `timestamp(3)` | `timestamp(3)` |
| `datetimeTz` | `text` | `timestamp(3) with time zone` | `datetime(3)` | `datetimeoffset(3)` | `timestamp(3) with time zone` | `timestamp(3) with time zone` |
| `json` | `json` | `json` | `json` | `nvarchar(max)` | `varchar2(4000)` (avec contrôle `is json`) | `clob` |
| `blob` | `blob` | `bytea` | `blob` | `varbinary(max)` | `blob` | `blob` |
| `uuid` | `char(36)` | `uuid` | `char(36)` | `uniqueidentifier` | `char(36)` | `char(36)` |

## Contraintes et index au niveau de la table

Utilisez les **contraintes** (`primary`, `unique`, `foreignKey`) pour garantir l'intégrité des données et les **index** (`index`) pour optimiser les performances de requête. Spécifiez un `name` explicite pour les contraintes et index clés dans les migrations de production afin de rendre les retours en arrière et les suppressions prévisibles :

```ts
await builder.createCollection('orderItems', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('lineNo').notNull();
  collection.string('sku', { length: 64 }).notNull();
  collection.datetimeTz('deletedAt').nullable();

  // Clé primaire composite
  collection.primary(['orderId', 'lineNo'], { name: 'pk_order_items' });

  // Clé étrangère physique
  collection.foreignKey('orderId', {
    references: { collection: 'orders', fields: ['id'] },
    name: 'fk_order_items_order',
    onDelete: 'cascade',
  });

  // Index unique partiel : impose l'unicité du sku par commande uniquement pour les lignes non supprimées
  collection.unique(['orderId', 'sku'], {
    name: 'uk_order_items_active_sku',
    predicate: { deletedAt: { $is: null } },
  });

  // Index de requête composite
  collection.index(['sku', 'deletedAt'], { name: 'idx_order_items_sku' });
});
```

Principales limites multi-bases :

- **Index uniques partiels vs index partiels standard** : `predicate` prend en charge l'égalité ainsi que `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$notNull` et `$is`. Sur les bases qui ne prennent pas en charge les index partiels (telles que MySQL, Oracle, Dameng et OceanBase), **`predicate` sur un `index` standard se rétrograde en index complet sur toute la table** (`warning`), tandis qu'**une contrainte `unique` partielle est purement et simplement ignorée** (avertissement `unsafe`). Tenez-en compte avec soin dans les projets multi-bases.
- **Différences sur les clés étrangères physiques** : `references.fields` est obligatoire et doit correspondre au nombre de champs de la liste locale `fields`. Oracle ne prend pas en charge `ON UPDATE` et n'émet que `'cascade'` et `'set null'` pour `ON DELETE` ; SQL Server et Dameng convertissent automatiquement `'restrict'` en `'NO ACTION'`.
- **Contraintes différables (`deferrable`)** : prises en charge uniquement sur PostgreSQL, KingbaseES et Oracle ; les autres bases les rétrogradent en contraintes standard.
- **Contraintes de vérification (`CHECK`)** : ne sont pas compilées en SQL physique dans la version actuelle (ignorées avec un avertissement `unsafe` à l'exécution). Placez la validation des plages de valeurs métier dans des schémas Zod côté service ou dans `enum()` ; lorsqu'une contrainte `CHECK` physique est véritablement indispensable, ajoutez-la en SQL brut dans une migration ciblant la base concernée.

## Champs de relation

Les champs de relation enregistrent les associations métier entre Collections dans les métadonnées complémentaires afin que [Lire et écrire avec Repository](repositories.md) puisse prendre en charge `include`, le filtrage relationnel et les écritures de relations imbriquées. **Aucune clé de relation ne possède de valeur par défaut ni n'est déduite des noms de champs ; chaque clé requise doit être déclarée explicitement.**

### Clés requises et comportement des quatre types de relations

| Type de relation | Clés requises (tous des noms logiques) | Crée une colonne locale | Crée un index par défaut | Crée une clé étrangère physique par défaut |
| --- | --- | --- | --- | --- |
| `belongsTo` | `foreignKey` (table courante), `targetKey` (table cible) | Oui, si aucune colonne scalaire du même nom n'a été déclarée au préalable | Oui (désactivable avec `.index(false)`) | Non (activable avec `.constraints(true)`) |
| `hasOne` | `sourceKey` (table courante), `foreignKey` (table cible) | Non | Non | Non |
| `hasMany` | `sourceKey` (table courante), `foreignKey` (table cible) | Non | Non | Non |
| `belongsToMany` | `sourceKey` (table courante), `targetKey` (table cible), `through` (table de jonction), `foreignKey` (table de jonction → table courante), `otherKey` (table de jonction → table cible) | Non | Non | Non |

### Exemples de déclaration

- **`belongsTo`** : déclarez d'abord explicitement la colonne scalaire de clé étrangère, puis associez la relation afin de conserver un contrôle total sur le type de colonne, la nullabilité et `unsigned`. Si vous laissez `belongsTo` créer automatiquement la colonne, vous devez appeler explicitement `.foreignKeyType(...)` :

```ts
await builder.createCollection('orders', (collection) => {
  collection.increments('id');
  collection.integer('customerId').unsigned().notNull();

  collection
    .belongsTo('customer', 'customers')
    .foreignKey('customerId')
    .targetKey('id')
    .constraints(true)
    .onDelete('restrict');
});
```

- **`hasOne` et `hasMany`** : inscrivent uniquement des métadonnées de relation sans créer de colonnes sur la table courante ; `foreignKey` désigne le champ sur la table cible :

```ts
await builder.createCollection('customers', (collection) => {
  collection.increments('id');
  collection.string('name', { length: 120 }).notNull();

  collection.hasOne('profile', 'customerProfiles').sourceKey('id').foreignKey('customerId');
  collection.hasMany('orders', 'orders').sourceKey('id').foreignKey('customerId');
});
```

- **`belongsToMany`** : ne crée pas automatiquement la table de jonction. Créez d'abord explicitement la table de jonction (une contrainte d'unicité sur la paire de clés est recommandée), puis déclarez la relation plusieurs-à-plusieurs :

```ts
await builder.createCollection('orderTags', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('tagId').unsigned().notNull();
  collection.string('note', { length: 120 }).nullable();
  collection.unique(['orderId', 'tagId'], { name: 'uk_order_tags_pair' });
});

await builder.alterCollection('orders', (collection) => {
  collection
    .belongsToMany('tags', 'tags')
    .sourceKey('id')
    .targetKey('id')
    .through('orderTags')
    .foreignKey('orderId')
    .otherKey('tagId');
});
```

Les deux côtés d'une jointure de relation doivent appartenir à la même famille de types (tous deux numériques ou tous deux de type chaîne, à l'exclusion des champs `enum` et temporels), et vous ne devez jamais appeler `references()` sur un champ de relation. Utilisez `db.connection('main').collections.validateRelations()` pour vérifier l'intégrité des relations dans l'ensemble de la base de données.

## Vues et vues matérialisées

`CollectionBuilder` permet de mapper des vues standard (`createViewCollection` / `replaceViewCollection`) et des vues matérialisées (`createMaterializedViewCollection` / `refreshMaterializedViewCollection`) en Collections résolubles :

```ts
// 1. Vue standard : privilégiez as() structuré afin que les noms physiques soient compilés selon les règles de nommage de la table source
await builder.createViewCollection('paidOrders', (view) => {
  view.title('Commandes payées');
  view.integer('id');
  view.string('orderNo');
  view.decimal('amount', { precision: 12, scale: 2 });

  view.as((query) =>
    query.from('orders').select('id', 'orderNo', 'amount').where('status', '=', 'paid'),
  );
});

// 2. Vue matérialisée (utilisez asRaw lorsque le dialecte cible est fixe et que le DSL structuré ne peut pas exprimer des jointures ou agrégations)
await builder.createMaterializedViewCollection('dailySales', (view) => {
  view.date('saleDate');
  view.decimal('totalAmount', { precision: 14, scale: 2 });
  view.refresh({ strategy: 'manual' });
  view.asRaw('select sale_date, sum(amount) as total_amount from orders group by sale_date');
});

// Prend en charge le rafraîchissement concurrent sur PostgreSQL / KingbaseES lorsqu'un index unique existe
await builder.refreshMaterializedViewCollection('dailySales', { concurrently: true });
```

Limites d'utilisation des vues :

- **Prise en charge des vues matérialisées** : seuls PostgreSQL, KingbaseES et Oracle prennent en charge les vues matérialisées et les opérations de rafraîchissement ; les autres bases de données les ignorent et émettent un avertissement `unsafe`.
- **Pas de renommage ni de `dropViewCollection`** : `renameCollection()` rejette les vues, et `dropCollection()` se compile en `DROP TABLE`. Pour supprimer une vue dans une migration, exécutez `DROP VIEW` ou `DROP MATERIALIZED VIEW` via le client sous-jacent et nettoyez ses métadonnées.
- **Limitation liée aux vues brutes** : dès qu'une vue `asRaw` existe dans la base de données, `renameCollection()` refuse par prudence de renommer les autres tables, car les dépendances SQL ne peuvent pas être analysées statiquement.

## Capacités multi-bases et commandes de cache local

### Matrice des capacités des bases de données

À l'exécution, lisez `db.connection('main').capabilities` pour inspecter les 10 indicateurs de capacité de schéma de la connexion courante :

| Indicateur de capacité | SQLite | PostgreSQL | MySQL / MariaDB | SQL Server | Oracle | Dameng<br><span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span> | KingbaseES<br><span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span> | OceanBase<br><span class="edition-badge professional" title="Disponible dans les éditions Professional et Enterprise">Professional+</span> |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `schemas` | Non | Oui | Non | Oui | Oui | Non | Oui | Non |
| `views` | Oui | Oui | Oui | Oui | Oui | Oui | Oui | Oui |
| `replaceView` | Oui | Oui | Oui | Oui | Oui | Oui | Oui | Oui |
| `materializedViews` | Non | Oui | Non | Non | Oui | Non | Oui | Non |
| `refreshMaterializedViews` | Non | Oui | Non | Non | Oui | Non | Oui | Non |
| `foreignKeys` | Oui | Oui | Oui | Oui | Oui | Oui | Oui | Oui |
| `deferrableConstraints` | Non | Oui | Non | Non | Oui | Non | Oui | Non |
| `partialIndexes` | Oui | Oui | Non | Oui | Non | Non | Oui | Non |
| `nativeTypes` | Non | Oui | Oui | Oui | Oui | Oui | Oui | Oui |
| `comments` | Non | Oui | Oui | Oui | Oui | Oui | Oui | Oui |

Par défaut, le Builder applique une stratégie **d'avertissement d'abord** : lorsqu'il rencontre une fonctionnalité non prise en charge par la base cible, il consigne les détails de rétrogradation ou d'omission dans `BuilderResult.warnings` (par exemple, les commentaires, les contraintes différables, les index partiels standard et les types `native` se rétrogradent sans danger avec une gravité `warning`, tandis que les éléments qui ne peuvent pas se rétrograder en sécurité — comme les contraintes `unique` partielles, les contraintes `CHECK` et les vues matérialisées — sont ignorés avec une gravité `unsafe`). Passez `{ strict: true }` dans les migrations critiques ou en CI pour lever `UnsupportedCapabilityError` et bloquer l'exécution au moindre avertissement.

### Commandes de cache local et gestionnaires d'exécution

Après l'exécution de `pnpm nocobase db apply` sur une connexion gérée, NocoBase rafraîchit automatiquement les fichiers de cache local dans `database/<connection>/collections/` (artefacts générés ; ne les modifiez pas manuellement). Commandes courantes d'inspection et de dépannage :

```bash
# Vérifie que le cache local des Collections correspond à la base de données actuelle
pnpm nocobase collections generate --connection main --check

# Régénère le cache local des Collections
pnpm nocobase collections generate --connection main

# Diagnostique la résolution des Collections, les conflits de nommage, les métadonnées orphelines et les problèmes de relations
pnpm nocobase collections doctor --connection main
```

Lorsque du code serveur doit lire ou maintenir des métadonnées par programmation (sans exécuter de DDL), une connexion fournit trois gestionnaires en couches (la connexion restreinte dans les migrations et les données initiales omet les deux premiers) :

- **`connection.collections`** : lit les définitions complètes fusionnées (structure physique + métadonnées) par nom logique (`get()`, `list()`, `validateRelations()`, `diagnose()`). Appelez `refresh()` lorsque des outils externes modifient directement la base de données.
- **`connection.collectionMetadata`** : lit et écrit les métadonnées complémentaires (telles que les titres, descriptions, relations et compléments de types logiques, avec contrôle de concurrence optimiste via `expectedRevision`) sans altérer la structure de table physique.
- **`connection.schemaInspector`** : inspecte directement en lecture seule la structure physique sous-jacente de la base de données par nom de table physique et schéma physique.

## Étapes suivantes

- [Migrations de base de données](migrations.md) : organiser la création de Collections, les modifications et les rattrapages de données dans des tâches de migration suivies
- [Lire et écrire avec Repository](repositories.md) : effectuer les opérations CRUD métier et le filtrage par autorisation à l'aide des Collections, énumérations, champs temporels et relations définis
- [Connexions et dialectes de base de données](connections-and-dialects.md) : configurer les pilotes de base de données, les paramètres de connexion et les versions requises
- [Connecter des bases de données externes](external-databases.md) : configurer des bases de données gérées supplémentaires ou rédiger des correspondances de nommage et des métadonnées pour des bases externes existantes
