---
title: Temps réel
metaDescription: "Guide pas à pas de @nocobase/realtime et realtimeServiceToken sur le serveur NocoBase 3 : déclarer des topics et publier après validation de transaction en deux étapes, appliquer la réautorisation dynamique par ressource et la déconnexion de session, maintenir les proxys Nginx ouverts et configurer les limites config.yml ainsi que la diffusion multi-instances Redis Enterprise."
---

Lorsque des données backend évoluent et que les pages ouvertes dans le navigateur doivent se rafraîchir rapidement, utilisez `@nocobase/realtime` pour pousser un signal léger d'invalidation (ou un instantané remplaçable) vers les connexions abonnées afin que le frontend recharge les dernières données via des endpoints HTTP autorisés.

Lorsque `options.websocket` n'est pas personnalisé, le modèle par défaut relie automatiquement `RealtimeProvider` (avec un courtier mono-processus intégré `inMemory`) et l'endpoint de mise à niveau `/ws`. **En développement, aucune configuration n'est requise : résolvez `realtimeServiceToken` et commencez immédiatement à l'utiliser.**

> [!TIP]
> La messagerie temps réel est volontairement **unidirectionnelle serveur vers client, au mieux (best-effort) et non persistante**. N'incluez jamais de champs sensibles ni d'agrégats métier complets dans les charges utiles poussées. Pour des événements de domaine durables liés de façon atomique aux transactions de base de données, consultez [Courtier de messages](message-broker.md) ; pour l'exécution asynchrone ou les planifications récurrentes, consultez [Tâches en arrière-plan](jobs.md) et [Files d'attente](queues.md) ; pour les abonnements navigateur et le rechargement regroupé, consultez [Abonnements temps réel](../client/realtime.md).

## Démarrage rapide : boucler un envoi temps réel en deux étapes

Dans NocoBase 3, les clients ne peuvent pas s'abonner à des topics non déclarés et n'ont pas le droit d'envoyer de trames `publish` (le protocole les rejette avec `PUBLISH_FORBIDDEN`). Côté serveur, deux étapes suffisent pour compléter la boucle.

### Étape 1 : déclarer les topics dans `ServiceProvider.boot()`

Résolvez `realtimeServiceToken` depuis `@nocobase/app-server/realtime`, déclarez vos topics lors du `boot()` de l'application et fermez leurs handles dans `shutdown()` :

```ts
import type { Application } from '@nocobase/app-server/application';
import {
  realtimeServiceToken,
  type RealtimePublicTopic,
  type RealtimeUserTopic,
} from '@nocobase/app-server/realtime';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrdersRealtimeProvider extends ServiceProvider<Application> {
  public readonly name = 'app/orders-realtime';
  public orderListTopic!: RealtimePublicTopic<{ changed: true }>;
  public inboxBadgeTopic!: RealtimeUserTopic<{ unreadCount: number }>;

  public override async boot(): Promise<void> {
    const realtime = this.app.container.resolve(realtimeServiceToken);

    // Topic de diffusion : retourne publish(payload), distribuant à tous les abonnés autorisés de ce topic
    this.orderListTopic = realtime.defineTopic<{ changed: true }, 'public'>(
      'orders:list',
      {
        audience: 'public',
        authenticated: true,
        delivery: 'latest',
      },
    );

    // Topic par utilisateur : exige un principal authentifié et retourne publishFor(userId, payload)
    this.inboxBadgeTopic = realtime.defineTopic<{ unreadCount: number }, 'user'>(
      'notifications:inbox',
      {
        audience: 'user',
        delivery: 'latest',
      },
    );
  }

  public override async shutdown(): Promise<void> {
    this.orderListTopic?.close();
    this.inboxBadgeTopic?.close();
  }
}
```

- **Règles de nommage et de conflit** : un nom de topic doit commencer par une lettre minuscule, comporter au plus 128 caractères et ne contenir que des lettres minuscules, des chiffres, des deux-points `:` et des tirets `-` (`/^[a-z][a-z0-9:-]{0,127}$/` ; les majuscules ou underscores lèvent `INVALID_TOPIC`). Tout chevauchement de motif avec un topic ou une famille de topics existante lève `TOPIC_ALREADY_REGISTERED`.
- **Fermeture des handles** : appeler `close()` désenregistre la définition et envoie une trame `unsubscribed` aux abonnés actifs. Toute publication ultérieure via ce handle lève `TOPIC_CLOSED`.

