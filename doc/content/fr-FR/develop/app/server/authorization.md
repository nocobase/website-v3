---
title: Autorisation
metaDescription: "Déclarez des permissions unifiées par ressource et par action dans NocoBase 3 avec @nocobase/app-plugin-authorization, liez des politiques Repository mono- et multi-tables, configurez les règles de données à quatre couches, contrôlez l'accès des clés API et des agents, et étendez les rôles, sujets et contrôles statiques."
---

NocoBase 3 sépare « peut accéder à une page » de « peut appeler un endpoint et agir sur des lignes et champs précis » au sein d'un seul modèle d'autorisation unifié. L'évaluation des permissions est prise en charge par `@nocobase/authorization` et `@nocobase/app-plugin-authorization`, tandis que les règles de données par ligne s'appliquent conjointement grâce à trois plugins de règles de données préinstallés.

> [!TIP]
> Pour gérer les rôles, les jeux de permissions et les règles de données depuis l'interface d'administration, consultez [Rôles et permissions](../../../manual/foundation/roles-and-permissions.md). Pour la vérification d'identité côté serveur et les gardes de connexion à quatre niveaux, consultez [Authentification](authentication.md). Pour les gardes de routes frontend et la visibilité des boutons avec `useCan()`, consultez [Authentification et autorisation](../client/auth.md).

## Modèle principal et câblage de la configuration

### Accès aux pages, accès aux actions et quatre identités d'appelant

L'autorisation s'articule autour de deux types de références (issus de `@nocobase/authorization/core`) :

- **Accès aux pages (`pageAccess('<key>')`)** : contrôle la visibilité dans les menus et l'entrée sur les routes frontend (`page:<key>/access`), et **n'accorde jamais aucune permission sur une API de données backend**.
- **Accès aux actions (`actionAccess('<resource>', '<action>')`)** : contrôle les actions métier côté serveur, les tables lisibles et modifiables, les listes blanches de champs autorisés et les périmètres de données par ligne.

Chaque déclaration d'action est interprétée selon trois dimensions : la zone propriétaire (`surface` : `app`, `settings` ou portail `portalSurface(id)`), la liaison de table de données (`collection` / `collections`) et le niveau de risque (`risk` : `normal`, `sensitive`, `high`). Les permissions effectives des quatre identités d'appelant sont évaluées comme suit :

| Type d'identité | Règle d'évaluation des permissions | Frontière clé |
| --- | --- | --- |
| **Session de connexion humaine** | Union de tous les jeux de permissions des rôles attribués + règles de données à quatre couches | Détenir le rôle protégé `root` contourne les quatre couches de règles de données (tout en restant soumis à `surface.beforeAuthorize`) |
| **Clé API personnelle à portée limitée** | Permissions actuelles de l'appelant ∩ actions et périmètres d'objets sélectionnés sur la clé | Ne peut appeler que les endpoints activant explicitement `auth.required({ scopedKeys: true })` |
| **Clé API système (compte de service)** | Jeux de permissions liés à la clé système | Ne prend en charge que `allRecords` ou des périmètres explicites de liste d'objets `records` ; aucun périmètre personnel tel que « enregistrements dont je suis propriétaire » |
| **Agent intégré (`runToken`)** | Mode suivi de l'appelant par défaut (`caller_business`) ou mode `custom` | En mode suivi de l'appelant, les actions `normal` et **`sensitive`** hors `settings` sont incluses par défaut ; seuls `surface === 'settings'`, `risk === 'high'` et `humanOnly` sont exclus. Le mode `custom` suit les sélections explicites et `agentDefault` |

### Activer les plugins de règles de données dans server/config/authorization.ts

Les trois plugins de règles de données (`app-plugin-authz-default-access`, `app-plugin-authz-sharing-rules`, `app-plugin-authz-restriction-rules`) sont préinstallés dans le modèle par défaut et enregistrés dans `server/plugins.ts`, mais **l'enregistrement des plugins seuls ne les active pas** ; vous devez également les assembler dans le tableau `plugins` de `server/config/authorization.ts` :

