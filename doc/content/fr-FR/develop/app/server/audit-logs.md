---
title: Journaux d'audit
metaDescription: "Guide développeur côté serveur pour les journaux d'audit NocoBase 3 : instrumentation déclarative des routes avec describeAudit() (cibles uniques, clés créées après exécution, relations multi-cibles et limites de masquage), configuration et création de pilotes audit.transports personnalisés."
---

L'audit métier dans NocoBase 3 est fourni par la bibliothèque cœur autonome `@nocobase/audit` (il n'existe pas de sous-chemin `@nocobase/app-server/audit`) et repose sur une architecture serveur claire en deux étapes :

- **Couche de collecte (instrumentation)** : le middleware déclaratif de route `describeAudit()`, associé à la couverture automatique intégrée, transforme les opérations d'écriture critiques en objets `AuditEvent` structurés et masqués (il n'y a pas d'appel manuel `audit.log()` à placer dans les services métier) ;
- **Couche de sortie (`audit.transports`)** : diffuse chaque `AuditEvent` en parallèle vers une ou plusieurs destinations configurées dans `config.yml`, notamment le pilote open source intégré `file`, le pilote Enterprise `database` et vos propres implémentations de `AuditTransportDriver`.

Le modèle par défaut relie automatiquement le pipeline d'audit à l'exécution, **mais aucun événement n'est collecté tant qu'au moins une destination `audit.transports` n'est pas configurée dans `config.yml`**.

