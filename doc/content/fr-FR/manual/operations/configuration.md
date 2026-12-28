---
title: Configuration de l'application
metaDescription: "Découvrez quels paramètres de déploiement NocoBase 3 doivent être définis dans config.yml ou par variables d'environnement, quels réglages quotidiens se modifient directement dans System settings, ainsi que les verrous d'exploitation, les commandes CLI courantes et la rotation des clés maîtresses secrets.keys."
---

NocoBase 3 active par défaut le store de configuration en base de données (`config.store.type: database`). Lors du déploiement ou de l'ajustement de l'infrastructure sous-jacente, il vous suffit de définir les paramètres essentiels de démarrage et d'infrastructure dans `config.yml` (ou via des variables d'environnement) dans le répertoire de déploiement. Les réglages d'exploitation quotidienne (apparence, méthodes de connexion, notifications, messagerie, etc.) peuvent être **modifiés directement dans System settings depuis l'interface**, sans toucher aux fichiers de configuration.

## Ce qui doit être configuré dans `config.yml` (ou par variables d'environnement)

Les paramètres ci-dessous doivent être prêts avant le démarrage ou relèvent de l'infrastructure sous-jacente. Ils ne peuvent pas être modifiés depuis l'interface d'administration ; inscrivez-les dans `config.yml` (ou injectez-les via des variables d'environnement), puis **redémarrez l'application** pour que les changements prennent effet.

### 1. Requis pour le premier lancement en production

| Paramètre | Rôle | Variable d'environnement |
| --- | --- | --- |
| `server` | Adresse d'écoute HTTP (`host`, par défaut `127.0.0.1`) et port (`port`, par défaut `13000`) | `APP_SERVER_HOST`, `APP_SERVER_PORT` |
| `app.publicOrigin` | Schéma, hôte et port exposés au navigateur (**sans chemin de montage tel que `/main`**), utilisés pour les callbacks d'authentification et les vérifications d'origine ; un écart renvoie `403 INVALID_ORIGIN` à la connexion | `APP_PUBLIC_ORIGIN` (utiliser `APP_BASE_PATH` pour le chemin de montage) |
| `database` | Connexion de base de données par défaut et dialecte (SQLite, PostgreSQL, MySQL, SQL Server, Oracle) | `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSL` |
| `secrets.keys` | Liste versionnée des clés maîtresses de chiffrement (clé active en premier), utilisée pour dériver les clés de session de connexion et sceller les identifiants stockés | `SECRETS_KEYS` |
| `users.initialAdmin` | Compte administrateur initial créé au premier démarrage lorsque la table des utilisateurs est vide (le modifier ultérieurement ne réinitialise pas les comptes existants) | `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD` |

Un extrait minimal typique d'un fichier `config.yml` de production ressemble à ceci (injectez les mots de passe via des variables d'environnement plutôt que de les enregistrer en clair) :

```yaml
server:
  host: 127.0.0.1
  port: 13000

app:
  publicOrigin: https://apps.example.com

database:
  default: main
  connections:
    main:
      dialect: postgres
      host: 127.0.0.1
      port: 5432
      database: nocobase
      username: nocobase
      # Injecter le mot de passe via la variable d'environnement DB_PASSWORD

secrets:
  keys:
    - version: 1
      key: "<clé hexadécimale de 64 caractères générée avec openssl rand -hex 32>"

users:
  initialAdmin:
    username: nocobase
    email: admin@example.com
    # Injecter le mot de passe initial via la variable d'environnement INITIAL_ADMIN_PASSWORD
```

> [!CAUTION] Distinguer la syntaxe de `secrets.keys` entre YAML et variables d'environnement
> Dans `config.yml`, `secrets.keys` doit être écrit sous forme de tableau d'objets (`- version` / `key`) comme ci-dessus, et non comme des chaînes `version:key`. Seule la variable d'environnement `SECRETS_KEYS` utilise des paires `version:key` séparées par des virgules (par exemple `SECRETS_KEYS=2:<new-key>,1:<old-key>`).

### 2. Configuration d'infrastructure optionnelle

Les déploiements mono-instance fonctionnent immédiatement avec les valeurs par défaut. Ajoutez les sections ci-dessous dans `config.yml` selon vos besoins de production :