```ts
// server/config/authorization.ts
import { defaultAccess } from '@nocobase/app-plugin-authz-default-access/server';
import { restrictionRules } from '@nocobase/app-plugin-authz-restriction-rules/server';
import { sharingRules } from '@nocobase/app-plugin-authz-sharing-rules/server';
import { type AuthorizationConfig } from '@nocobase/app-plugin-authorization/server';
import {
  defineAppConfig,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

const authorization: AppConfigFactory<AuthorizationConfig> = defineAppConfig(
  (_runtime) => ({
    permissionSets: { rootSet: 'root', defaultSet: 'member' },
    plugins: [defaultAccess(), sharingRules(), restrictionRules()],
  }),
);

export default authorization;
```

- `rootSet: 'root'` désigne le jeu de permissions super-administrateur protégé (ne peut pas être défini sur `'member'`).
- Lorsque `defaultSet` vaut `'member'`, le système ne le traite pas comme un repli global implicite ; à la place, `auth.addUserInitializer` attribue automatiquement le rôle `member` à chaque nouvel utilisateur humain créé (en ignorant les comptes de service ayant `user.kind === 'service'`).

## Déclarer les ressources, les actions et les règles de relation

### Constantes d'accès partagées et migration des anciennes permissions

Créez dans votre application un module partagé sans effet de bord (tel que `shared/access.ts`) afin d'exporter de façon centralisée les constantes de pages et d'actions pour les routes frontend et backend, les gardes et les données initiales (Seeds) :

```ts
// shared/access.ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_UPDATE = actionAccess('orders', 'update');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
export const QUOTES_SUBMIT = actionAccess('sales.quotes', 'submit');
```

Lorsque vous renommez d'anciennes actions ou mettez à niveau des permissions existantes, déclarez `legacyAliases` sur la définition de ressource et associez-le à `defineAuthorizationMigrationV1` exporté depuis `@nocobase/app-plugin-authorization/server` pour migrer les autorisations enregistrées sans révoquer les rôles existants.

### Trois niveaux de déclaration de ressources

Résolvez `authorizationToken` (`@nocobase/app-plugin-authorization/server`) dans `boot()` d'un provider serveur et choisissez l'un des trois niveaux de déclaration dans `authz.resources.define(...)` selon la complexité de liaison aux données :

| Niveau de déclaration | Syntaxe de liaison | Usages adaptés et frontières |
| --- | --- | --- |
| **Interrupteur de capacité sans table** | Omettre `collection` et `collections` ; déclarer uniquement `actions` | Commandes pures, reconstructions d'index ou interrupteurs de configuration globale |
| **Raccourci mono-collection** | `collection: '<tableName>'` au niveau racine ; les actions se mappent automatiquement par nom ou se surchargent via `on` | Ressources simples sur une seule table ; autorise tous les champs par défaut (`fields: '*'`) et désactive les écritures de relations imbriquées (`relations: false`) ; **interdit** d'écrire directement `fields`, `relations` ou `scopes` sur les actions |
| **Emplacements nommés et contrôle fin** | `collections: { <slot>: '<tableName>' }` au niveau racine, avec tableaux `scopes: [...]` par action | Actions collaboratives multi-tables, **ou actions mono-table exigeant des listes blanches explicites `fields` et des écritures imbriquées `relations`** ; ne peut pas être mélangé avec `collection` |

