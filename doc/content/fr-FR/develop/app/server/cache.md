---
title: Cache
metaDescription: "Utilisez @nocobase/caching et cachingToken sur le serveur NocoBase 3 : du cache mémoire intégré, de wrap et take sur Cache, du Counter à fenêtre fixe et des vérifications BloomFilter jusqu'à l'ajustement dans config.yml et au cache partagé Redis Enterprise."
---

Lorsque le serveur doit mettre en cache des résultats de requêtes coûteuses, échanger des tokens d'état à usage unique, suivre des limites de débit à fenêtre fixe ou vérifier à très faible coût mémoire si des éléments issus de très grands ensembles ont déjà été vus, utilisez le service de cache intégré de NocoBase 3 (`@nocobase/caching` et `@nocobase/app-server/caching`).

Le modèle par défaut enregistre déjà `CachingProvider` dans `server/app.ts` (fournissant le singleton `cachingToken`) et préconfigure un fournisseur `memory` mono-processus prêt à l'emploi dans `server/config/caching.ts`. **Aucune configuration n'est requise en développement : résolvez `cachingToken` et utilisez-le immédiatement.** Pour les déploiements multi-instances, basculez la configuration vers un fournisseur partagé sans modifier le code métier.

> [!TIP]
> Pour sérialiser des sections critiques entre instances (plutôt que seulement mettre en cache des résultats), consultez [Verrous de concurrence](concurrency.md). Pour invalider des entrées de cache après le commit d'écritures sur des tables métier, consultez [Événements de modification de données](../database/events.md) ou [Transactions](../database/transactions.md). Pour diagnostiquer le partage d'état d'authentification entre plusieurs instances, consultez [Authentification](authentication.md) et [Déploiement](../deployment.md).

## Choisir la bonne primitive de cache

`@nocobase/caching` fournit trois primitives isolées par espace de noms. Choisissez l'interface adaptée à votre sémantique métier :

| Primitive | Acquisition | Cas d'usage typiques | Comportement du TTL |
| --- | --- | --- | --- |
| `Cache` | `caching.getCache(...)` | Mise en cache de résultats de requêtes, configuration chaude, échange de tokens à usage unique (`take`) | Hérite du `defaultTtl` de l'espace de noms et du fournisseur ; surchargeable à chaque écriture |
| `Counter` | `caching.getCounter(...)` | Limitation de débit à fenêtre fixe, comptage de tentatives, suivi de quotas à court terme | **N'hérite pas** de `defaultTtl` ; prend uniquement en charge un TTL à fenêtre fixe défini lors de la première création de la clé |
| `BloomFilter` | `caching.getBloomFilter(...)` | Pré-vérifications de déduplication à grand volume (coupons utilisés, identifiants traités, pré-filtrage de listes de blocage) | **Aucun TTL automatique** ; appelez explicitement `delete(key)` en fin de cycle de vie métier |

## Démarrage rapide : mise en cache de requêtes et consommation unique

La majorité des cas d'usage s'appuient directement sur `Cache`, qui offre `get`, `getMany`, `has`, `set`, `setMany`, `delete`, `deleteMany`, `take` et `wrap`.

### Option 1 : chargement automatique et invalidation active (`wrap` + `delete`)

Résolvez `cachingToken` et acquérez un cache isolé par espace de noms pour chaque module. Privilégiez `wrap()` pour les lectures : en cas d'absence en cache, il exécute le chargeur et écrit le résultat dans le cache tout en fusionnant les chargements concurrents sur la même clé au sein du processus courant. Appelez `delete()` pour invalider activement le cache après modification des données sous-jacentes :

```ts
// Dans un service métier ou un gestionnaire de route
import { cachingToken } from '@nocobase/app-server/caching';

const caching = app.container.resolve(cachingToken);
const pricingCache = caching.getCache({
  namespace: 'orders:pricing',
  defaultTtl: '1m',
});

// Charge en cas d'absence avec le TTL par défaut de l'espace de noms (1 minute) ; passez un 3e argument pour surcharger le TTL en ms pour cet appel
const tier = await pricingCache.wrap(`customer:${customerId}`, () =>
  loadCustomerTier(customerId),
);

// Invalider activement le cache après mise à jour du palier client
await pricingCache.delete(`customer:${customerId}`);
```

