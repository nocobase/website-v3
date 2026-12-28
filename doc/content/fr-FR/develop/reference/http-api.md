---
title: Spécification de l'API HTTP
metaDescription: "Consultez les points d'entrée d'importation publics NocoBase 3, les conventions d'URL et d'enveloppe d'API HTTP, la correspondance des statuts d'erreur, la validation Zod, les déclarations OpenAPI describeRoute, la portée des justificatifs d'identité, les reçus Idempotency-Key, les requêtes client et les API serveur HTTP et de configuration."
---

Cette page réunit les conventions de conception de l'API HTTP de NocoBase 3 et une référence rapide des principales API publiques d'exécution pour HTTP, les requêtes client et la configuration. Consultez vos déclarations de types installées pour les signatures et surcharges complètes. Pour les concepts du cycle de vie de démarrage, consultez [Cycle de vie de démarrage](../framework/startup-lifecycle.md) ; pour le routage et la validation, consultez [Routes](../app/server/routes.md) ; pour l'interrogation de données et les contrats Repository, consultez [Lire et écrire avec Repository](../app/database/repositories.md).

## Points d'entrée d'importation publics

| Point d'entrée | Exports courants | Rôle |
| --- | --- | --- |
| `@nocobase/app-client` | `createApp`, `useService`, `useApiClient`, `useSubmission`, `useToaster`, `ApiClientError` | Assemblage du runtime client, résolution de services, requêtes API, protection contre les doubles soumissions et toasts |
| `@nocobase/app-client/plugins` | `defineClientPlugin`, `defineClientPlugins`, `defineAppRoutes`, `defineSystemSettingsRoutes`, `definePersonalSettingsRoutes`, `pageAccess`, `actionAccess` | Déclarations de plugins client, routes d'application et de paramètres, et utilitaires d'accès par page et par action |
| `@nocobase/app-server/plugins` | `defineServerPlugin`, `defineServerPlugins` | Déclarations de plugins serveur |
| `@nocobase/app-server/router` | `defineApiRoutes`, `defineRepositoryApiRoutes`, `defineRootRoutes`, `defineHttpMiddleware`, `describeRoute`, `cliRoute`, `apiValidator`, `ApiError`, `apiErrorHandler`, `dataResponse`, `listResponse`, `emptyResponse`, `apiErrorResponse`, `apiErrorResponses`, `executeIdempotentMutation`, `apiDocsToken`, `cliToken` | Endpoints HTTP, validation, erreurs, métadonnées OpenAPI, indications CLI et mutations idempotentes |
| `@nocobase/app-server/config` | `defineAppConfig`, `defaultAppConfigs`, `envString`, `envInteger`, `envBoolean`, `envStrings` | Sections de configuration serveur et correspondances de variables d'environnement |
| `@nocobase/service-provider` | `ServiceProvider`, `ServiceContainer`, `createServiceToken` | Conteneurs de services client/serveur et cycle de vie des providers |
| `@nocobase/api-client` | `createApiClient`, `ApiClientError` | Client HTTP et Repository distant autonome basé sur Fetch |
| `@nocobase/db` | `createDatabaseManager`, `databaseManagerToken`, `isUniqueConstraintViolation`, `repositoryErrorStatuses` | Gestion de base de données, Repositories et classification des erreurs |

Les répertoires source et les exports npm d'un package peuvent différer. Importez toujours depuis les points d'entrée publics déclarés dans `package.json`, jamais depuis les chemins privés `src/` ou fichiers compilés d'une dépendance. Consultez [Packages cœur et plugins](packages-and-plugins.md) pour le rôle de chaque package.

## Conception de l'API HTTP et conventions d'URL

Chaque route sous `/api` suit les directives de conception d'API de Google ([aip.dev](https://google.aip.dev)) avec une adaptation : les méthodes personnalisées utilisent un séparateur barre oblique (`/orders/{orderId}/cancel`) au lieu d'un deux-points (`/orders/{orderId}:cancel`). Les routes racine déclarées avec `defineRootRoutes()` suivent le protocole externe qu'elles servent (comme des webhooks) et en sont exemptées.

