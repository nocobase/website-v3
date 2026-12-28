---
title: Vue d'ensemble du déploiement en cluster
metaDescription: "Exécutez NocoBase 3 Enterprise sur plusieurs instances derrière un répartiteur de charge : évaluez les écarts avec Cluster readiness (/settings/distributed), mettez en place l'infrastructure partagée et les backends distribués, synchronisez la configuration et validez sur deux instances."
---

Lorsqu'une instance unique manque de CPU, de capacité de concurrence ou de tolérance aux pannes — ou lorsque vous souhaitez maintenir le service disponible pendant l'arrêt d'un nœud — vous pouvez exécuter plusieurs instances de la même application NocoBase 3 derrière un répartiteur de charge. Toutes les instances partagent une même base de données, un stockage partagé et une seule URL publique, et se présentent de l'extérieur comme une application unique.

Lancer davantage de processus ne suffit pas à passer en cluster. Si le cache d'authentification, les tâches planifiées, les verrous de concurrence, les messages temps réel, le stockage de fichiers ou la génération d'identifiants restent locaux à chaque processus, des requêtes successives routées vers des instances différentes provoquent des sessions incohérentes, des tâches dupliquées ou des fichiers inaccessibles. Suivez l'ordre approprié : **diagnostiquer les écarts dans Cluster readiness → basculer vers une infrastructure partagée et des backends distribués → déployer plusieurs instances → valider de bout en bout sur deux instances réelles**.

| Topologie | Cas d'usage idéal | Guide détaillé |
| --- | --- | --- |
| **PM2 cluster / réplicas Docker Compose** | Exploiter plusieurs cœurs CPU sur un serveur ou des hôtes Linux classiques | [PM2 cluster et Docker Compose](pm2-and-docker.md) |
| **Kubernetes / Helm** | Haute disponibilité multi-nœuds, auto-réparation, mises à jour progressives et orchestration de conteneurs | [Déploiement avec Kubernetes et Helm](kubernetes.md) |

## Quand opter pour un déploiement en cluster

- **Rester en instance unique** : les équipes petites à moyennes disposant d'une marge matérielle confortable et de courtes fenêtres de maintenance pour les mises à niveau sont généralement mieux servies par les déploiements mono-instance Docker ou PM2 décrits dans [Déploiement en production](../deployment/overview.md).
- **Passer en cluster** : lorsque vous avez besoin de monter en charge horizontalement sur plusieurs cœurs ou nœuds, de résister à la panne d'un processus ou d'un serveur, de coordonner les tâches de fond et planifications multi-nœuds ou de déployer sur Kubernetes.

## Évaluer la préparation avec Cluster readiness

Les applications Enterprise préinstallent et activent **Cluster readiness** (`@nocobase/app-plugin-cluster-readiness`), qui ajoute la page de diagnostic en lecture seule **System settings › Cluster readiness** (`/settings/distributed`). Elle évalue la configuration effective de l'instance qui répond au regard des exigences multi-instances.

### Synthèse de préparation et contrôles par niveau de gravité