### Étape 2 : publier les signaux après validation de la transaction

Les signaux de rafraîchissement temps réel doivent être envoyés **après** le commit de la transaction de base de données. Dans le cas contraire, les navigateurs qui rechargent aussitôt risquent de lire des données non validées ou de déclencher des rafraîchissements inutiles après un rollback.

Publiez dans le callback `tx.afterCommit(...)` de la connexion transactionnelle et interceptez les erreurs du courtier dans ce callback afin qu'un échec de notification auxiliaire n'interrompe jamais l'opération métier validée :

```ts
import { databaseManagerToken } from '@nocobase/db';

const database = app.container.resolve(databaseManagerToken);

await database.transaction(async (tx) => {
  const { record: order } = await tx.repository('orders').updateOne({
    filter: { id: orderId },
    values: { status: 'paid', version: currentVersion + 1 },
  });

  tx.afterCommit(async () => {
    try {
      await orderListTopic.publish({ changed: true });
      await inboxBadgeTopic.publishFor(String(order.buyerId), { unreadCount });
    } catch (err) {
      logger.error({ err, orderId }, 'Échec de publication de l’invalidation temps réel');
    }
  });
});
```

Gardez trois limites à l'esprit lors de la publication :

1. **Utilisez `afterCommit` uniquement sur une connexion transactionnelle** : l'enregistrer sur la connexion racine l'exécute immédiatement sans l'attendre. Dès qu'un traitement doit attendre la validation d'une transaction externe, enregistrez-le sur le handle transactionnel `tx.afterCommit(...)` (consultez [Transactions](../database/transactions.md)).
2. **Validation JSON stricte synchrone et plafond de 64 KiB** : `publish()` et `publishFor()` valident les charges utiles de façon synchrone avant la première frontière asynchrone (avec rejet immédiat même s'il n'y a aucun abonné). Les valeurs telles que `undefined`, `NaN`, `Infinity`, les instances `Date`, les références circulaires et les tableaux creux lèvent `INVALID_PAYLOAD`, et une trame encodée unique ne peut pas dépasser `65 536` octets (`REALTIME_MAX_MESSAGE_BYTES`). Passez `parsePayload` si vous avez besoin d'une analyse ou validation métier.
3. **Ne sautez jamais une publication d'après le nombre local d'abonnés** : `realtime.subscriptionCount(topic)` compte uniquement les connexions du **processus courant** et ne doit jamais servir à court-circuiter une publication en déploiement multi-instances.

## Aller plus loin : autorisation dynamique par ressource, fusion et déconnexion de session

### Topics dynamiques par identifiant de ressource et réautorisation (`defineTopicFamily`)

Lorsque chaque enregistrement métier nécessite son propre canal (par exemple `orders:detail:ord-1001`), utilisez `defineTopicFamily(pattern, options)` :

```ts
const orderDetailFamily = realtime.defineTopicFamily<
  { orderId: string },
  { version: number }
>('orders:detail:{orderId}', {
  audience: 'public',
  authenticated: true,
  delivery: 'latest',
  async authorize({ principal, params, signal }) {
    if (!principal) return false;
    return orderAccessService.canReadOrder(
      principal.userId,
      params.orderId,
      { signal },
    );
  },
});

// Formate un nom de topic concret : 'orders:detail:ord-1001'
const topicName = orderDetailFamily.topic({ orderId: 'ord-1001' });

// Publie un signal d'invalidation sur le canal de cette commande après commit
await orderDetailFamily.publish({ orderId: 'ord-1001' }, { version: 4 });
```