### Structure d'URL et espaces de noms

- **Les segments sont en `camelCase`.** Utilisez `/apiKeys` et `/permissionSets`, jamais `/api-keys` ni `/api_keys`. Les segments de collections sont des noms au pluriel.
- **Espaces de noms de plugins :** les routes d'un plugin commencent par son namespace — le nom de son package sans `app-plugin-`, en `camelCase`, au singulier ou au pluriel selon ce qui se lit le plus naturellement comme ressource principale (par exemple `/scheduler/schedules` ou `/notificationInApp/...`). Lorsque la ressource principale porte le même nom que le plugin, ne le répétez pas (`/users` et `/users/{userId}/disable`, jamais `/users/users`). Les routes appartenant à l'application n'ont pas de namespace de plugin (`/orders`).
- **Routes distribuées et hébergées :** les plugins montés derrière le répartiteur d'un autre plugin conservent le namespace et le domaine d'erreur de l'hôte (par exemple `/authorization/defaultAccess`, `/authorization/sharingRules`, `/authorization/restrictionRules`). Un plugin répartiteur peut détenir au plus un namespace de distribution supplémentaire de la forme `/{dispatchNamespace}/{hostedKey}/...` (tel que `/portals/{portalKey}/...` de Multi-portail), enregistré via `apiDocsToken.addApiRouter()`.
- **Préfixes réservés :** `/swagger`, `/auth` et `/healthz` sont réservés à la documentation d'API générée, à Better Auth et à la sonde de santé.
- **Priorité de routes et conflits :** enregistrez les segments fixes avant les paramètres de chemin (`/orders/archived` avant `/orders/:orderId`), et rejetez les identifiants choisis par l'utilisateur qui entrent en collision avec des segments fixes frères (`400 INVALID_ARGUMENT`). Les enregistrements méthode + chemin en double font échouer le démarrage de l'application (les noms de paramètres ne distinguent pas les routes). Les clients encodent en URL les identifiants contenant `/` ou `:`.

### Méthodes standard et personnalisées

| Opération | Méthode | Chemin | Réponse de succès |
| --- | --- | --- | --- |
| Lister | `GET` | `/orders` | `200 { data: [], meta }` |
| Lire un élément | `GET` | `/orders/{orderId}` | `200 { data }` |
| Créer | `POST` | `/orders` | `201 { data }` |
| Mettre à jour certains champs | `PATCH` | `/orders/{orderId}` | `200 { data }` |
| Remplacer une configuration singleton | `PUT` | `/orders/{orderId}/config` | `200 { data }` |
| Supprimer | `DELETE` | `/orders/{orderId}` | `204` (sans corps) |
| Méthode personnalisée sur une ressource | `POST` | `/orders/{orderId}/cancel` | `200 { data }`, `202` ou `204` |
| Méthode personnalisée sur une collection | `POST` | `/orders/archiveCompleted` | `200 { data }`, `202` ou `204` |

- `GET` ne doit jamais modifier l'état, supprimer des lignes expirées ni réécrire les cookies de session. Le nettoyage relève des opérations d'écriture ou des tâches planifiées.
- `DELETE` ne porte aucun corps de requête ; transmettez les confirmations en paramètres de requête (par exemple `DELETE /users/5?confirm=true`). Les suppressions asynchrones peuvent retourner `202`.
- N'utilisez de méthodes personnalisées que lorsque le CRUD standard ne suffit pas à exprimer l'opération (`deploy`, `enable`, `disable`, `send`, `cancel`, etc.). Nommez-les par un verbe ou verbe + nom en `camelCase` (`/markRead`, `/batchDelete`), jamais par un verbe CRUD standard (`/getDetails`, `/listAll`), une préposition (`/sendToUser`) ni un suffixe `Async` (`/deployAsync`). Associez les opérations opposées par paires de verbes (`enable` / `disable`). Chaque opération possède une unique URL canonique dans tout le système.