**Exemple de raccourci mono-collection** (`view` / `read` correspondent automatiquement à `read`, `create` / `delete` correspondent à l'opération homonyme, et les autres verbes métier correspondent par défaut à `update`, ou peuvent être précisés explicitement via `on`) :

```ts
// server/providers/sales-authorization.ts
import type { Application } from '@nocobase/app-server/application';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { ServiceProvider } from '@nocobase/service-provider';

const label = (key: string) => ({ key, ns: 'sales' });

export class SalesAuthorizationProvider extends ServiceProvider<Application> {
  readonly name = 'sales-authorization';

  boot(): void {
    const authz = this.app.container.resolve(authorizationToken);

    authz.resources.define({
      id: 'orders',
      title: label('authz.orders.title'),
      surface: 'app',
      usedOn: ['sales.orders'],
      collection: 'orders',
      recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
      actions: {
        view: {
          title: label('authz.orders.view'),
          defaultFor: ['sales.orders'],
          agentDefault: true,
        },
        create: {
          title: label('authz.orders.create'),
          requires: ['view'], // Chaînes de noms d'actions de la même ressource ; ne passez pas d'objets AccessCheck
        },
        update: {
          title: label('authz.orders.update'),
          requires: ['view'],
        },
        approve: {
          title: label('authz.orders.approve'),
          on: 'update',
          risk: 'sensitive',
          requires: ['view'],
        },
      },
    });
  }
}
```

**Exemple d'emplacements nommés et d'écriture fine de champs / relations** (lorsqu'une même opération couvre plusieurs tables ou nécessite des champs modifiables restreints et des relations imbriquées, utilisez `collections` + `objectSlot` au niveau racine + tableau `scopes` au niveau de l'action) :

```ts
authz.resources.define({
  id: 'sales.quotes',
  title: label('authz.quotes.title'),
  surface: 'app',
  collections: {
    quote: 'quotes',
    order: 'orders',
  },
  objectSlot: 'quote', // Déclaration racine servant à localiser l'enregistrement principal pour le ciblage par objet des clés API
  actions: {
    submit: {
      title: label('authz.quotes.submit'),
      risk: 'sensitive',
      scopes: [
        { slot: 'quote', on: 'update', fields: ['status'] },
        {
          slot: 'order',
          on: 'create',
          fields: ['quoteId', 'customerId', 'amount'],
          relations: {
            items: { create: { fields: ['sku', 'quantity'] } },
          },
        },
      ],
    },
  },
});
```

Lorsque vous activez des écritures `relations` imbriquées dans `scopes`, n'autorisez que les opérations nécessaires (par exemple `create` ou `connect: { through: { fields: ['note'] } }`) et évitez d'exposer dans `fields` des colonnes brutes de clés étrangères susceptibles de contourner les contrôles de relations.

### Surfaces, niveaux de risque, actions prérequises et conventions de nommage

- **`requires` est appliqué à l'exécution** : `requires` accepte un tableau de chaînes de noms d'actions de la même ressource (telles que `['view']`, sans cycle), et tant les vérifications d'attribution que l'autorisation à l'exécution imposent les actions prérequises. `usedOn` et `defaultFor` ne sont que des indications de regroupement et de présélection dans l'interface d'administration et n'accordent aucune permission.
- **`risk` et `humanOnly`** : marquez les opérations sensibles ou à haut risque avec `risk: 'sensitive'` ou `risk: 'high'` (aucune des deux n'est cochée par « Tout sélectionner » ni par les modèles par défaut, et `risk: 'high'` exige en plus une confirmation et reste exclue en mode agent suivi de l'appelant). `humanOnly` s'emploie uniquement pour l'accès aux pages (`page:*`) et n'est jamais détenu par une clé API ni par un agent.
- **`agentDefault` et nommage des actions** : `agentDefault` définit les actions recommandées par défaut pour les agents en mode `custom`. Privilégiez des verbes clairs et cohérents entre modules tels que `view`, `create`, `update`, `delete`, `approve`, `export` et `manage`.

## Autorisation des endpoints et politiques de données Repository

### Gardes de route et frontières des méthodes de contexte

Montez `authz.guard(action)` juste après le middleware d'authentification (passer un tableau évalue un OU ; montez plusieurs gardes séquentiellement pour un ET) afin de rejeter les appelants non autorisés avant la validation et d'exposer le contexte d'autorisation complet sur `c.var.authz` (les routes sans `guard` doivent monter `authz.middleware()` au préalable) :

| Méthode de contexte | Cas d'usage et valeur de retour | Frontières essentielles |
| --- | --- | --- |
| `c.var.authz.can(check)` | Vérifie si une action est autorisée et renvoie `boolean` | Utile pour des branchements conditionnels ou pour assembler des indicateurs de capacité dans la réponse ; ne peut pas remplacer les contrôles par ligne |
| `c.var.authz.require(check)` | **Uniquement pour les interrupteurs de capacité sans table** ; lève `403` en cas de refus | **Lève toujours `403`** sur toute action liée à `collection` / `collections` (car la décision est `conditional` et non un `permit` inconditionnel) |
| `c.var.authz.policy(check)` | Actions mono-collection (`collection`) ; renvoie `RepositoryPolicy` | Lève `403 SINGLE_COLLECTION_REQUIRED` sur des `collections` multi-tables ; `on: 'update'` / `'delete'` aligne automatiquement `read` sur le même périmètre de lignes et **exactement la même liste `fields`** ; **`on: 'create'` renvoie `read: false`** |
| `c.var.authz.policies(check)` | Actions multi-collections ou à emplacements nommés (`collections`) ; renvoie une table de politiques indexée par emplacement | Chaque emplacement suit exactement les mêmes règles d'alignement `read` que `policy()` |
| `c.var.authz.snapshot()` | Renvoie l'instantané des permissions de l'appelant courant | Destiné au rendu des menus et boutons côté frontend ; ne le considérez jamais comme un contrôle par ligne côté backend |
| `authz.for(identity)` | Tâches en arrière-plan, CLI ou contextes hors HTTP | Ne renseigne **pas** automatiquement `authenticated:*` et n'appelle pas `subjects.resolveFor(principal)` ; les appelants doivent transmettre `subjects` explicitement |

### Liaison de politiques mono-table et multi-tables

Pour les **lectures ou mises à jour mono-table sans restriction de champs**, transmettez directement `c.var.authz.policy(...)` à `repository.withPolicy(policy)` :

```ts
// Dans un gestionnaire Hono monté avec auth.required(...) et authz.guard(ORDERS_VIEW)
const policy = await c.var.authz.policy(ORDERS_VIEW);
const rows = await database
  .repository('orders')
  .withPolicy(policy)
  .findMany({ limit: 20 });
```

**Piège critique sur les mises à jour à champs restreints et les transitions d'état multi-tables** : lorsqu'un emplacement n'autorise l'écriture que sur quelques colonnes (par exemple `{ slot: 'quote', on: 'update', fields: ['status'] }`), `policies.quote.read.fields` généré par `c.var.authz.policies()` ne contient également que `['status']` (avec `relations: false`). Lire directement `draft.customerId` ou `draft.amount` via `policies.quote` lève immédiatement **`FIELD_READ_FORBIDDEN`**.

Le bon modèle consiste à **construire une politique en lecture seule bornée par `write.scope` strictement pour la validation interne de transition côté serveur** (sans jamais renvoyer cette projection brute au client), tout en gardant les écritures réelles strictement liées aux politiques d'origine `policies.quote` et `policies.order`. Pour `on: 'create'` (dont `read` vaut `false`), si `createOne()` doit relire l'enregistrement créé, composez explicitement une projection de champs autorisée :

```ts
// Dans un gestionnaire monté avec auth.required({ scopedKeys: true }) et authz.guard(QUOTES_SUBMIT)
const policies = await c.var.authz.policies(QUOTES_SUBMIT);
const quoteWrite = policies.quote.update;
if (!quoteWrite) {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'FORBIDDEN',
    domain: 'quotes',
    message: "La soumission du devis n'est pas autorisée.",
  });
}

await database.transaction(async (tx) => {
  // 1. Lire uniquement les champs nécessaires à la validation interne de transition dans le périmètre de lignes de mise à jour (ne jamais renvoyer brut à l'appelant)
  const quoteCheckRepo = tx.repository('quotes').withPolicy({
    read: {
      scope: quoteWrite === true ? true : quoteWrite.scope,
      fields: ['id', 'status', 'customerId', 'amount'],
      relations: false,
    },
    create: false,
    update: false,
    delete: false,
  });

  const draft = await quoteCheckRepo.findOne({
    filter: { id: quoteId, status: 'draft' },
  });
  if (!draft) {
    throw new ApiError({
      status: 'FAILED_PRECONDITION',
      reason: 'STATE_CONFLICT',
      domain: 'quotes',
      message: "Le devis est introuvable, hors périmètre ou n'est pas à l'état brouillon.",
    });
  }

  // 2. Lier strictement la politique d'action d'origine pour les écritures et revérifier l'état attendu dans le filtre
  await tx
    .repository('quotes')
    .withPolicy(policies.quote)
    .updateMany({
      filter: { id: quoteId, status: 'draft' },
      values: { status: 'submitted' },
    });

  // 3. Une politique de création met read à false par défaut ; attachez explicitement une projection de lecture contrôlée pour renvoyer le nouvel enregistrement
  const orderCreatePolicy = {
    ...policies.order,
    read: { scope: true, fields: ['id', 'quoteId', 'customerId', 'amount'] },
  };
  await tx.repository('orders').withPolicy(orderCreatePolicy).createOne({
    values: {
      quoteId: String(draft.id),
      customerId: String(draft.customerId),
      amount: draft.amount,
    },
  });
});
```

### Autoriser les endpoints Repository

Lorsque des routes exposent `POST /api/{name}/{action}` via `defineRepositoryApiRoutes()`, montez d'abord le middleware d'authentification sur un sous-routeur isolé, puis `authz.database.authorizeRepository(...)`, et enfin le routeur Repository généré :

```ts
// Dans defineApiRoutes<Application>(async (app) => { ... })
const routes = new Hono<AuthEnv & AuthorizationEnv>();
routes.use('*', auth.required({ scopedKeys: true }));
routes.use(
  '*',
  authz.database.authorizeRepository({
    repository: 'orders',
    resource: ORDERS_VIEW.resource, // Équivalent à { type: 'resource', id: 'orders' }
    actions: {
      findMany: 'view',
      findOne: 'view',
      count: 'view',
      exists: 'view',
      updateOne: 'update',
      deleteOne: 'delete',
    },
  }),
);
routes.route('/', await orderRepositoryRoutes.createRouter(app));
```

- `authorizeRepository()` exige que la ressource cible soit mono-collection (`collection`) et que chaque action inclue l'opération de base de données correspondante ; les endpoints omis de `actions` renvoient `403 AUTHORIZATION_DENIED`.
- **Mise en garde importante pour `createOne`** : `authorizeRepository()` invoque directement `c.var.authz.policy(...)` pour chaque action. Comme `on: 'create'` produit une politique avec `read: false`, tandis que `DefaultRepository.createOne()` vérifie la permission `read` pour relire les champs retournés, lier `createOne` directement à une action `create` simple lève **`403 READ_FORBIDDEN`** à l'exécution (et les rejeux idempotents déclenchent `403 REPLAY_FORBIDDEN`). Pour les endpoints de création impliquant une validation complexe ou une charge de retour personnalisée, privilégiez une route personnalisée dédiée `POST /orders` (voir [Routes](routes.md#écritures-idempotentes-avec-executeidempotentmutation)).

### Frontières d'isolation des sept points d'entrée backend

| Point d'entrée backend | Exigences d'autorisation et de politiques |
| --- | --- |
| API métier personnalisées | `auth.required({ scopedKeys: true })` + `authz.guard(...)` + `policy()` / `policies()` |
| API de données Repository | Middleware d'authentification + `authz.database.authorizeRepository(...)` (n'exposez que des tables métier ; n'exposez jamais de tables système) |
| Sujets temps réel (`@nocobase/realtime`) | Évaluez l'accès par abonné dans `authorize()` du sujet ou de la famille de sujets ; voir [Temps réel](realtime.md) |
| Téléversements et téléchargements privés de fichiers | Autorisez indépendamment les routes de métadonnées et les routes de contenu `<accessPath>/*` ; voir [Stockage de fichiers](file-storage.md) |
| Commandes CLI applicatives | Les outils d'exploitation locaux sur serveur sont de confiance par défaut ; utilisez explicitement `authz.for(identity)` lorsque vous agissez au nom d'un utilisateur |
| Tâches en arrière-plan et planifiées | Pas de session HTTP ; appelez explicitement `authz.for(identity)` avec `subjects` lorsque vous agissez au nom d'un utilisateur |
| Migrations et données initiales (Seeds) | Le schéma et l'initialisation de base s'exécutent dans un contexte de base de données restreint, hors du pipeline d'autorisation utilisateur |

## Périmètres par ligne et règles de données à quatre couches

### Composition des règles à quatre couches et sémantique des périmètres vides

Pour les actions liées à une table de données, le périmètre final par ligne en lecture et en écriture pour chaque branche de portée est calculé comme suit :

**Périmètre effectif = (Périmètre de rôle ∪ Accès par défaut ∪ Règles de partage) ∩ Règles de restriction ∩ Périmètre d'objet de la clé applicable**

- Détenir le jeu de permissions `root` contourne directement les quatre couches de règles de données (tout en restant contraint par `surface.beforeAuthorize`).
- **Différence entre `NO_RECORD_ACCESS` (`403`) et un périmètre évalué vide (liste vide / `404`)** : si aucune des trois couches positives ne configure de périmètre d'enregistrements, l'autorisation lève `403 NO_RECORD_ACCESS`. Si un périmètre est configuré mais s'évalue à vide pour le sujet courant (par exemple un utilisateur n'appartenant à aucun département), l'autorisation réussit avec `noRowsScope` : les listes renvoient `[]`, `count` renvoie `0` et les requêtes par identifiant renvoient `404` sans révéler l'existence éventuelle d'un enregistrement.

