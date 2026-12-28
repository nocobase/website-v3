---
title: Verrous de concurrence
metaDescription: "Utilisez @nocobase/concurrency et concurrencyServiceToken sur le serveur NocoBase 3 : exécuteur synchrone intégré, abandons temporisés et baux manuels, pièges liés aux noms de ressources à forte cardinalité, configuration config.yml et verrous distribués Redis Enterprise."
---

Lorsque plusieurs requêtes ou tâches en arrière-plan risquent d'agir simultanément sur une même ressource métier (comme le rapprochement comptable d'un marchand, la synchronisation idempotente avec une passerelle de paiement externe ou l'élection de leader d'un relais outbox), vous devez sérialiser la section critique associée à ce nom de ressource.

Le modèle par défaut de NocoBase 3 préinstalle et active déjà `@nocobase/app-plugin-concurrency/server` dans `server/plugins.ts`, et préconfigure un backend `mutex` mono-processus dans `server/config/concurrency.ts`. **Aucune configuration n'est nécessaire en développement : résolvez `concurrencyServiceToken` et commencez immédiatement à l'utiliser.**

> [!TIP]
> Les verrous de concurrence assurent uniquement l'exclusion mutuelle de sections critiques au niveau applicatif ; ils ne remplacent ni les transactions de base de données ni les contraintes d'unicité, et n'offrent ni limitation de débit (rate limiting) ni sémaphores. Pour la cohérence atomique en base de données et le verrouillage optimiste, consultez [Transactions](../database/transactions.md). Pour le lissage asynchrone de charge ou la limitation de débit globale multi-instances, consultez [Files d'attente](queues.md). Pour l'émission d'événements couplée de façon atomique aux transactions de base de données, consultez [Courtier de messages](message-broker.md).

## Quand utiliser les verrous de concurrence

| Mécanisme | Problème résolu | Cas d'usage typiques |
| --- | --- | --- |
| [Transactions](../database/transactions.md), contraintes d'unicité et verrouillage optimiste | Garantit l'atomicité et la cohérence des écritures multi-tables en base de données | Débits de solde, transitions d'état de commande, prévention des conflits de clés uniques |
| **Verrous de concurrence (cette page)** | Sérialise les sections critiques au niveau applicatif pour un même nom logique de ressource | Synchronisation idempotente d'API externe, rapprochement marchand, préemption d'un relais planifié mono-instance |
| [Cache](cache.md) `wrap()` | Regroupe les chargements concurrents d'une même clé absente du cache au sein d'un processus | Prévention des effets de ruée (stampede) sur les dictionnaires très sollicités et les requêtes de configuration |
| [Files d'attente](queues.md) / [Tâches en arrière-plan](jobs.md) | Lissage asynchrone de charge, nouvelles tentatives, exécution différée et limitation de débit globale multi-instances | Exports par lots, notifications asynchrones, appels d'API externes soumis à quota |

## Démarrage rapide : sérialiser des sections critiques avec un exécuteur synchrone

Dans la plupart des cas, privilégiez `manager.createSynchronous(name, options?)`. Le framework acquiert automatiquement le verrou et le libère dès que le callback est terminé, ce qui évite les fuites de verrou dues à un `try / finally` oublié.

### Option 1 : attendre le verrou et libérer automatiquement (`run`)

Dans un gestionnaire de route ou une méthode de service métier, résolvez `concurrencyServiceToken`, récupérez le gestionnaire par défaut et exécutez la section critique :

```ts
// Dans un gestionnaire de route ou une méthode de service métier
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';

const concurrency = app.container.resolve(concurrencyServiceToken);
const manager = await concurrency.getManager();
const executor = await manager.createSynchronous(
  `orders:reconcile:${merchantId}`,
  { ttl: 15_000 },
);

const summary = await executor.run(async () => {
  return reconcileMerchantOrders(merchantId);
});
```

### Option 2 : abandon temporisé ou non bloquant (`tryRun`, recommandé pour les endpoints)

`executor.run()` n'impose aucun délai d'attente maximal par défaut. Pour les requêtes HTTP externes, utilisez `executor.tryRun(fn, timeoutMs, { signal? })` afin de borner le temps d'attente et d'éviter l'accumulation illimitée de requêtes :

```ts
// Attend jusqu'à 500 ms ; ignore l'exécution si le verrou n'est pas acquis à temps
const result = await executor.tryRun(
  async () => reconcileMerchantOrders(merchantId),
  500,
);

if (!result.acquired) {
  return { skipped: true };
}
return { skipped: false, summary: result.value };
```

- Omettre `timeoutMs` ou passer `0` effectue une **tentative unique non bloquante** (retournant immédiatement `{ acquired: false }` si un autre détenteur possède déjà le verrou), ce qui convient aux relais en arrière-plan ou à la préemption d'interrogations planifiées. Passer un entier positif (`1..2147483647` ms) attend au maximum cette durée.

> [!IMPORTANT]
> **Moment d'appel dans le cycle de vie** : appeler `resolve(concurrencyServiceToken)` tôt dans `ServiceProvider.register()`, `boot()` ou au niveau racine d'une fabrique de routes est sûr. En revanche, **`concurrency.getManager()` ne doit être appelé qu'une fois `start()` terminé** (dans les gestionnaires de routes HTTP, l'exécution de tâches en arrière-plan ou `ServiceProvider.ready()`). L'appeler plus tôt lève une erreur `ConcurrentAcquireError`.