### Option 2 : consommation unique atomique (`take`)

Pour gérer des états de callback OAuth, des codes d'autorisation à usage unique ou des échanges d'identifiants éphémères, utilisez `take()` afin de lire et supprimer atomiquement l'entrée de sorte que le même token ne puisse être consommé qu'une seule fois :

```ts
const tokenCache = caching.getCache({
  namespace: 'orders:tokens',
  defaultTtl: '5m',
});

await tokenCache.set(tokenKey, { orderId });
// Lit et supprime atomiquement l'entrée ; renvoie undefined si elle est absente ou déjà consommée
const payload = await tokenCache.take<{ orderId: string }>(tokenKey);
```

- **Cloisonnez les espaces de noms par module** : utilisez `<module>:<usage>` (tel que `orders:pricing`) ; les chaînes vides sont rejetées. Centralisez les appels `getCache()` pour un même espace de noms dans un service ou une fabrique unique (voir [Services et conteneur](services-and-container.md)) afin que différents sites d'appel ne passent pas des valeurs `defaultTtl` contradictoires.
- **Quand acquérir les primitives** : `cachingToken` est enregistré tôt au démarrage, tandis que les pilotes externes tels que Redis Enterprise s'attachent durant le `register()` des plugins. Acquérez les handles `Cache`, `Counter` ou `BloomFilter` dans `boot()`, les fabriques de singletons du conteneur ou les gestionnaires de requêtes plutôt que de déclencher des résolutions dans `register()` avant la fin de l'enregistrement des pilotes externes.

## Usages avancés et pièges courants

### Comptage à fenêtre fixe (`Counter`)