### Périmètres d'enregistrements intégrés et personnalisés

Quatre périmètres d'enregistrements sont intégrés : **`allRecords`**, **`recordsIOwn`** (basé sur `ownerId`), **`recordsICreated`** (basé sur `createdById`) et **`customFilter`** (prédicats scalaires sur une seule table). Les modules métier peuvent enregistrer des périmètres personnalisés dans `boot()` d'un provider à l'aide de `defineRecordAccess` de `@nocobase/authorization/core` combiné aux constructeurs de conditions de `@nocobase/app-plugin-authorization/server` :

```ts
import { defineRecordAccess } from '@nocobase/authorization/core';
import {
  anyScope,
  condition,
} from '@nocobase/app-plugin-authorization/server';

authz.recordAccess.define(
  defineRecordAccess('sales.myTeamOrders', (access) =>
    access
      .title({ key: 'authz.scopes.myTeamOrders', ns: 'sales' })
      .personal()
      .collections('orders')
      .resolver(async ({ principal }) => {
        if (principal.type !== 'user') return false;
        const deptIds = await departmentsFor(principal.id);
        return anyScope([
          condition('ownerId', '$eq', principal.id),
          ...(deptIds.length
            ? [condition('departmentId', '$in', deptIds)]
            : []),
        ]);
      }),
  ),
);
```

