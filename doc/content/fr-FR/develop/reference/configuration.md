---
title: Référence de configuration
metaDescription: "Référence de consultation pour toutes les sections de configuration serveur du modèle par défaut NocoBase 3, les clés du magasin et de verrouillage config.*, les clés d'apparence client.*, les variables d'environnement, la matrice de capacités à l'exécution et les codes d'erreur et d'avertissement CONFIG_*."
---

Cette page constitue la référence de consultation du modèle par défaut NocoBase 3 (`@nocobase/app-template-default`) : sections intégrées, paramètres du magasin `config.*`, clés d'apparence `client.*`, variables d'environnement, capacités à l'exécution et codes d'erreur ou d'avertissement. Inspectez les métadonnées en direct d'une application installée à l'aide de `pnpm nocobase config manifest --json` et `pnpm nocobase config variables --json`.

| Votre objectif | Consulter |
| --- | --- |
| Modifier `config.yml`, les variables d'environnement et effectuer la rotation des clés pour le déploiement | [Manuel > Configuration](../../manual/operations/configuration.md) |
| Déclarer, lire et exposer une configuration modifiable à chaud côté serveur | [Serveur > Configuration](../app/server/configuration.md) |
| Déclarer les valeurs par défaut `client/config/` et lire la configuration navigateur à double canal | [Client > Configuration](../app/client/configuration.md) |
| Livrer une configuration biface sans modèle, des variantes dynamiques et des migrations de mise à niveau dans un plugin | [Développer des plugins > Extensions de configuration](../plugins/extensions/configuration.md) |
| Définir les limites de configuration et la conservation à la désinstallation dans un portail Enterprise | [Développer des portails > Extensions de configuration](../portal/extensions/configuration.md) |
| Comprendre la fusion en 5 couches, le moteur de réconciliation et la synchronisation en cluster | [Framework > Chargement de la configuration](../framework/configuration-loading.md) |
| Consulter les 29 sections intégrées du modèle, les variables d'environnement et les codes d'erreur | **Référence de configuration (cette page)** |

## Magasin d'exécution et verrouillages (`config.*`)

La section `config` est enregistrée automatiquement par le runtime via `defineConfigStoreSettings` (`bootstrap: true`, toujours en lecture seule) ; ne la redéclarez pas dans `server/config/index.ts`. Elle vaut `database` par défaut lorsque `@nocobase/app-plugin-config` est enregistré et qu'une connexion de base de données par défaut existe, et bascule sur `none` dans le cas contraire.

| Chemin | Valeur par défaut | Variable d'environnement | Rôle |
| --- | --- | --- | --- |
| `config.store.type` | `database` | `APP_CONFIG_STORE` | Backend de magasin actif : `database`, un autre nom de magasin enregistré ou `none` (changer de magasin conserve les anciennes lignes) |
| `config.locked` | `[]` | — | Chemins pointés ou motifs glob gelés par les opérateurs ; les chemins verrouillés sont en lecture seule dans les interfaces de paramètres et pour les écritures `store` |
| `config.notifier.adapter` | `inProcess` | — | Nom du notificateur de changement multi-instances (`inProcess` est uniquement local ; enregistrez un adaptateur partagé pour les clusters) |
| `config.sync.pollIntervalMs` | `30000` | `APP_CONFIG_SYNC_POLL_MS` | Intervalle de secours d'interrogation de révision en millisecondes (`0` désactive l'interrogation) |
| `config.node.id` | Généré | `APP_CONFIG_NODE_ID` | Identifiant d'instance unique affiché dans `configNodes` et `config status` (1 à 100 caractères correspondant à `[\w.:-]`) |

## Sections de configuration serveur intégrées

Le modèle par défaut enregistre 28 sections dans `server/config/index.ts` (29 au total en incluant `config`, enregistrée automatiquement) :