### Enveloppes de réponse, pagination, tri et filtrage

Chaque réponse JSON réussie utilise `{ data }` ; chaque liste utilise `{ data: [...], meta }`. Ne retournez jamais un tableau ou un objet nu, et ne placez jamais de champs de données métier à côté de `data`.

- **Pagination :** choisissez l'un des deux styles par endpoint de liste :
  - **Pagination par curseur** (flux et appelants externes) : paramètres de requête `pageSize` et `pageToken` ; `meta` retourne `nextPageToken` (omis sur la dernière page).
  - **Pagination par numéro de page** (tableaux d'administration) : paramètres de requête `page` et `pageSize` ; `meta` retourne `page`, `pageSize` et `total`.
  - `pageSize` vaut `20` par défaut et est plafonné à `100` (documentez dans le code source tout plafond volontairement plus élevé).
  - Les listes de configuration bornées (rôles, fournisseurs, modèles, catalogues) peuvent omettre la pagination tout en continuant de retourner `{ data, meta }` avec au moins `meta.total`.
- **Recherche, tri et filtrage :** utilisez `q` pour la recherche et `orderBy` pour le tri. Acceptez les filtres multi-valeurs sur un même champ dans une seule requête (par exemple `GET /orders?status=open,closed`) avec une sémantique OU, en validant les valeurs autorisées et en bornant la longueur de liste via `apiValidator()`.
- **Formats de données :** les identifiants sont toujours des chaînes de caractères (les identifiants Snowflake dépassent `Number.MAX_SAFE_INTEGER`), les horodatages sont des chaînes RFC 3339 (`2026-10-04T08:00:00.000Z`), les booléens sont des `true` / `false` JSON et les noms de champs JSON sont en `camelCase`.

### Enveloppe d'erreur et correspondance des statuts

Levez `ApiError` depuis `@nocobase/app-server/router` au lieu d'écrire manuellement du JSON d'erreur. Les gestionnaires `onError` personnalisés de routes ne doivent traduire que les erreurs propres au domaine en `ApiError` et déléguer tout le reste à `apiErrorHandler(error, context)`.

```ts
import { ApiError } from '@nocobase/app-server/router';

throw new ApiError({
  status: 'NOT_FOUND',
  reason: 'ORDER_NOT_FOUND',
  domain: 'orders',
  message: `Order ${orderId} was not found.`,
});
```

Chaque réponse `/api` en échec retourne cette enveloppe, qui correspond à l'en-tête de réponse `x-request-id` :

```json
{
  "error": {
    "code": 404,
    "status": "NOT_FOUND",
    "reason": "ORDER_NOT_FOUND",
    "domain": "orders",
    "message": "Order 42 was not found.",
    "requestId": "7f1c9a3e-..."
  }
}
```

| `status` | HTTP | Usage |
| --- | --- | --- |
| `INVALID_ARGUMENT` | `400` | Requête mal formée ou champ invalide (`fieldViolations: [{ field, description }]`) |
| `FAILED_PRECONDITION` | `400` | La requête est valide, mais l'état de la ressource interdit l'action |
| `UNAUTHENTICATED` | `401` | Session ou clé API manquante ou invalide |
| `PERMISSION_DENIED` | `403` | L'appelant est authentifié mais non autorisé |
| `NOT_FOUND` | `404` | L'appelant est autorisé et la ressource désignée dans l'URL n'existe pas |
| `ALREADY_EXISTS` | `409` | Création d'une ressource déjà existante (par exemple violation de contrainte d'unicité) |
| `ABORTED` | `409` | Conflit de modification concurrente (comme une version obsolète) |
| `RESOURCE_EXHAUSTED` | `429` | Limite de débit ou quota dépassé |
| `INTERNAL` | `500` | Défaillance serveur inattendue (jamais levée intentionnellement) |
| `UNAVAILABLE` | `503` | Dépendance en amont indisponible ou délai de requête dépassé ; nouvelle tentative sûre ultérieurement |

