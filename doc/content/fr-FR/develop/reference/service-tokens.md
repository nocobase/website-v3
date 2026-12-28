---
title: Service tokens
metaDescription: "Index des ServiceTokens exportés publiquement dans les runtimes serveur et client NocoBase 3, les bibliothèques cœur et les plugins officiels Community, Professional et Enterprise, avec leurs sous-chemins d'importation canoniques et interfaces de service."
---

Cette page recense les symboles `ServiceToken` exportés publiquement dans le runtime serveur, le runtime client, les bibliothèques cœur et les plugins officiels Community, Professional et Enterprise de NocoBase 3. Consultez [Conteneur d'injection de dépendances](../framework/dependency-injection.md) pour la sémantique du conteneur et du cycle de vie, et [Packages cœur et plugins](packages-and-plugins.md) pour les éditions et politiques d'installation des packages.

## Règles de résolution et d'importation

- **Résolution côté serveur :** résolvez un service obligatoire avec `app.container.resolve(token)` (lève une erreur s'il n'est pas lié). Pour les intégrations optionnelles, vérifiez d'abord `app.container.has(token)`, ou utilisez `app.container.resolveIfCreated(token)` pour lire une instance déjà créée sans déclencher son instanciation.
- **Résolution côté client :** dans les composants React, appelez `useService(token)` depuis `@nocobase/app-client`. Dans les classes `ServiceProvider` client et les services client classiques, résolvez les dépendances via `app.container.resolve(token)`.
- **Privilégiez les sous-chemins dédiés :** importez toujours le token d'origine exporté par son package propriétaire. Lorsqu'un point d'entrée racine et un sous-chemin ciblé existent tous deux (comme `@nocobase/app-server/logging` ou `<plugin>/server/tokens`), privilégiez le sous-chemin ciblé afin de limiter l'empreinte des dépendances.
- **Ne recréez jamais de tokens :** `createServiceToken()` compare par identité d'objet et non par égalité de chaîne. Recréer un token avec le même identifiant texte ne correspondra pas à la liaison du conteneur.
- **Déclarez les packages propriétaires en peerDependencies :** placez les packages dont vous importez des tokens dans `peerDependencies` (et marquez les intégrations optionnelles avec `optional: true` dans `peerDependenciesMeta`) afin d'éviter qu'une double installation ne scinde l'identité des tokens à l'exécution.

```ts
import { loggingToken } from '@nocobase/app-server/logging';
import { databaseManagerToken } from '@nocobase/db';

const logger = app.container.resolve(loggingToken).getLogger('orders');
const db = app.container.resolve(databaseManagerToken);
```

## Tokens du runtime serveur et des bibliothèques cœur

De nombreux tokens de `@nocobase/app-server` sont également réexportés depuis la racine du package ; privilégiez les sous-chemins ciblés listés ci-dessous.

### Base de données et données d'exemple

| Sous-chemin d'importation | Token | Interface de service | Rôle |
| --- | --- | --- | --- |
| `@nocobase/db` | `databaseManagerToken` | `DatabaseManager` | Gérer les connexions de base de données, collections, Repositories, migrations et transactions |
| `@nocobase/app-server/database` | `databaseTaskHooksToken` | `DatabaseTaskHooks` | Enregistrer des hooks de cycle de vie autour des migrations et tâches de maintenance de base de données |
| `@nocobase/app-server/database` | `databaseTaskCoordinatorToken` | `AppDatabaseTaskCoordinator` | Coordonner l'exécution sérialisée des tâches de migration, d'initialisation et de données initiales |
| `@nocobase/app-server/sample-data` | `sampleDataToken` | `SampleDataService` | Enregistrer et exécuter les chargeurs de données d'exemple de l'application et des plugins |

### HTTP, OpenAPI, CLI et WebSocket

| Sous-chemin d'importation | Token | Interface de service | Rôle |
| --- | --- | --- | --- |
| `@nocobase/app-server/router` | `routerToken` | `Hono` | Routeur HTTP racine du serveur pour monter les endpoints et middlewares |
| `@nocobase/app-server/router` | `apiDocsToken` | `ApiDocsService` | Collecter et publier les métadonnées du document OpenAPI |
| `@nocobase/app-server/router` | `cliToken` | `CliService` | Agréger et publier le manifeste de la CLI métier distante (`/api/cli/manifest`) |
| `@nocobase/app-server/router` | `repositoryIdempotencyToken` | `RepositoryIdempotencyConfig` | Configurer les clés d'idempotence et la gestion des rejeux pour les écritures HTTP Repository |
| `@nocobase/app-server/application` | `webSocketRegistryToken` | `AppWebSocketRegistry` | Enregistrer les routes de mise à niveau WebSocket serveur et les gestionnaires de connexion |

### Configuration et synchronisation de cluster

| Sous-chemin d'importation | Token | Interface de service | Rôle |
| --- | --- | --- | --- |
| `@nocobase/app-server/config` | `configStoreRegistryToken` | `ConfigStoreRegistry` | Enregistrer les backends persistants du magasin de configuration d'exécution |
| `@nocobase/app-server/config` | `configStoreToken` | `ConfigStore` | Lire et écrire dans le magasin de configuration d'exécution actif |
| `@nocobase/app-server/config` | `configNotifierRegistryToken` | `ConfigNotifierRegistry` | Enregistrer des notificateurs de changement de configuration multi-instances |
| `@nocobase/app-server/config` | `configNotifierToken` | `ConfigChangeNotifier` | Publier et s'abonner aux événements de modification de configuration entre instances |
| `@nocobase/app-server/config` | `restartOrchestratorToken` | `RestartOrchestrator` | Coordonner les redémarrages ou rechargements requis par les mises à jour de configuration |
| `@nocobase/app-server/config` | `configNodeStatusReaderToken` | `ConfigNodeStatusReader` | Lire les versions de configuration et l'état de synchronisation des nœuds du cluster |

### Infrastructure et utilitaires

| Sous-chemin d'importation | Token | Interface de service | Rôle |
| --- | --- | --- | --- |
| `@nocobase/app-server/caching` | `cachingToken` | `Caching` | Service de cache applicatif, compteurs et filtres de Bloom |
| `@nocobase/app-server/drive` | `driveManagerToken` | `NocoBaseDriveManager` | Gérer les lecteurs de stockage de fichiers locaux, S3, OSS et personnalisés |
| `@nocobase/app-server/logging` | `loggingToken` | `Logging` | Obtenir des loggers structurés par module |
| `@nocobase/app-server/i18n` | `i18nToken` | `I18nRuntime` | Chargement de l'internationalisation côté serveur, résolution de langue et fonctions de traduction |
| `@nocobase/app-server/id-generator` | `idGeneratorToken` | `IdGeneratorService` | Générer des identifiants Snowflake distribués globalement uniques |
| `@nocobase/app-server/id-generator` | `idGeneratorImplementationToken` | `IdGeneratorImplementation` | Fournir ou remplacer l'allocation de worker Snowflake et le générateur d'identifiants sous-jacents |
| `@nocobase/app-server/secrets` | `secretsServiceToken` | `SecretsService` | Sceller et desceller des secrets stockés en AES-256-GCM à l'aide du trousseau de clés de l'application |
| `@nocobase/app-server/session` | `sessionManagerToken` | `NocoBaseSessionManager` | Gérer les sessions côté serveur et les magasins de sessions enfichables |
| `@nocobase/app-server/mailers` | `mailSenderFactoryToken` | `MailSenderFactory` | Créer des expéditeurs d'e-mails SMTP ou Resend configurés |
| `@nocobase/app-server/runtime-modules` | `runtimeModulesToken` | `RuntimeModuleCompiler` | Compiler et charger des modules dynamiques de scripts et de code UI à l'exécution |
| `@nocobase/audit` | `auditServiceToken` | `AuditService` | Émettre des événements structurés d'audit de requêtes et métier |

### Tâches asynchrones, files d'attente, courtier de messages et temps réel

| Sous-chemin d'importation | Token | Interface de service | Rôle |
| --- | --- | --- | --- |
| `@nocobase/app-server/queue` | `queueServiceToken` | `QueueService` | Créer et gérer des files d'attente applicatives asynchrones |
| `@nocobase/app-server/message-broker` | `messageBrokerServiceToken` | `MessageBrokerService` | Publier et s'abonner à des canaux de messages indépendants du middleware |
| `@nocobase/app-server/jobs` | `jobExecutorServiceToken` | `JobExecutorService` | Enregistrer et planifier des tâches en arrière-plan ordinaires et récurrentes |
| `@nocobase/app-server/jobs` | `managedJobExecutorServiceToken` | `ManagedJobExecutorService` | Obtenir l'exécuteur de tâches géré avec suivi unifié du cycle de vie |
| `@nocobase/app-server/realtime` | `realtimeServiceToken` | `RealtimeService` | Autoriser les topics temps réel et pousser des événements aux clients abonnés |
| `@nocobase/app-server/realtime` | `realtimePrincipalResolverToken` | `RealtimePrincipalResolver` | Résoudre le principal authentifié pour une connexion temps réel |
| `@nocobase/app-server/realtime` | `realtimeBrokerRegistryToken` | `RealtimeBrokerRegistry` | Enregistrer des courtiers de diffusion temps réel multi-instances (comme Redis Pub/Sub) |

## Tokens du runtime client

Tous les tokens du runtime client sont exportés depuis `@nocobase/app-client` pour les composants navigateur et les services client.

| Sous-chemin d'importation | Token | Interface de service | Rôle |
| --- | --- | --- | --- |
| `@nocobase/app-client` | `apiClientToken` | `ApiClient` | Client de requêtes HTTP, streaming et Repository distant côté client |
| `@nocobase/app-client` | `realtimeClientToken` | `RealtimeClient` | Client navigateur de connexion temps réel, reconnexion et abonnement aux topics |
| `@nocobase/app-client` | `toasterToken` | `Toaster` | Déclencher les notifications toast shadcn standard (privilégiez `useToaster()` dans les composants) |

## Tokens des plugins officiels Community

Les plugins Community exportent des tokens de services et points d'extension serveur, ainsi que des tokens client lorsque l'extensibilité de l'interface est prise en charge.

### Authentification, autorisation, utilisateurs et clés API

| Sous-chemin d'importation | Token | Interface de service | Rôle |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-authentication/server` | `authenticationToken` | `Auth` | Runtime d'authentification et middlewares de garde de routes (`required()`, `optional()`, etc.) |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsServiceToken` | `AuthenticationSettingsService` | Lire et mettre à jour les méthodes de connexion et paramètres de sécurité de compte |
| `@nocobase/app-plugin-authentication/server` | `userAdministrationServiceToken` | `UserAdministrationService` | Créer, désactiver et supprimer des utilisateurs et révoquer des sessions |
| `@nocobase/app-plugin-authentication/server` | `signInMethodsToken` | `SignInMethodRegistry` | Enregistrer des méthodes de connexion supplémentaires ou masquer les fournisseurs intégrés dans les paramètres d'authentification |
| `@nocobase/app-plugin-authentication/server` | `authenticatorTypesToken` | `AuthenticatorTypeRegistry` | Enregistrer des types d'authentificateurs serveur personnalisés (tels que LDAP ou connexion IM) |
| `@nocobase/app-plugin-authentication/server` | `authenticationAuthorizationToken` | `Authorization` | Pont unidirectionnel optionnel vers le cœur d'autorisation utilisé par l'Authentification |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsAccessToken` | `MiddlewareHandler` | Middleware de garde protégeant l'accès en lecture aux paramètres d'authentification |
| `@nocobase/app-plugin-authentication/server` | `authenticationSettingsConfigureAccessToken` | `MiddlewareHandler` | Middleware de garde protégeant la modification des paramètres d'authentification |
| `@nocobase/app-plugin-authentication/client` | `authenticationClientToken` | `unknown` | Instance navigateur du client Better Auth |
| `@nocobase/app-plugin-authentication/client` | `authenticationPermissionCheckToken` | `AuthenticationPermissionCheck` | Callback client de vérification de permission raccordé par Autorisation pour les pages d'authentification |
| `@nocobase/app-plugin-authentication/client` | `clientAuthenticatorTypesToken` | `ClientAuthenticatorTypeRegistry` | Enregistrer des boutons de connexion, formulaires et panneaux de sécurité dans le navigateur |
| `@nocobase/app-plugin-authorization/server` | `authorizationToken` | `AppAuthorization` | Middleware d'autorisation serveur, gardes de permissions et résolution de périmètres d'enregistrements |
| `@nocobase/app-plugin-authorization/client` | `authorizationClientToken` | `AuthorizationClient` | Chargement de l'instantané des permissions côté client et contrôles d'accès |
| `@nocobase/app-plugin-authorization/client` | `authorizationSettingsToken` | `AuthorizationSettings` | Configuration de la page des paramètres d'autorisation (également depuis `/client/settings`) |
| `@nocobase/app-plugin-users/server/tokens` | `userManagementServiceToken` | `UserManagementService` | Liste des utilisateurs, profils, invitations, attribution de rôles et gestion des statuts |
| `@nocobase/app-plugin-users/server/tokens` | `userRoleScopeRegistryToken` | `UserRoleScopeRegistry` | Enregistrer des règles de visibilité des utilisateurs selon les rôles |
| `@nocobase/app-plugin-users/server/tokens` | `userAccountEventsToken` | `UserAccountEvents` | S'abonner aux événements de création, mise à jour et changement de statut de comptes utilisateur |
| `@nocobase/app-plugin-users/server/tokens` | `userScopeServiceToken` | `UserScopeService` | Évaluer les filtres de périmètre utilisateur et les ensembles de membres visibles |
| `@nocobase/app-plugin-users/server/tokens` | `userPreferencesServiceToken` | `UserPreferencesService` | Lire et mettre à jour les préférences propres à chaque utilisateur |
| `@nocobase/app-plugin-users/server/tokens` | `setPrimaryDepartmentToken` | `SetPrimaryDepartment` | Hook permettant de mettre à jour le département principal d'un membre |
| `@nocobase/app-plugin-users/client` | `userScopeTypesToken` | `UserScopeTypeRegistry` | Enregistrer des types de sélecteurs de périmètre utilisateur côté client |
| `@nocobase/app-plugin-api-keys/server` | `apiKeyScopesToken` | `ApiKeyScopes` | Enregistrer et résoudre les périmètres de permissions et sources d'objets des clés API |
| `@nocobase/app-plugin-api-keys/server` | `memberApiKeysToken` | `MemberKeys` | Gérer les clés API personnelles des membres |
| `@nocobase/app-plugin-api-keys/server` | `scopedApiKeysToken` | `ScopedApiKeys` | Valider et gérer les clés API à périmètre |
| `@nocobase/app-plugin-api-keys/server` | `systemApiKeysToken` | `SystemApiKeys` | Gérer les clés API système non humaines |
| `@nocobase/app-plugin-api-keys/server` | `idleApiKeysToken` | `IdleKeys` | Balayer et notifier les clés API inactives |
| `@nocobase/app-plugin-auth-ldap/server/tokens` | `authLdapServiceToken` | `AuthLdapService` | Authentification et synchronisation d'annuaire LDAP et Active Directory |
| `@nocobase/app-plugin-auth-ldap/server/tokens` | `ldapDirectoryFactoryToken` | `LdapDirectoryFactory` | Fabrique créant ou remplaçant les clients d'annuaire LDAP |
| `@nocobase/app-plugin-verification/server/tokens` | `verificationServiceToken` | `VerificationService` | Émettre et vérifier des codes à usage unique et justificatifs de vérification renforcée |

### Départements, fichiers et capacités cœur

| Sous-chemin d'importation | Token | Interface de service | Rôle |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-department/server/tokens` | `departmentQueryServiceToken` | `DepartmentQueryService` | Interroger les membres de département, responsables, départements d'un utilisateur et supérieurs hiérarchiques |
| `@nocobase/app-plugin-department/server/tokens` | `departmentScopeServiceToken` | `DepartmentScopeService` | Construire les filtres de périmètre départemental `mine` et `mineAndBelow` |
| `@nocobase/app-plugin-department/server/tokens` | `departmentExtensionsToken` | `DepartmentExtensions` | Enregistrer des sources de liens hiérarchiques, éditeurs de membres, hooks de suppression et écouteurs de changements |
| `@nocobase/app-plugin-department/server/tokens` | `departmentSourcesToken` | `DepartmentSourcesRegistry` | Enregistrer des sources de départements sélectionnables pour les sélecteurs contraints |
| `@nocobase/app-plugin-department/client` | `departmentClientExtensionsToken` | `DepartmentClientExtensions` | Ajouter des actions personnalisées et sections d'édition sur les pages membres de département |
| `@nocobase/app-plugin-file/server` | `serverFileRepositoryManagerToken` | `ServerFileRepositoryManager` | Enregistrer des Repositories de fichiers serveur et gérer les téléversements et lectures de contenu |
| `@nocobase/app-plugin-file/client` | `clientFileRepositoryManagerToken` | `ClientFileRepositoryManager` | Gérer les téléversements de fichiers et recherches de Repositories de fichiers côté client |
| `@nocobase/app-plugin-file/client` | `fileUploadLimitsToken` | `FileUploadLimits` | Lire les limites effectives de taille de téléversement côté client par lecteur de stockage |
| `@nocobase/app-plugin-concurrency/server` | `concurrencyServiceToken` | `ConcurrencyService` | Exécuter des sections critiques protégées avec des mutex métier et limites de concurrence |
| `@nocobase/app-plugin-message-broker/server` | `messageBrokerOutboxRelayToken` | `OutboxRelay` | Contrôler l'interrogation de l'outbox transactionnelle et la livraison d'événements |
| `@nocobase/app-plugin-scheduler/server` | `schedulerReadinessToken` | `SchedulerReadiness` | Inspecter l'état de préparation au cluster du backend de planification |
| `@nocobase/app-plugin-scheduler/server/tokens` | `schedulerServiceToken` | `SchedulerService` | Ancien point d'extension du planificateur (obsolète ; utilisez `jobExecutorServiceToken` depuis `@nocobase/app-server/jobs`) |
| `@nocobase/app-plugin-table-views/server/tokens` | `tableViewSourcesToken` | `TableViewSourceRegistry` | Enregistrer les sources de tableaux prenant en charge les vues personnelles et par défaut |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoModeServiceToken` | `DemoModeService` | Inspecter l'état du mode démo, les comptes visiteurs et le cycle de réinitialisation |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoConfigurationToken` | `DemoConfigurationService` | Lire et mettre à jour la protection en écriture de démo et les réglages de réinitialisation planifiée |
| `@nocobase/app-plugin-demo-mode/server/tokens` | `demoDataToken` | `DemoDataService` | Enregistrer, peupler et réinitialiser les jeux de données de démonstration appartenant à l'application |

### Notifications et messagerie

| Sous-chemin d'importation | Token | Interface de service | Rôle |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-notification/server` | `notificationServiceToken` | `NotificationService` | Distribuer les notifications métier et consulter l'état d'envoi |
| `@nocobase/app-plugin-notification/server` | `notificationExtensionRegistryToken` | `NotificationExtensionRegistry` | Enregistrer des types de notifications, canaux et moteurs de rendu personnalisés |
| `@nocobase/app-plugin-notification/server` | `notificationTemplateRegistryToken` | `NotificationTemplateRegistry` | Enregistrer et rendre des modèles de notification multi-canaux |
| `@nocobase/app-plugin-notification/server` | `notificationUserLocalesToken` | `NotificationUserLocales` | Résoudre les langues préférées des destinataires pour une livraison localisée |
| `@nocobase/app-plugin-notification/client` | `notificationChannelTypesToken` | `NotificationChannelTypeRegistry` | Enregistrer les formulaires de configuration de canaux dans les paramètres de Notifications |
| `@nocobase/app-plugin-notification/client` | `notificationPreferenceSectionsToken` | `NotificationPreferenceSectionRegistry` | Enregistrer des sections personnalisées sur la page de préférences de notification utilisateur |
| `@nocobase/app-plugin-notification-in-app/server` | `inAppNotificationStoreToken` | `InAppStore` | Stocker et interroger les messages de boîte de réception interne et leurs statuts de lecture |
| `@nocobase/app-plugin-notification-in-app/client` | `inboxRenderersToken` | `InboxRenderers` | Enregistrer des composants de rendu personnalisés dans la boîte de réception pour des types de notifications donnés |
| `@nocobase/app-plugin-notification-in-app/client` | `inboxSourcesToken` | `InboxSources` | Brancher des sources de messages supplémentaires dans la boîte de réception interne |
| `@nocobase/app-plugin-notification-providers/server` | `smsProviderRegistryToken` | `SmsProviderRegistry` | Enregistrer des adaptateurs de fournisseurs SMS (également depuis `/sms`) |
| `@nocobase/app-plugin-notification-providers/server` | `userPhoneDirectoryToken` | `UserPhoneDirectory` | Résoudre les numéros de téléphone des utilisateurs pour l'envoi de notifications SMS |
| `@nocobase/app-plugin-notification-web-push/server/tokens` | `webPushServiceToken` | `WebPushService` | Gérer les abonnements Web Push et envoyer des notifications push |
| `@nocobase/app-plugin-mail/server` | `mailServiceToken` | `MailService` | Envoyer des messages, interroger les boîtes aux lettres et déclencher la synchronisation |
| `@nocobase/app-plugin-mail/server` | `mailProviderRegistryToken` | `MailProviderRegistry` | Enregistrer des adaptateurs personnalisés de synchronisation et d'envoi d'e-mails |
| `@nocobase/app-plugin-mail/server` | `mailCredentialVaultToken` | `MailCredentialVault` | Stocker et lire les identifiants OAuth et mots de passe chiffrés de boîtes aux lettres |
| `@nocobase/app-plugin-mail/client` | `mailClientToken` | `MailClient` | Accès client aux données de messagerie et coordination d'état |
| `@nocobase/app-plugin-mail/client` | `mailExtensionsToken` | `MailExtensions` | Enregistrer des actions personnalisées et panneaux liés dans l'interface de messagerie |

### Agents, validations et base de connaissances

| Sous-chemin d'importation | Token | Interface de service | Rôle |
| --- | --- | --- | --- |
| `@nocobase/app-plugin-agents/server/tokens` | `agentsToken` | `Agents` | Runtime composite des agents : agents, passerelle de modèles, conversations, exécutions, runners et distribution |
| `@nocobase/app-plugin-agents/server/tokens` | `agentsAccessToken` | `AgentsAccess` | Résoudre les périmètres d'actions métier de l'appelant pour les Agents |
| `@nocobase/app-plugin-agents/server/tokens` | `skillPolicyToken` | `SkillPolicy` | Protéger les Skills sensibles contre les modifications, suppressions ou attachements via l'API d'administration |
| `@nocobase/app-plugin-agents/server/tokens` | `usagePolicyToken` | `UsagePolicy` | Contrôler quelles exécutions d'agents sont visibles dans les rapports de consommation |
| `@nocobase/app-plugin-agents/server/tokens` | `mcpServiceToken` | `McpService` | Gérer les catalogues MCP, invocations d'outils et paramètres |
| `@nocobase/app-plugin-agents/server/tokens` | `cliAccessServiceToken` | `CliAccessService` | Gérer les catalogues, artefacts et accès de la CLI distante dédiée |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalDefinitionsServiceToken` | `ApprovalDefinitionsService` | Gérer les versions de définitions de validation, leur activation et leur recherche |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalEngineToken` | `ApprovalEngine` | Moteur cœur pilotant l'exécution des documents et tâches de validation |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalViewsToken` | `ApprovalViews` | Modèle de lecture du centre de validations : listes, compteurs, détail, chronologie et parcours prévu |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalDocumentsToken` | `ApprovalDocuments` | Service d'écriture pour créer, enregistrer, soumettre et retirer des documents |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalActionsToken` | `ApprovalActions` | Exécuter les actions sur tâches de validation : approuver, rejeter, transférer et ajouter un valideur |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalManagementToken` | `ApprovalManagement` | Gérer les versions, personnes d'environnement, paramètres et initiateurs |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalPackagesToken` | `ApprovalPackages` | Import de packages au démarrage et suivi de livraison par dépôt |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalFunctionsToken` | `ApprovalFunctions` | Enregistrer et invoquer des fonctions de code personnalisées de validation (également depuis `/server`) |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalExtensionsToken` | `ApprovalExtensionRegistry` | Enregistrer des extensions d'étapes, de destinataires et de runtime de validation |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalAccessRegistryToken` | `ApprovalAccessRegistry` | Enregistrer des évaluateurs personnalisés d'accès aux validations |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalNoticeExtensionsToken` | `ApprovalNoticeExtensions` | Enregistrer des événements personnalisés de notification de validation |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLifecycleRuntimeToken` | `ApprovalLifecycles` | Runtime sous-jacent de cycle de vie des enregistrements soutenant les documents de validation |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalsConfigToken` | `ApprovalsConfig` | Configuration résolue du plugin de validations validée au démarrage |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLocalSyncToken` | `boolean` | Indicateur du mode de synchronisation locale sans import du répertoire de travail serveur |
| `@nocobase/app-plugin-approvals/server/tokens` | `approvalLockRunnerToken` | `LockRunner` | Exécuteur partagé de verrous distribués adossé au plugin de concurrence |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeToken` | `Knowledge` | Gérer les espaces documentaires, documents Markdown versionnés, propositions et instantanés |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeIndexingToken` | `KnowledgeIndexing` | Gérer le découpage de documents, tâches d'indexation vectorielle et recherche sémantique |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeIndexingExtensionsToken` | `KnowledgeIndexingRegistry` | Enregistrer des fournisseurs d'indexation de connaissances et backends d'embeddings personnalisés |
| `@nocobase/app-plugin-knowledge/server/tokens` | `knowledgeAccessToken` | `KnowledgeAccessResolver` | Résoudre les droits de lecture et d'écriture de l'appelant sur les espaces et documents |
| `@nocobase/app-plugin-knowledge/client/indexing` | `knowledgeIndexingFormsToken` | `IndexingFormRegistry` | Enregistrer les formulaires client de configuration des fournisseurs d'indexation de connaissances |

## Tokens des plugins commerciaux (Professional et Enterprise)

Les tokens publics suivants sont exportés par les plugins commerciaux sous licence Professional ou Enterprise.

| Sous-chemin d'importation | Édition | Token | Interface de service | Rôle |
| --- | --- | --- | --- | --- |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalProCapabilitiesToken` | `ApprovalProCapabilities` | Signaler les capacités commerciales de validation et l'état de build frontend (également depuis `/server`) |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalDesignerToken` | `ApprovalDesignerService` | Gérer les brouillons et publications du concepteur visuel en ligne |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalDelegationsToken` | `ApprovalDelegations` | Gérer les règles personnelles de délégation de validation |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalCommandsToken` | `ProDocumentCommands` | Exécuter les commandes commerciales sur documents de validation (transfert, vote, etc.) |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalPrintsToken` | `ApprovalPrints` | Gérer les modèles d'impression et exports des documents de validation |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalTestRunsToken` | `PackageTestRuns` | Exécuter et inspecter les tests de packages de validation |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalUiCodeToken` | `ApprovalUiCode` | Compiler et gérer le code UI d'étapes personnalisées de validation |
| `@nocobase/app-plugin-approvals-pro/server/tokens` | `pro` | `approvalHookOutboxToken` | `HookOutbox` | Acheminer les connexions externes de validation et webhooks sortants |
| `@nocobase/app-plugin-audit/server/tokens` | `enterprise` | `auditStoreToken` | `AuditStore` | Persister, interroger et purger les journaux d'audit en base de données |
| `@nocobase/app-plugin-audit/server/tokens` | `enterprise` | `auditExportsToken` | `AuditExports` | Créer et diffuser des exports CSV et Excel asynchrones de journaux d'audit |
| `@nocobase/app-plugin-cluster-readiness/server` | `enterprise` | `distributedStatusToken` | `DistributedStatusRegistry` | Enregistrer des sondes de préparation multi-instances par sous-système |
| `@nocobase/app-plugin-cluster-readiness/client` | `enterprise` | `distributedStatusSlotsToken` | `DistributedStatusSlots` | Enregistrer des emplacements UI de diagnostic personnalisés sur la page Préparation au cluster |
| `@nocobase/app-plugin-department-pro/server/route-kit` | `enterprise` | `directSuperiorsToken` | `DirectSuperiors` | Gérer les liens de supérieurs directs et la détection de cycles (exporté via `route-kit` pour les routes éjectées) |
| `@nocobase/app-plugin-department-pro/server/route-kit` | `enterprise` | `changeLogExportsToken` | `ChangeLogExports` | Gérer les tâches d'export du journal des changements de département (exporté via `route-kit` pour les routes éjectées) |
| `@nocobase/app-plugin-deployment/server/tokens` | `enterprise` | `deploymentServiceToken` | `DeploymentService` | Gérer les packages applicatifs, nœuds d'exécution, instances et pipelines de déploiement |
| `@nocobase/app-plugin-deployment/server/tokens` | `enterprise` | `deploymentOptionsToken` | `DeploymentOptions` | Lire les options d'exécution résolues du plugin de déploiement |
| `@nocobase/app-plugin-deployment/server` | `enterprise` | `daemonConnectionsToken` | `DaemonConnections` | Gérer les connexions de contrôle en direct avec les nœuds App Daemon distants |
| `@nocobase/app-plugin-deployment/server/hosting` | `enterprise` | `mainDeploymentNodesToken` | `MainDeploymentNodes` | Lister les nœuds de déploiement disponibles en mode d'hébergement par l'application principale |
| `@nocobase/app-plugin-deployment/server/hosting` | `enterprise` | `mainDeploymentHostToken` | `LocalDeploymentHost \| null` | Accéder à l'hôte de déploiement local lié à l'application principale |
| `@nocobase/app-plugin-deployment/client/settings` | `enterprise` | `hostingPlatformToken` | `HostingPlatform` | Injecter les composants d'accès plateforme et d'intégration dans les pages d'instances gérées |
| `@nocobase/app-plugin-identity-provider/server/tokens` | `enterprise` | `identityProviderServiceToken` | `IdentityProviderService` | Service cœur de fournisseur d'identité OpenID Connect (également depuis `/server`) |
| `@nocobase/app-plugin-identity-provider/server/tokens` | `enterprise` | `identityApplicationAccessToken` | `IdentityApplicationAccess` | Évaluer l'accès des membres aux applications clientes OIDC connectées |
| `@nocobase/app-plugin-multi-app/server` | `enterprise` | `platformAccessServiceToken` | `PlatformAccessService` | Gérer le catalogue des applications enfants et les autorisations d'accès des membres |
| `@nocobase/app-plugin-multi-app/server` | `enterprise` | `platformAccessOptionsToken` | `PlatformAccessOptions` | Lire la configuration d'accès plateforme Multi-application |
| `@nocobase/app-plugin-multi-portal/server/tokens` | `enterprise` | `portalCenterServiceToken` | `PortalCenterService` | Gérer les manifestes de portails, la distribution de routage et l'annuaire des portails |
| `@nocobase/app-plugin-snowflake-worker/server/tokens` | `enterprise` | `snowflakeWorkerStoreToken` | `WorkerStore` | Lire et maintenir les baux de worker ID Snowflake du cluster |

## Tokens `route-kit` pour les routes éjectées

De nombreux plugins officiels exposent également des sous-chemins `/server/route-kit` (ou `/server/route-kit/*`, `/server/picker-kit`) qui exportent des tokens internes dédiés aux routes (par exemple `authenticatorAdministrationToken` dans `authentication`, `notificationRuntimeToken` dans `notification`, `schedulerAdministrationToken` dans `scheduler`, `mailAssemblyInfoToken` dans `mail`, `demoWriteGuardToken` dans `demo-mode`, `daemonCredentialsToken` dans `deployment`, ainsi que `directSuperiorsToken` et `changeLogExportsToken` dans `department-pro`).

Ces sous-chemins sont réservés aux routes éjectées dans une application via `pnpm nocobase plugin eject` afin que les fichiers de routes personnalisés continuent de partager les gardes et services internes du plugin. Le code applicatif et les plugins ordinaires doivent dépendre de `/server`, `/server/tokens` ou `/client`. Consultez [Personnalisation du code source](../plugins/delivery/source-customization.md) pour les limites d'éjection et les règles de compatibilité.

## Documentation associée

- Machine à états du conteneur, identité des tokens et doublures de test : [Conteneur d'injection de dépendances](../framework/dependency-injection.md)
- Enregistrer et résoudre les services applicatifs côté serveur et client : [Serveur › Services et conteneur](../app/server/services-and-container.md), [Client › Services et conteneur](../app/client/services-and-container.md)
- Règles de réutilisation des tokens `route-kit` dans les routes de plugins éjectées : [Personnalisation du code source](../plugins/delivery/source-customization.md)