| Section | Démarrage (Bootstrap) | Périmètre modifiable à l'exécution | Rôle |
| --- | --- | --- | --- |
| `config` | Oui | Aucun | Backend de magasin d'exécution, verrouillages de chemins, notificateur de changement et synchronisation multi-instances |
| `server` | Oui | Aucun | Adresse d'écoute HTTP `host` (`127.0.0.1`), `port` (`13000`) et `startLog` (`true`) |
| `database` | Oui | Aucun | `default` (`main`) et `connections.<name>` : dialecte, identifiants, pool et `schemaManagement` (`managed` / `external`) |
| `secrets` | Oui | Aucun | `keys` (au format versionné `version:key`, clé active en premier) pour le scellement AES-256-GCM et les clés de modules dérivées |
| `snowflake` | Oui | Aucun | `workerId` (`0` à `31`) et `epoch` Snowflake entiers sûrs sur 53 bits |
| `app` | Non | Aucun | `publicOrigin` (origine exposée au navigateur sans chemin de montage), `sampleData` et `testData` |
| `api` | Non | Modifiable (`restart`) | Limites globales `/api` : `bodyLimit`, `timeout` et `rateLimit` (`max`, `window`), désactivées par défaut |
| `apiKeys` | Non | Modifiable (`live`) | `allowSameAsMe`, `personalMaxDays`, `personalDefaultDays`, `idleDisableDays` |
| `auth` | Non | Partiellement modifiable | Secret d'authentification, `emailAndPassword.disableSignUp`, `passwordReset.*`, `authenticators.*` dynamiques |
| `authorization` | Non | Aucun | Ensembles de permissions de rôle (`rootSet`, `defaultSet`) et options des plugins de règles de données |
| `session` | Non | Aucun | Secret de session, options de cookies et backend de session (`memory`, `fs`, `redis`, `null`) |
| `users` | Non | Aucun | `initialAdmin` (`username`, `email`, `password`), appliqué uniquement lorsque la table des utilisateurs est vide |
| `client` | Non | Tout modifiable (`live`) | Apparence injectée dans le navigateur, point d'entrée des paramètres et options de mise en page (voir section suivante) |
| `i18n` | Non | `defaultLocale` (`live`) | Langue par défaut de l'application (`en-US`) et langues prises en charge |
| `spa` | Non | Aucun | `viteDevUrl` (URL de proxy dev Vite ; `false` ou `0` sert directement les actifs compilés) |
| `logging` | Non | `level` (`live`) ; options console et fichier (`restart`) | Niveau de journalisation, formatage console et rotation fichier (`retentionDays`, `maxFileSizeMB`, `maxTotalSizeMB`) |
| `audit` | Non | `retentionDays` (`live`) | Transports d'audit, masquage et durée de conservation de l'audit en base de données Enterprise |
| `drive` | Non | `default` (`live`) ; `disks.*` (dynamique, `live` ; `local` protégé, seul `maxFileSizeMb` est modifiable) | Disques de stockage de fichiers (`fs`, `s3`, `oss` et types fournis par des plugins) et disque par défaut |
| `caching` | Non | Aucun | Fournisseur par défaut d'espace de noms de cache (en mémoire ou Redis Enterprise) |
| `concurrency` | Non | `default` (`live`) | Backend de verrous de concurrence (`mutex` local ou Redis Enterprise) |
| `queue` | Non | Aucun | Backend de file d'attente (`inMemory` ou Redis Enterprise) et options de canaux |
| `jobs` | Non | Aucun | Backend d'exécuteur de tâches en arrière-plan (`memory` ou Redis Enterprise) et options des workers |
| `scheduler` | Non | Rétention (`live`) ; `jobs` / `autoPrune` (`restart`) | Rétention de l'historique des exécutions planifiées, purge automatique et sélecteur d'exécuteur |
| `messageBroker` | Non | Aucun | Backends de courtier, liaisons logiques, interrogation Outbox / Inbox et RabbitMQ Enterprise |
| `realtime` | Non | Aucun | Backend WebSocket, limites de connexion, battements et diffusion Redis Enterprise |
| `mailers` | Non | Entrées dynamiques (`live`) | Envoi d'e-mails partagé (`default` et expéditeurs nommés utilisés par les notifications et la réinitialisation de mot de passe) |
| `notification` | Non | `channels.*` (dynamique, `live`) | Canaux de notification (e-mail, SMS, webhooks, WeCom, Feishu/DingTalk et canaux Pro) |
| `push` | Non | Aucun | Clés VAPID Web Push et sujet |
| `agents` | Non | Partiellement modifiable | Limites d'exécution d'Agents intégrés, politiques de conversation, serveur MCP et exposition CLI |

> [!NOTE]
> Les plugins optionnels préinstallés (comme `mail` depuis `@nocobase/app-plugin-mail`) enregistrent automatiquement leur déclaration `config` intégrée lorsqu'ils sont activés via `pnpm nocobase plugin register` ; l'hôte n'a besoin de créer `server/config/<name>.ts` que pour personnaliser les valeurs par défaut ou les règles. Pour les détails sur les bases de données multi-connexions, consultez [Connexions et dialectes de base de données](../app/database/connections-and-dialects.md).

