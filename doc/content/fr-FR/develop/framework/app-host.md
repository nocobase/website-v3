---
title: Architecture App Host
metaDescription: "Exploration détaillée du contrat de découplage d'hôte de NocoBase 3 (AppInstance et AppScope), des quatre modèles d'hébergement et du spectre d'isolation, des garde-fous de code compatibles hôte, de la stratification du stockage App Host et de la gouvernance mémoire à la demande, du backend conteneur Docker et de l'architecture de nœud distant Enterprise."
---

NocoBase 3 découple totalement l'instance métier `Application` de l'écoute sur les ports réseau et de la supervision de processus. Sans modifier une seule ligne de code, le même artefact `dist/` généré par `pnpm build` peut s'exécuter dans un processus unique autonome, s'embarquer dans l'hôte multi-application open source `@nocobase/app-host` pour un hébergement à la demande, basculer vers le backend de conteneurs Docker ou être orchestré sur des nœuds distants Enterprise depuis un plan de contrôle central.

> [!TIP]
> Cette page s'adresse aux architectes système et aux développeurs qui souhaitent comprendre les mécanismes d'hébergement multi-application et les contraintes de développement compatibles avec l'hôte. Pour l'ordre interne de démarrage et la libération des scopes, consultez [Cycle de vie du démarrage](startup-lifecycle.md). Pour les guides de déploiement mono-nœud et en cluster, consultez [Déploiement](../app/deployment.md). Pour l'exploitation des plateformes Enterprise multi-application et multi-tenant, consultez [Multi-app](../../manual/platform/multi-app.md) et [Vue d'ensemble Multi-tenant](../../manual/platform/multi-tenant/overview.md).

## Contrat de découplage d'hôte et quatre modèles d'hébergement

Abstraire les points d'entrée de requêtes et les hooks de cycle de vie de l'hôte en deux contrats — `AppInstance` et `AppScope` — permet au code applicatif de se concentrer exclusivement sur la logique métier d'exécution sans aucun couplage avec la liaison de port ni la topologie d'hébergement :

::figure app-host-architecture | Contrat de découplage d'hôte, quatre modèles d'hébergement et stratification du stockage dans NocoBase 3

### Quatre modèles d'hébergement et spectre d'isolation

Les quatre modèles exécutent exactement le même artefact compilé, dessinant une progression claire en matière de niveau d'isolation, de latence de démarrage à froid et de densité par machine :

| Modèle d'hébergement | Paquet principal / point d'entrée | Édition | Niveau d'isolation | Démarrage à froid et densité | Cas d'usage idéal |
| --- | --- | --- | --- | --- | --- |
| **Processus unique autonome** | `server/standalone.ts` | Community | Processus OS dédié | Toujours résident (aucun démarrage à froid), une application par processus | Production mono-application standard, réplicas horizontaux Docker / K8s |
| **App Host in-process multi-application** | `@nocobase/app-host` | Community | Isolation coopérative dans le même processus (conteneurs et volumes de données séparés, processus et cache de modules partagés) | Démarrage à froid de l'ordre de la seconde ; forte densité avec des dizaines à des centaines d'applications à faible trafic par machine | Hébergement multi-système interne, applications de confiance à usage peu fréquent ou intermittent |
| **Backend conteneur Docker** | `@nocobase/app-host-docker` | Community | Isolation forte au niveau conteneur (processus et frontières de privilèges distincts) | Démarrage à froid au niveau conteneur, densité modérée | Applications non fiables, charges multi-tenants ou isolation stricte des ressources et identifiants |
| **Démon de nœud distant** | `@nocobase/app-daemon` | Extension Enterprise | Isolation physique / processus inter-serveurs | Passage à l'échelle élastique multi-nœuds | Plateformes Enterprise multi-application et orchestration multi-tenant sur plusieurs hôtes |

### Contrat bidirectionnel `AppInstance` / `AppScope` et routage étroit

Le modèle d'application par défaut fournit deux points d'entrée serveur partageant les mêmes `server/runtime.ts` et `server/app.ts` :

- **Point d'entrée en processus autonome (`server/standalone.ts`)** : construit son propre `AppScope`, monte le chemin de base public (avec `proxy` optionnel au niveau de l'écouteur), démarre le serveur HTTP / WebSocket Node et écoute les signaux de terminaison du système d'exploitation.
- **Point d'entrée hôte embarqué (`server/embedded.ts`)** : exporte la fabrique standard `createServer(scope)`, qui enchaîne `resolveAppRuntime()` → `createApp()` → `startApplicationInScope()` (en rattachant `app.shutdown()` au disposer du scope hôte avant de démarrer l'application).