> [!TIP]
> Utilisez [Journalisation](logging.md) pour le diagnostic d'exécution, les traces de débogage et les journaux de requêtes HTTP. Pour les administrateurs qui consultent les enregistrements, ajustent les durées de rétention et téléchargent des exports Excel dans **Paramètres système › Journaux d'audit**, consultez [Journaux d'audit](../../../manual/foundation/audit-logs.md).

## 1. Instrumenter les routes avec l'audit déclaratif

### Savoir ce qui est couvert automatiquement et ce qui nécessite une instrumentation

Dès qu'une destination de transport est activée, le framework enregistre automatiquement les opérations suivantes sans déclaration supplémentaire :

- **Endpoints standard d'écriture de données** : `createOne`, `updateOne` et `deleteOne` générés par `defineRepositoryApiRoutes` (avec `captureBody: false` imposé ; les requêtes de lecture sont exclues automatiquement) ;
- **Modifications de configuration à l'exécution** : mises à jour de configuration et redémarrages effectués via le magasin de configuration (`resource: 'config'`) ;
- **Opérations d'écriture critiques des plugins officiels** : authentification, utilisateurs, permissions, clés API, tâches planifiées et autres plugins officiels embarquent déjà des déclarations `describeAudit()` intégrées.

Attachez `describeAudit()` à vos **routes d'écriture métier personnalisées** restantes selon vos besoins. Trois contrôles supplémentaires sont disponibles :

- **Exclusion explicite** : attachez `describeAudit(false)` aux routes qui ne doivent pas être auditées (prioritaire sur les valeurs par défaut des Repositories et sur `autoDetect`).
- **Détection globale sur activation** : `audit.autoDetect` vaut `false` par défaut ; lorsqu'il vaut `true`, le framework collecte aussi automatiquement toutes les routes non masquées `POST`, `PATCH`, `PUT` et `DELETE` qui déclarent un `operationId`.
- **Déduplication automatique des rejeux idempotents** : associé à `executeIdempotentMutation()` décrit dans [Routes](routes.md), tout rejeu de requête retournant `2xx` ou `3xx` avec l'en-tête de réponse `Idempotency-Replayed: true` est ignoré automatiquement.

### Quatre modèles courants d'instrumentation

#### 1. Clé primaire connue avant l'exécution : `target(c)`

Pour les opérations dont le chemin de route contient déjà la clé primaire (remboursements, changements de statut, suppressions, etc.), déclarez la cible en amont avec `target(c)` :

```ts
// server/routes/orders.ts (centré sur la déclaration d'audit ; consultez Routes et Autorisation pour l'authentification et la validation complètes)
import { describeAudit } from '@nocobase/audit';

router.post(
  '/orders/:id/refund',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_REFUND),
  describeAudit({
    action: 'orders:refund',
    resource: 'orders',
    operationName: {
      ns: 'my-app',
      key: 'audit.orders.refund',
      defaultValue: 'Rembourser une commande',
    },
    target: (c) => ({ collection: 'orders', key: c.req.param('id') }),
    captureBody: false,
  }),
  async (c) => {
    const record = await refundOrder(c.req.param('id'));
    return c.json({ data: record });
  },
);
```

- **Pourquoi le placer après `authz.guard()` capture tout de même la clé cible en cas de `403`** : `describeAudit()` attache un marqueur déclaratif à la route. Le middleware d'audit externe inspecte la déclaration et exécute `target(c)` avant d'entrer dans les gardes d'autorisation, préservant ainsi la cible initiale même lorsque la requête est rejetée ou lève une exception.

#### 2. Clé primaire créée pendant l'exécution : `resolveTargets(result, c)`

Lors de la création d'une ressource ou du lancement d'une tâche asynchrone dont la clé primaire n'est connue qu'après réussite de l'exécution, renseignez la cible avec `resolveTargets` (signature fixe `(result, context) => AuditTarget | AuditTargets | undefined`, retournant un objet et non un tableau ; si le callback lève une erreur, le résultat de `target()` est conservé en repli) :

```ts
import { auditRecordKey, describeAudit } from '@nocobase/audit';

// Option A : lorsque la capture du corps est activée, extrayez la clé depuis le JSON de réponse via auditRecordKey et masquez les champs sensibles
router.post(
  '/orders',
  auth.required({ scopedKeys: true }),
  authz.guard(ORDERS_CREATE),
  describeAudit({
    action: 'orders:create',
    resource: 'orders',
    operationName: {
      ns: 'my-app',
      key: 'audit.orders.create',
      defaultValue: 'Créer une commande',
    },
    target: () => ({ collection: 'orders' }),
    captureBody: true,
    redact: { fields: ['customerMobile'] },
    resolveTargets: ({ response }) => {
      const id = auditRecordKey(response, 'data', 'id');
      return id === undefined ? undefined : { collection: 'orders', key: id };
    },
  }),
  async (c) => {
    const record = await createOrder(c);
    return c.json({ data: record }, 201);
  },
);

// Option B : lorsque la réponse contient des secrets (captureBody: false), transmettez la clé via une variable de contexte Hono
router.post(
  '/tokens',
  auth.required(),
  describeAudit({
    action: 'tokens:create',
    resource: 'tokens',
    captureBody: false,
    target: () => ({ collection: 'tokens' }),
    resolveTargets: (_result, c) => {
      const id = c.get('createdTokenId');
      return id ? { collection: 'tokens', key: id } : undefined;
    },
  }),
  async (c) => {
    const { id, secret } = await issueToken();
    c.set('createdTokenId', id);
    return c.json({ data: { id, secret } }, 201);
  },
);
```

#### 3. Relations et opérations multi-enregistrements : `{ source, targets }`

Lorsqu'une opération affecte plusieurs enregistrements cibles autour d'un enregistrement source (par exemple la rotation de clés ou l'attribution en masse d'utilisateurs à un rôle), retournez un objet `AuditTargets` :

```ts
describeAudit({
  action: 'roles:assignUsers',
  resource: 'roles',
  target: (c) => ({ collection: 'roles', key: c.req.param('roleId') }),
  resolveTargets: (_result, c) => ({
    source: { collection: 'roles', key: c.req.param('roleId') },
    targets: (c.get('assignedUserIds') ?? []).map((id) => ({
      collection: 'users',
      key: id,
    })),
  }),
});
```

#### 4. Noms d'opérations localisés, déclarations dynamiques et fusion en couches

- **`operationName` localisé** : passez une chaîne statique ou `{ ns, key, defaultValue? }` (automatiquement réparti entre `operationName` et `operationNameI18n`). Définissez `ns` avec le nom du package de votre application ou plugin, et maintenez les entrées à la fois dans `server/locales/` (pour la traduction des exports) et dans `client/locales/` (pour l'affichage dans l'interface) ; consultez [Internationalisation](i18n.md). Lorsque `action` ou `resource` est omis, le framework se replie dans l'ordre sur l'action de permission, l'`operationId` / le premier tag OpenAPI, ou le chemin de la route.
- **Déclarations dynamiques et fusion en couches** : `describeAudit` accepte une fonction `(c) => AuditRouteOptions | false | undefined` afin de décider par requête s'il faut collecter un événement ou retourner des métadonnées différentes. Lorsque plusieurs appels `describeAudit()` sont attachés à la même route, ils fusionnent dans l'ordre : les champs ultérieurs non `undefined` remplacent les précédents, tandis que les règles `redact` se cumulent d'une couche à l'autre.

### Sécurité, périmètres transactionnels et identification des acteurs

- **Découplé des transactions métier** : les événements d'audit sont délivrés de façon asynchrone après la fin de la requête et **ne participent pas à la transaction métier de base de données**. Les opérations métier annulées enregistrent tout de même les tentatives échouées ou refusées, et un échec d'écriture d'audit ne ralentit ni n'annule jamais l'endpoint principal.
- **Classification du résultat et `authenticationAttempt: true`** : les statuts HTTP `200..399` enregistrent `outcome: 'success'`, `401` / `403` enregistrent `'denied'`, et tous les autres statuts ou exceptions non interceptées enregistrent `'failure'`. Définissez toujours **`authenticationAttempt: true`** sur les routes de vérification d'identifiants (connexion, vérification à deux facteurs, réinitialisation de mot de passe) : les vérifications échouées enregistrent uniformément `'failure'`, forcent l'acteur à `anonymous`, vident `roles`, effacent les valeurs `key` cibles et ignorent la capture du corps pour prévenir toute fuite de mot de passe ou énumération de comptes.
- **Capture du corps désactivée par défaut et masquage à deux niveaux** : les corps JSON ne sont lus que lorsqu'au moins l'un des paramètres `audit.captureBody` (au niveau applicatif) ou `captureBody` (au niveau de la route) vaut `true` et **qu'aucun des deux n'est explicitement à `false`** (`audit.captureBody: false` au niveau applicatif agit comme un coupe-circuit global). Avant écriture, le nettoyage intégré masque mots de passe, jetons, secrets, `authorization`, cookies, codes OTP, jetons `Bearer` / `Basic` / JWT inclus dans les chaînes, paramètres de requête URL et jetons webhook, en cumul avec `audit.redact` et `redact: { fields, paths }` au niveau de la route (les segments nommés dans `paths` traversent automatiquement les tableaux, comme `members.mobile`). Les corps bruts dépassant `256 KiB` ou les instantanés dépassant `16 KiB` sont tronqués automatiquement.
- **Acteurs et adresse IP réelle du client** : le framework identifie automatiquement quatre types de `AuditActor` (`anonymous`, `user`, `apiKey` et `agentRun`), et résout l'adresse IP réelle du client à l'aide de `auth.advanced.ipAddress.trustedProxies` et `ipAddressHeaders` décrits dans [Authentification](authentication.md). Si votre application utilise des en-têtes d'authentification non standard, enregistrez un résolveur d'acteur supplémentaire via `auditServiceToken` dans `ServiceProvider.boot()` :

```ts
const audit = this.app.container.resolve(auditServiceToken);
audit.registerActorResolver((c) => {
  const apiKeyId = c.req.header('x-internal-key-id');
  const userId = c.req.header('x-internal-user-id');
  return apiKeyId && userId ? { type: 'apiKey', userId, apiKeyId } : undefined;
});
```

## 2. Configurer et étendre `audit.transports`

### Diffusion multi-destinations et pilotes intégrés

Dans `config.yml`, `audit.transports` est une **table d'objets indexée par nom de destination** (et non un tableau). Lorsque plusieurs destinations sont configurées, le coordinateur délivre une copie indépendante `structuredClone(event)` à chaque destination en parallèle afin de pouvoir écrire simultanément dans des fichiers locaux, en base de données et vers des SIEM externes :

```yaml
# config.yml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl
        maxFileSizeMB: 50
    # Écriture en base de données en parallèle après activation du plugin Enterprise (ne jamais passer options)
    history:
      driver: database
```

- **Pilote open source intégré `file`** : écrit des fichiers JSON Lines soumis à rotation par date UTC et par `maxFileSizeMB` (`50` par défaut) sous le nom `<stem>.<YYYY-MM-DD>.<000000>.jsonl`, et purge automatiquement les archives expirées selon `retentionDays` au démarrage et après chaque rotation. Les valeurs `path` relatives se résolvent depuis `storage/` et ne peuvent pas sortir de la racine de stockage (les chemins absolus sont aussi pris en charge). **Chaque chemin de fichier doit appartenir exclusivement à une seule instance** ; partager un même fichier entre plusieurs processus provoque une corruption par entrelacement. Dans les déploiements en cluster, utilisez le pilote Enterprise `database` ou attribuez à chaque nœud son propre chemin agrégé par un collecteur externe.
- **Pilote Enterprise `database` (`@nocobase/app-plugin-audit`)** : installez le plugin à la demande, enregistrez `@nocobase/app-plugin-audit/server` avec `defineServerPlugins([...])` dans `server/plugins.ts` (pour l'interface d'administration, appelez également l'export par défaut `audit()` de `@nocobase/app-plugin-audit/client` dans `client/plugins.ts`), exécutez les migrations de base de données et configurez `driver: database` dans `config.yml`. Respectez quatre règles :
  1. `driver: database` **ne doit jamais configurer `options`** (passer la moindre clé lève une erreur au démarrage), et chaque application ne doit configurer qu'une seule destination `database` ;
  2. La rétention est lue depuis la configuration d'exécution `audit.retentionDays` ; le plugin purge chaque jour à `03:00` UTC les journaux expirés et les fichiers d'export via [Tâches en arrière-plan](jobs.md) ;
  3. Les exports Excel asynchrones nécessitent un disque privé dans [Stockage de fichiers](file-storage.md) avec `visibility: 'private'` et sans `url` publique (les clusters multi-instances doivent utiliser un stockage S3 / OSS partagé ; consultez [Présentation du déploiement en cluster](../../../manual/operations/cluster/overview.md)) ;
  4. Dans [Autorisation](authorization.md), le plugin enregistre les actions `audit.logs` `read`, `export` (`risk: 'sensitive'`) et `manage` (`risk: 'high'`, appelable par des clés API à périmètre explicitement autorisées, exclue par défaut pour les Agents agissant pour le compte de l'appelant). Les extensions peuvent réutiliser `@nocobase/app-plugin-audit/server/tokens` (`auditStoreToken`, `auditExportsToken`) et `route-kit`, ou exécuter `pnpm nocobase plugin eject audit --list` pour éjecter et personnaliser les pages et endpoints.

### Contrat `AuditEvent` reçu par les pilotes

Avant d'implémenter un pilote de transport personnalisé pour un SIEM externe, Kafka, ClickHouse, un stockage objet ou un webhook, examinez la structure normalisée d'événement transmise à `write(event, { signal })` (déjà masquée et bornée en taille) :

```ts
// Exporté depuis @nocobase/audit
export type AuditActor =
  | { readonly type: 'anonymous' }
  | { readonly type: 'user'; readonly userId: string }
  | { readonly type: 'apiKey'; readonly userId: string; readonly apiKeyId: string }
  | { readonly type: 'agentRun'; readonly userId: string; readonly runId: string };

export interface AuditTarget {
  readonly collection: string;
  readonly key?: unknown; // Clé primaire scalaire ou objet de clé primaire composite
}

export interface AuditEvent {
  readonly requestId: string;
  readonly resource: string;
  readonly action: string;
  readonly operationName: string;
  readonly operationNameI18n?: { readonly ns: string; readonly key: string };
  readonly source?: AuditTarget;
  readonly targets: readonly AuditTarget[];
  readonly actor: AuditActor;
  readonly roles: readonly string[];
  readonly ip?: string;
  readonly userAgent?: string;
  readonly outcome: 'success' | 'failure' | 'denied';
  readonly status: number;
  readonly durationMs: number;
  readonly occurredAt: string; // Horodatage ISO 8601 UTC
  readonly request?: unknown;  // Présent uniquement lorsque captureBody est activé
  readonly response?: unknown; // Présent uniquement lorsque captureBody est activé
  readonly metadata?: unknown; // Peut être attaché par des événements internes comme les changements de configuration
}
```

### Étendre un `AuditTransportDriver` personnalisé en trois étapes

#### Étape 1 : implémenter la fabrique de pilote

Implémentez `AuditTransportDriver`, validez la configuration de façon synchrone dans `createTransport(options, context)`, propagez `signal` dans `write()` et signalez les échecs à l'aide de codes machine conformes dans `error.code` :

```ts
// server/providers/audit-webhook.ts
import type { Application } from '@nocobase/app-server/application';
import {
  auditServiceToken,
  type AuditEvent,
  type AuditTransportDriver,
} from '@nocobase/audit';
import { ServiceProvider } from '@nocobase/service-provider';

const webhookAuditDriver: AuditTransportDriver = {
  name: 'webhook',
  createTransport(options, context) {
    const endpoint = options.endpoint;
    if (typeof endpoint !== 'string' || !endpoint.startsWith('https://')) {
      throw new Error('Le pilote d’audit webhook nécessite un endpoint https.');
    }
    const headers: Record<string, string> = {
      'content-type': 'application/json',
    };
    if (typeof options.token === 'string' && options.token) {
      headers.authorization = `Bearer ${options.token}`;
    }

    const controller = new AbortController();
    return {
      async write(event: AuditEvent, { signal }) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({ destination: context.name, event }),
          signal: AbortSignal.any([signal, controller.signal]),
        });
        if (!res.ok) {
          throw Object.assign(new Error('Le webhook d’audit a rejeté l’événement.'), {
            code: String(res.status),
          });
        }
      },
      close() {
        controller.abort();
      },
    };
  },
};
```

#### Étape 2 : enregistrer le pilote avant l'assemblage des routes

Résolvez `auditServiceToken` dans la méthode de cycle de vie `register()` ou `boot()` d'un `ServiceProvider` personnalisé pour enregistrer le pilote (cela doit s'exécuter avant le montage des middlewares de routes ; les noms de pilote doivent commencer par un caractère alphanumérique, peuvent contenir `_`, `.` et `-`, et comptent au maximum 64 caractères) :

```ts
export default class AuditWebhookProvider extends ServiceProvider<Application> {
  readonly name = 'app/audit-webhook';

  override boot(): void {
    const audit = this.app.container.resolve(auditServiceToken);
    audit.registerDriver(webhookAuditDriver);
  }
}
```

#### Étape 3 : l'activer dans `config.yml`

Référencez le nom du pilote sous `audit.transports`. Il peut écrire en parallèle aux côtés du pilote intégré `file` ou du pilote Enterprise `database` :

```yaml
# config.yml
audit:
  transports:
    localFile:
      driver: file
      options:
        path: logs/audit.jsonl
    siem:
      driver: webhook
      options:
        endpoint: https://siem.example.com/ingest/audit
```

### Cinq contrats pour des pilotes prêts pour la production

1. **Valider de façon synchrone, se connecter à la demande** : `createTransport(options, context)` doit être synchrone afin que toute option manquante ou invalide lève immédiatement une erreur et empêche le démarrage d'une application mal configurée. Différez la création de pools de connexions ou l'initialisation de sessions distantes au premier appel `write()` et réutilisez une Promise singleton. `context` fournit `{ name, paths: { storageDir }, report? }`.
2. **Respecter le délai d'écriture de `1` seconde et `AbortSignal`** : `AuditCoordinator` impose une échéance de **`1` seconde** à chaque appel `write()` et déclenche `signal`. Propagez `signal` et libérez rapidement les entrées/sorties réseau ou disque en cas d'annulation afin que les destinations lentes n'occupent pas d'emplacements en cours.
3. **Gérer la contre-pression de `64` écritures concurrentes par destination** : chaque destination autorise au plus **`64`** écritures simultanées ; les événements excédentaires sont abandonnés et comptabilisés dans les avertissements. Les destinations distantes à fort débit ou latence élevée (SIEM HTTP, stockage objet ou Kafka) doivent implémenter une **mise en mémoire tampon légère par lots** au sein du pilote (`write()` met en file et retourne rapidement pendant qu'un processus de vidage en arrière-plan envoie des lots par volume ou par fenêtre temporelle) et vider les éléments restants au mieux dans `close()`.
4. **Signaler les erreurs en toute sécurité sans divulguer les charges utiles** : lorsque `write()` lève une exception, le coordinateur extrait uniquement `error.code` s'il correspond à une syntaxe de code machine (identifiant en majuscules comme `EACCES` ou `WEBHOOK_TIMEOUT`, ou chiffres comme `503`, jusqu'à 32 caractères) ; tout le reste est converti en `UNKNOWN`. Les erreurs sont journalisées dans le logger `audit` au plus une fois toutes les `60` secondes par destination, **sans jamais afficher `error.message`**. Lors d'un appel direct à `context.report?.(message)`, n'incluez jamais de contenu d'événement ni d'identifiants.
5. **Budget de vidage de `close()` et ordre d'arrêt** : lors de l'arrêt de l'application, le coordinateur interrompt d'abord les écritures en cours, puis accorde à chaque destination un budget de **`1` seconde** pour exécuter `close()`. Si vous assemblez `server/app.ts` manuellement dans une application personnalisée, enregistrez toujours `AuditProvider` **après** les fournisseurs enregistrant les pilotes, les fournisseurs de base de données et `addRuntimeContributions(runtime)` (comme dans le modèle par défaut) afin que l'arrêt vide les transports d'audit avant de fermer les connexions sous-jacentes.

## Annexe : référence de configuration `audit`

Pour la superposition des configurations et le verrouillage via `config.locked`, consultez [Configuration](configuration.md) :

| Option | Valeur par défaut | Mode d'application | Description |
| --- | --- | --- | --- |
| `audit.retentionDays` | `180` | Mise à jour à chaud (`read-on-use`) | Entier de `7..3650` jours, associé à `AUDIT_RETENTION_DAYS` ; le nettoyage en base de données le lit à chaud, tandis que les destinations fichier en héritent uniquement au démarrage |
| `audit.enabled` | `true` | Redémarrage requis | Interrupteur général ; la collecte ne s'active que lorsqu'au moins une destination `transports` est configurée |
| `audit.autoDetect` | `false` | Redémarrage requis | Lorsque `true`, collecte aussi automatiquement les routes d'écriture non masquées qui déclarent un `operationId` |
| `audit.captureBody` | Non défini (désactivé) | Redémarrage requis | Interrupteur global de capture du corps ; la valeur `false` prévaut sur toutes les déclarations `captureBody: true` au niveau des routes |
| `audit.redact` | Aucune | Redémarrage requis | Règles de masquage au niveau applicatif (`{ fields?, paths? }`), fusionnées avec les règles intégrées et celles des routes |
| `audit.transports` | Aucune | Redémarrage requis | Table nommée de destinations (`<name>: { driver, options? }`) ; chaque événement est envoyé en parallèle à toutes les destinations |

## Documentation associée

- [Journalisation](logging.md) : journaux d'exécution structurés, journaux d'accès HTTP et configuration de masquage Pino
- [Routes](routes.md) : endpoints métier personnalisés, routes de données Repository et mutations idempotentes
- [Authentification](authentication.md) : résolution d'identité, clés API à périmètre et extraction de l'IP derrière proxy de confiance
- [Autorisation](authorization.md) : permissions de pages et d'actions, niveaux `risk` et limites de permissions des clés API / Agents
- [Configuration](configuration.md) : couches de configuration, variable d'environnement `AUDIT_RETENTION_DAYS` et `config.locked`
- [Tâches en arrière-plan](jobs.md) : workers d'export asynchrone, planifications de purge quotidienne et backend Redis Enterprise
- [Stockage de fichiers](file-storage.md) : configuration de disques privés locaux ou S3 / OSS pour les exports d'audit
- [Service tokens](../../reference/service-tokens.md) : index rapide de `auditServiceToken` et des ServiceTokens du cœur et des plugins
- [Journaux d'audit](../../../manual/foundation/audit-logs.md) : guide administrateur pour consulter, filtrer, exporter et ajuster la rétention dans les paramètres système