## Apparence et navigation (`client.*`)

Définie dans `server/config/client.ts`, injectée dans le HTML d'entrée et intégralement modifiable à chaud (`live`) aux côtés de `i18n.defaultLocale` dans **Paramètres système › Apparence** (`/settings/appearance`, `/api/config/appearance`). Consultez [Apparence](../../manual/foundation/appearance.md).

| Clé | Valeurs / format autorisés | Description |
| --- | --- | --- |
| `client.app.title` | Chaîne non vide | Titre de l'application affiché dans les onglets du navigateur et l'interface |
| `client.app.logo` | Chemin / URL d'image ou `{ light, dark, mark, markDark }` | Variantes du logo de marque : chemin relatif à la racine (`/assets/...`), URL HTTP(S) ou actifs téléversés (`/api/config/appearance/assets/<name>`) |
| `client.app.favicon` | Chemin relatif à la racine, URL HTTP(S) ou image en ligne | Icône de l'onglet navigateur |
| `client.app.watermark` | Chemin / URL d'image ou `''` (désactivé) ; les anciens `true` / `false` sont acceptés | Filigrane d'arrière-plan ; utilise le filigrane NocoBase par défaut s'il n'est pas défini |
| `client.app.defaultColorScheme` | `light`, `dark`, `system` | Thème de couleur par défaut lorsqu'aucune préférence utilisateur n'est définie |
| `client.app.defaultTheme` | Identifiant de préréglage de thème issu de `client/theme/theme-presets.ts` (ex. `default`, `compact`) | Préréglage de thème par défaut lorsqu'aucune préférence utilisateur n'est définie |
| `client.systemSettings.entry` | `sidebar` (par défaut), `header`, `none` | Emplacement d'affichage de l'entrée Paramètres système dans l'interface |
| `client.personalSettings.openMode` | `page` (par défaut), `dialog` | Ouvre les Paramètres personnels en page autonome ou en boîte de dialogue |
| `client.layout.sidebarVariant` | `sidebar` (par défaut), `floating`, `inset` | Variante de conteneur de la barre latérale |
| `client.layout.sidebarFooter` | `default`, `compact`, `false` ou `{ title, subtitle?, href? }` | Style du pied de barre latérale ; les champs texte personnalisés sont modifiables en éditions Pro et Enterprise |

Les fichiers de navigation au niveau du code (`client/config/app-menu.ts`, `settings-menu.ts`, `header-menu.ts`, `menu-icons.ts`, ainsi que `systemSettings.enabled` dans `client/config/shell.ts`) ne sont pas contrôlés par `config.yml`.

## Variables d'environnement

Exécutez `pnpm nocobase config env` pour lister chaque variable reconnue par l'application courante et les plugins activés.

### Variables associées aux sections

| Variable | Chemin de configuration |
| --- | --- |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` / `APP_SERVER_START_LOG` | `server.host` / `server.port` / `server.startLog` |
| `APP_PUBLIC_ORIGIN` / `APP_SAMPLE_DATA` / `APP_TEST_DATA` | `app.publicOrigin` / `app.sampleData` / `app.testData` |
| `APP_CONFIG_STORE` / `APP_CONFIG_SYNC_POLL_MS` / `APP_CONFIG_NODE_ID` | `config.store.type` / `config.sync.pollIntervalMs` / `config.node.id` |
| `APP_LOG_LEVEL` | `logging.level` |
| `APP_DEFAULT_LOCALE` | `i18n.defaultLocale` |
| `APP_VITE_DEV_URL` | `spa.viteDevUrl` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_FILENAME` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` | `database.connections.main.*` (les connexions supplémentaires utilisent `connectionEnvironment()`) |
| `SECRETS_KEYS` | `secrets.keys` (`version:key` séparés par des virgules, clé active en premier) |
| `AUTH_SECRET` / `SESSION_SECRET` / `CLI_CLIENT_IDS` | `auth.secret` / `session.secret` / liste des clients CLI `auth` |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.*` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `API_KEYS_ALLOW_SAME_AS_ME` / `API_KEYS_PERSONAL_MAX_DAYS` / `API_KEYS_PERSONAL_DEFAULT_DAYS` / `API_KEYS_IDLE_DISABLE_DAYS` | `apiKeys.*` |
| `SNOWFLAKE_WORKER_ID` | `snowflake.workerId` (plage valide de `0` à `31`) |
| `MAILERS_DEFAULT` / `MAILERS_SYSTEM_*` | `mailers.default` / `mailers.system.*` |
| `SCHEDULER_JOBS` | `scheduler.jobs` |