Les deux contrats fondamentaux sont définis dans `@nocobase/app-server/runtime` (App Host n'importe que leurs déclarations de types et ne se couple jamais aux implémentations métier du runtime) :

| Contrat | Propriétaire | Membres principaux et responsabilités |
| --- | --- | --- |
| `AppInstance` | Application (implémenté par `Application`) | Gestionnaire Web Fetch `fetch`, accesseur de configuration `config`, gestionnaire temps réel optionnel `websocket` (partagé entre l'hôte et l'application via `@nocobase/app-websocket`) |
| `AppScope` | Fourni par l'hôte | `id`, `basePath`, `mode` (`'embedded' \| 'standalone'`) ; hooks de cycle de vie `signal`, `onBeforeDestroy()` et `registerDisposer()` ; `paths`, `env`, `configPath`, `managedConfig`, `logging` et `restartOrchestrator` optionnel (injecté uniquement par les App Host in-process mono-nœud) |

Consultez [Cycle de vie du démarrage](startup-lifecycle.md) pour les étapes d'arrêt en ordre inverse lors de la destruction du scope. App Host réduit la prise en charge des routes hébergées à exactement deux règles :

- `/<app>/assets/*` sert `dist/client/assets/*` (éventuellement déchargé directement vers Nginx, un CDN ou un stockage objet) ;
- `/<app>/*` retire le préfixe `/<app>` et transmet la requête à `dist/server/embedded.js` (un appel externe `/demo/api/info` parvient à l'application en tant que `/api/info`, et les chemins WebSocket suivent exactement le même retrait de préfixe ; lorsqu'un `hostname` dédié est configuré, les requêtes sur ce domaine arrivent directement à la racine `/`).

Gardez bien à l'esprit que `dist/client/index.html` n'est **pas** un fichier statique de secours servi par l'hôte. Le HTML d'entrée de la SPA requiert l'injection dynamique de la configuration runtime et la réécriture de `publicBasePath`, et les callbacks ainsi que les redirections d'authentification sont également traités par `dist/server/embedded.js`.

### Garde-fous de développement compatibles hôte pour les applications et plugins

Pour écrire du code qui fonctionne en mode autonome tout en s'embarquant sans risque dans App Host (en prenant en charge les démarrages à froid, les arrêts sur inactivité, les mises à jour de configuration à chaud et les rotations gracieuses), respectez cinq garde-fous :

1. **Ne stockez jamais d'état métier ni de connexions partagées au niveau racine d'un module** : un même processus exécute plusieurs instances d'applications (et même plusieurs révisions d'une même application) ; isolez chaque instance de service et chaque pool de connexions dans `Application.container` au lieu de vous appuyer sur des variables globales de module.
2. **Ne supposez jamais que le processus reste résident en permanence** : les instances hébergées peuvent être arrêtées à tout moment en cas d'inactivité puis redémarrées à froid à la requête suivante ; persistez dans la base de données ou dans `paths.storageDir` tout état devant survivre entre deux requêtes.
3. **Ne servez jamais `dist/client/index.html` depuis un hébergement statique** : seuls les fichiers `assets/` avec empreinte de hachage ont leur place sur un CDN ; les points d'entrée HTML doivent toujours être servis par le serveur applicatif.
4. **Ne comptez jamais sur une lecture implicite de `.env` en mode embarqué** : l'hôte ne charge pas les fichiers `.env` depuis le répertoire courant ; les variables d'environnement sont injectées explicitement via `scope.env`.
5. **Raccordez chaque ressource externe aux hooks d'arrêt** : libérez systématiquement les timers, consommateurs de queues, abonnements et connexions privées dans `ServiceProvider.shutdown()` ou `scope.registerDisposer()` afin que les arrêts sur inactivité et les rotations d'hôte ne laissent fuiter aucun descripteur.

## Stratification du stockage et deux modes de fonctionnement

`@nocobase/app-host` sépare le code immuable, les volumes de données mutables et l'état du plan de contrôle en quatre répertoires aux cycles de vie indépendants (illustrés dans la moitié inférieure du schéma d'architecture ci-dessus) et applique des vérifications strictes de sécurité sur les archives :