- **Exceptions de statut :** seuls `413` (le corps de la requête dépasse la limite de la route ou `api.bodyLimit`) et `415` (`Content-Type` de requête non pris en charge) surchargent le statut HTTP via `INVALID_ARGUMENT` avec `httpStatus`. Les API NocoBase ne retournent ni `422` (utilisez `400 INVALID_ARGUMENT` ou `400 FAILED_PRECONDITION`) ni `502` (utilisez `503 UNAVAILABLE`).
- **Champs d'enveloppe :** `reason` est un identifiant `UPPER_SNAKE_CASE` stable et unique au sein de `domain` (les clients testent `reason`, jamais `message`). `domain` correspond au namespace du plugin qui définit l'erreur, au nom de l'application ou à `app` pour les erreurs du framework ; les erreurs relancées depuis un autre plugin conservent le `domain` du plugin d'origine. Les champs optionnels incluent `localizedMessage` (`{ locale, message }`), `fieldViolations` (`[{ field, description }]`) et `metadata` lisible par machine.
- **Ordre des vérifications :** appliquez toujours les middlewares d'authentification et d'autorisation **avant** de vérifier l'existence de la ressource et **avant** `apiValidator()`, afin que les appelants non autorisés reçoivent `403` sans découvrir si des identifiants existent ni quel schéma est attendu. Une cible d'URL absente retourne `404 NOT_FOUND` ; une référence absente dans le corps ou la requête retourne `400 INVALID_ARGUMENT` avec une entrée `fieldViolations`.
- **Erreurs gérées par le framework :** les exceptions inattendues deviennent un `500 INTERNAL` opaque (`INTERNAL_ERROR`). Les chemins `/api` inconnus retournent `404 ROUTE_NOT_FOUND`. Les erreurs Repository de `@nocobase/db` portent leur propre correspondance de statuts dans `repositoryErrorStatuses` (`400`, `403`, `404`, `409`, ou `500` opaque pour les erreurs internes de politique) et doivent être laissées se propager.

### Limites d'API et exceptions documentées

Des limites optionnelles à l'échelle de toute l'application pour `/api` peuvent être configurées sous `api` dans `config.yml` (`api.bodyLimit` → `413 BODY_TOO_LARGE`, `api.timeout` → `503 REQUEST_TIMEOUT`, `api.rateLimit` → `429 RATE_LIMITED` avec `Retry-After`). Les limites par route peuvent utiliser `bodyLimit` de Hono avec `apiErrorHandler`.

Les routes `/api` suivantes conservent intentionnellement leur propre format protocolaire :

- **Endpoints de données Repository** (`defineRepositoryApiRoutes`) : `POST /api/{name}/{action}` (comme `findMany`, `createOne`), toujours en `POST` afin de transporter des arbres de filtres, en utilisant l'enveloppe d'erreur standard.
- **Endpoints de téléversement de fichiers** : `POST /api/{name}/uploadOne` et `POST /api/{name}/uploadMany` acceptent `multipart/form-data` et utilisent l'enveloppe d'erreur standard.
- **Routes Better Auth** : `/api/auth/*` conservent le contrat de Better Auth.
- **Sonde de santé** : `GET /api/healthz` conserve le format de sonde de répartiteur de charge.
- **Réponses en streaming** : `text/event-stream` et `application/x-ndjson` conservent leur format de trames après ouverture, tandis que les échecs antérieurs à l'ouverture du flux retournent toujours l'enveloppe d'erreur standard.

## Validation des entrées, OpenAPI et indications CLI