## Usage avancé et pièges à éviter

### Gérer les baux manuellement (`createLock`)

N'utilisez `manager.createLock(name, options?)` que lorsque la détention du verrou couvre plusieurs étapes conditionnelles ou nécessite une libération anticipée selon un état intermédiaire, et libérez toujours le bail dans un bloc `try / finally` :

```ts
const manager = await concurrency.getManager();
const lock = await manager.createLock('orders:outbox:relay', { ttl: 10_000 });

const lease = await lock.tryLock(0); // Tentative non bloquante ; retourne undefined si non acquis
if (!lease) {
  return { skipped: true, processed: 0 };
}

try {
  const processed = await relayBatch();
  return { skipped: false, processed };
} finally {
  await lease.release();
}
```

Au sein d'un même espace de noms (`namespace`), `createLock` et `createSynchronous` se disputent le même verrou dès qu'ils utilisent le même `name` de ressource.

### Quatre limites clés en développement

1. **N'utilisez jamais de chaînes à forte cardinalité non bornée comme noms de ressources** : le backend `mutex` mono-processus intégré conserve chaque `name` rencontré dans une `Map` en mémoire jusqu'à l'arrêt. N'incorporez jamais d'UUID ponctuels, d'horodatages ou d'identifiants par requête dans les noms de verrous (comme `order:req:${uuid}`) ; utilisez des clés stables et bornées telles qu'un identifiant de tenant, de marchand, de module ou de partition fixe.
2. **`ttl` est la durée d'un bail renouvelable, pas un délai maximal d'exécution** : l'ordre de priorité est `options.ttl` > `ttl` de la configuration du backend > valeur par défaut `10000` ms. Le backend `mutex` local valide `ttl` puis l'ignore. Le backend Redis Enterprise renouvelle automatiquement le bail tant qu'il est détenu ; en cas d'échec du renouvellement, il journalise un avertissement sans interrompre de force le callback en cours.
3. **`AbortSignal` annule uniquement la phase d'attente, et les erreurs ne sont jamais déguisées en contention** : interrompre une attente via `{ signal }` lève `ConcurrentAbortError`, n'affecte pas les autres appelants en file sur la même ressource et ne libère pas automatiquement un bail déjà entré dans la section critique. Les pannes sous-jacentes telles qu'une déconnexion Redis, un délai dépassé ou un service non démarré lèvent directement une exception au lieu de retourner `{ acquired: false }` ou `undefined`.
4. **Référence rapide des classes d'erreur standard (toutes exportées par `@nocobase/concurrency`)** :

| Classe d'erreur | Scénarios déclencheurs courants |
| --- | --- |
| `ConcurrentConfigurationError` | Structure de configuration ou options invalides, nom de backend absent dans `getManager(name)`, `namespace` local dupliqué ou adaptateur non enregistré |
| `ConcurrentAcquireError` | Appel à `getManager()` avant la fin de `start()`, erreur de communication Redis sous-jacente ou délai de commande dépassé |
| `ConcurrentAbortError` | Déclenchement d'`AbortSignal` pendant l'attente, ou appel à `getManager()` / acquisition d'un verrou après le passage du service en `shutdown()` ou sa fermeture |
| `ConcurrentReleaseError` | Échec de la libération sous-jacente lors d'un `lease.release()` manuel (peut être relancé sur le même `lease`) |
| `ConcurrentCloseError` | Échec de la fermeture des connexions sous-jacentes ou de la libération des ressources de verrou pendant l'arrêt |

## Configuration en production et verrous distribués Redis Enterprise

### Réglage local et espaces de noms multiples (`config.yml`)

Le fichier `server/config/concurrency.ts` du modèle par défaut utilise `defineConcurrencyConfig()` pour préconfigurer le backend mono-processus `memory` (`adapter: mutex`) et permet de surcharger le backend par défaut via la variable d'environnement **`CONCURRENCY_DEFAULT`**. La section racine n'autorise strictement que `default` et `backends` :

```yaml
# config.yml (à la racine de l'application)
concurrency:
  default: memory
  backends:
    memory:
      adapter: mutex
      namespace: orders-main
    reports:
      adapter: mutex
      namespace: orders-reports
```

- Lorsque `namespace` est omis, sa valeur par défaut est le nom de l'application. Définir plusieurs backends `mutex` locaux dans une même application **impose des valeurs `namespace` distinctes**, et `adapter: mutex` interdit de configurer `connection`.
- `getManager(name)` effectue une recherche stricte : passer un nom inconnu ou `'default'` lève immédiatement une erreur sans repli silencieux. Modifier `concurrency.default` à chaud n'affecte que les appels ultérieurs à `getManager()` sans argument (et doit cibler un backend déclaré au démarrage) ; modifier `connection`, `namespace` ou `ttl` nécessite un redémarrage.
- Le backend `mutex` mono-processus ne fonctionne qu'au sein d'un seul processus Node.js (son initialisation hors environnement de développement journalise un avertissement).