- **Vérification des archives et extraction sécurisée (`apps/artifacts/`)** : prend en charge le système de fichiers local ou le stockage objet S3. Les archives sont analysées avant extraction afin de rejeter les liens symboliques, fichiers spéciaux, chemins absolus, remontées `..` et chemins de métadonnées réservés ; le calcul d'empreinte et l'extraction s'exécutent en série dans un worker avec délais d'inactivité et global, assortis de nouvelles tentatives automatiques en lecture.
- **Révisions adressées par contenu et retour arrière instantané (`apps/revisions/`)** : les archives sont vérifiées par SHA-256 et décompressées dans `<appId>/<sha256>/`, la version active basculant via un pointeur atomique `.active-revision`. Les instances en cours d'exécution restent épinglées sur leur répertoire de révision de lancement sans être affectées par les remplacements ; les 3 révisions les plus récentes sont conservées pour un retour arrière instantané tandis que les plus anciennes sont purgées en arrière-plan.
- **Isolation des volumes de données et des sauvegardes (`apps/volumes/`)** : isole les fichiers de configuration, le répertoire applicatif `storage/` et les journaux d'exécution par `<appId>/`. Le répertoire in-process `backups/` est placé en dehors de `storage/` afin que les sauvegardes ne s'imbriquent jamais dans elles-mêmes, et reste intact même lorsqu'une application passe en dormance et supprime son code décompressé.

L'hôte verrouille son mode de fonctionnement au démarrage via `APP_HOST_MODE` (ou `host.mode`) pour toute la durée de vie du processus ; **un hôte managé ne bascule jamais silencieusement vers la découverte locale de répertoires en cas de déconnexion de son plan de contrôle** :

- **Mode autonome (`standalone`, par défaut)** : parcourt le répertoire local des révisions pour découvrir les entrées `<appId>` et démarre paresseusement chaque application à sa première requête.
- **Mode managé (`managed`)** : conçu pour les plans de contrôle de plateforme. Son port HTTP ne conserve que des sondes minimales de vivacité (`liveness`) et de disponibilité (`readiness`) sans aucune API de gestion ; toutes les commandes d'orchestration transitent par un canal Node IPC authentifié établi par `AppHostSupervisor`, qui redémarre automatiquement les processus enfants en échec avec temporisation exponentielle et rejoue le dernier jeu de déploiements.

Le mode managé offre cinq capacités clés au plan de contrôle :

| Capacité du plan de contrôle | Mécanisme principal |
| --- | --- |
| **Isolation par `HostScope`** | Les jeux de déploiements et spécifications sont liés à un scope isolé ; toute opération inter-scopes est rejetée d'emblée, et les identifiants de téléchargement ne sont jamais écrits dans les définitions d'application ni sur disque |
| **`operationId` idempotent et journal** | Les déploiements, sauvegardes et restaurations au sein d'un scope s'exécutent au plus une fois par `operationId`, en persistant les résultats sous `control/` afin que leur état reste consultable après redémarrage |
| **Reprise incrémentale et partielle** | Reconstruit le registre à partir des révisions déjà installées localement au démarrage sans retélécharger ni réextraire les archives ; prend en charge la reprise partielle pour isoler une entrée défaillante sans perturber les applications saines |
| **Publication en ligne avec pré-vérification de configuration** | Exécute `config.preview()` dans une file dédiée par application (prenant en charge la publication à chaud seule ou complète), sauvegarde automatiquement la configuration précédente avant écriture et effectue un retour arrière automatique si le rechargement échoue (voir [Chargement de la configuration](configuration-loading.md) pour la réconciliation sous-jacente) |
| **Sauvegarde et restauration orchestrées par l'hôte** | Invoque les commandes CLI `backup` propres à l'application, vérifie en ligne l'intégrité de l'archive et la cohérence de configuration avant toute restauration, et prend en charge `--files-only` pour les applications dotées de bases de données externes autonomes |

## Activation à la demande, budget mémoire et rotation gracieuse

Pour héberger de façon fiable des dizaines à des centaines d'applications peu sollicitées dans une enveloppe mémoire finie, App Host unifie les transitions de cycle de vie, la protection contre les tempêtes de démarrage à froid et la gouvernance mémoire :

::figure app-host-lifecycle-budget | Cycle de vie à la demande en quatre états et gouvernance du budget mémoire dans App Host

### Cycle de vie en quatre états et protection contre les tempêtes de démarrage à froid