![Vue d'ensemble de Cluster readiness avec annotations sur le verdict et la progression, les instantanés des services partagés/synchronisation/génération d'ID, et les contrôles filtrés par gravité avec extraits de configuration](https://static-docs.nocobase.com/v3/manual/operations/cluster-readiness-overview-annotated.webp)

1. **Verdict de préparation et progression** : indique si l'application est prête, presque prête avec points à confirmer ou bloquée, ainsi que les compteurs **Must fix**, **To confirm** et **Passed**.
2. **Cartes d'instantané d'environnement** : affichent d'un coup d'œil l'état des services partagés, de la synchronisation de configuration et de la génération d'identifiants, avec des tiroirs détaillés accessibles en un clic.
3. **Contrôles filtrés par gravité et correctifs** : audite les connexions SQLite, les disques locaux, les services partagés en mode local, le `workerId` Snowflake manuel, l'absence de `secrets.keys` ou `app.publicOrigin`, ainsi que les dérives de synchronisation à chaud. D'autres plugins Enterprise (comme les [Journaux d'audit](../../foundation/audit-logs.md)) y enregistrent leurs propres règles, et chaque contrôle déplié fournit un extrait `config.yml` prêt à copier.

### Tiroir des services partagés, synchronisation de configuration et génération d'ID

Trois cartes **Environment snapshot** sous la synthèse mettent en avant l'état d'exécution clé et ouvrent des tiroirs détaillés :

![Tiroir des services partagés déplié sur Caching, affichant son adaptateur actif, son usage, le plugin Redis Enterprise requis et un extrait config.yml prêt à copier](https://static-docs.nocobase.com/v3/manual/operations/cluster-readiness-services.webp)

- **Détails des services partagés** : ouvre un panneau latéral listant Caching, Concurrency locks, Background jobs, Queue, Realtime messages (et Message broker lorsqu'il est actif) avec l'adaptateur actif, la source de configuration, l'usage, le paquet Enterprise requis et un extrait `config.yml` copiable.
- **Détails de synchronisation de configuration** : affiche `config.store.type`, `config.notifier.adapter`, la révision de configuration courante et l'état de santé des nœuds en ligne (révisions en retard, nombre d'erreurs ou divergence entre couches de déploiement/d'environnement).
- **Génération d'ID et instances actives** : renvoie au contrôle `workerId` en mode manuel ; dès que `@nocobase/app-plugin-snowflake-worker` (y compris son entrée client) est enregistré avec `mode: auto`, la page affiche également un tableau **Running instances** listant hôte, PID, battement de cœur et statut. Pour les emplacements **Possibly lost** (aucun signal depuis 2 minutes), les opérateurs titulaires de l'autorisation humaine à haut risque `snowflakeWorker` peuvent prévisualiser et libérer l'identifiant en toute sécurité après avoir confirmé l'arrêt définitif du processus.

### Permissions et limites du diagnostic

- **Contrôle d'accès** : sous **System settings** dans [Rôles et permissions](../../foundation/roles-and-permissions.md), la page est protégée par `settings.distributed` et `GET /api/distributed/status` par `cluster.readiness` (**View cluster status** ; les clés API disposant de ce droit peuvent l'appeler pour la supervision externe). Les réponses suivent un schéma fermé qui n'expose jamais d'adresses d'hôtes, noms d'utilisateur, mots de passe ou jetons, et portent toujours l'en-tête `Cache-Control: no-store`.
- **Un diagnostic en lecture seule ne vaut pas validation complète** : activer Cluster readiness n'installe pas les plugins Redis et ne rend pas l'application distribuée. Il reflète **uniquement l'instance qui a répondu à la requête** et ne remplace pas un test réel sur deux instances. Une fois tous les points **Must fix** résolus, la liste de contrôle **Before going live** se déplie en bas de page pour guider la vérification manuelle sur au moins deux instances.

## Préparer l'infrastructure partagée et les plugins distribués

### Base de données, stockage de fichiers, secrets et point d'entrée partagés

Préparez le socle partagé avant de démarrer une seconde instance :

- **Base de données serveur partagée** : connectez toutes les instances à la même base PostgreSQL, MySQL ou autre SGBD serveur pris en charge (ne copiez jamais un fichier SQLite dans plusieurs conteneurs). Migrez d'abord hors de SQLite et ajoutez le pilote cible dans les dépendances de l'application avant la compilation.
- **Stockage de fichiers partagé** : les fichiers téléversés via l'instance A doivent être lisibles depuis l'instance B et les workers en arrière-plan. Utilisez un stockage objet (tel que S3 ou Alibaba Cloud OSS, voir [Stockage de fichiers](../../foundation/file-storage.md)) ou un système de fichiers partagé multi-nœuds, et vérifiez les liaisons de disque explicites de chaque collection de fichiers — modifier `drive.default` ne migre ni les fichiers existants ni les disques explicitement déclarés. Considérez `APP_STORAGE_DIR` de chaque instance strictement comme un espace temporaire local.
- **Redis partagé (et RabbitMQ si utilisé)** : provisionnez un Redis partagé pour Caching, Concurrency, Jobs, Queue et Realtime. Activez la persistance et définissez `maxmemory-policy noeviction` sur le Redis utilisé par Jobs et Queue afin qu'aucune tâche en file ne soit évincée. Si votre application utilise Message Broker pour des événements métier ou des intégrations externes, provisionnez également un RabbitMQ partagé avec un vhost dédié (exchanges, files, bindings et routage dead-letter doivent être pré-créés par l'administrateur RabbitMQ).
- **Secrets, URL publique et namespaces cohérents** : chaque instance doit partager exactement les mêmes `secrets.keys`, secrets d'authentification/session, `APP_PUBLIC_ORIGIN` et `APP_BASE_PATH`. Utilisez le même namespace Redis, le même `keyPrefix` de cache et le même vhost RabbitMQ sur tous les réplicas d'un environnement, tout en isolant préproduction et production avec des namespaces et vhosts distincts. Configurez votre reverse proxy ou répartiteur de charge pour préserver les en-têtes de protocole, les cookies et les mises à niveau WebSocket (voir [Configurer le reverse proxy et HTTPS](../deployment/reverse-proxy.md)) ; l'affinité de session (sticky sessions) ne remplace pas les backends partagés.

### Ajouter les plugins de backends distribués Enterprise à la demande

Installez et enregistrez les plugins dans le **dépôt source de l'application**, puis recompilez — n'installez jamais de paquets dans un conteneur en cours d'exécution ou un répertoire de release. N'ajoutez que les backends réellement requis selon Cluster readiness (installer et enregistrer un plugin ne remplace pas automatiquement les valeurs par défaut en mémoire ; vous devez toujours sélectionner le backend partagé dans `config.yml` en production) :

| Capacité | Consommateurs typiques | Plugin Enterprise | Points clés |
| --- | --- | --- | --- |
| **Caching** | Cache de requêtes, état temporaire d'authentification, compteurs de débit | `@nocobase/app-plugin-caching-redis` | Utilise `providers` + `driver: redis` ; si vous utilisez `@nocobase/session` directement, basculez aussi `session.default` |
| **Concurrency** | Verrous de ressources partagées, verrou de relais outbox transactionnel du Message Broker | `@nocobase/app-plugin-concurrency-redis` | Conservez le plugin open source `@nocobase/app-plugin-concurrency` ; requis pour le Message Broker transactionnel |
| **Jobs** | [Tâches planifiées](../../foundation/schedules.md), notifications, synchronisation mail, indexation de la base de connaissances | `@nocobase/app-plugin-jobs-redis` | Vérifiez que `scheduler.jobs`, `notification.jobs`, `mail.jobs` et `knowledge.jobs` ne forcent pas `memory` |
| **Queue** | Tâches différées, priorités, limitations de débit à l'échelle du cluster | `@nocobase/app-plugin-queue-redis` | Indépendant de Jobs ; drainez les tâches locales en attente avant la bascule |
| **Realtime** | Notifications dans l'application, suivi de progression, rafraîchissement temps réel des listes | `@nocobase/app-plugin-realtime-redis` | Redis Pub/Sub n'est pas isolé par index `db` ; attribuez un `realtime.namespace` distinct à chaque environnement |
| **Message Broker** | Événements de domaine transactionnels, messagerie externe | `@nocobase/app-plugin-message-broker-rabbitmq` | Conservez le plugin open source `@nocobase/app-plugin-message-broker` ; vérifie les exchanges et files pré-créés au démarrage |
| **IDs de worker Snowflake automatiques** | Clés primaires numériques sur plusieurs réplicas | `@nocobase/app-plugin-snowflake-worker` | Alloue 32 emplacements `workerId` (`0`–`31`) via la base serveur par défaut ; maintenez les horloges NTP synchronisées |

Pour l'ordre d'enregistrement des plugins et les schémas complets de `config.yml`, consultez [Développer › Assemblage des plugins](../../../develop/framework/plugin-assembly.md), [Référence de configuration](../../../develop/reference/configuration.md).

### Synchronisation de configuration à chaud et cohérence des nœuds

En vous appuyant sur le modèle en couches décrit dans [Configuration de l'application](../configuration.md), maintenez vos nœuds alignés :

- **Couche statique identique** : montez le même fichier `config.yml` et des variables d'environnement identiques sur chaque réplica, en ne faisant varier que les identifiants propres à l'instance (`APP_CONFIG_NODE_ID`, et `SNOWFLAKE_WORKER_ID` en mode manuel).
- **Couche dynamique partagée** : avec la valeur par défaut `config.store.type: database`, les réglages enregistrés en ligne sur une instance sont stockés dans la base serveur partagée et récupérés par les autres instances toutes les 30 secondes par défaut (`config.sync.pollIntervalMs`), ou diffusés immédiatement si un adaptateur de notification partagé est enregistré (`config.notifier.adapter`). Les équipes GitOps strictes peuvent définir `config.store.type: none` pour fonctionner en mode purement statique.
- **Diagnostic de synchronisation** : inspectez à tout moment les révisions des nœuds en ligne, les redémarrages en attente et les dérives de déploiement/d'environnement via le tiroir **Configuration sync** sur `/settings/distributed` ou `pnpm nocobase config status`.

## Procédure unifiée de déploiement et vérification à deux instances

### Séparer les migrations de base de données du démarrage des instances

Que vous utilisiez PM2, Docker Compose ou Kubernetes, ne laissez jamais plusieurs réplicas exécuter simultanément des migrations ou des seeds au démarrage. Désactivez explicitement l'exécution automatique dans `config.yml` en production pour chaque connexion gérée :

```yaml
database:
  connections:
    main:
      migrations:
        autoRun: false
      seeds:
        autoRun: false
```

Suivez toujours les quatre mêmes étapes séquentielles lors d'un premier déploiement ou d'une mise à niveau :

1. **Valider et sauvegarder** : préparez un build ou une image unique, la configuration de production et les services partagés, puis sauvegardez la base de données et les fichiers. Lors d'une première bascule depuis une instance unique, cessez d'accepter de nouvelles tâches et drainez les tâches locales en attente.
2. **Exécuter les migrations une seule fois** : lancez `node dist/cli/index.js db apply --connection main --json` (ou `--all`) via une commande dédiée ou un Job ponctuel. En cas d'échec, arrêtez immédiatement sans démarrer les nouveaux réplicas.
3. **Démarrer ou déployer les réplicas** : une fois la migration réussie, démarrez tous les réplicas et attendez que `/main/api/healthz` réponde positivement.
4. **Effectuer la vérification à deux instances** : validez le fonctionnement réel inter-instances avant de basculer le trafic de production.

<span id="two-instance-acceptance-checklist"></span>
### Liste de contrôle de recette à deux instances

Le succès de `config check`, `/api/healthz` et `/settings/distributed` ne prouve pas à lui seul la coordination entre instances. Avant d'ouvrir le trafic de production, vérifiez chaque point applicable sur deux instances réelles (Instance A et Instance B) connectées aux mêmes services partagés :

| Domaine | Résultat observable attendu |
| --- | --- |
| **Authentification, permissions et secrets** | Une connexion effectuée sur l'Instance A reste valide lorsqu'une requête atteint l'Instance B avec des permissions identiques ; la déconnexion invalide la session sur les deux |
| **Stockage de fichiers** | Les fichiers téléversés via A se téléchargent via B avec les mêmes contrôles d'accès, et les tâches en arrière-plan lisent normalement les pièces jointes |
| **Cache et verrous de concurrence** | Les écritures/invalidations de cache effectuées sur A sont visibles sur B ; les requêtes concurrentes sur A et B ciblant une même ressource verrouillée restent mutuellement exclusives |
| **Jobs et Queue** | Les tâches soumises sur A sont traitées par B ; les tâches planifiées se déclenchent une fois par intervalle et non une fois par réplica |
| **Temps réel et WebSocket** | Un navigateur connecté à B reçoit les notifications ou événements de progression publiés sur A et rétablit son état après reconnexion |
| **Génération d'ID et synchro de configuration** | Les insertions concurrentes sur A et B ne génèrent aucune collision d'ID ; les réglages enregistrés en ligne sur A prennent effet sur B dans le délai de synchronisation |
| **Basculement (failover)** | L'arrêt d'une instance maintient sans coupure les requêtes et sessions sur l'instance restante |

## Déployer avec un agent de code

Avant de modifier le code ou d'ajouter des réplicas, demandez à votre agent de développement local d'effectuer un audit en lecture seule à l'aide du Skill Cluster readiness intégré :

```prompt
Je prévois d'exécuter cette application sur deux instances derrière un répartiteur de charge partageant une même URL publique.
Inspecte la configuration actuelle, les plugins enregistrés, le stockage de fichiers et les modules métier, et dresse la liste de tous les composants d'état local (base de données, cache, verrous de concurrence, jobs, file d'attente, temps réel, message broker, stockage de fichiers, génération d'ID et configuration dynamique) devant basculer vers un backend partagé, ainsi que les plugins Enterprise requis. Partage d'abord la liste sans modifier de fichiers ni déployer.
```

Une fois le plan validé et votre base partagée, Redis, stockage objet et accès serveur prêts, confiez le déploiement et la vérification à l'agent (conservez les secrets dans des fichiers locaux ou variables d'environnement plutôt que dans le prompt) :

```prompt
Applique le plan d'adaptation au mode cluster validé et vérifie-le sur deux instances dans notre environnement de préproduction.
Les paramètres de connexion à la base de données partagée, à Redis, au stockage objet et au serveur cible se trouvent dans le répertoire local de déploiement.
Installe et enregistre les plugins distribués Enterprise requis, désactive les migrations automatiques au démarrage, exécute la migration de base de données une seule fois, démarre deux réplicas et vérifie chaque point de la liste de contrôle de recette à deux instances — y compris la connexion inter-instances, l'accès aux fichiers, la non-duplication des tâches planifiées, la diffusion temps réel et l'arrêt d'un réplica. Rapporte le résultat réel de chaque contrôle.
```

## Documentation associée

- Exécuter plusieurs processus ou conteneurs sur des hôtes Linux : [PM2 cluster et Docker Compose](pm2-and-docker.md)
- Déployer, mettre à jour et empaqueter en Chart Helm sur Kubernetes : [Déploiement avec Kubernetes et Helm](kubernetes.md)
- Configuration en couches, store dynamique et rotation de `secrets.keys` : [Configuration de l'application](../configuration.md)
- Bases du déploiement mono-instance et reverse proxy HTTPS : [Vue d'ensemble du déploiement en production](../deployment/overview.md), [Configurer le reverse proxy et HTTPS](../deployment/reverse-proxy.md)
- Référence code pour le déploiement multi-instances et les plugins distribués : [Développer › Assemblage des plugins](../../../develop/framework/plugin-assembly.md), [Référence de configuration](../../../develop/reference/configuration.md)
