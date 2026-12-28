---
title: Abonnements temps réel
metaDescription: "Utilisez pas à pas useRealtimeRefresh, refreshRealtimeQueries, useRealtimeReadiness, useRealtimeTopic et realtimeClientToken dans le client NocoBase 3 : actualisation de pages en direct, élimination des conditions de concurrence au chargement initial, réutilisation dans les services hors React, configuration client, suspension en arrière-plan et reprise sur resync."
---

Les abonnements temps réel dans le client NocoBase 3 reposent sur un modèle d'**invalidation légère poussée par le serveur suivie d'un rechargement HTTP authentifié**. Le client n'expose aucune méthode `publish()`. Le conteneur applicatif enregistre par défaut le singleton global différé `realtimeClientToken`, avec reconnexion automatique lors des changements de session, invalidation des permissions en direct et bannière d'état hors ligne intégrée, afin que les pages n'aient jamais à gérer les WebSockets manuellement.

> [!TIP]
> Toutes les écritures métier et les lectures d'instantanés faisant foi continuent de passer par [Requêtes API](api-requests.md). Pour déclarer des topics côté serveur, appliquer la ré-autorisation au niveau des ressources et publier des signaux après validation de transaction, voir [Temps réel](../server/realtime.md).

## Démarrage rapide : actualiser des vues avec `useRealtimeRefresh`

Pour la plupart des pages métier, mettre en place l'actualisation en direct consiste simplement à associer `useRealtimeRefresh` et `refreshRealtimeQueries` de `@nocobase/app-client` :

```tsx
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  refreshRealtimeQueries,
  useApiClient,
  useRealtimeRefresh,
} from '@nocobase/app-client';

export function OrdersListPage() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    queryFn: () =>
      api
        .repository<Order>('orders')
        .findMany({ sort: (s) => s.field('createdAt').desc() }),
  });

  const realtime = useRealtimeRefresh(
    'orders:list',
    (signal) =>
      refreshRealtimeQueries(queryClient, { queryKey: ['orders', 'list'] }, signal),
    { delayMs: 150 },
  );

  return (
    <div>
      {realtime.status === 'failed' && (
        <button type="button" onClick={realtime.retry}>
          Réessayer les mises à jour en direct
        </button>
      )}
      {/* Afficher ordersQuery.data */}
    </div>
  );
}
```

### Trois règles fondamentales à respecter

1. **Associez toujours TanStack Query à `refreshRealtimeQueries` plutôt qu'à un simple `invalidateQueries`** : si une invalidation arrive alors qu'une requête HTTP plus ancienne est encore en cours, `refreshRealtimeQueries()` attend la résolution de la `query.promise` en cours (en respectant son propre `signal` sans annuler brutalement les autres observateurs) avant de lancer un rechargement exact, afin qu'une réponse obsolète ne puisse jamais écraser un état plus récent. Si l'actualisation renvoie une `ApiClientError` `401` ou `403`, les données sensibles mises en cache sont immédiatement purgées et l'erreur est relancée.
2. **`refresh(signal)` doit retourner la véritable `Promise` de requête et ne doit pas avaler les erreurs** : les callbacks inline sont stabilisés en interne via `callbacksRef` et ne provoquent pas de renouvellement intempestif d'abonnement ; en revanche, passer un déclencheur synchrone qui ne retourne pas de `Promise` (comme `useListData().reload` du modèle par défaut) ou intercepter les erreurs en retournant `undefined` empêche le planificateur de sérialiser les exécutions concurrentes, de suivre l'état d'échec ou de réessayer automatiquement.
3. **Calibrage initial automatique `onReady`** : après le montage de `useRealtimeRefresh`, la réception de l'accusé initial `subscribed` du serveur déclenche une actualisation de calibrage pour combler l'intervalle entre la lecture HTTP initiale et l'activation effective de l'abonnement. Pour supprimer complètement tout double chargement initial, utilisez `useRealtimeReadiness` présenté ci-dessous.

### Regroupement par debounce, suspension en arrière-plan et options de reprise

`useRealtimeRefresh(topic, refresh, options?)` prend en charge les options courantes suivantes :

