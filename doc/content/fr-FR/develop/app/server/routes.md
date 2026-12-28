---
title: Routes
metaDescription: "Développez des API métier personnalisées, des endpoints de données Repository et des routes Web dans NocoBase 3 : validation des requêtes, écritures idempotentes avec executeIdempotentMutation, ApiError, limites globales de requêtes, surcharge sécurisée des routes de plugins et contrôles de contrat OpenAPI 3.1 / CLI."
---

NocoBase 3 structure le routage HTTP serveur autour de Hono et achemine les API métier personnalisées, les endpoints de données Repository déclaratifs et les routes Web destinées au navigateur dans un pipeline de montage unifié qui fournit automatiquement les identifiants de requête, la conversion d'erreurs, la limitation de débit, les délais d'expiration, la protection contre les corps volumineux, la détection de collisions au démarrage et la vérification statique OpenAPI 3.1.

> [!TIP]
> Pour la spécification complète du protocole HTTP et le dictionnaire des codes d'erreur, consultez [Spécification de l'API HTTP](../../reference/http-api.md). Pour la déduplication sous-jacente des routes `/api` et le pipeline de surcharge sur place, consultez [Assemblage des plugins](../../framework/plugin-assembly.md). Les pages frontend et la navigation relèvent des routes client ; consultez [Pages et menus](../client/pages-and-menus.md).

## Types de routes et conventions de montage

### Trois fabriques de routes

| Fabrique de routes (`@nocobase/app-server/router`) | Point de montage | Usage recommandé |
| --- | --- | --- |
| `defineApiRoutes(factory)` | Sous-routeur unifié `/api` | API JSON métier personnalisées, réponses en streaming, orchestration multi-tables et écritures idempotentes |
| `defineRepositoryApiRoutes(options)` | `/api/{name}/{action}` (`POST`) | Requêtes standard sur une Collection, agrégations, lectures en streaming et mutations monoligne |
| `defineRootRoutes(factory)` | Routeur racine `/` (après `/api`, avant le repli SPA) | Pages HTML, redirections, manifestes applicatifs (tels que `/manifest.webmanifest`) et liens de téléchargement |

### Point de montage, chemin de base et préfixes réservés

Dans le modèle par défaut, `server/routes/index.ts` définit déjà `manifest` (`/manifest.webmanifest`) en ligne pour l'installation sur l'écran d'accueil mobile et Web Push. Après avoir ajouté un nouveau module de routes, ajoutez-le au même tableau exporté :

```ts
// server/routes/index.ts
import type { Application } from '@nocobase/app-server/application';
import type { AppRouteContribution } from '@nocobase/app-server/router';
import { orderApiRoutes } from './orders.js';

// Conservez la définition en ligne de la route manifest du modèle par défaut
const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderApiRoutes,
];

export default routes;
```

Le framework attache automatiquement au routeur `/api` `requestIdMiddleware()`, `noSniffMiddleware()`, les middlewares d'extension enregistrés via `app.addApiMiddleware()`, la protection globale des requêtes (limitation de débit -> délai d'expiration -> taille maximale du corps), ainsi qu'un repli `404 ROUTE_NOT_FOUND` et une gestion unifiée des erreurs (`toApiError`). Gardez deux frontières à l'esprit lors de l'écriture des chemins :

- **Écrivez toujours des chemins relatifs sans `APP_BASE_PATH`** : écrivez `/orders` ou `/manifest.webmanifest`. En production, l'adaptateur d'exécution monté retire automatiquement les préfixes entrants et réécrit les en-têtes `Location` relatifs sur les redirections `301`, `302`, `303`, `307` et `308`. Notez que l'appel direct à `app.fetch()` dans les tests unitaires ne passe pas par l'adaptateur de chemin de base.
- **Ne revendiquez aucun préfixe `/api` réservé** : `/api/auth`, `/api/healthz`, `/api/swagger` et `/api/cli` sont réservés par le framework ; ni les routes personnalisées ni les noms d'exposition Repository (`name`) ne peuvent les utiliser.

## Écrire des API personnalisées

### Validation des requêtes, gardes d'autorisation et réponses standard

Pour les API personnalisées protégées, composez les middlewares dans un ordre fixe : **authentification -> garde d'autorisation métier -> `describeRoute()` -> `apiValidator()` -> gestionnaire**.

