---
title: Requêtes API
metaDescription: "Appelez des endpoints personnalisés, en streaming et Repository avec useApiClient dans NocoBase 3, combinez TanStack Query, le hook useListData du modèle et resolveListState avec des tableaux synchronisés sur l'URL, et concevez des soumissions idempotentes avec useSubmission, FeedbackForm, useToaster, createUuid et copyText."
---

Le client NocoBase 3 combine `@nocobase/api-client`, TanStack Query intégré, des hooks de liste synchronisés avec l'URL et des contrôleurs de soumission idempotents, afin que le chargement des données, les actualisations inter-vues, la protection contre les doubles soumissions et la gestion des erreurs reposent sur un contrat unique et cohérent.

## Effectuer des requêtes avec l'API Client

### Endpoints personnalisés, réponses en streaming et actions Repository

Résolvez le singleton global `apiClientToken` dans vos composants via `useApiClient()` depuis `@nocobase/app-client`. Il utilise par défaut `baseURL = config.get('api.baseURL') ?? resolveAppUrl('/api')`, `credentials: 'include'`, et envoie dynamiquement `Accept-Language: i18n.getLocale()` sur chaque requête.

`ApiClient` expose trois surfaces d'appel :

```ts
import { useApiClient } from '@nocobase/app-client';

const api = useApiClient();

// 1. Route HTTP personnalisée (GET et Accept: application/json par défaut ; définit Content-Type pour json)
const summary = await api.request<{ data: { totalCents: number } }>({
  path: '/orders/summary',
  query: { status: 'paid' },
  signal,
});

// 2. Réponse en streaming (Accept: text/event-stream par défaut ; lève ApiClientError si non-OK, 204 ou corps absent)
const stream = await api.stream({
  method: 'POST',
  path: '/orders/export-stream',
  json: { status: 'paid' },
  signal,
});

// 3. API Repository (POST /<collection>/<action>, déballe automatiquement response.data)
const orders = api.repository<Order, CreateOrderInput, UpdateOrderInput>('orders');

// findMany retourne un RemoteRepositoryQuery implémentant à la fois PromiseLike<Order[]> et AsyncIterable<Order> NDJSON
const list = await orders.findMany({
  filter: { status: 'pending' },
  sort: ['-createdAt'],
  limit: 20,
  signal,
});

// Lecture NDJSON en streaming (Accept: application/x-ndjson) ; ne mélangez jamais await et for await et n'itérez pas deux fois (lève QUERY_ALREADY_CONSUMED)
for await (const row of orders.findMany({ filter: { status: 'paid' }, signal })) {
  processRow(row);
}

// Les écritures acceptent idempotencyKey (en-tête Idempotency-Key) et ifVersion pour la concurrence optimiste
const { record } = await orders.updateOne({
  filterByTk: orderId,
  values: { note: 'Expédition prioritaire' },
  ifVersion: currentVersion,
  idempotencyKey,
  signal,
});
```

`RemoteRepository` prend en charge les 9 actions (`findMany`, `findOne`, `aggregate`, `groupBy`, `count`, `exists`, `createOne`, `updateOne`, `deleteOne`) et se combine avec les builders de `@nocobase/repository-input` (`buildFilter`, `buildSelect`, `buildSort`, `buildAggregate`, `buildCreateValues`, `buildUpdateValues`).

### ApiClientError, retours toast et utilitaires d'URL