- Après l'enregistrement, si une ressource déclare une liste blanche `recordAccess` explicite, vous devez également ajouter `'sales.myTeamOrders'` au tableau `recordAccess` de cette ressource.
- Combinez `condition(field, op, value)`, `anyScope([...])` et `idsScope(ids)` pour construire les arbres de filtres.
- **Restriction aux colonnes scalaires directes (`assertDatabaseScope`)** : les périmètres d'enregistrements personnalisés et `customFilter` ne peuvent référencer que des **colonnes scalaires directes** de la Collection courante (`path.length === 1`), sans traversée de relations ni opérateurs JSON. Les charges `customFilter` fournies via HTTP sont de plus plafonnées à 100 nœuds et une profondeur de 8.
- Les périmètres marqués `.personal()` dépendent d'une identité humaine ; les clés API système (comptes de service) n'en tirent donc aucun accès aux lignes.

### Accès par défaut, règles de partage et règles de restriction

Les trois plugins de règles de données câblés dans `server/config/authorization.ts` imposent chacun des invariants stricts, et chaque règle peut cibler soit `{ type: 'resource', id }` (avec `scopeKey` pointant sur une branche d'action précise), soit `{ type: 'database.collection', id }` (sans `scopeKey`, couvrant toutes les branches d'action de cette table) :

