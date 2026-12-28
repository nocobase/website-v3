---
title: Journalisation
metaDescription: "Utilisez @nocobase/logging et loggingToken dans les applications serveur NocoBase 3 étape par étape : obtenez des loggers nommés et enfants, corrélez requestId, comprenez le masquage des secrets sur deux couches, ajustez logging.level à chaud et configurez la rotation des fichiers dans config.yml ainsi que les transports Pino personnalisés."
---

NocoBase 3 encapsule Pino dans `@nocobase/logging`, assemblé par `LoggingProvider` sous la forme du singleton de conteneur `loggingToken` pour gérer les journaux fichier structurés au format JSON Lines, la sortie console, les journaux d'accès HTTP et le masquage des champs sensibles.

Le modèle par défaut enregistre déjà `LoggingProvider` et `requestLoggingMiddleware` dans `server/app.ts` et préconfigure les sorties fichier rotatives et console dans `server/config/logging.ts`. **Aucune configuration supplémentaire n'est nécessaire en développement : résolvez directement `loggingToken` pour écrire des journaux structurés.**

> [!TIP]
> Ce guide couvre les **journaux d'exécution applicatifs** destinés aux développeurs et aux équipes d'exploitation pour le diagnostic. Pour les enregistrements métier liés à la conformité de sécurité, à la traçabilité des acteurs et à l'historique des modifications de données, utilisez [Journaux d'audit](audit-logs.md). Pour les sections de configuration personnalisées et le rechargement à chaud, consultez [Configuration](configuration.md).

## Démarrage rapide : écrire des journaux structurés et corréler les requêtes

### 1. Obtenir un logger nommé et dériver des loggers enfants