Validez chaque paramètre de chemin, chaîne de requête et corps JSON avec Zod via `apiValidator(target, schema)` depuis `@nocobase/app-server/router`. Lisez les données validées exclusivement via `context.req.valid(...)` (jamais via `context.req.json()` ni `context.req.query()` bruts) :

- Corps JSON : `z.strictObject(...)` — rejette les champs inconnus avec `400 INVALID_INPUT` et `fieldViolations`.
- Paramètres de requête et de chemin : `z.object(...)`.
- Évitez `z.any()` ; n'utilisez `z.unknown()` que pour des charges utiles véritablement libres, accompagné d'un commentaire expliquant pourquoi.

Chaque route `/api` écrite manuellement doit se déclarer avec `describeRoute()` importé depuis `@nocobase/app-server/router` (jamais directement depuis `hono-openapi`, ce qui créerait un registre de métadonnées séparé) :

```ts
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:orderId/cancel',
  auth.required(),
  ordersAccess('cancel'),
  describeRoute({
    tags: ['Orders'],
    summary: 'Annuler une commande',
    operationId: 'cancelOrder',
    ...cliRoute({
      command: 'order cancel',
      flags: { orderId: { name: 'order' }, reason: { contentFile: true } },
      confirm: 'Annuler la commande ?',
      action: 'shop.orders/cancel',
    }),
    responses: {
      '200': dataResponse(OrderSchema, 'La commande annulée.'),
      ...apiErrorResponses,
      '400': apiErrorResponse(400, 'La commande est déjà annulée (`ORDER_NOT_OPEN`).'),
      '404': apiErrorResponse(404),
    },
  }),
  apiValidator('param', OrderParams),
  apiValidator('json', CancelOrderInput),
  async (context) => {
    const { orderId } = context.req.valid('param');
    const input = context.req.valid('json');
    return context.json({ data: await orders.cancel(orderId, input) });
  },
);
```

- **`tags` / `summary` / `operationId` :** `tags` utilise le nom du plugin ou de la ressource en PascalCase. `operationId` est unique globalement en `camelCase` : `<pluginNamespace><Verb><Resource>` pour les plugins (`schedulerListOccurrences`), `<verb><Resource>` pour les routes applicatives (`cancelOrder`), ou `<hostedKey><Verb><Resource>` pour les routes distribuées hébergées (`salesListOrders`).
- **Utilitaires de réponse :** utilisez `dataResponse(schema)`, `listResponse(itemSchema, metaSchema?)`, `emptyResponse()`, `apiErrorResponse(status, description?)` et `apiErrorResponses` (`401`, `403`, `500`). Les routes utilisant `apiValidator()` documentent automatiquement `400` pour les erreurs de validation.
- **Routes masquées (`describeRoute({ hide: true })`) :** autorisées uniquement pour les endpoints de démarrage/shell d'application, les échanges OAuth/session exclusifs au navigateur, les routes de documentation elles-mêmes, les transports non HTTP (mises à niveau WebSocket) ou les routeurs de repli `503` non configurés.
- **Endpoints et contrôles OpenAPI :**
  - `GET <APP_BASE_PATH>/api/swagger` sert le document JSON OpenAPI 3.1.
  - `GET <APP_BASE_PATH>/api/swagger/docs` sert Swagger UI (embarqué dans `@nocobase/app-server`, sans CDN externe).
  - L'accès est protégé par les contrôles `apiDocsToken` (cookie de session connecté ou en-tête `x-api-key`) ; les appelants non authentifiés reçoivent `401 API_DOCS_UNAUTHENTICATED`, et les applications sans contrôle d'accès retournent `404 ROUTE_NOT_FOUND`.
  - Exécutez `pnpm nocobase openapi check` pour vérifier les déclarations de routes, schémas et règles d'accès Agent, et `pnpm nocobase openapi export --output openapi.json` pour exporter le document hors ligne.