| Section | Quand la configurer | Remarques |
| --- | --- | --- |
| `drive` | Stocker des pièces jointes sur S3 ou Alibaba Cloud OSS | Utilise le disque local `storage/` par défaut ; la page d'administration [Stockage de fichiers](../foundation/file-storage.md) permet l'inspection en lecture seule et les tests de connectivité, tandis que les définitions de disques s'éditent dans `config.yml` |
| `logging` | Ajuster la durée de rétention des journaux, la taille maximale des fichiers ou le formatage console | `logging.level` peut être modifié à chaud via la CLI ; la rotation des fichiers et les formats de sortie nécessitent de modifier `config.yml` puis de redémarrer |
| `api` | Appliquer des limites globales de corps de requête, des délais d'expiration ou une limitation de débit API | Contrôle `bodyLimit`, `timeout` et `rateLimit` (variables d'environnement `API_BODY_LIMIT`, `API_TIMEOUT`) |
| `audit.transports` | Activer la collecte des événements d'audit | Désactivée par défaut ; configurez des fichiers `.jsonl` locaux (`driver: file`) ou le stockage d'audit en base de données Enterprise (`driver: database`, voir [Journaux d'audit](../foundation/audit-logs.md)) |
| **Backends partagés de cluster** | Exploiter des déploiements multi-instances en haute disponibilité | Inclut l'attribution par nœud de `snowflake.workerId` ainsi que les backends partagés Enterprise Redis / RabbitMQ (`caching`, `concurrency`, `jobs`, `queue`, `realtime`, `messageBroker`) ; voir [Déploiement en cluster](cluster/overview.md) |

## Initialiser et éditer `config.yml`

La création et l'initialisation d'une application génèrent `config.yml` ainsi que le modèle de référence commenté `config.example.yml` dans le répertoire racine. Si un répertoire de déploiement ne dispose pas encore de fichier de configuration, lancez l'assistant d'initialisation :

```bash
# Choisir un dialecte de base de données de façon interactive, tester la connectivité et générer la première clé maîtresse secrets.keys
pnpm nocobase config init

# Environnements non interactifs (conteneurs ou scripts) : indiquer directement le dialecte
pnpm nocobase config init --dialect sqlite
pnpm nocobase config init --dialect postgres
```

Gardez quatre règles à l'esprit lors de la maintenance des fichiers de configuration :

- **Ne commitez jamais `config.yml` ni `.env` dans Git** : ils contiennent généralement des mots de passe de base de données et des clés maîtresses. Conservez-les uniquement dans le répertoire de déploiement de chaque environnement et ne commitez que `config.example.yml`.
- **YAML ne développe pas `${VAR}`** : écrire `${DB_PASSWORD}` dans `config.yml` est lu comme une chaîne littérale (`config check` émet un avertissement). Pour injecter des valeurs depuis l'environnement, placez-les dans `.env` / `.env.local` dans le répertoire de déploiement ou transmettez directement des variables d'environnement de processus (ordre de chargement : `.env < .env.local < environnement du processus` ; `.env` prend en charge l'expansion `$VAR` / `${VAR}`).
- **Les chemins de fichiers personnalisés sont pris en charge** : définissez `APP_CONFIG_FILE` pour charger un fichier de configuration depuis un autre chemin (les chemins relatifs sont résolus depuis la racine de déploiement). Si la variable n'est pas définie, NocoBase recherche dans l'ordre `config.yml`, `config.yaml`, `config.toml` et `config.json`. Dans les déploiements conteneur ou PaaS minimalistes, vous pouvez omettre entièrement `config.yml` et tout configurer par variables d'environnement.
- **Les modifications de fichiers nécessitent un redémarrage** : redémarrez l'application après avoir modifié `config.yml`, `.env` ou les variables d'environnement.

## Paramètres modifiables directement dans l'interface (sans toucher à `config.yml`)

Une fois l'application démarrée, les réglages quotidiens des modules ci-dessous sont enregistrés par défaut dans le store de configuration en base de données. Les administrateurs peuvent les modifier directement dans **System settings**. Les identifiants sont chiffrés automatiquement, chaque champ prend en charge **Reset to default**, et les changements se synchronisent automatiquement sur l'ensemble d'un cluster multi-instances (interrogation toutes les 30 secondes par défaut, sans édition de fichier par serveur) :

| Page System settings | Paramètres modifiables en ligne | Application des changements |
| --- | --- | --- |
| [Apparence](../foundation/appearance.md) (`/settings/appearance`) | Titre de l'application, langue par défaut, logo / favicon / filigrane, jeu de couleurs et thème par défaut, variante du menu latéral et pied de page | À chaud |
| [Authentification](../foundation/authentication.md) (`/settings/authentication`) | Inscription autonome, politique de mot de passe et réinitialisation par e-mail, politique de session, méthodes de connexion OAuth / SSO / LDAP | Options courantes à chaud ; options bas niveau au redémarrage |
| [Clés API](../foundation/api-keys.md) (`/settings/api-keys`) | Durée de vie maximale et par défaut des clés personnelles, autorisation de l'option « Same as my permissions » (mêmes permissions que moi), nombre de jours d'inactivité avant désactivation automatique | À chaud |
| [Notifications](../foundation/notifications.md) (`/settings/notifications`) | Notifications intégrées à l'application, canaux e-mail et serveurs d'envoi partagés, webhooks, SMS et canaux web-push | À chaud |
| [Messagerie](../foundation/mail.md) (`/settings/mail`) | Fournisseurs Gmail / Microsoft 365 / IMAP / SMTP, politiques de synchronisation et paramètres de compte | À chaud |
| [Tâches planifiées](../foundation/schedules.md) (`/settings/automation/schedules`) | Durée de rétention de l'historique d'exécution en jours, nombre maximal d'exécutions conservées par tâche et politiques associées | À chaud (un changement de backend du planificateur nécessite un redémarrage) |
| [CLI et MCP](../foundation/cli-and-mcp.md) (`/settings/mcp`) | Activation globale du serveur MCP, mode lecture seule global et périmètre des modules exposés | À chaud |
| [Journaux d'audit](../foundation/audit-logs.md) (`/settings/system/audit-logs`, Enterprise) | Durée de rétention des journaux d'audit en base de données | À chaud |

## Contrôles avancés, commandes courantes et protection des clés maîtresses

### Ordre de priorité et verrous d'exploitation

Lorsqu'un même paramètre est défini à plusieurs endroits, la priorité s'applique toujours du niveau le plus faible au plus élevé :

```text
Valeurs par défaut du code  <  config.yml  <  Modifications admin en ligne (base de données)  <  Variables d'environnement
```

Retenez trois règles pour l'exploitation quotidienne :

- **Les variables d'environnement verrouillent les contrôles de l'interface** : lorsqu'un conteneur ou `.env` injecte une variable d'environnement déclarée, elle surcharge à la fois `config.yml` et les modifications en ligne, et le champ correspondant dans System settings passe automatiquement en lecture seule.
- **Verrouiller des éléments précis ou désactiver toute édition en ligne** : ajoutez des chemins à `config.locked` dans `config.yml` pour empêcher les administrateurs de modifier des exigences de conformité depuis l'interface. Pour les déploiements GitOps stricts interdisant toute modification en ligne, définissez `config.store.type` sur `none` (ou `APP_CONFIG_STORE=none`) :

```yaml
config:
  store:
    type: database # Définir sur none pour désactiver toute édition en ligne dans l'interface (conserve les lignes existantes du store)
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

*(Désactiver `store` ne supprime pas les surcharges enregistrées en base de données ; repasser à `database` les réactive. Pour les effacer définitivement, exécutez `pnpm nocobase config store clear`.)*

- **Maintenir des fichiers statiques cohérents entre les instances** : tous les nœuds d'un cluster doivent partager le même `config.yml` (ou les mêmes variables d'environnement statiques) ainsi que des `secrets.keys` strictement identiques, en n'injectant par nœud que `APP_CONFIG_NODE_ID` (et `SNOWFLAKE_WORKER_ID` en mode manuel).

### Commandes d'exploitation courantes

Exécutez `pnpm nocobase ...` dans un répertoire source ; dans un répertoire de build de production (`dist/`), remplacez le préfixe par `node dist/cli/index.js ...`.

```bash
# 1. Contrôle préalable au redémarrage (valide la syntaxe, les clés requises, les secrets et la connectivité BDD hors SQLite)
pnpm nocobase config check
pnpm nocobase config check --connect      # Vérifier aussi la connectivité SQLite
pnpm nocobase config check --no-connect   # Contrôle statique hors ligne sans connexion BDD
pnpm nocobase config check --strict       # Quitter avec un code non nul en cas d'avertissement

# 2. Diagnostiquer une modification dans config.yml sans effet et vérifier les variables d'environnement
pnpm nocobase config get logging.level --explain
pnpm nocobase config list --status customized     # Lister tous les éléments modifiés en ligne
pnpm nocobase config env --missing-required       # Vérifier les variables d'environnement requises manquantes

# 3. Définir des valeurs en toute sécurité ou supprimer une surcharge en ligne pour revenir à config.yml
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config unset logging.level --target store

# 4. Synchronisation de configuration multi-instances et détection de dérive
pnpm nocobase config status

# 5. Exporter, importer ou vider le store de configuration en base (vidage recommandé après clonage d'une BDD vers un autre environnement)
pnpm nocobase config store export --file config-store.json
pnpm nocobase config store import config-store.json --dry-run
pnpm nocobase config store clear
```

### Protéger et faire tourner `secrets.keys`

> [!IMPORTANT] Conservez toujours les clés maîtresses existantes lors des mises à niveau et migrations
> Lors d'une mise à niveau de version ou d'une migration de serveur, conservez toujours vos `secrets.keys` existantes et ne les écrasez jamais avec `config init --force`. Suivez strictement ces quatre étapes lors de la rotation des clés maîtresses :
>
> 1. Générez une nouvelle clé hexadécimale de 32 octets (`openssl rand -hex 32`), placez-la **en premier** dans `secrets.keys` avec un numéro de version supérieur et **conservez l'ancienne clé à sa suite** ;
> 2. Exécutez `pnpm nocobase secrets rotate --dry-run` pour prévisualiser les entrées à rechiffrer ;
> 3. Exécutez `pnpm nocobase secrets rotate` pour rechiffrer les secrets stockés avec la nouvelle clé (exécutable en toute sécurité pendant que l'application tourne, et reprenable en cas d'interruption) ;
> 4. Exécutez `pnpm nocobase secrets status` pour vérifier qu'aucune entrée n'utilise plus l'ancienne clé, puis supprimez l'ancienne clé.
>
> Le changement de clé maîtresse active invalide les sessions de connexion existantes : les utilisateurs devront se reconnecter.

Si la restauration d'une sauvegarde de base de données dans un nouvel environnement journalise `CONFIG_STORE_UNSEALABLE` au démarrage, les `secrets.keys` du nouvel environnement ne peuvent pas déchiffrer les réglages en ligne scellés dans l'environnement d'origine :

- **Pour conserver les paramètres chiffrés d'origine** : ajoutez l'ancienne clé de l'environnement d'origine à la suite de `secrets.keys` et effectuez la rotation selon les quatre étapes ci-dessus ;
- **Pour abandonner les surcharges en ligne d'origine** : exécutez `pnpm nocobase config store clear` afin de supprimer les anciennes surcharges, ou réenregistrez les paramètres concernés dans System settings.

## Utiliser un agent de code pour vérifier et modifier la configuration

Dans le répertoire source ou de déploiement de votre application, vous pouvez demander à un agent de code local d'effectuer des audits en lecture seule ou de préparer des modifications de configuration (injectez toujours les mots de passe et les secrets via des variables d'environnement ; ne les collez jamais dans des prompts) :

```prompt
Effectue une vérification en lecture seule de la configuration actuelle de l'application : exécute config check, config list --status customized et config env --missing-required, puis résume tous les avertissements, variables manquantes ou éléments en attente de redémarrage sans modifier config.yml ni la base de données.
```

```prompt
Je souhaite basculer la base de données de production sur PostgreSQL et verrouiller audit.retentionDays ainsi que apiKeys.personalMaxDays contre les modifications en ligne dans l'interface. Donne-moi le diff minimal pour config.yml et les étapes de vérification, en injectant le mot de passe via des variables d'environnement plutôt que d'écrire des mots de passe en clair dans un fichier.
```

## Documentation associée

- Gérer l'identité visuelle, l'apparence et la langue par défaut depuis l'interface : [Apparence](../foundation/appearance.md)
- Configurer le stockage objet et exécuter les tests de connectivité depuis l'interface : [Stockage de fichiers](../foundation/file-storage.md)
- Mise en production et backends partagés de cluster : [Vue d'ensemble du déploiement en production](deployment/overview.md), [Vue d'ensemble du déploiement en cluster](cluster/overview.md)
- Les 29 sections intégrées complètes, variables d'environnement et dictionnaire des codes d'erreur : [Développer › Référence de configuration](../../develop/reference/configuration.md), [Référence CLI](../../develop/reference/cli.md)
- Approfondir le modèle de chargement en 5 couches et le développement de configurations personnalisées : [Développer › Chargement de la configuration](../../develop/framework/configuration-loading.md), [Configuration](../../develop/app/server/configuration.md)