Appelez `logging.getLogger(source)` pour obtenir et mettre en cache un `Logger` Pino nommé (enregistrant automatiquement `logger: source`, ou `'system'` s'il est omis). Suivez la convention de Pino : **passez l'objet de champs structurés en premier argument et un message statique court en second**, et placez les objets d'erreur sous la clé `err` pour bénéficier de l'extraction automatique de la pile d'appels et du masquage :

```ts
// server/services/pay-order.ts
import type { Logger } from '@nocobase/logging';

export async function payOrder(
  ordersLog: Logger,
  orderId: string,
  amountCents: number,
  requestId?: string,
): Promise<{ orderId: string; status: 'paid' }> {
  // Dérivez un logger enfant pour cette opération métier afin d'éviter de répéter les champs sur chaque entrée
  const log = ordersLog.child({
    orderId,
    ...(requestId ? { requestId } : {}),
  });

  log.info({ amountCents }, 'Traitement du paiement de la commande');

  try {
    // Effectue le débit et met à jour le statut de la commande
    log.info({ status: 'paid' }, 'Paiement de la commande terminé');
    return { orderId, status: 'paid' };
  } catch (err) {
    log.error({ err, amountCents }, 'Échec du paiement de la commande');
    throw err;
  }
}
```

### 2. Propager `requestId` dans les routes HTTP

Le framework n'attache pas d'instance `Logger` à `c.var` de Hono. Dans vos routes personnalisées, résolvez `loggingToken` depuis le conteneur pour obtenir un `Logger` nommé, et récupérez l'identifiant de la requête courante avec `getRequestId(c)` exporté par `@nocobase/app-server/router` afin de relier vos journaux métier aux journaux d'accès HTTP enregistrés par le framework :

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import { loggingToken } from '@nocobase/app-server/logging';
import { defineApiRoutes, getRequestId } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { payOrder } from '../services/pay-order.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const ordersLog = app.container.resolve(loggingToken).getLogger('orders');
  const router = new Hono();

  router.post('/orders/:id/pay', async (c) => {
    const requestId = getRequestId(c);
    const orderId = c.req.param('id');
    const { amountCents } = await c.req.json<{ amountCents: number }>();

    const result = await payOrder(ordersLog, orderId, amountCents, requestId);
    return c.json({ data: result });
  });

  return router;
});
```

Pour des modèles complets d'endpoints de production couvrant l'authentification, l'autorisation et la validation, consultez [Routes](routes.md). Pour injecter `Logger` via le constructeur dans un `ServiceProvider`, consultez [Services et conteneur](services-and-container.md).

## Mécanismes centraux et limites de sécurité

### Niveaux de journalisation et plafond de taille par ligne

Les niveaux intégrés, classés de la sévérité la plus élevée à la plus faible, sont `fatal`, `error`, `warn`, `info` (par défaut), `debug`, `trace` et `silent` (désactivé). Des niveaux personnalisés supplémentaires peuvent être déclarés via `logging.customLevels`.

- **N'interpolez pas de valeurs dynamiques dans les chaînes de message** : placez les identifiants, statuts et durées dans l'objet de champs structurés afin qu'ils puissent être recherchés et agrégés. Les champs de base (`time`, `level`, `logger`, `service`, `appId`) sont injectés automatiquement par le framework.
- **Protection contre le débordement par ligne (`32 KiB`)** : les sorties fichier et console intégrées compactent automatiquement toute entrée sérialisée dépassant `32 KiB` et la marquent avec `truncated: true` (en conservant uniquement les métadonnées essentielles, des piles d'erreur tronquées et les champs de corrélation clés). Ne journalisez jamais directement des corps de requête complets ni de grands tableaux.

### Journalisation automatique des accès HTTP et `requestId`

Le framework monte automatiquement `requestIdMiddleware()` sur le routeur `/api`, et le modèle par défaut enregistre `requestLoggingMiddleware` sur le routeur racine dans `server/app.ts` (en n'enregistrant que `/api` et `/api/*`) :

- **Propagation de `requestId`** : réutilise un en-tête entrant `x-request-id` valide ou génère automatiquement un UUID. La même valeur est écrite dans les journaux d'accès, renvoyée dans l'en-tête de réponse `x-request-id` et incluse dans `error.requestId` sur les réponses `ApiError`.
- **Niveaux de journalisation selon le statut** : journalise automatiquement les requêtes `/api` et `/api/*` (en ignorant les chemins hors API et `/api/healthz`, avec la source de logger `'request'`) : début de requête en `debug`, `< 400` en `info`, `400..499` en `warn`, et `>= 500` ou exceptions levées en `error`.
- **Protection des chemins et paramètres** : `req.path` enregistre uniquement le motif de route Hono (comme `/api/orders/:id`), jamais les URL brutes susceptibles de contenir des jetons. Les paramètres de route et de requête passent par des contrôles de liste blanche et de noms sensibles : les valeurs `req.params` non autorisées sont remplacées par `'[REDACTED]'`, et les entrées `req.query` non autorisées sont supprimées. Les en-têtes de requête autorisés ne sont journalisés qu'en `debug` ou à partir de `>= 400`.

### Masquage automatique des secrets sur deux couches

La journalisation serveur active par défaut deux couches de masquage indépendantes afin d'empêcher toute fuite accidentelle d'identifiants :

1. **Couche 1 : `redact` de Pino** (26 chemins par défaut intégrés) : couvre à la racine et au premier niveau d'imbrication `password`, `password_confirmation`, `token`, `accessToken`, `refreshToken`, `apiKey` et `secret`, ainsi que `authorization` et `cookie` à la racine et dans les en-têtes de requête (en minuscules comme avec majuscule initiale). Les règles `redact` personnalisées sont fusionnées automatiquement avec les chemins intégrés au lieu de les écraser.
2. **Couche 2 : masquage obligatoire dans les sorties intégrées et le sérialiseur `err` (`sanitizeLog()`)** : appliqué aux frontières d'écriture fichier/console intégrées et de sérialisation d'erreur, il reste actif même si `logging.redact: false` est configuré. Il nettoie récursivement les noms de clés sensibles (tout en préservant les compteurs d'usage comme `inputTokens`, `maxTokens` et `tokensUsed`), les clés privées PEM, les jetons `Bearer` / `Basic`, les identifiants dans les URL et les préfixes courants de jetons d'API.

> [!WARNING]
> Configurer un `transport` Pino personnalisé contourne le pipeline intégré de sortie fichier et console, ne laissant actives que la couche 1 `redact` de Pino et le masquage du sérialiseur `err`. Ne définissez jamais `logging.redact: false` avec un `transport` personnalisé, et veillez à ce que vos pipelines de collecte en aval gèrent correctement le masquage.

## Configuration en production et ajustement à chaud

### Configuration dans `config.yml` et différences du modèle par défaut

Le fichier `server/config/logging.ts` du modèle par défaut prédéfinit `level: 'info'`, active les journaux fichier rotatifs (`storage/logs`, préfixe `app`, rétention de 7 jours, 10 Mo par fichier, 500 Mo au total) et dirige les journaux d'accès `request` vers un préfixe de fichier dédié. Dans le code, `console.pretty` s'ajuste automatiquement selon `NODE_ENV !== 'production'`.

> [!NOTE]
> Le fichier `config.example.yml` du modèle cible les déploiements en production et définit explicitement `console.pretty: false`. Si vous le copiez directement vers `config.yml` en développement local, la console produira également des lignes JSON ; passez `console.pretty` à `true` ou supprimez cette entrée pour retrouver une sortie lisible par un humain.

Surchargez les paramètres dans `config.yml` pour la production selon vos besoins, ou séparez les modules à fort volume dans des fichiers journaux dédiés :

```yaml
# Exemple de surcharge production dans config.yml
logging:
  level: info
  console:
    enabled: true
    pretty: false
  file:
    enabled: true
    name: app
    retentionDays: 14
    maxFileSizeMB: 20
    maxTotalSizeMB: 1000
  loggers:
    request:
      file:
        name: request
    orders:
      level: info
      file:
        name: orders
```

| Option | Valeur par défaut | Mode d'application | Description |
| --- | --- | --- | --- |
| `level` | `'info'` | Mise à jour à chaud (`live`) | Associé à la variable d'environnement `APP_LOG_LEVEL` |
| `console.enabled` / `pretty` | `true` / `true` en dev | Redémarrage requis | Lorsque `pretty: true`, les journaux `INFO` de `request` omettent les détails verbeux en console (les journaux fichier restent complets) |
| `console.color` | Auto (`FORCE_COLOR` > `NO_COLOR` > `isTTY`) | Redémarrage requis | Actif uniquement lorsque `console.pretty: true` |
| `file.enabled` | `true` | Redémarrage requis | Lorsqu'il est défini sur `false` globalement, `loggers.<source>.file.enabled: true` ne peut pas réactiver la sortie fichier |
| `file.directory` / `name` | `storage/logs` / `'app'` | Redémarrage requis | Les environnements multi-application hébergés verrouillent le répertoire sur `storage/logs` ; `name` n'autorise que `[a-zA-Z0-9_-]+` |
| `file.retentionDays` | `7` | Redémarrage requis | Durée de conservation en jours des fichiers journaux archivés (entier positif) |
| `file.maxFileSizeMB` / `maxTotalSizeMB` | `10` / `500` | Redémarrage requis | Taille maximale par fichier et taille totale maximale du répertoire (la première doit être `<=` à la seconde) |
| `loggers.<source>` | Seul `request` est séparé par défaut | Redémarrage requis | Surcharges par source pour `level`, `enabled`, `base`, `redact` et `file` (`file` par source ne prend en charge que `enabled`, `name` et `directory` ; plusieurs sources peuvent partager le même `file.name`) |

- **Isolation de la sortie CLI** : lors de l'exécution de commandes via la CLI applicative, les journaux console basculent automatiquement sur `stderr` afin de préserver la propreté de la sortie standard `--json`.
- **Champs obsolètes** : les anciens champs `logging.default`, `logging.pretty` et `logging.file.maxSizeMB` sont obsolètes et émettent des avertissements ; utilisez respectivement `getLogger(name)`, `logging.console.pretty` et `logging.file.maxTotalSizeMB`.

### Ajuster temporairement le niveau de journalisation en ligne

Seul `logging.level` prend en charge le rechargement à chaud (les mises à jour s'appliquent immédiatement aux loggers actifs existants et futurs). Lors d'un diagnostic en production, passez temporairement le niveau à `debug` via la CLI de configuration (consultez la [Référence CLI](../../reference/cli.md)) :

```bash
# Vérifiez la source active pour savoir si APP_LOG_LEVEL ou une politique d'hébergement masque le magasin
pnpm nocobase config get logging.level --explain --json

# Basculez temporairement sur debug (effet immédiat sans redémarrage)
pnpm nocobase config set logging.level=debug --target store

# Annulez la surcharge après le diagnostic pour restaurer le niveau de référence
pnpm nocobase config unset logging.level --target store
```

Si `APP_LOG_LEVEL` est définie dans l'environnement ou qu'un environnement multi-application hébergé impose une politique de journalisation, les modifications dans le magasin d'exécution sont masquées par la source de priorité supérieure.

## Avancé : rotation des fichiers, transports personnalisés et contrôle programmatique

### Rotation intégrée des fichiers et contrôle programmatique

- **Archives rotatives intégrées** : les fichiers sont nommés `<name>.<YYYY-MM-DD>.<000000>.log`. Les redémarrages reprennent automatiquement l'écriture dans le dernier fichier du jour en cours. La taille est vérifiée avant chaque écriture pour éviter tout dépassement de plafond ou troncature, et les anciens fichiers dépassant `retentionDays` ou `maxTotalSizeMB` sont purgés de façon asynchrone selon leur date de modification (en conservant toujours le fichier actuellement actif).
- **Contrôle programmatique du niveau et tests unitaires** : appelez `logging.setLevel(level, loggerName?)` pour modifier dynamiquement les niveaux à l'exécution (`LoggingProvider.shutdown()` vide et ferme automatiquement les flux fichier à l'arrêt). Dans les tests unitaires, utilisez `createSilentLoggingConfig()` exporté par `@nocobase/logging` pour garder des sorties de test silencieuses (consultez [Tests](../testing.md)).

### Transports Pino personnalisés

Pour transférer les journaux vers des collecteurs externes tels qu'OpenTelemetry ou Loki, configurez un transport Pino standard sous `logging.transport` ou `logging.loggers.<source>.transport` (`destination` et `file` prennent en charge le marqueur `{logger}`) :

```yaml
# Exemple de transport Pino personnalisé dans config.yml (déploiements autonomes uniquement)
logging:
  level: info
  transport:
    target: pino/file
    options:
      destination: ./storage/logs/{logger}.jsonl
      mkdir: true
```

Gardez trois contraintes à l'esprit lorsque vous utilisez un `transport` personnalisé :

- Il prend le relais et ignore les sorties `file` et `console` intégrées du logger ;
- Le flux sous-jacent doit pouvoir être fermé (implémenter `end()` et `once()`) ;
- **Dans les environnements multi-application hébergés, la politique de l'hôte retire automatiquement les transports personnalisés**, avec repli vers les sorties intégrées.

## Documentation associée

- [Journaux d'audit](audit-logs.md) : traces de conformité des écritures métier, masquage et troncature, et audit en base de données Enterprise
- [Configuration](configuration.md) : ordre de priorité des fichiers de configuration, correspondance des variables d'environnement et rechargement à chaud
- [Référence de configuration](../../reference/configuration.md) : section `logging` et index complet des sections de configuration
- [Routes](routes.md) : `getRequestId`, `ApiError` et modèles d'endpoints métier personnalisés
- [Services et conteneur](services-and-container.md) : injection de `Logger` dans les services et cycle de vie `ServiceProvider`
- [Service tokens](../../reference/service-tokens.md) : `loggingToken` et chemins d'importation des ServiceTokens du cœur
- [Tests](../testing.md) : environnements de test isolés et modèles de tests unitaires serveur