- **Propriétés d'`ApiClientError`** : les réponses hors 2xx lèvent `ApiClientError` avec `status`, `payload`, `reason` (`payload.error.reason`), `domain`, `requestId` (`x-request-id` ou `payload.error.requestId`) et `retryAfter` (`retry-after`).
- **Retour toast standard** : appelez `useToaster()`, qui expose **uniquement `show(options)` et `close(id)`** (il n'existe pas de raccourcis `toaster.success()` ou `toaster.error()`). Associez les toasts d'erreur à `errorToastOptions(error)` pour joindre automatiquement le `requestId` :

```ts
import { errorToastOptions, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

// Retour de succès
toaster.show({ type: 'success', title: t('orders.saved') });

// Retour d'erreur
toaster.show({
  type: 'error',
  title: t('orders.saveFailed'),
  ...errorToastOptions(error),
});
```

- **Résolution d'URL** : `@nocobase/app-client` exporte `resolveAppBase()` (lit `app.basePath` depuis `<script id="nocobase-runtime-config">`), `resolveAppUrl(path)` et `resolveAssetUrl(path)` (respecte un `BASE_URL` CDN absolu).

## Interrogation des données, état de liste et persistance dans l'URL

### TanStack Query et actualisation inter-vues avec useListData du modèle

`<AppClientProviders>` monte `<QueryClientProvider>` au niveau le plus interne autour des routes avec `APP_QUERY_DEFAULTS` (`{ queries: { refetchOnWindowFocus: false, placeholderData: keepPreviousData } }`) et le réinitialise proprement à chaque changement de session active. Combinez `useQuery` et `useApiClient` avec `refreshRealtimeQueries` dans [Abonnements temps réel](realtime.md).

Le modèle par défaut fournit également `#hooks/use-list-data` et `#hooks/use-data-changes` avec **synchronisation inter-vues** intégrée (remplaçant le branchement manuel via `<Outlet context={{ reload }} />`) :

```tsx
import { announceDataChange } from '#hooks/use-data-changes';
import { useListData } from '#hooks/use-list-data';

// Les pages liste et détail partagent des scopes
const request = useListData<OrdersPage>(`/orders?${params.toString()}`, {
  active,
  keepPreviousData: true,
  scopes: ['orders'],
});

// Annoncez les mutations après enregistrement : les vues à scope unique remplacent directement leurs données depuis results ; les vues qui se recoupent fusionnent ou rechargent (différé si inactif)
announceDataChange({
  scopes: ['orders', `orders:${updated.id}`],
  results: { [`orders:${updated.id}`]: { data: updated } },
});
```

`useListData` vide les données `data` mises en cache en cas de réponse `401`, `403` ou `404` afin qu'aucun enregistrement obsolète ou non autorisé ne reste affiché à l'écran.

### Cartographier l'état complet d'une liste avec resolveListState

`resolveListState(snapshot, rowCount, filtered)` de `@nocobase/app-client` réduit l'état d'une requête en 8 valeurs déterministes (`'loading' | 'empty' | 'no-results' | 'unauthenticated' | 'forbidden' | 'failed' | 'refresh-failed' | 'ready'`), à associer à `listStateShowsData(state)` et `<ListFeedback>` (`#components/list-feedback`).

**Différence de forme de l'instantané** : `resolveListState` attend un `ListSnapshot` (`{ data?, error?, isPending?, isFetching?, isPlaceholderData? }`). Passez directement les résultats TanStack Query, et **mappez explicitement `isPending`** lorsque vous utilisez `useListData` du modèle (qui renvoie `{ data, loading, error }`) :

```ts
import { resolveListState } from '@nocobase/app-client';

// Avec TanStack Query
const queryState = resolveListState(ordersQuery, rows.length, hasFilters);

// Avec useListData du modèle
const listState = resolveListState(
  {
    data: request.data,
    error: request.error,
    isPending: request.loading && !request.data,
  },
  rows.length,
  hasFilters,
);
```

### Persister les filtres, la pagination et le tri dans l'URL

Le modèle par défaut fournit `#hooks/use-list-location` (`{ params, setParams, active }` appuyé sur `useRouteSearches()`) ainsi que `#hooks/use-table-url-state` :

- `useTableUrlState` synchronise `TABLE_URL_KEYS` (`['page', 'pageSize', 'sort', 'order', 'orderBy']`) et prend en charge `sortFormat: 'sort-order' | 'orderBy'` ainsi que `defaultSorting`.
- Les numéros de page hors plage (par exemple après la suppression de la dernière ligne de la dernière page) se corrigent automatiquement tout en conservant les filtres, avec un plafond de 2 tentatives par contexte avant de remonter `ListRecoveryError`.
- Les pages de détail enfants utilisent `useAncestorSearch(pathname, publicKeys)` pour revenir à la liste parente en conservant ses paramètres de requête intacts.

## Soumissions de formulaires sûres et retour interactif

### Empêcher les doubles soumissions avec useSubmission et Idempotency-Key

Utilisez `useSubmission({ scope, timeoutMs? })` (par défaut `30_000` ms) depuis `@nocobase/app-client` pour les formulaires d'écriture. Ce hook génère des clés d'opération compatibles HTTP via `createOperationKey()` et des empreintes d'entrée SHA-256 via `@noble/hashes/sha2.js` (évitant ainsi `crypto.subtle` limité à HTTPS), en ne stockant que `{ key, digest }` dans `sessionStorage` :

```tsx
import { useApiClient, useSubmission } from '@nocobase/app-client';

const api = useApiClient();
const submission = useSubmission({ scope: `orders:edit:${orderId}` });

const handleSubmit = async (values: UpdateOrderInput) => {
  // Exécutez toujours la validation côté client AVANT d'appeler submission.run() !
  if (!validateLocally(values)) return;

  await submission.run(
    values,
    async (idempotencyKey, signal, snapshot, recovering) => {
      const { record } = await api.repository<Order>('orders').updateOne({
        filterByTk: orderId,
        values: snapshot,
        idempotencyKey,
        signal,
      });
      return record;
    },
  );
};
```

Le fichier `server/providers/submission.ts` du modèle par défaut configure `repositoryIdempotencyToken` (`required: true`) et purge chaque heure les reçus de mutation expirés. Les mutations en plusieurs étapes peuvent dériver des clés déterministes par étape à l'aide de `deriveSubmissionKey(key, label)`.

### Sémantique de reprise, préservation du brouillon et confirmation du résultat

Gardez trois règles à l'esprit avec `useSubmission` :

1. **Validez avant d'appeler `run()`** : un retour normal depuis `execute` (y compris `return undefined`) efface immédiatement `pending` et supprime l'entrée de `sessionStorage`. Ne placez jamais de validation client avec un `return` anticipé à l'intérieur de `execute`, sans quoi une tentative de reprise risquerait de jeter la clé d'idempotence stockée.
2. **`recovering` et exceptions d'effacement sur 4xx** : le 4e paramètre du callback, `recovering: boolean`, indique si un précédent résultat incertain est en cours de rejeu. Sur une `ApiClientError`, `pending` n'est effacé automatiquement **que lorsque `!recovering` ET `400 <= status < 500` ET `reason` ne figure pas dans `['OPERATION_EXPIRED', 'OPERATION_CONFLICT', 'REQUEST_TIMEOUT']`**. Tous les autres échecs (`SubmissionTimeoutError`, erreurs 5xx, erreurs réseau ou erreurs 4xx pendant une reprise) conservent `pending` et le brouillon du formulaire jusqu'à une nouvelle tentative ou une résolution explicite via `submission.acknowledgeOutcome('committed' | 'not-committed')`.
3. **Protection contre les conflits** : modifier les entrées tant qu'un état `pending` n'est pas résolu lève `PendingSubmissionError` jusqu'à ce que la soumission précédente soit réglée.

### Utiliser FeedbackForm et usePendingFeedback

- **`<FeedbackForm>` (`#components/feedback-form`)** : enveloppe `FormFeedback` et `formFeedbackErrors`, relie `error.payload.error.fieldViolations` du serveur aux champs accessibles non modifiés, place le focus sur le premier contrôle invalide dans l'ordre du DOM (en appelant `field.reveal?.()`), connecte `values` et `savedValues` à la confirmation d'abandon automatique de `RouteOverlay`, et émet `nocobase:form-submit` pour empêcher la fermeture des overlays pendant une requête en cours.
- **`usePendingFeedback(busy, identity?)` et `<PendingButton>`** : retarde l'affichage du spinner de `300ms` pour éviter tout clignotement, active `longWaiting: true` après `10 000ms` et se réinitialise de manière synchrone dès que `busy` ou `identity` change.

## Utilitaires navigateur compatibles HTTP et réseau local (LAN)

Les API navigateur `crypto.randomUUID()` et `navigator.clipboard.writeText()` exigent un contexte sécurisé (HTTPS ou `localhost`) et échouent sur des adresses HTTP en réseau local. Utilisez plutôt les utilitaires sûrs fournis par `@nocobase/app-client`.

### Générer des UUID avec createUuid

```ts
import { createUuid } from '@nocobase/app-client';

const draftId = createUuid(); // basé sur crypto.getRandomValues, fonctionne en HTTP simple
```

### Copier du texte en toute sécurité avec copyText

`copyText(text, { container? })` utilise en priorité `navigator.clipboard.writeText` et bascule de manière synchrone en HTTP vers un `<textarea>` masqué + `document.execCommand('copy')` à l'intérieur de la boîte de dialogue active (ou de `container`), tout en restaurant le focus et la sélection :

```tsx
import { copyText, useToaster } from '@nocobase/app-client';

const toaster = useToaster();

const handleCopy = async (orderNo: string) => {
  const copied = await copyText(orderNo);
  toaster.show({
    type: copied ? 'success' : 'error',
    title: copied ? t('actions.copied') : t('actions.copyFailed'),
  });
};
```

## Vérification et tests

Couvrez ces quatre points dans vos tests unitaires et d'intégration :

1. **Aller-retour de l'état d'URL** : les filtres, le tri et les numéros de page persistent dans les paramètres de requête de l'URL, survivent à la navigation vers le détail et au retour, et se recalent proprement lors de la suppression du dernier élément de la dernière page.
2. **États de liste** : vérifiez que `401`, `403`, `500`, une liste vide et des filtres sans résultat produisent la sortie `resolveListState` attendue et effacent les données obsolètes sur `401/403`.
3. **Soumission idempotente et reprise** : simulez un `503 REQUEST_TIMEOUT` ou une réponse perdue pour vérifier que les brouillons et `pending` persistent, que les relances réutilisent exactement le même `Idempotency-Key` et que le succès nettoie `sessionStorage`.
4. **Compatibilité HTTP simple** : vérifiez que `createUuid()` et le repli de `copyText()` fonctionnent hors contexte sécurisé et signalent le résultat via `toaster.show(...)`.

## Documentation associée

- Définir les routes serveur, la validation Zod et `executeIdempotentMutation` : [Routes](../server/routes.md)
- Enveloppes de réponse, codes d’erreur, pagination et en-tête `Idempotency-Key` : [Spécification de l'API HTTP](../../reference/http-api.md)
- Actualiser automatiquement le cache TanStack Query via les événements WebSocket : [Abonnements temps réel](realtime.md)
- État de session client et contrôles de permissions autour des appels API : [Authentification et autorisation](auth.md)