`Counter` fournit `get(key)` (renvoyant `0` si la clé n'existe pas), `increment(key, amount = 1, ttl?)` et `reset(key)`, ce qui le rend idéal pour la limitation de débit et le suivi de quotas à court terme :

```ts
const exportCounter = caching.getCounter({
  namespace: 'orders:export-limit',
});

// Définit une fenêtre de 60 secondes lors de la première création de la clé ; les incréments suivants ne réinitialisent pas l'expiration
const count = await exportCounter.increment(`user:${userId}`, 1, 60_000);
if (count > 10) {
  throw new Error("Trop de demandes d'export au cours de cette minute");
}
```

- **TTL à fenêtre fixe dès la première écriture** : le `ttl` passé à `increment()` ne s'applique qu'à la création initiale de la clé, et les incréments ultérieurs ne le renouvellent pas. `Counter` n'hérite pas du `defaultTtl` du fournisseur ; omettre `ttl` crée une clé qui n'expire jamais.
- **Ne pas utiliser pour la comptabilité financière** : `amount` accepte tout nombre fini positif, négatif ou flottant, mais `Counter` n'offre ni transactions de base de données ni précision comptable. Ne l'utilisez jamais pour des écritures financières.

### Pré-vérifications de déduplication à grand volume (`BloomFilter`)

`BloomFilter` vérifie à très faible coût mémoire si un élément a pu être déjà vu (en tolérant un faible taux de faux positifs, sans aucun faux négatif) :

```ts
const couponBloom = caching.getBloomFilter({
  namespace: 'orders:coupons',
});

// Préallouer capacité et taux d'erreur lors de la mise en place de la campagne (idempotent avec des options identiques ; inutile d'appeler à chaque requête)
await couponBloom.reserve(campaignId, {
  capacity: 100_000,
  errorRate: 0.001,
});

// false garantit que l'élément n'a pas été vu ; true signifie qu'il a peut-être été vu et nécessite encore une vérification en base
const maybeUsed = await couponBloom.has(campaignId, couponCode);
if (!maybeUsed) {
  await couponBloom.add(campaignId, couponCode);
}
```

- **Réserver avant utilisation, supprimer une fois terminé** : lire ou écrire avant `reserve()`, ou rappeler `reserve()` avec des options différentes, lève une erreur. `BloomFilter` n'expire jamais automatiquement ; appelez explicitement `delete(campaignId)` à la fin de la campagne pour libérer la mémoire.
- **Prêt pour les déploiements multi-instances sans module tiers** : le pilote Redis Enterprise fonctionne sur Redis standard >= 6.2 sans nécessiter le module RedisBloom. Toutefois, dépasser `capacity` ou subir des évictions de clés Redis augmente le taux de faux positifs et invalide la garantie d'absence de faux négatifs.

### Quatre frontières clés de développement

1. **`wrap()` ne fusionne les chargements concurrents qu'au sein d'un seul processus** : des requêtes concurrentes pour la même clé absente sur la même instance `Cache` n'exécutent `loader` qu'une seule fois, mais des instances distinctes dans un cluster multi-instances peuvent tout de même exécuter chacune `loader` une fois. Associez-le aux [Verrous de concurrence](concurrency.md) lorsqu'une sérialisation stricte inter-instances est requise.
2. **`undefined` n'est pas mis en cache, contrairement à `null` et aux autres valeurs falsy** : si le `loader` de `wrap()` renvoie `undefined`, rien n'est écrit en stockage (appeler directement `cache.set(key, undefined)` lève une erreur sous Redis Enterprise). `null`, `false`, `0` et `''` sont mis en cache normalement. Renvoyez et mettez en cache `null` explicitement pour prévenir la pénétration de cache.
3. **Priorité des TTL et contraintes d'unités** : l'ordre de priorité effectif est « `ttl` par opération > `defaultTtl` de l'espace de noms > `defaultTtl` du fournisseur > pas d'expiration » (lorsque le pilote `memory` configure `maxTtl`, le TTL effectif est également plafonné à `maxTtl`). Les champs de configuration et `getCache({ defaultTtl })` acceptent des nombres positifs en millisecondes ou des chaînes de durée en minuscules (comme `'500ms'`, `'30s'`, `'5m'`, `'1h'`, `'1d'`). Les arguments `ttl` des méthodes d'exécution doivent être des nombres finis positifs en millisecondes (`0`, les valeurs négatives, `NaN` et `Infinity` lèvent tous une erreur).
4. **Choisir explicitement entre plusieurs fournisseurs, sans repli silencieux** : passez `provider` à `getCache`, `getCounter` ou `getBloomFilter` pour sélectionner un fournisseur autre que celui par défaut (par exemple conserver des entrées locales très sollicitées dans `provider: 'memory'` tout en utilisant `redis` par défaut pour l'état partagé du cluster). Tout nom de fournisseur non configuré ou pilote non enregistré lève immédiatement une erreur au lieu de se replier silencieusement sur la mémoire.

## Configuration de production et cache partagé Redis Enterprise

### Ajuster le fournisseur mémoire local (config.yml)

Le fichier `server/config/caching.ts` du modèle par défaut préconfigure le fournisseur `memory` (valeurs par défaut : `default: 'memory'`, `defaultTtl: '5m'`, `maxSize: 2_000`, `useClone: true`) et ne définit aucun mappage intégré de variables d'environnement `CACHING_*`. Surchargez les réglages au besoin dans `config.yml` à la racine du déploiement :

```yaml
# config.yml (à la racine de l'application)
caching:
  default: memory
  providers:
    memory:
      driver: memory
      defaultTtl: 10m
      maxTtl: 1h
      maxSize: 5000
      checkInterval: 1m
      useClone: true
```

| Option | Défaut du modèle | Description |
| --- | --- | --- |
| `defaultTtl` | `'5m'` | TTL par défaut au niveau du fournisseur pour `Cache` (millisecondes positives ou chaîne de durée) |
| `maxTtl` | Aucun | Plafond maximal de TTL autorisé pour `Cache` (millisecondes positives ou chaîne de durée) |
| `maxSize` | `2000` | Limite LRU indépendante du nombre d'entrées par espace de noms `Cache` ou `Counter` (entier positif) |
| `checkInterval` | Aucun | Intervalle de balayage en arrière-plan pour purger les entrées `Cache` expirées (millisecondes positives ou chaîne de durée) |
| `useClone` | `true` | Clone en profondeur les valeurs `Cache` en lecture et écriture afin que les mutations de l'appelant ne corrompent pas les données en cache |

### Déploiements multi-instances : basculer vers le fournisseur Redis Enterprise

> [!NOTE]
> Le fournisseur de cache Redis est fourni par le plugin Enterprise `@nocobase/app-plugin-caching-redis` et requiert un serveur Redis autonome standard >= 6.2. Les modèles Community et Professional n'incluent pas ce plugin. Le modèle Enterprise le préinstalle sans l'activer ; avant utilisation, enregistrez explicitement `@nocobase/app-plugin-caching-redis/server` dans `server/plugins.ts` sur chaque instance.

Étape 1 : enregistrez le plugin dans `server/plugins.ts`, de préférence en premier (au minimum avant l'authentification et tout autre plugin reposant sur le cache partagé ; le modèle par défaut enregistre déjà le `CachingProvider` central dans `server/app.ts` avant les plugins, ce qui garantit l'ouverture prioritaire des connexions dans `boot()` et leur fermeture en ordre inverse lors de `shutdown()`) :

```ts
// server/plugins.ts
import cachingRedis from '@nocobase/app-plugin-caching-redis/server';
import {
  defineServerPlugins,
  type AppServerPlugins,
} from '@nocobase/app-server/plugins';
// ... autres imports de plugins

const serverPlugins: AppServerPlugins = defineServerPlugins([
  cachingRedis,
  // ... autres plugins
]);

export default serverPlugins;
```

Étape 2 : configurez `driver: redis` dans `config.yml` à la racine du déploiement et définissez `default` sur ce fournisseur :

```yaml
# config.yml
caching:
  default: redis
  providers:
    memory:
      driver: memory
      defaultTtl: 5m
    redis:
      driver: redis
      keyPrefix: orders-prod
      defaultTtl: 5m
      connectTimeoutMs: 2000
      commandTimeoutMs: 5000
      shutdownTimeoutMs: 30000
      connection:
        host: 127.0.0.1
        port: 6379
        db: 0
```

> [!WARNING]
> N'utilisez pas d'espaces réservés `${VAR}` dans `config.yml` : la configuration YAML ne développe pas automatiquement les variables d'environnement, et le plugin de cache ne possède aucun mappage implicite `REDIS_PASSWORD` intégré (voir [Configuration](configuration.md)). Pour injecter le mot de passe depuis une variable d'environnement, ajoutez un mappage `env` explicite avec `secret: true` dans `server/config/caching.ts` de votre application.

```ts
// server/config/caching.ts (ajouter un mappage env en complément de la configuration par défaut du modèle)
import { defineAppConfig, envString } from '@nocobase/app-server/config';
import type { CachingConfig } from '@nocobase/caching';

export default defineAppConfig<CachingConfig>({
  env: {
    REDIS_PASSWORD: envString('providers.redis.connection.password', {
      secret: true,
    }),
  },
  // ... conservez les champs, secret et defaults d'origine du modèle
});
```

Le segment `redis` dans le chemin doit correspondre au nom du fournisseur dans `config.yml`, et `REDIS_PASSWORD` ne doit être définie que dans les environnements où ce fournisseur est déclaré (sinon la fusion de configuration crée une entrée invalide dépourvue de `driver` et bloque le démarrage). Si les ACL Redis sont activées, définissez également `username` sous `connection`.

Cinq contraintes essentielles lors de l'utilisation du cache Redis en production :

1. **Liste blanche stricte et limites de connexion** : requiert `driver: 'redis'`, un `keyPrefix` non vide et `connection.host`. `connection` n'accepte que `host`, `port` (`6379` par défaut), `db` (`0` par défaut), `username` et `password` ; `connection.url`, TLS, Redis Cluster, Sentinel et les champs propres à `memory` ne sont pas pris en charge. Durant `boot()`, le plugin valide et connecte activement **tous** les fournisseurs `driver: 'redis'` présents dans `caching.providers` (même si `default` reste `memory`).
2. **Validation stricte des valeurs JSON simples** : les valeurs écrites dans `Cache` ne peuvent être que `null`, des booléens, des chaînes, des nombres finis (hors `-0`), des tableaux denses et des objets simples. `Date`, `Buffer`, `Map` / `Set`, les instances de classes personnalisées, les valeurs de propriétés `undefined`, les propriétés fonctions, les accesseurs et les références circulaires lèvent tous immédiatement une erreur. Convertissez les dates et objets métier en JSON simple avant mise en cache (par exemple les dates en chaînes ISO).
3. **Plafonds stricts de taille et de lots** : les `limits` par défaut constituent des bornes supérieures strictes : `1 MiB` par valeur, `4 KiB` par clé physique, `1000` éléments et `8 MiB` par opération par lot, et une bitmap de `8 MiB` avec `32` fonctions de hachage pour les filtres de Bloom. Les `limits` configurées ne peuvent être qu'abaissées, jamais relevées. `setMany` n'est pas transactionnel : un échec en milieu de lot n'annule pas les entrées déjà écrites.
4. **Échec rapide sans reconnexion automatique** : la mise en file hors ligne, les réessais de commandes et la reconnexion automatique sont désactivés. Les échecs lèvent des erreurs assainies sans fuite d'identifiants ni de valeurs de clés, et une coupure complète de connexion TCP exige le redémarrage de l'instance applicative pour récupérer. Ne réessayez jamais aveuglément un `take()` ou un `increment()` dont le résultat est incertain.
5. **Isolation par environnement et diagnostics d'exploitation** : utilisez un `keyPrefix` distinct par environnement (identique sur toutes les instances d'un même environnement, bien que les préfixes ne constituent pas une frontière de contrôle d'accès). Configurez `maxmemory-policy noeviction` sur les serveurs Redis stockant l'état d'authentification ou les compteurs de limitation de débit, et n'exécutez jamais `FLUSHDB` / `FLUSHALL`. Appelez `caching.describe()` pour lire en toute sécurité une synthèse de partage sans identifiants (des modules tels qu'[Authentification](authentication.md) s'en servent pour vérifier `sharing === 'shared'`).

### Pilotes personnalisés et isolation en tests unitaires

- **Étendre avec des pilotes de cache personnalisés** : dans `ServiceProvider.register()` d'un provider personnalisé, appelez `app.container.resolve(cachingToken).registerDriver({ name, sharing, createProvider })` pour enregistrer un pilote au niveau de l'instance. `createProvider` doit être synchrone et vous devez déclarer explicitement `sharing: 'local' | 'shared'` (sinon `caching.describe()` signale `'unknown'`).
- **Isolation en tests unitaires** : dans les tests unitaires Vitest, appelez `createCaching()` issu de `@nocobase/caching` afin de créer une instance en mémoire isolée pour le service testé, puis nettoyez-la dans `afterEach` :

```ts
import { afterEach, expect, it } from 'vitest';
import { createCaching, type Caching } from '@nocobase/caching';

let caching: Caching | undefined;

afterEach(async () => {
  await caching?.dispose();
  caching = undefined;
});

it('utilise un cache en mémoire isolé', async () => {
  caching = createCaching();
  const cache = caching.getCache({ namespace: 'orders:test' });
  await cache.set('customer:1', { tier: 'gold' });
  expect(await cache.get('customer:1')).toEqual({ tier: 'gold' });
});
```

## Documentation associée

- [Verrous de concurrence](concurrency.md) : exclusion mutuelle de sections critiques inter-instances et exécuteurs synchrones
- [Configuration](configuration.md) : déclarations `server/config/`, mappages explicites de variables d'environnement et masquage des secrets
- [Authentification](authentication.md) : partage d'état d'authentification multi-instances et coordination avec `caching.describe()`
- [Événements de modification de données](../database/events.md) : invalidation précise du cache après le commit des transactions en base de données
- [Déploiement](../deployment.md) : configurations de production mono-nœud et clusters Enterprise sans état multi-instances
- [Présentation du déploiement en cluster](../../../manual/operations/cluster/overview.md) : contrôles de disponibilité en cluster Enterprise et infrastructure partagée
- [Tokens de services](../../reference/service-tokens.md) : consultation rapide des chemins d'import des `ServiceToken` principaux et de plugins
- [Tests](../testing.md) : couches de tests applicatifs, environnements Vitest isolés et vérifications d'intégration