- **Contraintes de motif et d'audience** : `defineTopicFamily` prend en charge uniquement `audience: 'public'`. Chaque paramètre `{paramName}` doit occuper un segment complet séparé par des deux-points et ne peut pas être le segment `0` (`{domain}:list` et `orders:detail-{orderId}` sont tous deux invalides). Les valeurs de paramètres à l'exécution doivent correspondre à `/^[a-z0-9-]+$/`.
- **Autorisation en deux phases à l'abonnement et à la livraison** : `authorize` s'exécute non seulement lorsque le client s'abonne, mais aussi **avant chaque livraison d'événement** à cet abonnement (réutilisez la même politique de permission que l'endpoint HTTP de détail correspondant). S'il retourne `false`, lève une erreur ou expire, le serveur refuse la livraison et supprime automatiquement l'abonnement.
- **Propagez toujours `signal`** : lorsque `authorize` expire (5 secondes par défaut), la tentative courante est immédiatement rejetée, mais la Promise sous-jacente non résolue continue d'occuper un emplacement global de concurrence (`maxConcurrentAuthorizations`) jusqu'à son terme. Les recherches en aval doivent respecter le `signal` reçu.

### Choisir entre `delivery: 'all'` et `'latest'`

- **`delivery: 'all'` (par défaut)** : délivre chaque événement dans l'ordre. Conservez `'all'` par défaut lorsque les clients s'appuient sur les identifiants d'enregistrements dans la charge utile pour des rafraîchissements ciblés, ou lorsque les messages représentent des journaux ou des deltas incrémentaux.
- **`delivery: 'latest'`** : tant qu'un événement précédent pour un abonnement n'a pas encore été envoyé, une charge utile plus récente écrase l'ancienne en file d'attente, ce qui allège la contre-pression sur les connexions lentes. Utilisez ce mode uniquement pour les signaux d'invalidation de liste complète (comme `{ changed: true }`) ou les instantanés complets remplaçables d'une ressource unique.

### Déconnecter proactivement des utilisateurs ou des sessions

Lorsque la logique métier doit révoquer immédiatement des connexions en ligne, appelez les méthodes de contrôle de session sur `RealtimeService` :

```ts
const realtime = app.container.resolve(realtimeServiceToken);

// Déconnecte toutes les sockets de cet utilisateur dans le processus courant, et diffuse aux pairs en mode Redis Enterprise
const localUserSockets = await realtime.disconnectUser(userId);

// Déconnecte uniquement les sockets en ligne associées à un sessionId précis
const localSessionSockets = await realtime.disconnectSession(sessionId);
```

- Les plugins d'authentification et d'utilisateurs appellent déjà `disconnectUser` automatiquement lors de la désactivation d'un compte, de la suppression d'un utilisateur ou de la réinitialisation d'un mot de passe. Pour expulser immédiatement une session de connexion spécifique, appelez explicitement `disconnectSession(sessionId)` (ou reposez-vous sur la révalidation périodique de session en repli).
- Les sockets concernées se ferment avec le code de statut WebSocket `1001`. La valeur de retour correspond toujours au nombre de sockets fermées dans le **processus courant**. En mode multi-instances, si la diffusion du message de contrôle échoue, l'appel rejette après avoir effectué la déconnexion locale, et les nœuds non atteints coupent malgré tout la connexion via la révalidation de session persistante.

## Déploiement en production, limites de configuration et montée en charge Redis Enterprise

### Proxys inverses, contrôle de même origine et maintien de connexion

L'endpoint de mise à niveau par défaut est `/ws` (`REALTIME_WEBSOCKET_PATH`). Lorsque vous relayez `/ws` via Nginx, Caddy ou un répartiteur de charge cloud, vous devez activer HTTP/1.1 et transmettre les en-têtes de mise à niveau et d'origine ; sinon les requêtes échouent en `403` ou les connexions se ferment prématurément :

```nginx
location /ws {
  proxy_pass http://127.0.0.1:13000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_read_timeout 3600s;
}
```

- **Poignée de main et protection de même origine** : les requêtes HTTP simples `GET /ws` retournent `426 Upgrade Required`. L'en-tête `Origin` du navigateur doit correspondre à l'origine déduite de `Host` et `X-Forwarded-Proto` ; toute divergence retourne `403`.
- **Battements natifs et révalidation échelonnée des sessions** : la couche transport envoie des trames WebSocket natives `ping` toutes les 30 secondes pour détecter les pairs morts ; aucun battement applicatif n'est donc nécessaire. Les connexions authentifiées revalident leur session serveur persistante à intervalles échelonnés dans la fenêtre `sessionCheckIntervalMs` (30 secondes par défaut) et se ferment avec le code `1008` si la session a expiré, été révoquée ou échoue à la validation.
- **Limite des justificatifs d'identité** : le résolveur de principal par défaut ne rafraîchit pas les sessions, contourne le cache de cookie et exclut explicitement les jetons émis tels que les clés API et les jetons `runToken` d'Agent, qui ne représentent pas des sessions temps réel navigateur.

### Configuration et limites principales (`config.yml`)

Le modèle par défaut enregistre `defineRealtimeConfig()` dans `server/config/realtime.ts` (il ne possède pas de variables d'environnement dédiées intégrées et se configure dans `config.yml` à la racine de l'application ; les anciennes clés `realtime.adapter`, `realtime.redis` et `realtime.broker.namespace` échouent directement à la validation). Les options les plus couramment ajustées sont :

| Chemin de configuration | Valeur par défaut | Description |
| --- | --- | --- |
| `realtime.namespace` | Nom de l'application (`default` par défaut) | Espace de noms logique isolant les canaux de diffusion entre plusieurs applications sur un cluster partagé |
| `realtime.broker.adapter` | `'inMemory'` si `broker` est omis | Nom de l'adaptateur de courtier ; obligatoire dès que `broker` est explicitement déclaré |
| `realtime.broker.setupTimeoutMs` | `5000` | Délai d'expiration de connexion initiale au courtier (ms) |
| `realtime.authorizationTimeoutMs` | `5000` | Délai d'expiration par callback `authorize` (ms) |
| `realtime.sessionCheckIntervalMs` | `30000` | Fenêtre de révalidation échelonnée de session pour les connexions authentifiées (ms) |
| `realtime.limits.maxConnections` | `10000` | Nombre maximal de connexions WebSocket simultanées par instance |
| `realtime.limits.maxSubscriptionsPerConnection` | `64` | Nombre maximal d'abonnements simultanés par connexion (incluant les autorisations en attente) |

Les autres limites de sécurité de connexion disposent de valeurs sûres par défaut (taille maximale d'une trame `65 536` octets, ne pouvant dépasser la limite protocolaire ; `64` messages en attente par connexion ; tampon d'envoi de `1 MiB` par connexion ; `256` autorisations concurrentes globales ; file d'attente de `2 048` autorisations ; fenêtre de déduplication des `10 000` événements récents) et peuvent être resserrées sous `realtime.limits` au besoin.

### Déploiement multi-instances : basculer sur la diffusion Redis Enterprise

> [!NOTE]
> La diffusion Redis Pub/Sub multi-instances est fournie par le plugin Enterprise `@nocobase/app-plugin-realtime-redis`. Les modèles Community et Professional n'incluent pas ce plugin ; les modèles Enterprise le préinstallent sans l'activer, vous devez donc l'enregistrer explicitement dans `server/plugins.ts` sur chaque instance avant utilisation.

Étape 1 : enregistrez le plugin dans `server/plugins.ts` :

```ts
// server/plugins.ts
import realtimeRedis from '@nocobase/app-plugin-realtime-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  realtimeRedis,
  // ...autres plugins
]);

export default serverPlugins;
```

Étape 2 : activez `adapter: redis` dans `config.yml` à la racine de l'application (les chaînes YAML sont littérales et n'évaluent pas automatiquement `${...}` ; injectez les secrets via des permissions fichier restreintes, le magasin de configuration ou des correspondances applicatives personnalisées de variables d'environnement, et ne validez jamais de vrais mots de passe dans le contrôle de version) :

```yaml
# config.yml
realtime:
  namespace: orders-prod
  broker:
    adapter: redis
    setupTimeoutMs: 5000
    connection:
      host: 127.0.0.1
      port: 6379
      db: 0
      password: replace-with-your-redis-password
      connectTimeout: 5000
      commandTimeout: 5000
```

Quatre contraintes majeures s'appliquent au courtier Redis en production :

- **Redis autonome uniquement** : passer `connection.sentinels` ou `connection.cluster` lève une `TypeError`.
- **Paramètres de sécurité non surchargeables, sans repli silencieux** : le plugin impose `lazyConnect: true`, `enableOfflineQueue: false`, `maxRetriesPerRequest: 0`, `autoResubscribe: false` et `autoResendUnfulfilledCommands: false`. Les valeurs contradictoires ou échecs de connexion lèvent directement une erreur et ne basculent jamais silencieusement vers `inMemory`.
- **Isolation des canaux et limite de charge utile** : toutes les instances d'une même application partagent un unique canal Pub/Sub `nocobase:realtime:${namespace}`, avec une limite d'enveloppe de `128 KiB`. Comme les numéros de base `db` Redis n'isolent pas Pub/Sub, des environnements distincts partageant un même serveur Redis doivent configurer des valeurs `realtime.namespace` distinctes (complétées par des ACL Redis et une isolation réseau).
- **Reconnexion et reprise `resync`** : après une coupure Redis suivie d'une reconnexion et d'un réabonnement réussis, le serveur envoie une trame `{ type: 'resync' }` à tous les clients connectés. Les clients se déconnectent activement, se reconnectent avec gigue aléatoire (jitter), réautorisent leurs abonnements et rechargent les données faisant foi via HTTP dans `onReady` afin de rattraper tout signal manqué durant la coupure.

### Diagnostic, tests unitaires et chemins WebSocket personnalisés

- **Diagnostics d'exécution et vidage de file** : appelez `realtime.diagnostics()` pour consulter le nombre de connexions, le nombre d'abonnements, l'utilisation des autorisations concurrentes, les compteurs de fusion et de livraison ainsi que `brokerState` (sans exposer d'utilisateurs ni de charges utiles). Appelez `realtime.flush()` pour attendre que la file de livraison locale du processus courant se vide (sans attendre d'accusé de réception du navigateur).
- **Tests unitaires purs** : sans démarrer de vrai serveur de sockets, importez directement `createRealtimeService({ namespace: 'test' })` depuis `@nocobase/realtime/server`, appelez `setup()` et associez-le à un stub `ws` en mémoire pour exécuter `connect()`, `subscribe()`, `publish()` et `flush()` afin de vérifier les refus d'autorisation, la fusion et les codes de fermeture de `disconnectUser()`.
- **Chemins WebSocket personnalisés** : lorsque vous avez besoin d'un protocole indépendant en dehors de `/ws`, résolvez `webSocketRegistryToken` depuis `@nocobase/app-server/application` pour enregistrer des chemins exacts (les clients non navigateur sans en-tête `Origin` reçoivent `401` s'ils omettent l'en-tête `Authorization`). Seul le passage explicite de `options.websocket` à `Application` pour prendre le contrôle bas niveau des mises à niveau désactive ensemble `RealtimeProvider`, la route `/ws` et `webSocketRegistryToken`.

## Documentation associée

- [Abonnements temps réel](../client/realtime.md) : `useRealtimeRefresh`, `refreshRealtimeQueries` et reprise après déconnexion côté navigateur
- [Transactions](../database/transactions.md) : callbacks post-validation `tx.afterCommit` et périmètres transactionnels
- [Courtier de messages](message-broker.md) : événements de domaine durables liés atomiquement aux transactions de base de données avec consommation idempotente
- [Tâches en arrière-plan](jobs.md) : tâches asynchrones ponctuelles et exécution de tâches récurrentes
- [Files d'attente](queues.md) : lissage de charge à fort débit et consommation à débit limité à l'échelle du cluster
- [Configuration](configuration.md) : modèle de configuration `config.yml` et gestion des secrets
- [Service tokens](../../reference/service-tokens.md) : référence rapide des chemins d'importation des ServiceTokens du cœur et des plugins
- [Présentation du déploiement en cluster](../../../manual/operations/cluster/overview.md) : vérifications de préparation multi-instances Enterprise et infrastructure partagée
