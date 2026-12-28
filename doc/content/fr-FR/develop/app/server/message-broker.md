---
title: Courtier de messages
metaDescription: "Guide étape par étape de @nocobase/message-broker et @nocobase/app-plugin-message-broker dans NocoBase 3 : Outbox transactionnelle et Inbox idempotente, validation de schéma et contrôle d'acquittement, relais multi-instances sous verrou de concurrence, liaisons de configuration et intégration RabbitMQ Enterprise."
---

Utilisez le courtier de messages de NocoBase 3 (`@nocobase/message-broker`) lorsque votre application répond à l'un de ces deux scénarios :

- **Événements métier cohérents avec la transaction** : les écritures de données métier et la publication d'événements doivent être validées de façon atomique — rien n'est émis si la transaction est annulée, et aucun événement n'est perdu une fois la transaction validée.
- **Consommation indépendante par plusieurs modules en aval** : plusieurs modules réagissent au même événement avec leurs propres réessais, leur gestion des lettres mortes (dead-letter) et leur déduplication idempotente, sans se bloquer mutuellement.

Le modèle par défaut enregistre déjà `MessageBrokerServiceProvider` dans `server/app.ts`, préinstalle et active `@nocobase/app-plugin-message-broker` (fournissant les tables Outbox et Inbox ainsi que le relais), et configure un backend `inMemory` dans le processus prêt à l'emploi dans `server/config/message-broker.ts`.

> [!TIP]
> Si vous avez uniquement besoin d'actualiser des pages actives dans le navigateur, consultez [Temps réel](realtime.md). Pour les tâches ponctuelles en arrière-plan ou récurrentes, consultez [Tâches en arrière-plan](jobs.md). Pour les files de tâches avec livraison différée, priorités ou limitation de débit globale, consultez [Files d'attente](queues.md).

## Composants principaux et responsabilités

| Composant | Édition et état par défaut | Responsabilités |
| --- | --- | --- |
| `@nocobase/message-broker` + `@nocobase/app-server/message-broker` | Community (enregistré dans le modèle par défaut) | Service principal (`messageBrokerServiceToken`), backend intégré `inMemory`, codecs, vérifications de capacités et suite de tests de contrat |
| `@nocobase/app-plugin-message-broker` | Community (préinstallé et activé par défaut) | Migrations `messageBrokerOutbox` et `messageBrokerInbox`, `OutboxRelay` (`messageBrokerOutboxRelayToken`) et nettoyage planifié |
| `@nocobase/app-plugin-message-broker-rabbitmq` | Enterprise (préinstallé dans le modèle Enterprise ; doit être enregistré explicitement avant activation) | Adaptateur RabbitMQ basé sur `amqplib` (`adapter: 'rabbitmq'`), contrôles de topologie pré-provisionnée, réessais différés et routage vers lettres mortes |

Le code métier référence uniquement des **noms logiques de producteurs** et des **noms logiques d'abonnements** (respectant `/^[A-Za-z0-9][A-Za-z0-9._:-]*$/`), tandis que la configuration les relie à des backends concrets et à des files ou échanges physiques.

## Démarrage rapide : Outbox transactionnelle et Inbox idempotente

En prenant comme exemple un flux allant de la passation d'une commande (`orderEvents`) à la création d'une expédition (`orderShipments`), voici comment boucler la chaîne complète Outbox + Inbox en deux étapes.

### Étape 1 : Publier des événements dans une transaction métier (Outbox)

Passez `{ transaction }` issu de la connexion de base de données par défaut à `publish()` afin que les écritures dans les tables métier et la ligne d'outbox soient validées atomiquement dans la même transaction :

```ts
// Dans un service métier ou un gestionnaire de route
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import { databaseManagerToken } from '@nocobase/db';

interface OrderPlaced {
  orderId: string;
  customerId: string;
  total: number;
}

const broker = app.container.resolve(messageBrokerServiceToken);
const database = app.container.resolve(databaseManagerToken);

await database.transaction(async (transaction) => {
  const created = await transaction
    .repository('orders')
    .createOne({ values: orderInput });

  await broker.publisher<OrderPlaced>('orderEvents').publish(
    {
      body: {
        orderId: String(created.id),
        customerId: String(created.customerId),
        total: Number(created.total),
      },
      messageId: `order-placed:${created.id}`,
      key: String(created.id),
      type: 'order.placed',
      correlationId: requestId,
    },
    { transaction },
  );
});
```