### Déploiements multi-instances : basculer vers le backend Redis Enterprise

> [!NOTE]
> Le backend de verrous distribués Redis est fourni par le plugin Enterprise `@nocobase/app-plugin-concurrency-redis`. Les modèles Community et Professional n'incluent pas ce plugin. Le modèle Enterprise le préinstalle sans l'activer ; avant toute utilisation, enregistrez-le explicitement dans `server/plugins.ts` sur chaque instance, et **veillez à le placer après `@nocobase/app-plugin-concurrency/server`**.

Étape 1 : enregistrez le plugin dans `server/plugins.ts` :

```ts
// server/plugins.ts
import concurrency from '@nocobase/app-plugin-concurrency/server';
import concurrencyRedis from '@nocobase/app-plugin-concurrency-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';

const serverPlugins: AppServerPlugins = defineServerPlugins([
  concurrency,
  // ...autres plugins
  concurrencyRedis,
]);

export default serverPlugins;
```

Étape 2 : configurez `adapter: redis` dans `config.yml` à la racine de l'application et définissez-le comme backend par défaut (les chaînes YAML sont littérales et n'évaluent pas automatiquement `${...}` ; injectez les mots de passe et certificats via des fichiers à permissions restreintes, le magasin de configuration ou des correspondances explicites de variables d'environnement) :

```yaml
# config.yml
concurrency:
  default: redis
  backends:
    memory:
      adapter: mutex
    redis:
      adapter: redis
      namespace: orders-prod
      ttl: 10000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
        username: default
        password: replace-with-your-redis-password
        connectTimeout: 1000
        commandTimeout: 1000
        tls:
          servername: redis.internal.example.com
```

Quatre contraintes majeures s'appliquent aux verrous distribués Redis en production :

- **Connexion autonome dédiée, échec rapide (fail-fast)** : chaque backend Redis activé ouvre une connexion autonome dédiée avec la mise en file hors ligne et la reconnexion automatique désactivées. Les adaptateurs non enregistrés lèvent immédiatement une erreur et ne basculent jamais silencieusement sur `mutex` local. **Redis Cluster, Sentinel et les chaînes de connexion `url` ne sont pas pris en charge.**
- **Validation stricte des champs de connexion** : seuls `host` (par défaut `'127.0.0.1'`), `port` (par défaut `6379`), `db` (par défaut `0`), `username`, `password`, `connectTimeout` / `commandTimeout` (par défaut `1000` ms) et `tls` (`true` ou `{ servername?, ca?, cert?, key? }`, avec masquage automatique des champs de certificat et vérification obligatoire du certificat) sont acceptés.
- **Isolation multi-applications** : les configurations partageant le même `namespace` dans la même base Redis `db` entrent en concurrence sur les mêmes verrous. Attribuez des `namespace` distincts lorsque plusieurs applications partagent Redis. Appelez `concurrency.describe?.()` pour lire un résumé d'état des backends sans identifiants sensibles.
- **Absence de jetons d'escrime (fencing tokens)** : si une longue pause de processus ou une partition réseau entraîne l'expiration d'un bail, le stockage en aval ne rejette pas automatiquement les écritures retardées du détenteur expiré ; les chemins d'écriture doivent donc rester idempotents ou vérifier la version en base de données.

### Ordre d'arrêt et backends personnalisés

- **Arrêter le traitement métier avant les verrous** : lors de l'arrêt de l'application, `ConcurrencyService.shutdown()` rejette immédiatement toute nouvelle acquisition, libère les baux confirmés et ferme les connexions sans attendre la fin des callbacks en cours. Les tâches planifiées et boucles de relais qui dépendent des verrous de concurrence doivent donc s'arrêter avant l'arrêt du service de concurrence.
- **Étendre avec des backends de verrou personnalisés** : pour intégrer un autre système de verrous distribués, appelez `concurrency.registerImplementation(adapter, implementation)` dans `ServiceProvider.register()` afin d'enregistrer votre implémentation personnalisée.

## Documentation associée

- [Transactions](../database/transactions.md) : périmètres transactionnels en base de données, contraintes d'unicité et verrouillage optimiste
- [Courtier de messages](message-broker.md) : coordination multi-instances du relais outbox à l'aide de verrous de concurrence
- [Cache](cache.md) : regroupement des chargements concurrents intra-processus et cache Redis partagé Enterprise
- [Configuration](configuration.md) : fichiers de configuration, masquage des secrets et correspondances de variables d'environnement
- [Service tokens](../../reference/service-tokens.md) : référence rapide des chemins d'importation des ServiceTokens du cœur et des plugins
- [Présentation du déploiement en cluster](../../../manual/operations/cluster/overview.md) : vérifications de préparation au cluster Enterprise et infrastructure partagée