### Variables d'exécution et de compilation

Ces variables sont lues directement par le runtime ou la chaîne de build plutôt que par la table `env` d'une section métier :

| Variable | Lue lors de | Description |
| --- | --- | --- |
| `APP_BASE_PATH` | Exécution serveur | Chemin de base de montage (ex. `/main` ou `/crm`) ; un même build `dist/` s'exécute sous n'importe quel chemin de montage |
| `APP_CONFIG_FILE` | Exécution serveur | Remplace le chemin de `config.yml` relativement à la racine de déploiement |
| `NOCOBASE_STRICT_STARTUP` | Exécution serveur | Lorsque `true`, désactive la surveillance de fichiers en dev et quitte immédiatement avec un code non nul en cas d'échec au démarrage |
| `APP_STORAGE_DIR` | Exécution autonome | Remplace le répertoire `storage/` par défaut pour les données autonomes |
| `NOCOBASE_DEV_ISOLATED` | Exécution dev / test | Lorsque `true`, ignore les fichiers `.env` et `.env.local` locaux et n'utilise que l'environnement explicite |
| `CDN_BASE_URL` | Compilation (`pnpm build`) | Préfixe HTTPS absolu d'actifs se terminant par `/` intégré dans Vite `base` ; le modifier impose de recompiler |

## Matrice de capacités à l'exécution