Trois contraintes clés de la publication transactionnelle :

- **Doit utiliser une transaction sur la connexion par défaut** : passer une connexion hors transaction ou une connexion autre que celle par défaut est rejeté immédiatement. La publication transactionnelle comme `inbox: true` échouent si `@nocobase/app-plugin-message-broker` n'est pas activé.
- **Limite de `65 535` octets sur le corps du message** : les charges persistées dans l'outbox sont strictement plafonnées (alignant tous les dialectes sur la limite `BLOB` de MySQL ; tout dépassement lève de façon synchrone `RangeError`). Pour les objets volumineux, ne transmettez que des identifiants métier.
- **Relais asynchrone après commit** : la publication transactionnelle renvoie `{ messageId, deferred: true }` et réveille le relais de manière asynchrone sur `afterCommit` sans bloquer la transaction métier. Un appel direct à `publish()` sans `{ transaction }` n'est possible qu'une fois l'application prête (délai maximal de `10 000` ms) et ne convient que lorsque l'atomicité avec la base de données n'est pas requise.

### Étape 2 : Consommer de façon idempotente avec Inbox dans un Provider

Enregistrez les abonnements dans `ServiceProvider.boot()`, activez `inbox: true`, validez les charges avec un validateur Standard Schema tel que Zod et attendez la fonction de désenregistrement dans `shutdown()` :

```ts
// server/providers/shipment-consumer.ts
import type { Application } from '@nocobase/app-server/application';
import { messageBrokerServiceToken } from '@nocobase/app-server/message-broker';
import type { DatabaseConnection } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';

const OrderPlacedSchema = z.object({
  orderId: z.string(),
  customerId: z.string(),
  total: z.number(),
});

export default class ShipmentConsumerProvider extends ServiceProvider<Application> {
  readonly name = 'app/shipment-consumer';
  private unregister?: () => Promise<void>;

  override async boot(): Promise<void> {
    const broker = this.app.container.resolve(messageBrokerServiceToken);
    this.unregister = broker
      .subscription('orderShipments', {
        schema: OrderPlacedSchema,
        inbox: true,
      })
      .consume(async (message, context) => {
        const tx = context.transaction as DatabaseConnection;
        await tx.repository('shipments').createOne({
          values: {
            orderId: message.body.orderId,
            customerId: message.body.customerId,
            status: 'pending',
          },
        });
      });
  }

  override async shutdown(): Promise<void> {
    await this.unregister?.();
  }
}
```

> [!NOTE]
> Sur le backend `inMemory` par défaut, si un producteur et un abonnement portent le même nom (par exemple tous deux nommés `'orderEvents'`), le framework les relie implicitement. Lorsqu'un ou plusieurs abonnements (`'orderShipments'`, `'customerOrderStats'`) s'abonnent à un sujet partagé `'orderEvents'` comme ci-dessus, déclarez `topic: orderEvents` dans `config.yml` (voir la section de configuration ci-dessous).

Trois règles essentielles lorsque vous utilisez `inbox: true` :

- **Déduplication automatique dans la transaction** : le framework démarre une transaction sur la connexion par défaut et insère d'abord `(subscription, messageId, processedAt)` dans `messageBrokerInbox`. Seul un conflit de contrainte d'unicité sur cette insertion acquitte immédiatement et ignore le gestionnaire (un conflit d'unicité sur des tables métier à l'intérieur du gestionnaire reste traité comme une erreur réessayable).
- **Tout accès à la base doit passer par `context.transaction`** : chaque lecture et écriture en base dans le gestionnaire de consommation doit passer par `context.transaction`, sinon l'atomicité est rompue et SQLite se verrouille (deadlock). Renvoyer `retry()` ou `reject()` depuis un gestionnaire `inbox` annule la transaction, revenant à la fois sur les écritures métier et sur l'enregistrement d'inbox.
- **Les effets de bord externes nécessitent toujours des clés d'idempotence** : l'inbox ne protège que la transaction de base de données de l'application courante. Lorsque vous appelez des API HTTP externes ou envoyez des e-mails, transmettez toujours `message.messageId` comme clé d'idempotence externe.

