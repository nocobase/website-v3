---
title: Déploiement
metaDescription: "Maîtrisez le contrat d'exécution en production de NocoBase 3 (points d'entrée standalone et embedded, contrôles de santé, arrêt gracieux, injection HTML, piège PM2), les clusters sans état Enterprise et les plans de contrôle d'hébergement multi-application."
---

Cette page décrit le contrat d'exécution en production de NocoBase 3 du point de vue développeur et architecte : comportement d'exécution Community mono-instance, clustering sans état Enterprise multi-instances et hébergement multi-application open source et Enterprise. Pour la préparation de l'infrastructure, les reverse proxies, Docker Compose, PM2 et les guides Kubernetes, voir [Vue d'ensemble du déploiement](../../manual/operations/deployment/overview.md) et [Vue d'ensemble du déploiement en cluster](../../manual/operations/cluster/overview.md).

## Contrat d'exécution en production et déploiement mono-instance

Le répertoire `dist/` produit par `pnpm build` prend en charge aussi bien l'exécution en processus autonome que l'hébergement embarqué selon un même contrat de cycle de vie au runtime.

### Points d'entrée standalone et embedded, et contrôles de santé

`dist/package.json` expose trois points d'entrée sous `exports` : `.` et `./embedded` pointent vers `dist/server/embedded.js`, tandis que `./standalone` pointe vers `dist/server/standalone.js`.

| Point d'entrée | Export et déclenchement | Cas d'usage |
| --- | --- | --- |
| `dist/server/standalone.js` | Compilé depuis `server/standalone.ts` (`defineStandaloneServer()`), appelant automatiquement `startServer()` uniquement lorsque `if (import.meta.main)` est vrai | Exécution directe `node dist/server/standalone.js`, conteneurs Docker, PM2 |
| `dist/server/embedded.js` | Exporte `createServer(scope)` sans ouvrir son propre port | Hébergé et routé à la demande par `@nocobase/app-host` |

L'endpoint de santé intégré `GET <APP_BASE_PATH>/api/healthz` suit un contrat fixe :

- Non authentifié, exempté de limitation de débit et de la journalisation standard `info` des requêtes.
- Renvoie une charge JSON plate (**non** encapsulée dans `{ data: ... }`) :

```json
{
  "ok": true,
  "app": { "name": "my-app", "basePath": "/main" },
  "basePath": "/main"
}
```

### Arrêt gracieux, gardes de signaux au démarrage et verrous de restauration

- **Budgets de drainage et délais d'expiration** : les serveurs de production appliquent par défaut un drainage HTTP de `30_000` ms, un délai de sécurité d'arrêt forcé de `35_000` ms et un timeout de requête de `600_000` ms, bornés par `APP_SHUTDOWN_TIMEOUT_MS`.
- **Garde de signaux au démarrage (`watchStartupShutdownSignals`)** : intercepte `SIGINT` et `SIGTERM` tant que le démarrage est en cours (par exemple pendant les migrations ou le chargement des données initiales) afin de libérer proprement les verrous et connexions de base de données avant de quitter. Définissez `NOCOBASE_STRICT_STARTUP=true` lorsque des orchestrateurs ou la CI doivent échouer immédiatement en cas d'erreur au démarrage.
- **Verrou de restauration de sauvegarde** : les commandes de sauvegarde et de restauration acquièrent un verrou partagé sur `storage/.nocobase-backup/application.sqlite`. Démarrer le serveur pendant qu'une restauration est active échoue avec `RESTORE_IN_PROGRESS` plutôt que de servir des données partielles.

### Injection HTML au runtime, variables d'environnement et piège PM2

Lors du service du HTML de la SPA, `runtime-html.ts` réécrit les chemins relatifs `./` vers `publicBasePath` et injecte en direct l'identité visuelle `client.app` (`title`, `favicon`, `og:image` résolu avec `APP_PUBLIC_ORIGIN`), `<html lang>` et `<script id="nocobase-runtime-config">`.

Variables d'environnement de production courantes (voir [Configuration serveur](server/configuration.md) pour le modèle complet de couches) :

| Variable | Valeur par défaut et rôle |
| --- | --- |
| `APP_BASE_PATH` | Préfixe de chemin de montage public (par exemple `/` ou `/main`) |
| `APP_CONFIG_FILE` | Chemin vers le fichier YAML de configuration en production (tel que `/app/config.yml`) |
| `APP_STORAGE_DIR` | Répertoire local de travail et de stockage (éphémère par réplica en cluster) |
| `APP_PUBLIC_ORIGIN` | Origine publique externe (`https://app.example.com`) pour les callbacks d'authentification, les contrôles d'origine et les liens absolus |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` | Adresse et port d'écoute (`127.0.0.1:13000` par défaut au runtime ; `0.0.0.0:13000` par défaut dans le Dockerfile) |
| `APP_SHUTDOWN_TIMEOUT_MS` | Budget d'arrêt gracieux en millisecondes |
| `DB_*` / `SESSION_SECRET` / `SNOWFLAKE_WORKER_ID` | Connexion base de données, secret de session et surcharge manuelle de l'identifiant de worker |

> **Piège critique au démarrage avec PM2** : `dist/server/standalone.js` s'appuie sur `if (import.meta.main)` pour démarrer l'écoute. Si `ecosystem.config.js` pointe `script` directement sur `./dist/server/standalone.js` via l'enveloppe JS de PM2, `import.meta.main` s'évalue à `false` et le processus quitte silencieusement en boucle de redémarrage. Invoquez toujours `node` dans `script` avec `interpreter: 'none'` :

```js
// ecosystem.config.js
export default {
  apps: [
    {
      name: 'my-app',
      script: 'node',
      args: './dist/server/standalone.js',
      interpreter: 'none',
      env: {
        NODE_ENV: 'production',
        APP_SERVER_HOST: '127.0.0.1',
        APP_SERVER_PORT: '13000',
      },
    },
  ],
};
```

### Exécution de l'image Docker et outils de sauvegarde intégrés

Le `Dockerfile` du modèle s'appuie sur `node:24.15.0-bookworm-slim`, s'exécute sous l'utilisateur non-root `USER node`, prépare `/app/storage` et `/app/backups` et définit un `HEALTHCHECK` intégré pointant sur `<APP_BASE_PATH>/api/healthz`. Il embarque également les outils clients PostgreSQL 17 (`pg_dump`, `pg_restore`, `psql`), MySQL 8.4 (`mysql`, `mysqldump`), `mariadb-dump` et `pigz` afin que `node dist/cli/index.js backup ...` fonctionne directement dans le conteneur.

## Clusters Enterprise sans état multi-instances

Exécuter plusieurs réplicas derrière un répartiteur de charge impose de supprimer tout état en processus et d'adosser chaque sous-système inter-instances à une infrastructure partagée.

### Évaluer les dépendances locales avec Cluster readiness

Le modèle Enterprise préinstalle et active `@nocobase/app-plugin-cluster-readiness` (`preinstall-and-enable`). Les administrateurs peuvent consulter l'état de préparation dans **System settings > System > Cluster readiness** (`/settings/distributed`, `pageAccess('settings.distributed')`, unités éjectables `distributedStatus` et `distributedGetStatus`) ou via `GET /api/distributed/status` (nécessite `actionAccess('cluster.readiness', 'read')`, `scopedKeys: true`, `Cache-Control: no-store`).

Le rapport de préparation classe chaque service enregistré selon `sharing: 'local' | 'shared' | 'unknown'`, signalant les backends strictement locaux ainsi que les services non déclarés (`sharing: 'unknown'` remonte `service.undeclared`). Il n'existe pas de bloc de premier niveau `distributed:` dans `config.yml` : le diagnostic inspecte directement les enregistrements de services actifs.

### Activer les plugins de backends distribués et le stockage partagé

Avant de dépasser un seul réplica, vérifiez ces quatre prérequis d'infrastructure partagée :

1. **Base de données serveur partagée avec migrations automatiques désactivées** : pointez tous les réplicas vers une même base PostgreSQL, MySQL ou MariaDB (voir [Connexions et dialectes](database/connections-and-dialects.md)), définissez `database.connections.main.migrations.autoRun: false` et `seeds.autoRun: false` dans la configuration de production, et exécutez `node dist/cli/index.js db apply` une seule fois par release.
2. **Stockage de fichiers partagé** : configurez un stockage objet ou un système de fichiers partagé pour chaque collection de fichiers, en vérifiant les tables qui fixent explicitement un nom de disque (voir [Stockage de fichiers](server/file-storage.md)).
3. **Secrets, magasin de configuration et magasin de sessions alignés** : partagez exactement les mêmes `secrets.keys`, secrets d'authentification, `APP_PUBLIC_ORIGIN` et `APP_BASE_PATH` entre tous les réplicas. Adossez le magasin de configuration runtime à une base de données serveur partagée (la synchronisation de configuration inter-réplicas repose actuellement sur un sondage BDD d'environ 30 secondes ; aucun adaptateur de notification partagé n'est encore fourni). Si votre application utilise directement `@nocobase/session`, `session.stores.redis` est **intégré à l'édition open source Community** (indépendamment du plugin Caching) et ne requiert aucun plugin commercial.
4. **Enregistrer les plugins Enterprise de backends distribués** : les sept plugins de backends distribués sont livrés dans le modèle Enterprise en mode `preinstall-only` (déjà présents dans `devDependencies`). Activez ceux dont vous avez besoin via `pnpm nocobase plugin register <package>` :

| Plugin Enterprise | Remplace le backend local | Référence |
| --- | --- | --- |
| `@nocobase/app-plugin-caching-redis` | Cache en mémoire (état d'authentification, cache applicatif) | [Cache](server/cache.md) |
| `@nocobase/app-plugin-concurrency-redis` | Verrous en processus et exclusion mutuelle | [Concurrence](server/concurrency.md) |
| `@nocobase/app-plugin-jobs-redis` | Tâches d'arrière-plan et planifications en processus (BullMQ) | [Tâches (Jobs)](server/jobs.md) |
| `@nocobase/app-plugin-queue-redis` | Backend de file générale (BullMQ) | [Files (Queues)](server/queues.md) |
| `@nocobase/app-plugin-realtime-redis` | Salons WebSocket mono-nœud et diffusion | [Temps réel](server/realtime.md) |
| `@nocobase/app-plugin-message-broker-rabbitmq` | Bus d'événements en processus et messagerie inter-nœuds | [Message broker](server/message-broker.md) |
| `@nocobase/app-plugin-snowflake-worker` | Attribution manuelle de `SNOWFLAKE_WORKER_ID` | [Générateur d'identifiants](server/id-generator.md) |

### Règles de topologie et de configuration pour les adaptateurs Redis et RabbitMQ

Chaque adaptateur distribué valide strictement sa configuration au démarrage :

- **`realtime-redis`** : **Redis autonome uniquement** — rejette `sentinels` et `cluster`, rejette les anciennes clés `realtime.adapter` / `realtime.redis`, interdit `realtime.broker.namespace` et rejette la surcharge de cinq indicateurs internes de sécurité.
- **`caching-redis`** : liste blanche stricte de clés autorisant uniquement `host`, `port`, `db`, `username` et `password` (**pas de `url` ni de `tls`**) ; `keyPrefix` est obligatoire.
- **`concurrency-redis`** : Redis autonome uniquement (`host`, `port`, `db`, `username`, `password`, `tls`, `connectTimeout`, `commandTimeout` — pas de `url`, de Cluster ni de Sentinel) ; `namespace` est obligatoire.
- **`jobs-redis` et `queue-redis`** : connexion Redis BullMQ ; passez en revue les surcharges explicites de modules (`scheduler.jobs`, `notification.jobs`, `mail.jobs`, `knowledge.jobs`) afin qu'aucune ne reste épinglée sur un exécuteur local.
- **`message-broker-rabbitmq`** : union discriminée stricte — configurez soit `{ url, tls? }` SOIT `{ host, port, username, password, vhost, ... }`, jamais les deux. Lorsque `maxAttempts > 1`, **le routage `retry` est obligatoire**. `queue`, `retry.queue` et `deadLetter.queue` doivent porter des noms distincts. Les exchanges et files ne sont jamais créés automatiquement par l'adaptateur. Utilisez `rabbitmqPasswordEnvironment()` pour lier le mot de passe via variable d'environnement.

### Identifiants automatiques de worker Snowflake, pré-création des tables et permissions de libération

Dans les clusters à mise à l'échelle automatique, `@nocobase/app-plugin-snowflake-worker` loue automatiquement des identifiants uniques de worker Snowflake depuis la base de données partagée au lieu de gérer des valeurs `SNOWFLAKE_WORKER_ID` par réplica :

- **Pré-créer la table de baux avant le démarrage** : comme les clusters de production définissent `migrations.autoRun: false`, exécutez l'étape CLI de préparation avant de lancer les réplicas afin que la table des baux de workers existe :

```bash
node dist/cli/index.js snowflake-worker prepare   # Créer la table de baux des workers avant le démarrage
node dist/cli/index.js snowflake-worker list      # Lister les baux actifs
node dist/cli/index.js snowflake-worker inspect <workerId>
node dist/cli/index.js snowflake-worker release <workerId>
```

- **Sous-ensembles et politiques de libération** : restreignez les identifiants allouables via `workerIds` ; `releasePolicy` prend en charge `manual` (par défaut) ou `heartbeat-timeout` (requiert un délai d'au moins `86400` secondes pour se prémunir contre la dérive d'horloge et les pauses prolongées).
- **Permissions de l'API de libération** : `POST /api/snowflakeWorker/workers/:workerId/release` porte `risk: 'high'` (**non** `humanOnly` ; il accepte les clés API `{ scopedKeys: true }` et les run tokens) et exige **à la fois** `cluster.readiness/read` et `snowflakeWorker/release`. Passer `apply: false` prévisualise la libération ; `Idempotency-Key` n'est requis que lorsque `apply: true`.

## Vue d'ensemble de l'hébergement multi-application et du plan de contrôle plateforme

Au-delà de la mise à l'échelle horizontale d'une seule application, NocoBase 3 fournit à la fois des primitives d'hébergement open source et des plugins de plateforme Enterprise pour exploiter conjointement plusieurs applications indépendantes.

### App Host open source et backend d'hébergement Docker

- **`@nocobase/app-host`** : hôte multi-application open source prenant en charge `APP_HOST_MODE=standalone` et `managed`. Il charge les applications via le contrat `dist/server/embedded.js`, sert les sondes `/__health`, `/__live` et `/__ready`, gère l'activation à froid et l'éviction sur inactivité, et prend en charge les appels `trustedApps`. Voir [App Host](../framework/app-host.md).
- **`@nocobase/app-host-docker`** : backend d'hébergement par conteneurs Docker utilisant le préfixe de conteneur `nb-`, le port interne `13000` et les montages standard `/app/storage`, `/app/config.yml` et `/app/backups`.

### Déploiement Enterprise, plugins multi-application et préréglages de capacités

Enterprise ajoute des plugins complets de plan de contrôle au-dessus de l'hôte et les active via `pnpm run app:enable <preset>` (`multi-app`, `sub-app`, `multi-portal`, `tenant` et leurs combinaisons) :

- **`@nocobase/app-plugin-deployment`** : catalogue de paquets d'applications, builds de versions immuables, nœuds Daemon locaux et distants, contrôles du cycle de vie des instances, sauvegardes et déplacements à chaud.
- **`@nocobase/app-plugin-multi-app`** : espace utilisateur **My apps** (`/multiApp/myApps`) et SSO natif entre l'application principale et les applications enfants déployées indépendamment.

Voir [Gestion multi-application](../../manual/platform/multi-app.md) pour l'architecture et l'exploitation de la plateforme.

## Documentation associée

- Construire des artefacts `dist/` relocalisables, cibler les modules natifs et empaqueter Docker : [Build](build.md)
- Moteur d’hébergement multi-applications, activation à froid et contrat embarqué : [Architecture App Host](../framework/app-host.md)
- Guides opérationnels pour les déploiements mono-instance et en cluster : [Manuel › Vue d'ensemble du déploiement en production](../../manual/operations/deployment/overview.md), [Manuel › Vue d'ensemble du déploiement en cluster](../../manual/operations/cluster/overview.md)
- Exploitation de la plateforme Multi-app Enterprise et SSO unifié : [Manuel › Multi-app](../../manual/platform/multi-app.md)