| Plugin | Composition | Invariants clés |
| --- | --- | --- |
| `@nocobase/app-plugin-authz-default-access` | Union positive (`expand`) | Non lié à un sujet (`bySubject: false`), autorise `allRecords` ; **au plus une règle par cible** (tout doublon renvoie `409 DEFAULT_ACCESS_CONFLICT`) |
| `@nocobase/app-plugin-authz-sharing-rules` | Union positive (`expand`) | Par sujet (`bySubject: true`), **interdit `allRecords`** (`allowAll: false`) ; la création HTTP requiert au moins un sujet validé par `SubjectType.filterShareable` |
| `@nocobase/app-plugin-authz-restriction-rules` | Intersection stricte (`restrict`) | Par sujet (`bySubject: true`), autorise `allRecords` ; l'expression de la règle décrit la **liste blanche positive des enregistrements encore autorisés** (et non un filtre d'exclusion) |

## Clés API et agents intégrés à l'application

### Clés à portée limitée, périmètre par objet et modèles

- **Opt-in de route** : les endpoints ouverts aux clés à portée limitée ou aux agents doivent utiliser `auth.required({ scopedKeys: true })` ; les endpoints personnels de sécurité et de préférences continuent d'empiler `requireSignInSession()`.
- **Ciblage au niveau objet (`authz.credentials.objectSources.add`)** : pour restreindre la portée à des enregistrements précis dans l'éditeur de clés API, enregistrez une `CredentialObjectSource` par identifiant de ressource. Sa méthode `list({ identity, search?, ids? })` filtre les candidats visibles par l'émetteur avec `await authz.for(identity).policy(ORDERS_VIEW)` et renvoie un tableau minimal `{ id, title, description? }` (**sans paramètres de pagination et sans `total`**). Les ressources multi-tables doivent déclarer `objectSlot` au niveau racine ; sinon le ciblage par objet échoue en sécurité (fail-closed).
- **Modèles de permissions (`authz.credentials.templates.add`)** : prédéfinissez des modèles en lecture seule ou limités à certaines actions pour les scénarios d'intégration courants afin de simplifier la création de clés par les administrateurs.