## Sémantique de consommation, fonctionnement du relais et collaboration asynchrone

### Codecs, validation de schéma et contrôle d'acquittement

- **Codecs et validation** : utilise `jsonCodec` par défaut ; passez `rawCodec` (`Buffer`) ou un `Codec` personnalisé pour les charges binaires brutes. Chaque abonnement ne peut lier qu'une seule combinaison `{ codec, schema, inbox }` et un seul gestionnaire ; demander de nouveau le même abonnement avec des options différentes lève une erreur. **Les échecs de décodage du codec comme les échecs de validation de schéma partent directement en `deadLetter` sans appeler le gestionnaire ni réessayer.** Les `headers` de message n'acceptent que des valeurs de type chaîne.
- **Issues d'acquittement explicites** : un retour normal acquitte (`ack()`), lever une exception déclenche un réessai jusqu'à `maxAttempts`, ou vous pouvez retourner explicitement les fonctions d'acquittement exportées par `@nocobase/message-broker` :
  - `ack()` : acquitte la fin du traitement ;
  - `retry({ delay })` : demande un réessai (`delay > 0` exige la capacité `delayedRetry` du backend, sinon le message est routé directement en `deadLetter` à l'exécution) ;
  - `reject(reason)` : route directement vers la file de lettres mortes sans réessai.
- **Contrôles de capacités au démarrage et protection à l'arrêt** : pendant `setup()`, le courtier vérifie les exigences de chaque abonnement par rapport à la matrice de capacités du backend (`deadLetter` est obligatoire, `concurrency > 1` requiert `perMessageAck`, `retryDelay > 0` requiert `delayedRetry` et `ordered: true` requiert `orderedByKey` ; toute exigence non satisfaite lève `UnsupportedCapabilityError`). Une fois que l'arrêt annule `context.signal`, lever une erreur ou retourner `retry()` relance immédiatement avec `delay: 0` (même si `maxAttempts` est atteint) afin que les messages interrompus par l'arrêt ne finissent pas à tort en lettres mortes.

### Relais Outbox et verrous de concurrence multi-instances

- **Verrou de concurrence multi-instances** : le relais de chaque instance vérifie d'abord la présence de lignes échues par une unique requête indexée. Lorsqu'il y a du travail, il tente un verrou non bloquant `tryRun(..., 0)` sur `message-broker:outbox` via [Verrous de concurrence](concurrency.md) et traite jusqu'à `100` lignes par lot dans l'ordre `id ASC`. Configurer un verrou de concurrence Redis partagé évite les balayages en double du relais entre instances ; sans cela, des `messageId` stables et `inbox` absorbent les livraisons en double.
- **Backoff exponentiel illimité et report par clé au sein d'un tour** : les échecs de relais réessaient selon un backoff exponentiel (`2s, 4s, 8s...` plafonné à **5 minutes**) avec un **nombre illimité de réessais**, sans jamais jeter d'enregistrements validés (`lastError` est tronqué à `1024` caractères). Au sein d'un même tour de balayage, un échec sur une `key` diffère les lignes suivantes partageant le même couple `(publisher, key)` durant ce tour, mais **un ordre strict global entre tours n'est pas garanti**.
- **Nettoyage planifié et limites de `inMemory`** : le relais nettoie les lignes expirées de `messageBrokerOutbox` et `messageBrokerInbox` une fois par heure sous le verrou. Notez que le backend `inMemory` n'offre aucune persistance après l'acquittement en mémoire ; l'arrêt du processus entraîne donc la perte des messages non consommés. Basculez vers un courtier de messages persistant en production.

### Déléguer les traitements longs aux files d'attente ou tâches en arrière-plan

Les consommateurs de messages ne doivent pas bloquer longtemps. Déléguez les traitements lourds aux [Files d'attente](queues.md) ou aux [Tâches en arrière-plan](jobs.md) et dédupliquez à l'aide de `message.messageId` :

- **Déléguer aux [Files d'attente](queues.md)** : dérivez un identifiant de tâche valide à partir de `message.messageId` via `jobIdProducer` (par exemple `` () => `ship-${Buffer.from(message.messageId).toString('base64url')}` ``) pour éviter les mises en file en double en cas de relivraison ;
- **Déléguer aux [Tâches en arrière-plan](jobs.md)** : dédupliquez de façon idempotente grâce à une clé unique dérivée de `message.messageId` sur la table métier cible.

## Configuration de production et intégration RabbitMQ Enterprise

### Liaisons logiques et paramètres de l'Outbox

Le fichier `server/config/message-broker.ts` du modèle par défaut utilise `validateAppMessageBrokerConfig` pour imposer un schéma racine strict (seuls `default` et `backends` sont autorisés, et deux backends ne peuvent pas déclarer le même nom de producteur ou d'abonnement), avec par défaut `{ default: 'memory', backends: { memory: { adapter: 'inMemory' } } }`. Déclarez les correspondances explicites de sujets, la concurrence et les paramètres de réessai dans `config.yml` :

```yaml
# Exemple de liaisons d'abonnements explicites dans config.yml
messageBroker:
  default: memory
  backends:
    memory:
      adapter: inMemory
      subscriptions:
        orderShipments:
          topic: orderEvents
        customerOrderStats:
          topic: orderEvents
          maxAttempts: 5
          retryDelay: 1000
          concurrency: 2
          ordered: false
```

- **Résolution des liaisons** : un backend qui déclare explicitement le nom l'emporte. Sinon, le backend par défaut n'est utilisé que s'il prend en charge les liaisons implicites (seul `inMemory` définit `implicitBindings === true`). Les backends de production tels que RabbitMQ exigent toujours que chaque producteur et chaque abonnement soit déclaré explicitement.
- **Requêtes dynamiques après démarrage (`lateBinding`)** : un nouveau nom accédé pour la première fois après `setup()` déclenche à chaud les vérifications de capacités et de topologie. Les vérifications échouées ne sont pas mises en cache : dès que les exploitants provisionnent les ressources manquantes sur le courtier, le flux fonctionne sans redémarrage.

`@nocobase/app-plugin-message-broker` lit également la section `messageBrokerOutbox` pour configurer l'intervalle de scrutation du relais et les durées de rétention (tous en millisecondes entières, sans variables d'environnement intégrées) :

```yaml
messageBrokerOutbox:
  pollInterval: 5000        # Intervalle de scrutation, 5000 ms par défaut (1..2147483647)
  outboxRetention: 86400000 # Rétention des lignes outbox envoyées, 1 jour par défaut (0 supprime au prochain nettoyage)
  inboxRetention: 604800000 # Rétention des lignes de déduplication inbox, 7 jours par défaut
```

> [!NOTE]
> Le fichier `server/config/index.ts` du modèle par défaut ne déclare pas explicitement `messageBrokerOutbox` via `defineAppConfig`. Placer cette section dans `config.yml` reste pris en compte et validé par le relais, mais elle n'apparaîtra pas dans `pnpm nocobase config manifest`.

### Intégration RabbitMQ Enterprise

> [!NOTE]
> L'adaptateur RabbitMQ est fourni par le plugin Enterprise `@nocobase/app-plugin-message-broker-rabbitmq`. Les modèles Community et Professional n'incluent pas ce plugin ; le modèle Enterprise le préinstalle sans l'activer. Avant de l'utiliser, vous devez donc enregistrer explicitement `@nocobase/app-plugin-message-broker-rabbitmq/server` dans `server/plugins.ts` et mapper la variable d'environnement du mot de passe dans `server/config/message-broker.ts` avec `rabbitmqPasswordEnvironment` (issu de `@nocobase/app-plugin-message-broker-rabbitmq/config`).

```yaml
messageBroker:
  default: rabbitmq
  backends:
    rabbitmq:
      adapter: rabbitmq
      connection:
        host: rabbitmq.internal
        port: 5672
        vhost: /app
        username: app_user
        tls: true
      publishers:
        orderEvents:
          exchange: app.events
          routingKey: orders.placed
      subscriptions:
        orderShipments:
          queue: app.order-shipments
          concurrency: 4
          maxAttempts: 5
          retryDelay: 5000
          retry:
            exchange: app.retry
            routingKey: order-shipments
            queue: app.order-shipments.retry
          deadLetter:
            exchange: app.dlx
            routingKey: order-shipments
            queue: app.order-shipments.dlq
```

Quatre frontières essentielles pour les déploiements RabbitMQ en production :

- **Connexions et contrôles de topologie pré-provisionnée** : `connection` accepte des champs séparés (`host` / `port` / `vhost` / `username` / `password` / `tls`, couplés à `rabbitmqPasswordEnvironment`) ou une URL de connexion (`amqp://` / `amqps://` ; les options TLS ne sont autorisées qu'avec `amqps:`). Tous les échanges et files doivent être préalablement créés par les équipes d'exploitation ; le démarrage exécute des contrôles passifs `checkExchange` / `checkQueue` et bloque le démarrage avec `MissingTopologyError` si un élément manque.
- **Capacités et piège de `maxAttempts`** : RabbitMQ fournit `perMessageAck: true`, `delayedRetry: true`, `deadLetter: true` et **`orderedByKey: false`**. **Sans route `retry`, `maxAttempts` vaut `1` par défaut (il ne vaut `3` par défaut que lorsque `retry` est configuré), et définir `maxAttempts` supérieur à `1` sans `retry` lève une `TypeError`** ; configurer `retryDelay` sans `retry` journalise un avertissement et reste ignoré.
- **Files distinctes et réessais différés** : la file d'entrée `queue`, `retry.queue` et `deadLetter.queue` doivent toutes être distinctes. Les réessais différés sont implémentés via l'attribut AMQP `expiration` par message avec renvoi en lettre morte vers la file d'entrée (mélanger différents délais dans la même file peut provoquer un blocage TTL en tête de file).
- **Confirmations éditeur et repli sur lettres mortes** : les producteurs utilisent `ConfirmChannel` (`mandatory: true`, `persistent: true`, délai de confirmation de `9 000` ms) ; les messages non routables déclenchent `basic.return` et font échouer `publish()`. Le framework réserve les en-têtes protocolaires `x-nocobase-*`. Omettre une route `deadLetter` journalise un avertissement au démarrage, et les échecs définitifs ne consignent qu'une catégorie masquée avant d'appeler `nack(delivery, false, false)`.

## Utilitaires de test et suite de tests de contrat

- **Piloter le relais dans les tests d'intégration** : dans les tests sur base de données isolée (voir [Tests](../testing.md)) avec le backend `inMemory`, résolvez `messageBrokerOutboxRelayToken` depuis `@nocobase/app-plugin-message-broker/server` et appelez explicitement `await relay.round()` puis `await relay.idle()` pour faire avancer de façon déterministe la livraison de l'outbox sans attendre l'intervalle de scrutation de 5 secondes. Inspectez les lettres mortes avec `inMemory.deadLetters(subscription)` et vérifiez l'état `outbox` / `inbox` avec `broker.describe()`.
- **Tests de conformité pour adaptateurs personnalisés** : lors de l'implémentation d'un adaptateur de courtier de messages tiers, exécutez `defineMessageBrokerContract` exporté depuis `@nocobase/message-broker/contract` pour vérifier la conformité complète au contrat.

## Documentation associée

- [Verrous de concurrence](concurrency.md) : configurer des verrous partagés pour les relais Outbox multi-instances
- [Files d'attente](queues.md) : files avec livraison différée, priorités, limitation de débit et déduplication `jobIdProducer`
- [Tâches en arrière-plan](jobs.md) : tâches ponctuelles ordinaires et tâches planifiées récurrentes
- [Temps réel](realtime.md) : notifications push légères en temps réel pour les navigateurs actifs
- [Tokens de services](../../reference/service-tokens.md) : référence rapide des chemins d'import des tokens de services principaux et de plugins
- [Tests](../testing.md) : environnements de test de base de données isolés et organisation des tests d'intégration applicatifs