| Option | Défaut | Description |
| --- | --- | --- |
| `enabled` | `true` | Passer `false` ou un `topic` vide (`null` / `undefined`) met en pause et désabonne |
| `delayMs` | `100` | Fenêtre de debounce (en ms) pour regrouper les courtes rafales d'événements |
| `retries` / `retryDelayMs` / `retryMaxDelayMs` | `3` / `1000` / `30000` | Nouvelles tentatives avec backoff exponentiel après échec transitoire d'actualisation (avec jitter de `0.5..1.0x`) |
| `shouldRetry` | `isTransientRefreshError` | Réessaie par défaut sur erreurs réseau, erreurs hors `ApiClientError`, `<400`, `>=500`, `408` et `429` ; s'arrête immédiatement sur `401`, `403`, `404` et autres erreurs 4xx |
| `refreshIntervalMs` | Désactivé | Intervalle optionnel de polling périodique de calibrage à basse fréquence (à activer selon les besoins de rattrapage) |
| `onError` / `onStateChange` | — | Callbacks pour les erreurs d'actualisation et les changements d'état du planificateur |
| `onSubscriptionError` / `onSubscriptionStateChange` | — | Callbacks pour les échecs d'autorisation d'abonnement et les changements d'état d'abonnement (indépendants des échecs d'actualisation) |

Dans l'objet retourné `{ status, stale, failures, error, lastSuccessfulRefresh, retry }`, `status` prend l'une des valeurs `'idle' | 'pending' | 'refreshing' | 'retrying' | 'failed' | 'closed'`, et appeler `retry()` relance à la fois l'abonnement sous-jacent et le planificateur d'actualisation. Lorsque la page se trouve dans un onglet en arrière-plan, les événements reçus se contentent de marquer l'état comme obsolète sans envoyer de requête HTTP ; le retour au premier plan (`visibilitychange`) déclenche une actualisation regroupée uniquement si des événements en attente ou un échec réessayable sont survenus pendant la mise en arrière-plan, tandis que le retour en ligne (`online`) effectue proactivement une validation unique. Une fois passé à `'failed'`, les événements entrants ordinaires ne lèvent pas automatiquement l'état d'échec : rétablissez-le en appelant `retry()`, en attendant que le topic redevienne `onReady` ou en laissant une erreur transitoire se relancer au retour au premier plan ou au retour en ligne.

## Utilisation avancée : conditions de concurrence au chargement initial, événements bruts et code hors React

### Éliminer les conditions de concurrence au chargement initial avec `useRealtimeReadiness`

Pour les pages fortement sensibles à la fraîcheur (comme la gestion des permissions ou les files de prise en charge de tickets), conditionnez l'instantané HTTP initial à `useRealtimeReadiness(topics, onRecovery?)` afin que la première requête ne démarre qu'une fois tous les topics confirmés prêts :

```tsx
import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  refreshRealtimeQueries,
  useApiClient,
  useRealtimeReadiness,
  useRealtimeTopic,
} from '@nocobase/app-client';

const TOPICS = ['orders:list'] as const;

export function LiveOrdersBoard() {
  const api = useApiClient();
  const queryClient = useQueryClient();

  const refresh = useCallback(() => {
    void refreshRealtimeQueries(queryClient, {
      queryKey: ['orders', 'list'],
    }).catch((error) => {
      console.error("Échec de l'actualisation des commandes.", error);
    });
  }, [queryClient]);

  // Attend les accusés d'abonnement ; bascule vers HTTP après 1 s (FALLBACK_MS) ou en cas de problème de connexion, puis exécute refresh à la reprise
  const ready = useRealtimeReadiness(TOPICS, refresh);

  useRealtimeTopic('orders:list', refresh);

  const ordersQuery = useQuery({
    queryKey: ['orders', 'list'],
    enabled: ready,
    queryFn: () =>
      api
        .repository<Order>('orders')
        .findMany({ sort: (s) => s.field('createdAt').desc() }),
  });

  return <OrdersTable data={ordersQuery.data} loading={ordersQuery.isPending} />;
}
```

- **Ne bloque jamais indéfiniment le chargement initial** : si les accusés de réception n'arrivent pas sous `1 000` ms (`FALLBACK_MS`), si la connexion est dans l'état `'reconnecting' | 'closed'`, ou si un topic signale une erreur d'abonnement, `useRealtimeReadiness` retourne immédiatement `true` pour laisser le rendu HTTP s'exécuter, puis invoque `onRecovery()` dès que les abonnements s'établissent ou se rétablissent afin de rattraper les mises à jour manquées. Passer un tableau vide retourne immédiatement `true`.
- **Gestion des erreurs et des rafales** : lorsque vous déclenchez `refreshRealtimeQueries()` directement depuis `useRealtimeTopic`, interceptez toujours les rejets (comme illustré avec `.catch(...)` ci-dessus) ; si une page subit des rafales fréquentes et nécessite un regroupement par debounce ainsi que des reprises transitoires, associez-le à `createRealtimeRefresh` ci-dessous.

### Recevoir directement les événements bruts et l'état de connexion

- **`useRealtimeTopic<Payload>(topic, listener, options?)`** : reçoit les événements serveur bruts `{ type: 'event', eventId?, topic, payload, publishedAt }`, adaptés aux mises à jour ciblées d'état local ou au retour interactif ; accepte `{ enabled?, onReady?, onError?, onStateChange? }` avec stabilisation des callbacks inline.
- **`useRealtimeConnectionState()`** : s'abonne à l'état global de la connexion `'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed'` via `useSyncExternalStore`.

### Modules hors React et partage entre plusieurs observateurs

En dehors de l'arbre de composants React (par exemple dans un `ServiceProvider` client, un service de boîte de réception in-app ou un module coordonnant plusieurs topics), utilisez les primitives agnostiques du framework exportées par `@nocobase/app-client` :

- Résolvez `realtimeClientToken` depuis le conteneur pour obtenir `RealtimeClient` (qui expose `watch(topic, options)`, `subscribe(topic, listener)`, `reconnect()`, `close()` ainsi que des méthodes d'écoute d'état).
- Utilisez `createRealtimeRefresh(refresh, options?)` pour réutiliser le regroupement d'événements, la prise en compte de la visibilité et les reprises à backoff exponentiel, et utilisez `watchReadiness(realtime, topics, options?)` pour coordonner des barrières de disponibilité multi-topics ; libérez toujours les deux handles de nettoyage lors de l'arrêt de l'hôte.
- **Partage d'un abonnement unique** : lorsque plusieurs composants ou services s'abonnent au même topic, le client partage automatiquement **un seul abonnement côté serveur** ; les observateurs tardifs rejoignant un topic déjà prêt ou en erreur reçoivent `onReady` ou `onStateChange('error')` / `onError` de façon asynchrone via `queueMicrotask`.

## Gestion intégrée des connexions, configuration et dépannage

### Câblage automatique et capacités globales intégrées

- **Connexion différée et libération automatique** : `realtimeClientToken`, enregistré par `CoreClientServiceProvider`, dérive par défaut l'URL `/ws` de même origine à partir de `api.realtimeURL` ou `api.baseURL` (`http:` vers `ws:`, `https:` vers `wss:`). Aucune connexion WebSocket n'est ouverte tant qu'aucun abonnement n'existe ; fermer le dernier abonnement libère automatiquement la socket, et `app.shutdown()` la nettoie.
- **Reconnexion automatique sur changement d'identité** : `AuthenticationProvider` surveille `[session?.user.id, session?.session.id]` et appelle automatiquement `realtime.reconnect()` lors d'une connexion, d'une déconnexion, d'un changement de compte ou du remplacement de session après réinitialisation de mot de passe dès lors que le client temps réel a déjà été créé et détient des abonnements actifs. Le rendu des pages ne se bloque jamais en attente d'une négociation WebSocket.
- **Invalidation intégrée des permissions et bannière d'état réseau** : `AuthorizationServiceProvider` s'abonne dès le démarrage aux topics de changement de permissions via `watchReadiness()` et actualise immédiatement les permissions mises en cache lors d'une mise à jour ou d'une reprise après reconnexion. Dans les mises en page authentifiées, `<NetworkStatusBar />` affiche une bannière supérieure non bloquante lorsque le client est hors ligne ou bloqué dans l'état `'connecting' | 'reconnecting'` pendant plus de `3 000` ms (`NETWORK_STATUS_DELAY_MS`), accompagnée d'un bouton de nouvelle tentative manuelle (appelant `realtime.reconnect()`) durant les états de connexion instables.

### Configuration client, suspension en arrière-plan et frontières des codes d'erreur

1. **Options de configuration client** : configurez `realtimeURL` (endpoint WebSocket personnalisé) et `realtimeHiddenDisconnectMs` (durée d'inactivité avant déconnexion lorsqu'un onglet reste masqué en continu ; `600 000` ms soit 10 minutes par défaut, `0` pour désactiver) à l'exécution sous `client.api` dans `config.yml`, injectées en direct lors du service des pages par le serveur sans nécessiter de rebuild frontend. Vous pouvez aussi ajuster les valeurs par défaut du code frontend dans `client/config/api.ts` (la modification des sources nécessite de rebuilder les assets frontend).
2. **Keepalive au premier plan et suspension en arrière-plan** : tant qu'une page est visible, le client envoie un `ping` applicatif toutes les 30 secondes (un délai d'attente `pong` de 10 secondes déclenche une reconnexion) ; lorsque l'onglet est masqué, le `ping` initié par le navigateur se met en pause (la connexion reste maintenue par le heartbeat natif du serveur) jusqu'à ce que l'onglet reste masqué en continu pendant `realtimeHiddenDisconnectMs`, moment auquel le client se déconnecte en passant à `'idle'`, puis se reconnecte automatiquement et déclenche `onReady` au retour au premier plan ou au retour en ligne.
3. **Validation synchrone des topics** : `watch()` et `subscribe()` valident de manière synchrone le nom des topics par rapport à `/^[a-z][a-z0-9:-]{0,127}$/` ; les lettres majuscules ou les underscores **lèvent de manière synchrone `RealtimeProtocolError('INVALID_TOPIC')`**.
4. **Erreurs d'abonnement transitoires contre permanentes** : seules `SUBSCRIPTION_TIMEOUT` (10 secondes par défaut), `AUTHORIZATION_TIMEOUT`, `AUTHORIZATION_BUSY`, `REALTIME_ERROR` et `SERVICE_CLOSED` sont réessayées automatiquement avec backoff exponentiel (5 tentatives par défaut, de 1 s à 30 s avec jitter) ; `FORBIDDEN`, `TOPIC_NOT_FOUND`, `TOPIC_CLOSED` et `AUTHENTICATION_REQUIRED` sont des erreurs permanentes qui demeurent dans l'état `'error'` jusqu'à un appel explicite à `retry()` ou un changement de session provoquant une reconnexion.
5. **Reprise sur `resync` serveur et tests unitaires** : lorsque le serveur envoie une trame `{ type: 'resync' }` (par exemple après la reconnexion d'un broker Redis en édition Enterprise), le client détruit automatiquement l'ancienne socket, se reconnecte avec jitter, ré-accuse réception de tous les topics et déclenche les actualisations de calibrage `onReady`. Dans vos tests Vitest, résolvez `realtimeClientToken` depuis le conteneur applicatif de test pour bouchonner `watch`, ou construisez `createRealtimeClient` depuis `@nocobase/realtime/client` avec un faux WebSocket pour tester le regroupement par debounce, la purge du cache sur 401/403 et le repli de disponibilité au bout d'une seconde.

## Documentation associée

- [Temps réel](../server/realtime.md) : déclaration des topics côté serveur, ré-autorisation au niveau des ressources, publication post-commit et mise à l'échelle Redis Enterprise
- [Requêtes API](api-requests.md) : `useApiClient`, requêtes Repository, TanStack Query et soumissions de formulaires
- [Services et conteneur](services-and-container.md) : `ServiceProvider` client, résolution de tokens du conteneur et cycle de vie démarrage/arrêt
- [Configuration](configuration.md) : valeurs par défaut de `client/config/` et frontière de la section `client` dans `config.yml`
- [Authentification et autorisation](auth.md) : surveillance de l'état de session frontend et actualisation des permissions en temps réel
- [Tokens de service](../../reference/service-tokens.md) : aide-mémoire des chemins d'import des principaux tokens client et serveur