### Accès des agents intégrés et déclarations OpenAPI

Les endpoints métier `GET` en lecture seule doivent combiner `auth.required({ scopedKeys: true })`, `authz.guard(...)`, `security: credentialRouteSecurity` et `...cliRoute({ action })` (pour des exemples complets de routes, consultez [Authentification](authentication.md) et [Routes](routes.md)) afin de satisfaire à la fois `pnpm nocobase openapi check` et d'accepter correctement les identifiants `runToken` des agents à l'exécution :

- Chaque endpoint `GET` appartenant à l'application et non ouvert aux agents (y compris avec `hide: true`) doit déclarer un champ non vide `'x-agent-read-opt-out': '<reason>'` dans `describeRoute()`.
- Les endpoints d'écriture n'acceptent pas `runToken` par défaut ; si une écriture à haut risque requiert véritablement un accès agent, marquez l'action de ressource `risk: 'high'` et sélectionnez-la explicitement dans la configuration de permissions de l'agent.
- Les permissions effectives d'un agent sont égales à « permissions actuelles de l'appelant ∩ portée de la clé appelante (le cas échéant) ∩ liste blanche de l'agent ». Recalculez les politiques par ligne pour chaque session selon l'identité courante ; ne les mettez jamais en cache entre utilisateurs.

## Initialisation des rôles et extensions avancées

### Définitions de rôles, concurrence par révision et rôles protégés

Utilisez `definePermissionSet()` de `@nocobase/authorization/permission-sets` dans un Seed de données initiales afin de n'insérer les rôles par défaut que s'ils n'existent pas déjà (de sorte que les redémarrages n'écrasent jamais les modifications effectuées dans l'interface d'administration) :

```ts
import {
  actionAccess,
  pageAccess,
  selection,
} from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
import { buildFilter } from '@nocobase/repository-input';

const northOnly = selection.recordAccess('customFilter', {
  filter: buildFilter((f) => f.string('branch').eq('north')).root,
});

const northManager = definePermissionSet('north-sales-manager')
  .title('Responsable commercial Nord')
  .grant(pageAccess('sales.orders'))
  .grant(actionAccess('orders', 'view'), { scope: northOnly })
  .grant(actionAccess('orders', 'approve'), { scope: northOnly })
  .build();
```

Pour les ressources dotées de plusieurs emplacements `scopes` (comme `submit` sur `sales.quotes`), le raccourci mono-emplacement `{ scope }` ne permet pas d'exprimer plusieurs périmètres indépendants ; passez plutôt l'objet d'attribution complet `{ resource: { type: 'resource', id: 'sales.quotes' }, actions: [{ action: 'submit', policy: { type: 'composite', scopes: { quote: 'recordsIOwn', order: northOnly } } }] }`.