`apiValidator(target, schema, options?)` prend en charge six cibles : `param`, `query`, `json`, `header`, `form` et `cookie` (avec `{ media }` en option pour préciser le type MIME). Les échecs de validation renvoient automatiquement `400 INVALID_ARGUMENT` accompagné de `fieldViolations`, et les réponses `400` sont ajoutées automatiquement au document OpenAPI (la couche de documentation omet automatiquement les trois en-têtes standard `accept`, `authorization` et `content-type`).

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import {
  authenticationToken,
  credentialRouteSecurity,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import {
  ApiError,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';

const OrderSchema = z
  .object({
    id: z.string(),
    orderNo: z.string(),
    status: z.string(),
  })
  .meta({ ref: 'Order' });

const ListOrdersQuerySchema = z.object({
  status: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// ORDERS_VIEW est une constante d'action de ressource déclarée dans le module d'autorisation de votre application ; voir Autorisation
export const orderApiRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const db = app.container.resolve(databaseManagerToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

  router.get(
    '/orders',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'Lister les commandes',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: {
        200: listResponse(OrderSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ListOrdersQuerySchema),
    async (c) => {
      const { status, page, pageSize } = c.req.valid('query');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const repo = db.repository('orders').withPolicy(policy);
      const filter = status ? { status } : undefined;
      const [items, total] = await Promise.all([
        repo.findMany({ filter, limit: pageSize, offset: (page - 1) * pageSize }),
        repo.count({ filter }),
      ]);
      return c.json({ data: items, meta: { page, pageSize, total } });
    },
  );

  // Les endpoints de détail utilisent dataResponse(OrderSchema) et apiValidator('param', ...) ; levez ApiError si introuvable
  router.get(
    '/orders/:id',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'getOrder',
      summary: 'Récupérer une commande',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('param', z.object({ id: z.string().min(1) })),
    async (c) => {
      const { id } = c.req.valid('param');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const order = await db.repository('orders').withPolicy(policy).findOne({ filter: { id } });
      if (!order) {
        throw new ApiError({
          status: 'NOT_FOUND',
          reason: 'ORDER_NOT_FOUND',
          domain: 'orders',
          message: 'Commande introuvable.',
        });
      }
      return c.json({ data: order });
    },
  );

  return router;
});
```

- Par défaut, les schémas `z.object(...)` simples autorisent des propriétés supplémentaires dans OpenAPI ; utilisez `z.strictObject(...)` lorsque vous avez besoin de `additionalProperties: false`. Placez les schémas réutilisables dans `components.schemas` avec `.meta({ ref: 'Order' })`.
- Utilisez respectivement `dataResponse()`, `listResponse()` et `emptyResponse()` pour les réponses de détail, de liste et vides, et réutilisez `apiErrorResponses` ou `apiErrorResponse(status, description)` pour les réponses d'erreur. Déplacez la logique métier complexe vers des services métier ; consultez [Services et conteneur](services-and-container.md).

### Écritures idempotentes avec executeIdempotentMutation

Pour les endpoints d'écriture tels que la création, la validation ou la facturation qui ne doivent jamais s'exécuter deux fois lors d'une nouvelle tentative réseau, utilisez `executeIdempotentMutation()`, adossé à la table `mutationReceipts` sur la même connexion de base de données afin de garantir l'idempotence en une seule transaction :

```ts
import {
  ApiError,
  executeIdempotentMutation,
} from '@nocobase/app-server/router';

const idempotencyKey = c.req.header('Idempotency-Key');
if (!idempotencyKey) {
  throw new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'OPERATION_KEY_REQUIRED',
    domain: 'orders',
    message: "L'en-tête Idempotency-Key est requis.",
  });
}

const { data, replayed } = await executeIdempotentMutation({
  connection: db.connection('main'),
  key: idempotencyKey,
  principal: `${app.appName}:${user.id}`,
  operation: 'orders:create',
  input: body,
  authorize: async () => {
    await c.var.authz.policy(ORDERS_CREATE);
  },
  authorizeReplay: async (result) => {
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    const visible = await db
      .repository('orders')
      .withPolicy(viewPolicy)
      .exists({ filter: { id: result.id } });
    if (!visible) {
      throw new ApiError({
        status: 'PERMISSION_DENIED',
        reason: 'REPLAY_FORBIDDEN',
        domain: 'orders',
        message: 'Vous ne pouvez plus consulter la commande créée.',
      });
    }
  },
  execute: async (tx) => {
    // Une politique on: 'create' met read à false par défaut ; combinez une politique de lecture autorisée pour que createOne() puisse relire la ligne créée
    const createPolicy = await c.var.authz.policy(ORDERS_CREATE);
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    return tx
      .repository('orders')
      .withPolicy({ ...createPolicy, read: viewPolicy.read })
      .createOne({ values: { ...body, ownerId: user.id } });
  },
});

c.header('Idempotency-Replayed', replayed ? 'true' : 'false');
return c.json({ data }, replayed ? 200 : 201);
```

Points clés à l'exécution :

- **Ordre de validation et format de clé** : `authorize()` s'exécute en premier, suivi de la validation du format de clé d'opération `<horodatage en ms sur 13 chiffres>.<UUID v4>`. Une clé mal formée renvoie `400 INVALID_OPERATION_KEY`, une clé âgée de plus de 24 heures renvoie `400 OPERATION_EXPIRED`, une clé en avance de plus de 60 secondes sur l'horloge serveur renvoie `400 OPERATION_CLOCK_SKEW`, et la réutilisation d'une clé avec une empreinte d'entrée différente renvoie `409 OPERATION_CONFLICT`.
- **Aller-retour JSON dès la première exécution** : la valeur renvoyée par `execute()` passe également par `JSON.parse(JSON.stringify(data))` lors de l'exécution initiale (convertissant les valeurs `Date` en chaînes ISO) afin que les réponses initiale et rejouée soient strictement identiques.
- **Nettoyage automatique** : le `SubmissionProvider` du modèle par défaut enregistre `repositoryIdempotencyToken` et appelle automatiquement `pruneMutationReceipts()` chaque heure pour purger les reçus expirés.

## Exposer des endpoints de données Repository

### Configuration des Collections, liaison des politiques et neuf actions

Lorsqu'un endpoint expose principalement des opérations de données standard sur une seule Collection, utilisez `defineRepositoryApiRoutes()` pour monter rapidement `POST /api/{name}/{action}`. Neuf actions sont prises en charge : `findMany`, `findOne`, `count`, `exists`, `aggregate`, `groupBy`, `createOne`, `updateOne` et `deleteOne` :

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const catalogRepoRoutes = defineRepositoryApiRoutes({
  repositories: [
    {
      name: 'products',
      collection: 'products',
      connection: 'main',
      policy: {
        read: { scope: true, fields: ['id', 'sku', 'name', 'price'] },
        create: false,
        update: false,
        delete: false,
      },
      actions: {
        findMany: { maxLimit: 100 },
        findOne: {},
        count: {},
        exists: {},
        aggregate: {},
        groupBy: {},
      },
    },
  ],
});
```

- **Politiques dynamiques et autorisation métier** : en plus d'une `policy` statique, vous pouvez fournir `principal(context)` accompagné de `policy: (principal) => RepositoryPolicy` (un `principal` vide renvoie `403 PRINCIPAL_REQUIRED`), ou monter `authz.database.authorizeRepository()` après le middleware d'authentification afin d'injecter dynamiquement les politiques de rôles (voir [Autorisation](authorization.md#autoriser-les-endpoints-repository)). Les politiques ne doivent pas utiliser `ref()`.
- **Contraintes de sécurité et de taille** : chaque endpoint Repository exige `Content-Type: application/json` (sinon `415 UNSUPPORTED_MEDIA_TYPE`), applique une limite intégrée de **1 MiB** sur le corps de requête (`413 BODY_TOO_LARGE`), rejette `idempotencyKey` dans le corps JSON (utilisez plutôt l'en-tête `Idempotency-Key`) et valide `computedFields` par rapport aux colonnes de la Collection.

### Lectures en streaming, différences de réponse et reçus d'idempotence

- **Limite de page par défaut** : `findMany` fixe `maxLimit` par défaut à **`100`** ; lorsqu'une requête omet `limit`, sa valeur par défaut correspond à `maxLimit`.
- **Lectures en streaming NDJSON** : envoyer `Accept: application/x-ndjson` vers `POST /api/{name}/findMany` bascule vers une réponse NDJSON en streaming, émettant `{"type":"record","data":...}` ligne par ligne et se terminant par `{"type":"end"}` ou `{"type":"error","error":...}`.
- **Valeur de retour `findOne` HTTP vs client** : lorsqu'aucun enregistrement ne correspond, l'endpoint HTTP renvoie `200` avec `{ "data": null }` ; appelé via `@nocobase/api-client` (`api.repository('products').findOne(...)`), le client convertit automatiquement `null` en `undefined`.
- **Reçus d'opérations d'écriture** : avec `repositoryIdempotencyToken` activé, les réponses d'écriture incluent toujours l'en-tête `Idempotency-Replayed: true | false`, et les rejeux vérifient à la fois l'empreinte de la politique et la permission de lecture courante (`403 REPLAY_FORBIDDEN` si l'accès n'est plus autorisé). Lorsque `deleteOne` s'exécute sous une politique `read` qui ne couvre pas toute la table, il renvoie `{ "data": { "deleted": true } }`.

## Écrire des routes Web

Enregistrez des fragments HTML destinés au navigateur, des redirections ou des téléchargements de fichiers protégés sur le routeur racine `/` à l'aide de `defineRootRoutes` :

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineRootRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { html } from 'hono/html';

export const publicWebRoutes = defineRootRoutes<Application>(() => {
  const router = new Hono();

  router.get('/status-card', (c) => {
    const title = c.req.query('title') ?? 'Service de commandes';
    // Utilisez hono/html pour échapper automatiquement les valeurs interpolées et prévenir les failles XSS
    return c.html(html`<!doctype html>
      <html>
        <body>
          <h1>${title}</h1>
        </body>
      </html>`);
  });

  router.get('/legacy-orders', (c) => c.redirect('/orders', 302));

  return router;
});
```

Pour servir des téléchargements de fichiers privés, authentifiez et autorisez toujours côté serveur au préalable, et définissez `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff` ainsi qu'un en-tête `Content-Disposition` sûr. Ne concaténez jamais des chemins fournis par le client sur des chemins du système de fichiers serveur ; pour les workflows de pièces jointes, réutilisez [Stockage de fichiers](file-storage.md).

## Gestion des erreurs, limites globales et surcharge des routes de plugins

### `ApiError` et conversion unifiée des erreurs

Lorsqu'un service ou une route lève `ApiError` (requis : `status`, `reason`, `domain`, `message` ; optionnels : `httpStatus`, `localizedMessage`, `fieldViolations`, `metadata`), le gestionnaire d'erreurs de `/api` émet automatiquement l'enveloppe unifiée incluant `requestId` :

- `recognizeApiError()` reconnaît automatiquement `ApiError`, `HTTPException` de Hono, les `RepositoryError` non internes de `@nocobase/db` (en préservant `fieldViolations` et `metadata`), ainsi que les exceptions portant un `status` 4xx (comme `AuthorizationDeniedError`).
- Les exceptions non reconnues sont normalisées en tête de `/api` en une erreur opaque `500 INTERNAL_ERROR`, sans divulguer de traces de pile ni de détails internes.

### Configuration de la taille du corps, du délai d'expiration et de la limitation de débit

Le fichier `server/config/api.ts` du modèle par défaut déclare les réglages globaux de protection de `/api` (tous désactivés par défaut ; toute modification nécessite un redémarrage) :

```yaml
# config.yml
api:
  bodyLimit: 2mb
  timeout: 30s
  rateLimit:
    max: 300
    window: 1m
```

- Les variables d'environnement `API_BODY_LIMIT` et `API_TIMEOUT` surchargent respectivement `api.bodyLimit` et `api.timeout` (`api.rateLimit` ne possède pas de variable d'environnement intégrée).
- **`bodyLimit`** : dépasser la limite renvoie `413` (`status: 'INVALID_ARGUMENT'`, `reason: 'BODY_TOO_LARGE'`).
- **`timeout`** : dépasser le délai renvoie **`503 UNAVAILABLE`** (`reason: 'REQUEST_TIMEOUT'`), et non `504`. Cela n'interrompt pas une réponse en streaming déjà entamée et **ne peut pas annuler un gestionnaire asynchrone qui continue de s'exécuter en arrière-plan** (les traitements longs doivent vérifier explicitement les délais ou être délégués aux [Tâches en arrière-plan](jobs.md)). `/api/healthz` est exempté de délai d'expiration.
- **`rateLimit`** : applique une **limitation de débit à fenêtre fixe en mémoire** par adresse IP cliente (suivant jusqu'à 100 000 IP, ignorée si l'IP cliente est indisponible, avec exemption de `/api/healthz`), renvoyant `429 RESOURCE_EXHAUSTED` (`reason: 'RATE_LIMITED'` avec `Retry-After`). Dans les déploiements multi-instances, chaque nœud compte indépendamment ; configurez les limites globales sur votre passerelle API ou proxy inverse.

### Surcharger en toute sécurité les routes de plugins

Au démarrage, le framework exécute une détection de collisions normalisée par paramètres sur toutes les routes montées et transférées sous `/api`, et bloque immédiatement le démarrage si un conflit est détecté (pour le pipeline sous-jacent, consultez [Assemblage des plugins](../../framework/plugin-assembly.md)). Pour personnaliser un endpoint API d'un plugin officiel, privilégiez la CLI `eject` :

```bash
pnpm nocobase plugin eject <plugin> --list
pnpm nocobase plugin eject <plugin> <unit>
```

Après avoir ajouté ou supprimé manuellement des fichiers de surcharge sous `server/overrides/_app/`, exécutez `pnpm nocobase plugin eject --sync` pour régénérer `server/overrides/index.ts`. Les routeurs de surcharge doivent attacher les middlewares directement sur chaque route, ne doivent pas utiliser `router.use()` ni `router.all()`, et ne doivent pas surcharger les routes propres à l'application, les routes transférées ni le même endpoint deux fois ; consultez [Personnalisation du code source](../../plugins/delivery/source-customization.md).

## Documentation OpenAPI et contrôles de contrat CLI

### `describeRoute`, déclarations de sécurité et accès des agents

Importez toujours `describeRoute()` depuis `@nocobase/app-server/router`. Son champ `security` participe à la **vérification des identifiants à l'exécution** :

- Lorsque `auth.required()` ou `auth.optional()` s'exécute, le framework lit `describeRoute({ security })` **uniquement sur l'endpoint cible lui-même** (les descriptions montées sur `router.use(...)` sont sans effet) pour décider si l'identifiant courant (par exemple un `runToken` d'agent) est autorisé sur cette route.
- Le champ `security` au niveau de la route remplace les valeurs par défaut globales. Les API métier standard doivent utiliser `credentialRouteSecurity` exporté depuis `@nocobase/app-plugin-authentication/server` (couvrant `cookieAuth`, `bearerAuth`, `apiKeyAuth` et `runToken`) conjointement avec `auth.required({ scopedKeys: true })`.
- **Deux règles obligatoires de `openapi check`** :
  1. Toute route acceptant `{ runToken: [] }` doit également déclarer `...cliRoute({ action: '<resource>/<action>' })` (ou `requiresAny`), sinon la vérification échoue.
  2. Toute route `GET` appartenant à l'application (même avec `hide: true`) doit soit ouvrir `{ runToken: [] }` + `cliRoute`, soit définir un champ non vide `'x-agent-read-opt-out': '<reason>'`.

### Documentation Swagger et tests automatisés de contrat

À l'exécution, consultez la documentation générée sur `/api/swagger` (interface interactive) et `/api/swagger/docs` (spécification JSON) ; pour contrôler la visibilité par permission ou monter des fragments personnalisés, résolvez `apiDocsToken`. Après avoir modifié des routes ou des schémas, lancez les vérifications statiques et l'export :

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all
pnpm nocobase openapi export --output openapi.json
```

Dans les tests applicatifs, appelez `findApiDocumentProblems(app, { applicationOnly: true })` afin de vérifier en une seule passe les routes non déclarées, l'inclusion en lecture des agents, les liaisons d'action `runToken`, les champs `operationId`, `tags` et `summary` manquants ou en doublon, ainsi que la validité des `$ref` (pour la mise en place de l'environnement de test, consultez [Tests](../testing.md)) :

```ts
import { findApiDocumentProblems } from '@nocobase/app-server/router';
import { expect, it } from 'vitest';

it('passe les vérifications de contrat OpenAPI et CLI', async () => {
  const problems = await findApiDocumentProblems(app, {
    applicationOnly: true,
  });
  expect(problems).toEqual([]);
});
```

## Documentation associée

- Référence complète du protocole HTTP et des codes d'erreur : [Spécification de l'API HTTP](../../reference/http-api.md)
- Middlewares d'authentification serveur, gardes de rôles et périmètres de données : [Autorisation](authorization.md)
- Déplacer la logique métier complexe dans des services réutilisables : [Services et conteneur](services-and-container.md)
- Déduplication sous-jacente des routes `/api` et pipeline de surcharge sur place : [Assemblage des plugins](../../framework/plugin-assembly.md)
- Éjection et surcharge des routes serveur d'un plugin : [Personnalisation du code source](../../plugins/delivery/source-customization.md)