| Capacité | Serveur (`app.config`) | Client (`app.config` / `app.config.public`) | CLI (`pnpm nocobase config`) |
| --- | --- | --- | --- |
| Lire des valeurs | `app.config.get(path)` (identifiants non masqués accessibles) | `app.config.get()` (`config` client des plugins et de l'hôte ainsi que `client.*` du shell, typé via `ClientAppConfig`) et `app.config.public.get()` (liste blanche `public` serveur) | `config get <path> [--explain]`, `config list` (masqué) |
| Inspecter les couches et métadonnées | `items()`, `layers()`, `provenance()`, `revisions()`, `status()`, `manifest()` | Aucun accès aux couches ou règles serveur | `config manifest`, `config env`, `config variables`, `config status` |
| Modifier le fichier de déploiement (`config.yml`) | N'écrit pas de fichiers | Non modifiable | `config init`, `config set --target file`, `config unset --target file` |
| Modifier le magasin d'exécution (`store`) | Les routes de modules appellent `sectionSettings()`, `namedEntryConfig()` ou les méthodes bas niveau `update()` / `planLeafPatch()` | Indirectement via les routes protégées appartenant au module (ex. `/api/config/appearance`) | `config set --target store`, `config unset --target store`, `config store export/import/clear` |
| Réagir aux mises à jour à chaud | `subscribe(namespace, listener)` ou `read-on-use` | Rechargement de l'injection HTML de page ou rafraîchissement d'API de module | Exécution par commande (via `AppCommand.withApp()`) |
| Déclencher l'orchestration de redémarrage | `app.config.requestRestart()` (nécessite `restartOrchestratorToken`) | Via l'endpoint de paramètres du module | Manuellement ou via un gestionnaire de processus externe |

## Codes d'erreur et d'avertissement

### Codes d'erreur d'écriture, de validation et d'API

Convertis par `app.config.toApiError()` en réponses `ApiError` standard ou levés via `ConfigStoreError`, `AppConfigInvalidError` et `ConfigRestartError` :

| Code | Statut HTTP | Cause et résolution |
| --- | --- | --- |
| `CONFIG_INVALID` | `400 INVALID_ARGUMENT` | La valeur a échoué aux règles de champ, à la double vérification de transition ou à `validate()` ; corrigez les chemins listés dans `metadata.paths` |
| `CONFIG_PATH_INVALID` | `400 INVALID_ARGUMENT` | Le chemin ne respecte pas `/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){0,15}$/u`, dépasse `300` caractères ou utilise un nom d'entrée invalide |
| `CONFIG_PATH_NOT_WRITABLE` | `400 INVALID_ARGUMENT` | Le chemin n'est pas `writable`, appartient à une section `bootstrap`, est gelé dans `config.locked` ou est un discriminateur protégé |
| `CONFIG_TYPE_MISMATCH` | `400 INVALID_ARGUMENT` | Le type de valeur ne correspond pas au chemin cible ou au schéma du champ |
| `CONFIG_VALUE_NOT_LEAF` | `400 INVALID_ARGUMENT` | Un objet est écrit sur un chemin hors `dynamicEntries` |
| `CONFIG_VALUE_TOO_LARGE` | `400 INVALID_ARGUMENT` | La valeur JSON sérialisée dépasse `64 KiB` (65 536 octets) |
| `CONFIG_STORE_FULL` | `400 INVALID_ARGUMENT` | Le magasin a atteint la limite de `2000` entrées (`maxConfigStoreEntries`) |
| `CONFIG_SECRET_REQUIRES_SEALED_STORE` | `400 INVALID_ARGUMENT` | Scellement requis sans `secrets.keys` prêt, ou le magasin déclare `supportsSecrets: false` |
| `CONFIG_STORE_DISABLED` | `412 FAILED_PRECONDITION` | `config.store.type` vaut `none` ou aucun plugin de magasin n'est enregistré ; modifiez `config.yml` ou activez un magasin |
| `CONFIG_REVISION_CONFLICT` | `409 ABORTED` | `expectedRevision` est obsolète après une écriture concurrente ou une migration ; relisez et réessayez |
| `CONFIG_STORE_UNAVAILABLE` | `503 UNAVAILABLE` | La base de données sous-jacente ou le centre de configuration externe est inaccessible |
| `CONFIG_RESTART_UNAVAILABLE` | `412 FAILED_PRECONDITION` | Aucun `restartOrchestratorToken` n'est enregistré ; redémarrez les instances via le gestionnaire de processus |
| `CONFIG_RESTART_NOT_NEEDED` | `409 ABORTED` | Aucune modification ne requiert un redémarrage et `force: true` n'a pas été passé |

### Codes d'avertissement au démarrage, à la réconciliation et en exploitation

Signalés par `app.config.status().warnings`, `pnpm nocobase config check` ou `pnpm nocobase config status` :

| Code d'avertissement | Signification et action |
| --- | --- |
| `CONFIG_READ_BEFORE_STORE` | Un `ServiceProvider.register()` a lu une section contenant des règles `writable` avant l'attachement du magasin ; déplacez la lecture dans `boot()` ou à l'exécution |
| `CONFIG_STORE_ORPHAN` | Une entrée stockée n'a aucune déclaration modifiable éligible, cible une section bootstrap ou pointe sur un non-feuille ; ignorée automatiquement — nettoyez-la avec `config unset --target store` |
| `CONFIG_STORE_UNSEALABLE` | Une ligne scellée a échoué au déchiffrement (`keyMismatch`, `corrupted` ou `plaintext` inattendu) ; repli sur la couche inférieure — restaurez la clé `secrets.keys` correspondante ou écrasez l'entrée |
| `CONFIG_NOTIFIER_LOCAL` | Plusieurs nœuds en ligne détectés avec le notificateur local `inProcess` ; configurez un notificateur partagé pour une synchronisation instantanée |
| `CONFIG_STORE_DISABLED` / `CONFIG_STORE_UNAVAILABLE` | `config check` a détecté que le magasin d'exécution est désactivé ou inaccessible |
| `CONFIG_SHADOWED` / `CONFIG_MIXED_TARGET` | La commande CLI `config set` a détecté une surcharge par variable d'environnement de priorité supérieure ou un mélange de chemins `file` et `store` dans une même commande |

## Documentation associée

- Configuration quotidienne de `config.yml` et rotation des clés : [Manuel › Configuration de l'application](../../manual/operations/configuration.md)
- Configuration applicative personnalisée et routes de paramètres protégées : [Serveur › Configuration](../app/server/configuration.md), [Client › Configuration](../app/client/configuration.md)
- Configuration biface sans modèle pour plugins, variantes dynamiques et migrations de mise à niveau : [Développer des plugins › Extensions de configuration](../plugins/extensions/configuration.md)
- Modèle en cinq couches, moteur de réconciliation et tokens d'extension : [Chargement de la configuration](../framework/configuration-loading.md)
- Options CLI complètes : [Référence CLI](cli.md)