Règles de sûreté à l'exécution pour maintenir les rôles et les attributions :

- **N'élargissez jamais les permissions par défaut pour tout le monde** : n'accordez pas de permissions métier à `authenticated:*` et ne les empilez pas dans le rôle par défaut `member` ; attribuez-les explicitement via la gestion des utilisateurs ou `authz.permissionSets.assign(...)` / `replaceSubjectAssignments(...)`.
- **Révisions de concurrence optimiste** : au niveau service, `permissionSets.update(key, fullInput, expectedRevision)` attend une définition complète, tandis que `PATCH /api/authorization/permissionSets/:key` en HTTP prend en charge les mises à jour partielles (remplaçant `grants` en bloc lorsque `grants` est fourni). Les deux exigent `expectedRevision` et renvoient `409 PERMISSION_SET_CONFLICT` en cas de divergence.
- **Rôles protégés et coordination transactionnelle** : les rôles critiques comme `root` sont protégés par `authz.permissionSets.protect(...)` (garantissant qu'au moins un administrateur actif subsiste). Lors de la désactivation ou de la suppression d'un compte, appelez `assertSubjectRemovable(subject)` et `notifyAssignmentsChanged(subject)` via `authz.permissionSets.withTransaction(tx)` dans la même transaction.

### Sujets d'autorisation et surfaces personnalisés

- **Sujets d'autorisation personnalisés (équipes / départements)** : dans `boot()` d'un provider, appelez `authz.subjects.add('org.team', { resolveFor, filterActive, filterShareable, administration })`, puis invoquez la fonction de libération retournée dans `shutdown()` (`filterActive(ids, tx?)` accepte une connexion transactionnelle optionnelle ; appelez `notifyAssignmentsChanged` dans la même transaction lorsque les appartenances changent).
- **Surfaces personnalisées (`surface`)** : avant de déclarer des ressources pour un sous-système indépendant ou un portail, appelez `authz.surfaces.register({ id, agentDefaultVisible, beforeAuthorize })`. Notez que `beforeAuthorize` intercepte tout le pipeline sur `authorize`, `can`, `policy`, `policies` et `snapshot`, **y compris `root`**, et réentrer dans la même surface depuis le callback lève `Circular surface check`.

## Contrôles statiques et diagnostics de permissions

Après avoir mis à jour des déclarations de permissions, des gardes de routes ou des données initiales de rôles, exécutez les contrôles statiques intégrés ainsi que les tests de sécurité de référence du modèle par défaut :

```bash
pnpm nocobase authorization check
pnpm nocobase openapi check
pnpm exec vitest run tests/server/authorization-assignment-safety.test.ts tests/server/authorization-rule-audit.test.ts
```

- **Contrôles statiques** : `authorization check` analyse les routes de pages, les déclarations de ressources, les libellés localisés et les liaisons de gardes ; `openapi check` vérifie l'alignement entre `runToken` et `cliRoute`.
- **Contrôles stricts au démarrage en développement** : lorsque `NODE_ENV !== 'production'`, `AuthorizationProvider.start()` lève immédiatement une erreur et interrompt le démarrage en cas d'attributions stockées invalides ou d'erreurs de placement dans l'espace de travail (et journalise des avertissements en production).
- **API de diagnostic des permissions** : les administrateurs peuvent interroger `/api/authorization/inspector/*` pour inspecter les sources réelles de décision et les règles effectives pour un sujet, une action et un enregistrement donnés.

## Documentation associée

- [Authentification](authentication.md) : gardes d'authentification de routes à quatre niveaux, authentificateurs déclaratifs, clés API et gestion des utilisateurs
- [Routes](routes.md) : API personnalisées, montage de routes Repository et écritures idempotentes
- [Authentification et autorisation](../client/auth.md) : hooks de session frontend, gardes de routes `pageAccess` / `actionAccess` et `useCan()`
- [Rôles et permissions](../../../manual/foundation/roles-and-permissions.md) : guide administrateur pour gérer les rôles et règles de données dans l'interface
- [Tokens de services](../../reference/service-tokens.md) : référence rapide des chemins d'import des tokens de services principaux et de plugins
- [Tests](../testing.md) : organisation des environnements de test isolés et des tests de sécurité applicatifs
