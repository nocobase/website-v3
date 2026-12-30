---
title: Packages cœur et plugins
metaDescription: "Index complet des runtimes NocoBase 3, bibliothèques cœur, dialectes de base de données open source et commerciaux, outils d'agents et CLI, modèles, plugins officiels Community, Professional et Enterprise avec leur pluginPolicy, ainsi que des plugins obsolètes."
---

Cette page recense les runtimes, bibliothèques, dialectes de base de données, outils, modèles d'application et plugins officiels de NocoBase 3 dans les dépôts open source et commerciaux. Il s'agit d'un répertoire de capacités et non d'une liste de dépendances obligatoires ; ce sont les fichiers `package.json` et `pnpm-lock.yaml` de chaque application qui déterminent ce qui est installé. Consultez [Spécification de l'API HTTP](http-api.md) pour les interfaces publiques et [Gestion des plugins](../plugins/delivery/build-and-publish.md) pour activer, désactiver et mettre à jour les plugins.

## Éditions et politiques de plugins

Chaque plugin officiel déclare son édition (`nocobase.edition`) et sa politique d'installation (`nocobase.pluginPolicy`) dans `package.json` :

- **Éditions :**
  - `community` (champ omis) : disponible dans les modèles Community, Professional et Enterprise.
  - `pro` : requiert l'édition Professional ou Enterprise.
  - `enterprise` : requiert l'édition Enterprise.
- **Politiques d'installation (`pluginPolicy`) :**
  - `preinstall-and-enable` : déclaré dans `dependencies` avec ses entrées exportées Client, Server et CLI enregistrées dans le modèle d'édition correspondant.
  - `preinstall-only` : préinstallé dans `devDependencies` (non enregistré par défaut) afin que ses Agent Skills soient immédiatement disponibles ; activez-le avec `pnpm nocobase plugin register <name>`.
  - `do-not-preinstall` : absent du modèle ; à installer et enregistrer à la demande.
  - `deprecated` : conservé uniquement pour les applications existantes ; déconseillé pour les nouvelles applications.

Importez uniquement depuis la racine des packages ou depuis les sous-chemins publics déclarés dans `package.json`, jamais depuis des chemins privés `src/` ou `dist/`. Gardez les packages serveur en dehors des bundles client.

## Runtimes applicatifs, hôtes et modèles

| Package | Édition | Rôle |
| --- | --- | --- |
| `@nocobase/app-client` | Community | Runtime React, routes, menus, services, contrôleur de soumission et extensions client |
| `@nocobase/app-server` | Community | Runtime serveur, routeur HTTP, OpenAPI, configuration, expéditeurs d'e-mails, idempotence et ressources |
| `@nocobase/app-cli` | Community | CLI applicative (`pnpm nocobase`), commandes d'exécution, gestion de plugins, outils de développement et de build |
| `@nocobase/app-websocket` | Community | Contrat WebSocket et adaptateur serveur Node |
| `@nocobase/app-host` | Community | Hôte d'exécution autonome pour les applications NocoBase |
| `@nocobase/app-host-docker` | Community | Backend d'activation Docker pour App Host |
| `@nocobase/app-daemon` | Enterprise | NocoBase App Daemon autonome pour les App Hosts gérés |
| `@nocobase/app-template-default` | Community | Modèle d'application par défaut avec les capacités Community standard |
| `@nocobase/app-template-pro` | Professional | Modèle d'application composant Default avec les packages Professional |
| `@nocobase/app-template-enterprise` | Enterprise | Modèle d'application composant Default avec les packages Professional et Enterprise |

## Bibliothèques cœur

| Package | Édition | Rôle |
| --- | --- | --- |
| `@nocobase/api-client` | Community | Client HTTP, streaming et Repository distant basé sur Fetch |
| `@nocobase/audit` | Community | Événements d'audit déclaratifs de requêtes, transports configurables et sortie fichier JSON Lines |
| `@nocobase/authorization` | Community | Modèle d'autorisation, ensembles de permissions, accès aux enregistrements et périmètres de données |
| `@nocobase/backup` | Community | Sauvegarde et restauration de la base de données et des fichiers locaux de l'application |
| `@nocobase/caching` | Community | Interfaces et adaptateurs de mise en cache |
| `@nocobase/concurrency` | Community | Interfaces de concurrence métier, contrats de mutex et constructeurs d'erreurs partagés |
| `@nocobase/config` | Community | Fournisseurs de configuration composables, analyseurs et fusion |
| `@nocobase/db` | Community | Modèles de données, requêtes, Repositories, migrations, données initiales, transactions et politiques |
| `@nocobase/document-extractor` | Community | Extraction locale de texte de documents isolée dans un worker |
| `@nocobase/drive` | Community | Gestionnaire de stockage de fichiers et pilotes de stockage (`fs`, `s3`, `oss`, personnalisés) |
| `@nocobase/i18n` | Community | Runtime d'internationalisation partagé entre client et serveur |
| `@nocobase/jobs` | Community | Planification de tâches en arrière-plan et récurrentes |
| `@nocobase/lifecycle` | Community | États d'enregistrement, transitions déclarées et effets post-commit |
| `@nocobase/logging` | Community | Interfaces de journalisation structurée, formateurs et rotation de fichiers |
| `@nocobase/mailer` | Community | Envoi borné d'e-mails via SMTP et Resend |
| `@nocobase/markdown-mermaid` | Community | Rendu Mermaid à chargement différé et adapté au thème dans React Markdown |
| `@nocobase/message-broker` | Community | Publication et abonnement de messages indépendants du middleware |
| `@nocobase/queue` | Community | Files d'attente applicatives, producteurs et consommateurs |
| `@nocobase/realtime` | Community | Protocole temps réel, client navigateur et topics serveur autorisés |
| `@nocobase/repository-input` | Community | Constructeurs portables de filtres et d'entrées de requête Repository partagés client/serveur |
| `@nocobase/secrets` | Community | Trousseau de clés versionné, dérivation de clés par usage et scellement AES-256-GCM |
| `@nocobase/service-provider` | Community | Conteneurs de services, tokens typés, injection de dépendances et cycle de vie des providers |
| `@nocobase/session` | Community | Sessions et magasins de sessions enfichables |
| `@nocobase/snowflake` | Community | Génération distribuée d'identifiants Snowflake |
| `@nocobase/tar` | Community | Création, inspection et extraction sécurisées d'archives tar |
| `@nocobase/worker-thread` | Community | Exécution isolée d'une tâche unique dans un worker thread Node.js |
| `@nocobase/app-daemon-protocol` | Enterprise | Protocole filaire pour NocoBase App Daemon |
| `@nocobase/im-platform` | Professional | Briques partagées pour les plugins de messagerie instantanée : connexion intégrée, identité de compte, jetons d'accès, requêtes HTTP et recherche de destinataires |
| `@nocobase/portal-metadata` | Enterprise | Validation de manifestes de portail et métadonnées localisées partagées par Multi-portail et Déploiement |

## Dialectes de base de données

`@nocobase/db` s'intègre aux bases de données via huit packages de dialectes officiels — cinq open source et trois commerciaux. Les dialectes sont des adaptateurs de base de données chargés lorsqu'ils sont configurés (et non des plugins applicatifs). Consultez [Connexions et dialectes de base de données](../app/database/connections-and-dialects.md).

| Package | Base de données | Édition | Remarques |
| --- | --- | --- | --- |
| `@nocobase/db-sqlite` | SQLite | Community | Dialecte par défaut pour le développement local |
| `@nocobase/db-postgres` | PostgreSQL | Community | Open source |
| `@nocobase/db-mysql` | MySQL et MariaDB | Community | Open source |
| `@nocobase/db-mssql` | Microsoft SQL Server | Community | Open source |
| `@nocobase/db-oracle` | Oracle Database | Community | Open source |
| `@nocobase/db-dameng` | Dameng (DM) | Professional / Enterprise | Distribué via le registre Pro ; expérimental jusqu'à validation sur la version cible du serveur Dameng |
| `@nocobase/db-kingbase` | KingbaseES | Professional / Enterprise | Distribué via le registre Pro ; mode compatible PostgreSQL |
| `@nocobase/db-oceanbase` | OceanBase CE | Professional / Enterprise | Distribué via le registre Pro ; tenant compatible MySQL |

## Packages d'agents et de CLI distante

| Package | Rôle |
| --- | --- |
| `@nocobase/acp-bridge` | Connecter des agents de code locaux via le protocole Agent Client Protocol (ACP) |
| `@nocobase/agent-protocol` | Schémas de protocole filaire et codes d'erreur partagés par les applications, runners et CLI distantes |
| `@nocobase/agent-runner` | Enregistrer une machine auprès des applications, prendre en charge les exécutions d'agents en file et piloter des agents de code locaux |
| `@nocobase/app-cli-client` | CLI métier dédiée qui s'authentifie par autorisation d'appareil dans le navigateur et exécute les commandes `/api/cli/manifest` |
| `@nocobase/app-cli-distribution` | Distribution d'artefacts CLI côté serveur et utilitaires d'installation |
| `@nocobase/cli-envelope` | Contrat partagé d'enveloppe de sortie CLI `--json` et garde de version Node |

## Outils de développement, de test et de déploiement

| Package | Édition | Rôle |
| --- | --- | --- |
| `@nocobase/app-skills` | Community | Agent Skills officiels pour le développement d'applications, de plugins, les mises à niveau et le déploiement |
| `@nocobase/app-testing` | Community | Fixtures de test d'application, CLI et pages client sur tous les dialectes de base de données pris en charge |
| `@nocobase/db-testing` | Community | Fixtures de base de données isolées portables pour les tests unitaires et d'intégration |
| `@nocobase/db-testkit` | Community | Contrats partagés de tests d'intégration pour les dialectes `@nocobase/db` |
| `@nocobase/dev-config` | Community | Configurations partagées TypeScript, Oxlint, ESLint, Prettier, Vitest et Vite |
| `@nocobase/create-app` | Community | Génération d'application (`pnpm create @nocobase/app@beta`) |
| `@nocobase/create-plugin` | Community | Génération de plugin (`pnpm create @nocobase/plugin@beta`) |
| `@nocobase/app-installer` | Community | Installer, mettre à niveau et restaurer des archives d'applications compilées sur les serveurs |
| `@nocobase/typescript7` | Community | Outillage natif du compilateur TypeScript pour le développement applicatif |
| `@nocobase/create-portal` | Enterprise | Générer un portail métier dans une application Multi-portail |
| `@nocobase/deploy-cli` | Enterprise | Commandes locales au projet de publication de packages et de déploiement d'applications |

## Plugins officiels Community

Le dépôt open source fournit 29 plugins applicatifs actifs (par ordre alphabétique) :

| Package | Politique (`pluginPolicy`) | Rôle |
| --- | --- | --- |
| `@nocobase/app-plugin-agents` | `preinstall-and-enable` | Agents, services de modèles, conversations, runners et artefacts CLI et runner servis |
| `@nocobase/app-plugin-api-keys` | `preinstall-and-enable` | Clés API système et personnelles avec permissions à périmètre et politiques d'expiration |
| `@nocobase/app-plugin-approvals` | `preinstall-only` | Flux de validation avec champs de formulaire personnalisés, définitions versionnées, centre de validations et livraison par dépôt |
| `@nocobase/app-plugin-auth-ldap` | `do-not-preinstall` | Connexion avec des comptes d'annuaire LDAP ou Microsoft Active Directory |
| `@nocobase/app-plugin-authentication` | `preinstall-and-enable` | Méthodes de connexion, sessions, récupération de mot de passe et sécurité du compte |
| `@nocobase/app-plugin-authorization` | `preinstall-and-enable` | Rôles, permissions métier, contrôles d'accès et interface de gestion des permissions |
| `@nocobase/app-plugin-authz-default-access` | `preinstall-and-enable` | Périmètres d'accès par défaut aux enregistrements pour les ressources métier |
| `@nocobase/app-plugin-authz-restriction-rules` | `preinstall-and-enable` | Règles de restriction conditionnelles réduisant la visibilité des enregistrements |
| `@nocobase/app-plugin-authz-sharing-rules` | `preinstall-and-enable` | Règles de partage d'enregistrements étendant la visibilité entre membres |
| `@nocobase/app-plugin-concurrency` | `preinstall-and-enable` | Services de concurrence applicatifs et mutex locaux au processus |
| `@nocobase/app-plugin-config` | `preinstall-and-enable` | Magasin de configuration d'exécution en base de données, synchronisation d'instances et paramètres d'Apparence |
| `@nocobase/app-plugin-database-explorer` | `preinstall-and-enable` | Explorateur en lecture seule des connexions, collections, champs, index et contraintes de base de données |
| `@nocobase/app-plugin-demo-mode` | `do-not-preinstall` | Jeux de données de démonstration isolés, comptes visiteurs, protection en écriture, réinitialisations planifiées et modèles d'agents simulés |
| `@nocobase/app-plugin-department` | `preinstall-and-enable` | Services partagés d'annuaire des départements, gestion des membres et points d'extension |
| `@nocobase/app-plugin-file` | `preinstall-and-enable` | Repositories de fichiers, endpoints de téléversement et URL stables de contenu |
| `@nocobase/app-plugin-foundation` | `preinstall-and-enable` | Inventaire des plugins affichant les plugins installés et enregistrés, leurs versions et commandes de gestion |
| `@nocobase/app-plugin-i18n` | `preinstall-and-enable` | Intégration de l'internationalisation applicative et changement de langue d'interface |
| `@nocobase/app-plugin-knowledge` | `preinstall-only` | Espaces documentaires Markdown versionnés avec recherche, indexation vectorielle, propositions, revue et export d'instantanés |
| `@nocobase/app-plugin-mail` | `preinstall-only` | Boîtes aux lettres d'équipe et personnelles, envoi, synchronisation reprenable et fournisseurs enfichables |
| `@nocobase/app-plugin-message-broker` | `preinstall-and-enable` | Outbox transactionnelle, inbox et relais pour la publication d'événements et la consommation idempotente |
| `@nocobase/app-plugin-notification` | `preinstall-and-enable` | Types de notifications, stockage, runtime d'envoi, journaux et préférences personnelles de livraison |
| `@nocobase/app-plugin-notification-in-app` | `preinstall-and-enable` | Canal de boîte de réception interne authentifiée, page de boîte de réception et raccourci de notifications dans l'en-tête |
| `@nocobase/app-plugin-notification-providers` | `preinstall-and-enable` | Canaux et fournisseurs de notifications intégrés (e-mail, bots Feishu et DingTalk, SMS) |
| `@nocobase/app-plugin-notification-web-push` | `preinstall-and-enable` | Abonnements et envois Web Push navigateur et mobile |
| `@nocobase/app-plugin-scheduler` | `preinstall-and-enable` | Tâches planifiées déclarées dans le code, historique d'exécution et activation ou désactivation |
| `@nocobase/app-plugin-table-views` | `preinstall-only` | Visibilité, largeurs, tri, filtres par défaut et export personnels des colonnes de tableau, avec valeurs par défaut partagées |
| `@nocobase/app-plugin-template-print` | `preinstall-and-enable` | Rendu DOCX côté serveur et inspection de modèles pour les plugins NocoBase |
| `@nocobase/app-plugin-users` | `preinstall-and-enable` | Administration des utilisateurs, profils, invitations, attributions de rôles et révocation de sessions |
| `@nocobase/app-plugin-verification` | `do-not-preinstall` | Codes de vérification à usage unique, numéros de téléphone vérifiés et vérification d'identité renforcée |

## Plugins commerciaux officiels (Professional et Enterprise)

Le dépôt commercial fournit 19 plugins applicatifs actifs (par ordre alphabétique). Ils sont distribués via le registre npm Pro et soumis à la licence commerciale applicable.

| Package | Édition minimale | Politique (`pluginPolicy`) | Rôle |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-approvals-pro` | `pro` | `preinstall-only` | Concepteur en ligne, UI d'étape personnalisée, connexions externes, délégation personnelle, transfert, vote et Agent en ligne pour les Validations |
| `@nocobase/app-plugin-audit` | `enterprise` | `do-not-preinstall` | Transport d'audit en base de données, page de gestion des journaux d'audit, exports Excel et rétention |
| `@nocobase/app-plugin-caching-redis` | `enterprise` | `preinstall-only` | Partager les valeurs en cache, compteurs et filtres de Bloom entre instances avec Redis |
| `@nocobase/app-plugin-cluster-readiness` | `enterprise` | `preinstall-and-enable` | Diagnostics de préparation multi-instances et Agent Skills pour la configuration de cluster |
| `@nocobase/app-plugin-concurrency-redis` | `enterprise` | `preinstall-only` | Backend Mutex Redis coordonnant les verrous et limites de concurrence entre instances |
| `@nocobase/app-plugin-department-pro` | `enterprise` | `preinstall-only` | Extensions Enterprise pour l'annuaire des départements (`@nocobase/app-plugin-department`) |
| `@nocobase/app-plugin-deployment` | `enterprise` | `preinstall-only` | Gérer les nœuds d'exécution et instances d'applications, déployer des packages applicatifs et consulter l'historique |
| `@nocobase/app-plugin-feishu` | `pro` | `preinstall-only` | Connexion avec Feishu ou Lark dans le navigateur et dans son client, et envoi de notifications par message direct |
| `@nocobase/app-plugin-identity-provider` | `enterprise` | `preinstall-only` | Fournisseur d'identité OpenID Connect permettant à une application principale d'authentifier les membres pour des applications connectées |
| `@nocobase/app-plugin-jobs-redis` | `enterprise` | `preinstall-only` | Backend Redis pour les tâches en arrière-plan ordinaires et récurrentes multi-instances |
| `@nocobase/app-plugin-lifecycle-coordination` | `pro` | `preinstall-only` | Coordonner des cycles de vie d'enregistrements parents attendant des branches conditionnelles et des processus enfants |
| `@nocobase/app-plugin-message-broker-rabbitmq` | `enterprise` | `preinstall-only` | Publier et consommer des messages via des échanges et files RabbitMQ préprovisionnés |
| `@nocobase/app-plugin-multi-app` | `enterprise` | `preinstall-only` | Gérer quelles applications enfants les membres peuvent ouvrir depuis l'espace de travail principal |
| `@nocobase/app-plugin-multi-portal` | `enterprise` | `preinstall-only` | Gérer des portails métier isolés et le changement de portail au sein d'une même application |
| `@nocobase/app-plugin-platform-sso` | `enterprise` | `preinstall-only` | Authentification unique (SSO) permettant aux membres de se connecter aux applications enfants avec leur compte plateforme |
| `@nocobase/app-plugin-queue-redis` | `enterprise` | `preinstall-only` | Backend de files d'attente Redis et BullMQ multi-instances |
| `@nocobase/app-plugin-realtime-redis` | `enterprise` | `preinstall-only` | Diffusion d'événements temps réel Redis Pub/Sub entre instances applicatives |
| `@nocobase/app-plugin-snowflake-worker` | `enterprise` | `preinstall-only` | Attribution automatique des worker ID Snowflake entre instances et diagnostics |
| `@nocobase/app-plugin-tenant-license` | `enterprise` | `preinstall-only` | Synchroniser les licences de tenants et appliquer le contrôle d'accès aux portails |

## Plugins obsolètes

Les plugins suivants portent `nocobase.pluginPolicy: "deprecated"`. Les applications existantes peuvent continuer à les utiliser, mais les nouvelles applications doivent utiliser les remplacements indiqués :

| Package | Édition | Statut et remplacement recommandé |
| --- | --- | --- |
| `@nocobase/app-plugin-organization` | `community` | Obsolète ; utilisez `@nocobase/app-plugin-department` pour les nouvelles applications |
| `@nocobase/app-plugin-organization-pro` | `enterprise` | Obsolète ; utilisez `@nocobase/app-plugin-department` avec `@nocobase/app-plugin-department-pro` en option pour les nouvelles applications |
| `@nocobase/app-plugin-approval` | `pro` | Ancien plugin de validation lié au cycle de vie obsolète ; utilisez `@nocobase/app-plugin-approvals` (et `@nocobase/app-plugin-approvals-pro` en option) pour les nouvelles applications |
| `@nocobase/app-plugin-task-center` | `pro` | Obsolète ; déconseillé pour les nouvelles applications (les applications existantes peuvent continuer à l'utiliser) |

## Versionnement et génération de projet

- Les packages sont versionnés indépendamment ; la version majeure d'un package à elle seule n'indique pas NocoBase 2 par rapport à NocoBase 3. Reproduisez toujours vos installations depuis `pnpm-lock.yaml` et vérifiez conjointement les `peerDependencies` lors des mises à niveau.
- Créez une nouvelle application avec `pnpm create @nocobase/app@beta` (`@nocobase/create-app`) et un nouveau plugin avec `pnpm create @nocobase/plugin@beta` (`@nocobase/create-plugin`) ; les applications Enterprise Multi-portail peuvent également générer des portails métier avec `@nocobase/create-portal`.
- Consultez [Référence CLI](cli.md) pour `plugin register`, `plugin unregister`, `plugin remove`, `plugin update`, `plugin inspect` et `plugin eject`, ainsi que [Adaptation au cluster](../app/deployment.md) pour combiner Redis, RabbitMQ, Snowflake Worker et Cluster Readiness dans les déploiements multi-instances.

## Documentation associée

- Enregistrer, mettre à jour, inspecter et éjecter des plugins via `pnpm nocobase` : [Référence CLI](cli.md)
- Assemblage des contributions de plugins sur client, serveur, base et CLI : [Assemblage des plugins](../framework/plugin-assembly.md)
- Combiner les plugins distribués Enterprise pour les déploiements multi-instances : [Déploiement](../app/deployment.md)