- **Indications CLI (`cliRoute()`) :** affine la manière dont une opération est publiée via `GET <APP_BASE_PATH>/api/cli/manifest` (`command`, `args`, `flags`, `bodyFile`, `columns`, `confirm`, `action`, `requiresAll`, `requiresAny`, ou `cliRoute(false)` pour l'exclure). Consultez [Client CLI applicative](../app/cli/app-cli.md).

## Portée des justificatifs d'identité (`scopedKeys`, `humanOnly`) et `Idempotency-Key`

### Clés à périmètre, `runToken` d'Agent et `humanOnly`

- **`auth.required({ scopedKeys: true })` :** ouvre explicitement une route éligible aux clés API à périmètre et aux jetons `runToken` d'Agent intégré.
- **Accès en lecture pour les Agents :** les endpoints de lecture appartenant à l'application (`GET` liste et détail) destinés à l'Agent intégré déclarent `auth.required({ scopedKeys: true })` et listent `{ runToken: [] }` aux côtés des autres alternatives dans `describeRoute.security` (car `security` au niveau de l'opération remplace la valeur par défaut du document) :

  ```ts
  security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }]
  ```

  Gardez par défaut les endpoints d'écriture (`POST`, `PATCH`, `PUT`, `DELETE`) fermés aux justificatifs d'Agent (retournant `403 CREDENTIAL_NOT_ACCEPTED`). Pour toute route `GET` applicative volontairement fermée aux Agents (y compris les routes `GET` masquées), déclarez un motif non vide `'x-agent-read-opt-out'` dans `describeRoute()`. `pnpm nocobase openapi check` vérifie que chaque route `GET` de l'application déclare soit `runToken`, soit `'x-agent-read-opt-out'`.
- **`humanOnly` :** sur les définitions d'actions d'autorisation (`@nocobase/authorization`), déclarer un motif localisé `humanOnly` exclut **toutes** les clés API (y compris les clés « Identique à moi ») et les Agents intégrés, exigeant une session de connexion humaine interactive. Réservez cette option aux opérations sensibles telles que la création de comptes, l'attribution de rôles ou la modification d'identifiants. Consultez [Autorisation](../app/server/authorization.md).

### `Idempotency-Key` et protection contre les doubles soumissions

Les applications par défaut enregistrent `SubmissionProvider`, qui exige un en-tête `Idempotency-Key` sur les endpoints Repository standard `createOne`, `updateOne` et `deleteOne`, ainsi que sur les écritures administratives natives (utilisateurs, rôles, accès par défaut) :

- **Format de l'en-tête :** `<millisecondes Unix sur 13 chiffres>.<UUID v4>`, valide dans une fenêtre de nouvelle tentative de 24 heures et jusqu'à 1 minute en avance sur l'heure du serveur.
- **Côté client :** utilisez `useSubmission({ scope })` depuis `@nocobase/app-client` afin que les clics de bouton, la validation par Entrée et les nouvelles tentatives partagent une même clé d'opération et une empreinte SHA-256 de la requête. Utilisez `deriveSubmissionKey(groupKey, stepLabel)` pour les écritures multi-étapes.
- **Côté serveur :** les reçus sont stockés de façon atomique dans la table interne `mutationReceipts` sur la même connexion de base de données gérée. Les rejeux retournent la réponse filaire d'origine avec `Idempotency-Replayed: true` après avoir revérifié l'authentification courante, l'autorisation et la visibilité du résultat. Pour les endpoints HTTP personnalisés à effets de bord, utilisez `executeIdempotentMutation()` depuis `@nocobase/app-server/router`.
- **Motifs d'erreur d'idempotence standard :** `OPERATION_EXPIRED` (hors fenêtre de reprise), `OPERATION_CONFLICT` (charge utile différente pour une même clé), `REPLAY_FORBIDDEN` (la politique ou la visibilité de ligne de l'appelant a changé avant le rejeu) et `IDEMPOTENCY_UNAVAILABLE` (magasin de reçus non intégré).

## Requêtes client

Appelez `useApiClient()` dans un composant React applicatif pour obtenir le client configuré. Les appelants indépendants peuvent utiliser `createApiClient({ baseURL })` depuis `@nocobase/api-client`, en déclarant ce package comme dépendance directe.

| API | Valeur de retour / contrainte |
| --- | --- |
| `api.request<T>(options)` | `Promise<T>` contenant le corps de réponse analysé |
| `api.stream(options)` | `Promise<ReadableStream<Uint8Array>>` |
| `api.repository(name)` | Client distant pour les endpoints Repository serveur correspondants |
| `ApiClientError` | Erreur HTTP structurée portant le statut, `reason`, `domain`, `fieldViolations` et `requestId` |

Les options de requête incluent `path`, `method`, `query`, `headers`, `signal` et `credentials`. Utilisez `json` pour les corps JSON ou `body` pour les autres corps ; ne définissez pas les deux à la fois. La méthode par défaut est `GET` ; `credentials` vaut `include` par défaut.

```ts
import type { ApiClient } from '@nocobase/app-client';

type Announcement = { id: string; title: string };

export async function loadAnnouncements(api: ApiClient) {
  const response = await api.request<{ data: Announcement[]; meta: { total: number } }>({
    path: '/announcements',
    method: 'GET',
    query: { pageSize: 20 },
  });
  return response.data;
}
```

`request()` conserve l'enveloppe `{ data, meta }` ; les génériques TypeScript ne valident pas les charges utiles à l'exécution. Les appels distants `repository()` exigent des endpoints serveur correspondants enregistrés avec `defineRepositoryApiRoutes()` ; créer une table en base de données ne l'expose pas automatiquement en HTTP.

## API serveur HTTP et de configuration

| API | Rôle |
| --- | --- |
| `defineApiRoutes(createRouter)` | Déclarer des routes Hono sous `/api` |
| [`defineRepositoryApiRoutes({ repositories, principal? })`](../app/server/routes.md) | Déclarer des endpoints de données Repository avec Collections, actions et politiques explicites |
| `defineRootRoutes(createRouter)` | Déclarer des routes à la racine de l'application (en dehors de `/api`) |
| `defineHttpMiddleware({ name, register })` | Enregistrer un middleware HTTP nommé |
| `defineAppConfig({ defaults, env, fields, writable, apply, public, validate })` | Définir une section de configuration serveur, ses métadonnées et ses règles |
| `defaultAppConfigs({ section: factory })` | Composer les sections de configuration serveur |
| `config.get<T>(key)` | Lire une valeur de configuration effective ; peut retourner `undefined` |
| `config.update(changes, options)` | Persister les changements de configuration modifiables à l'exécution dans le magasin actif |
| `config.reload()` | Recharger les sources de configuration |

Consultez [Routes](../app/server/routes.md), [Lire et écrire avec Repository](../app/database/repositories.md), [Extensions serveur](../plugins/extensions/server.md) et [Référence de configuration](configuration.md).

## Documentation associée

- [Routes](../app/server/routes.md) : guide complet sur les routes serveur personnalisées, middlewares et endpoints Repository.
- [Requêtes API](../app/client/api-requests.md) : appeler les API côté client avec `useApiClient()`, TanStack Query et `useSubmission()`.
- [Conteneur d'injection de dépendances](../framework/dependency-injection.md) : `ServiceContainer`, hooks de cycle de vie `ServiceProvider` et DI client/serveur.
- [Service tokens](service-tokens.md) : index de référence des ServiceTokens publics du framework et des plugins intégrés.
- [Lire et écrire avec Repository](../app/database/repositories.md) : `databaseManagerToken`, requêtes Repository, écritures, transactions et politiques de permissions.
- [Référence CLI](cli.md) : commandes `pnpm nocobase`, y compris `openapi check` et `openapi export`.