Une boucle d'éviction en arrière-plan (toutes les 60 secondes par défaut) fait transiter les applications entre quatre états : `dormant` (mode managé uniquement : supprime le code décompressé tout en conservant les volumes de données ; les requêtes d'actifs statiques réextraient les fichiers à la demande sans démarrer le runtime), `stopped` (arrête l'instance tout en gardant le code décompressé), `starting` et `running`. Les requêtes HTTP en cours, les connexions WebSocket ouvertes, `activation: 'eager'` ou `idleTtlMs: 0` protègent une application de l'arrêt sur inactivité.

Trois protections encadrent la fenêtre de démarrage à froid :

- **Attentes différenciées navigateur vs API** : les navigations de pages navigateur attendent `activationHoldMs` (1,5 seconde par défaut) avant de recevoir une page d'attente 503 à actualisation automatique ; les requêtes API et WebSocket attendent jusqu'à `activationWaitMs` (60 secondes par défaut) avant de renvoyer 503 avec `Retry-After`.
- **Court-circuit sur échec** : après un échec d'activation, les réponses d'erreur sont renvoyées directement pendant 10 secondes afin d'empêcher des rafales de tentatives de provoquer une saturation.
- **Garde anti-réveil rejeté** : les requêtes renvoyant `401` ou `403` ne rafraîchissent pas l'horodatage de dernière activité. Une fois une application arrêtée pour inactivité, les interrogations d'arrière-plan portant des identifiants `Authorization` ou `X-API-Key` correspondant à un rejet antérieur reçoivent directement 503 avec `Retry-After` au lieu de réveiller l'application en boucle. L'hôte ne stocke en mémoire qu'un ensemble borné d'empreintes SHA-256 et ne l'utilise jamais comme cache d'authentification.

### Admission sérielle sur budget mémoire et gouvernance de capacité à deux niveaux

Les démarrages à froid in-process s'exécutent **en série**, en échantillonnant la mémoire réelle avant de charger les modules et **sans jamais forcer le ramasse-miettes (GC)**, sous le contrôle de `host.memoryBudget` :

| Paramètre | Valeur par défaut | Rôle |
| --- | --- | --- |
| `targetRatio` | `0.7` | Ratio de budget du tas V8, imposant `heapUsed + appMemoryMb <= heapLimit * targetRatio` |
| `appMemoryMb` | `320` | Marge mémoire réservée par démarrage à froid (Mio) |
| `reserveMb` | `0` | Réserve supplémentaire pour le système d'exploitation et le processus principal (combinant mémoire disponible cgroup et `MemAvailable` Linux) |
| `rssBudgetMb` | `0` | Plafond optionnel de RSS du processus (vérifié indépendamment lorsqu'il est non nul) |
| `startupTimeoutMs` | `120000` | Délai d'expiration d'un démarrage à froid unique (ms) |
| `maxPendingStarts` | `32` | Nombre maximal cumulé de démarrages à froid en cours et en file d'attente |
| `maxActiveApps` | non défini | Plafond optionnel du nombre d'applications actives simultanées |

Lorsque la capacité est épuisée, deux niveaux de gouvernance interviennent successivement :

1. **Éviction sûre des instances inactives (`host.evictIdleOnCapacity`, activée par défaut)** : évince d'abord l'application inactive sûre la moins récemment consultée (en excluant les applications récemment sollicitées, celles ayant des requêtes en cours ou des WebSockets ouverts, les applications en cours de démarrage et les applications résidentes) ; si la capacité reste insuffisante, retourne 503 `APP_CAPACITY_EXCEEDED` avec `Retry-After`.
2. **Rotation gracieuse de l'hôte (`prepareRotation`)** : Node.js ne pouvant pas décharger les caches de modules ESM / CJS importés, le simple arrêt des applications ne suffit pas à libérer toute la mémoire. Dès que le plan de contrôle observe durablement des refus mémoire accompagnés d'une accumulation de révisions inactives chargées, il suspend les nouveaux chargements de révisions, appelle `prepareRotation` pour verrouiller de manière synchrone le bail d'entrée et drainer les réponses en cours (en renvoyant 503 avec `Retry-After` aux nouvelles requêtes), puis rétablit les applications de façon incrémentale par scope après redémarrage, avec limitation de cadence pour éviter toute oscillation.

## Backend d'activation par conteneur Docker

`@nocobase/app-host-docker` remplace le backend d'activation par des conteneurs Docker isolés tout en réutilisant l'intégralité de la machine à états d'App Host, le démarrage/arrêt à la demande, la dormance et l'orchestration des sauvegardes :

- **Moindre privilège et isolation des identifiants** : comme le backend Docker détient les identifiants du moteur Docker local, **partager le même processus Host avec des applications in-process non fiables est interdit par défaut** — exécutez-le en production dans un processus `app-host-docker` dédié. Les conteneurs applicatifs ne montent jamais le socket Docker, abandonnent toutes les Linux Capabilities, s'exécutent avec `no-new-privileges` et ne reçoivent que les variables d'environnement nécessaires ; les identifiants de registre ne sont jamais écrits sur disque ni dans les définitions d'application.
- **Accessibilité en double topologie et déploiement sans coupure `start-first`** : lorsque l'hôte s'exécute sur le système hôte, les conteneurs écoutent uniquement sur `127.0.0.1` sur des ports éphémères ; lorsque l'hôte s'exécute dans un conteneur sur le même moteur, il rejoint automatiquement le réseau partagé `nb-apps` pour atteindre directement le port conteneur `13000`. Les déploiements téléchargent des images précompilées en CI strictement par digest de plateforme (sans jamais construire d'image sur l'hôte), démarrent le nouveau conteneur à côté de l'ancien, vérifient `<basePath>/api/healthz` et la joignabilité, basculent le trafic de manière atomique, puis drainent et suppriment l'ancien conteneur (en conservant jusqu'à 3 images historiques par application).
- **Point d'entrée unifié, reprise après redémarrage et sauvegardes ponctuelles** : l'hôte joue lui-même le rôle de reverse proxy HTTP et WebSocket en streaming pour le routage par chemin comme par sous-domaine. À la fermeture, l'hôte exécute `detach` afin que les conteneurs continuent de servir le trafic sans interruption, et l'hôte suivant adopte directement les conteneurs sains par nommage déterministe. Les sauvegardes, restaurations et suppressions s'exécutent dans des conteneurs éphémères utilisant l'image de version correspondante et supprimés à la sortie (la suppression de sauvegarde s'exécute réseau coupé, avec uniquement le volume de sauvegarde dédié monté).

## Démon de nœud distant Enterprise (App Daemon)

> [!NOTE] Extension Enterprise
> `@nocobase/app-daemon` est le composant d'hébergement multi-nœuds des plateformes Enterprise multi-application et multi-tenant. Il s'exécute sur des serveurs distants Linux ou macOS (Node.js 24+ requis), supervise un App Host managé in-process sur chaque serveur et permet à l'application principale (Main) d'orchestrer les applications enfants et les instances de locataires sur plusieurs machines.

Ses garanties architecturales couvrent quatre domaines :

- **Enrôlement par token à usage unique et séparation en trois adresses** : l'installateur vérifie l'archive et enrôle le nœud à l'aide d'un token à usage unique (jamais écrit sur disque). La configuration sépare clairement l'adresse d'écoute locale de l'hôte, l'adresse de contrôle interne joignable par Main et l'adresse publique exposée aux utilisateurs, le trafic de gestion circulant sur un canal HTTPS / WSS authentifié.
- **Verrou exclusif de volume prévenant tout split-brain au redémarrage** : le processus enfant Host managé conserve un verrou exclusif sur le volume de stockage pendant toute sa durée de vie. Après un crash puis un redémarrage du Daemon, celui-ci attend la libération du verrou et du journal d'opérations — refusant de démarrer en cas d'expiration du délai afin que deux processus ne puissent jamais corrompre simultanément le même répertoire de données.
- **Coordination des ressources, du stockage et des sauvegardes** : remonte périodiquement à Main l'utilisation CPU de l'hôte, la mémoire cgroup, le disque et l'espace consommé par instance, détecte automatiquement les outils clients de base de données locaux (PostgreSQL, MySQL, MariaDB) et prend en charge le transfert distant d'archives de sauvegarde ainsi que la mise à jour à chaud des politiques d'éviction de capacité du nœud.
- **Rotation contrôlée et mises à jour automatiques sécurisées** : prend en charge la rotation de l'hôte orchestrée par le plan de contrôle lorsqu'aucune opération d'écriture n'est en cours, et **de brèves coupures du canal de gestion seules n'interrompent jamais le trafic existant des locataires** ; prend en charge les mises à jour automatiques planifiées avec gigue aléatoire tout en conservant la version précédente, effectuant un retour arrière automatique vers la version antérieure et ignorant la version défectueuse si le nouvel hôte échoue au démarrage.

## Documentation associée

- Étapes internes de démarrage d'une application et ordre de libération des scopes : [Cycle de vie du démarrage](startup-lifecycle.md)
- Fusion de configuration sur cinq couches, `config.preview()` et rechargement à chaud : [Chargement de la configuration](configuration-loading.md)
- Contrat de production mono-nœud, variables d'environnement et déploiement en cluster : [Déploiement](../app/deployment.md)
- Paquets centraux et inventaire des plugins commerciaux : [Paquets centraux et plugins](../reference/packages-and-plugins.md)
- Guide de la plateforme Enterprise multi-application : [Multi-app](../../manual/platform/multi-app.md)
- Isolation multi-tenant Enterprise et exploitation de nœuds distants : [Vue d'ensemble Multi-tenant](../../manual/platform/multi-tenant/overview.md)
