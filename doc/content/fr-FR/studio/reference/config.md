---
title: Référence de configuration
metaDescription: Référence complète du schéma config.yml de Studio et des variables d'environnement associées couvrant l'application, les bases de données, l'authentification, la messagerie, le Web Push, le stockage, les aperçus hébergés, le bac à sable HTML et la maintenance.
---

Studio pilote son URL publique, sa connexion à la base de données, ses clés de chiffrement, ses notifications, le stockage des fichiers, l'aperçu isolé des pièces jointes HTML et les tâches de maintenance en arrière-plan via le fichier `config.yml` placé dans le répertoire de déploiement, complété si besoin par des variables d'environnement. Utilisez cette page comme référence pour le déploiement en production et le dépannage.

## Fichier de configuration et variables d'environnement

Les déploiements Docker montent le fichier `config.yml` de votre répertoire hôte sur `/app/config.yml` dans le conteneur. Consultez [Déploiement en production](../setup/install.md) pour extraire le modèle de configuration le plus récent depuis l'image Studio.

- **Fusionner dans les sections existantes** : ajoutez les nouvelles clés dans leurs blocs de premier niveau correspondants au lieu de déclarer des clés en double dans le même fichier.
- **Aucune interpolation de variables** : les valeurs de `config.yml` sont des chaînes littérales — la syntaxe `${NAME}` n'est pas évaluée. Injectez les identifiants sensibles via des variables d'environnement protégées ou restreignez les droits de lecture sur `config.yml`.
- **Appliquer les modifications** : recréez le conteneur Studio après toute modification de la configuration (par exemple avec Docker Compose) :

```bash
docker compose up -d --force-recreate studio
```

### Surcharges par variables d'environnement

Les variables d'environnement prises en charge injectées par votre plateforme de déploiement prévalent sur les champs correspondants de `config.yml`. Les champs sans variable d'environnement associée restent configurés dans `config.yml`. Notez que le fichier `.env` de Docker Compose sert uniquement à l'interpolation dans le fichier Compose lui-même : transmettez explicitement les variables au conteneur via `services.studio.environment` ou `env_file`.

| Variable d'environnement | Champ `config.yml` correspondant ou rôle |
| --- | --- |
| `APP_CONFIG_FILE` | Chemin du fichier de configuration (par défaut dans l'image : `/app/config.yml`) |
| `APP_BASE_PATH` | Chemin de montage de l'application (par défaut dans l'image : `/main`) |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` | Adresse et port d'écoute (par défaut dans l'image : `0.0.0.0` / `13000`) |
| `APP_PUBLIC_ORIGIN` | `app.publicOrigin` |
| `APP_SAMPLE_DATA` | `app.sampleData` |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.username` / `email` / `password` |
| `SECRETS_KEYS` | `secrets.keys`, au format `2:<new-key>,1:<old-key>` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` / `DB_FILENAME` | Paramètres de la base de données principale `database.connections.main.*` |
| `MAILERS_DEFAULT` | `mailers.default` |
| `MAILERS_SYSTEM_PROVIDER` / `MAILERS_SYSTEM_HOST` / `MAILERS_SYSTEM_PORT` / `MAILERS_SYSTEM_SECURE` | `mailers.system.provider` / `host` / `port` / `secure` |
| `MAILERS_SYSTEM_USER` / `MAILERS_SYSTEM_PASSWORD` / `MAILERS_SYSTEM_API_KEY` | `mailers.system.auth.user` / `auth.pass` / `apiKey` |
| `MAILERS_SYSTEM_FROM` / `MAILERS_SYSTEM_REPLY_TO` / `MAILERS_SYSTEM_ENABLED` | `mailers.system.from` / `replyTo` / `enabled` |
| `WEB_PUSH_PRIVATE_KEY` / `WEB_PUSH_CONTACT` / `WEB_PUSH_PROXY_URL` | `push.privateKey` / `push.contact` / `push.proxyUrl` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `STUDIO_HTML_PREVIEW_ORIGIN` / `STUDIO_HTML_PREVIEW_ALLOW_EXTERNAL` | `studio.htmlPreview.origin` / `studio.htmlPreview.allowExternalResources` |
| `STUDIO_MANAGER_IDLE_MINUTES` / `STUDIO_MANAGER_IDLE_SWEEP_MINUTES` | `studio.agents.managerIdleMinutes` / `managerIdleSweepMinutes` |
| `RELEASES_HOST_ENABLED` / `RELEASES_HOST_ARTIFACT_EXTRACT_TIMEOUT_MS` | `releases.host.enabled` / `releases.host.artifactWorker.timeoutMs` |
| `LOG_LEVEL` / `LOG_RETENTION_DAYS` / `LOG_MAX_TOTAL_MB` | `logging.level` / `logging.file.retentionDays` / `logging.file.maxTotalSizeMB` |

## Application et base de données

### URL de l'application, interface et protection des requêtes

| Champ | Description |
| --- | --- |
| `app.publicOrigin` | Origine externe vue par le navigateur, sans `/main` (par exemple `https://studio.example.com`) ; utilisée pour les callbacks, les liens dans les e-mails, le Web Push et les règles d'encadrement des aperçus HTML |
| `app.sampleData` | Injecte des données d'exemple lors de l'initialisation ; définissez `false` pour un déploiement de production vierge |
| `client.app.title` | Titre de l'application affiché dans l'interface ; tout ce qui se trouve sous `client` étant envoyé au navigateur, n'y stockez jamais de secrets |
| `client.app.defaultColorScheme` / `defaultTheme` | Thème de couleurs par défaut (`light` / `dark` / `system`) et préréglage de thème lorsqu'aucune préférence navigateur n'est enregistrée |
| `i18n.defaultLocale` | Langue par défaut de l'interface (par exemple `fr-FR` ou `zh-CN`) ; anglais par défaut si omis |
| `api.bodyLimit` | Limite globale de taille du corps des requêtes API (par exemple `60mb`) ; désactivée par défaut, bien que certaines routes puissent appliquer des limites inférieures |
| `api.timeout` | Délai maximal des gestionnaires d'API (par exemple `30s`) ; désactivé par défaut et n'interrompt jamais une réponse en streaming active |
| `api.rateLimit` | Limitation de débit (`max` et `window`, par exemple `600` requêtes par `1m` ; `/api/healthz` en est exempté). Comptée par processus et par IP client — tenez compte des IP partagées derrière un proxy inverse |
| `snowflake.workerId` | Identifiant entier unique par instance lorsque plusieurs instances Studio s'exécutent simultanément (par défaut `0`) |

### Connexion à la base de données

**PostgreSQL** est recommandé en production (la désactivation du JIT côté serveur est conseillée ; voir [Déploiement en production](../setup/install.md)). Les essais locaux rapides peuvent utiliser **SQLite**, proposé par défaut dans le modèle. Studio prend également en charge **KingbaseES** (en mode compatibilité PostgreSQL `DB_MODE=pg`, et non en mode Oracle, avec `dialect: kingbase`), **Oracle** (`dialect: oracle` avec `serviceName`) et **SQL Server** (`dialect: mssql`).

| Champ | Description |
| --- | --- |
| `database.default` | Nom de la connexion par défaut, généralement `main` |
| `database.connections.main.dialect` | Dialecte de base de données : `postgres`, `sqlite`, `kingbase`, `oracle` ou `mssql` |
| `database.connections.main` | Paramètres de connexion selon le dialecte : `host`, `port`, `database`, `schema`, `username`, `password` et `ssl` |
| `database.connections.main.schemaManagement` | Doit rester défini sur `managed` pour la base de données principale de Studio |
| `database.connections.main.migrations.autoRun` | Définissez `true` pour exécuter automatiquement les migrations au démarrage |
| `database.connections.main.seeds.autoRun` | Définissez `true` pour exécuter automatiquement les jeux de données initiaux au démarrage |

### Clés maîtresses de chiffrement et rotation

| Champ | Description |
| --- | --- |
| `secrets.keys` | Liste d'entrées `{ version, key }` triées par version décroissante ; la première entrée est la clé principale active utilisée pour tout nouveau chiffrement et la dérivation des sessions, tandis que les entrées plus anciennes servent à déchiffrer les enregistrements existants |

Générez une clé hexadécimale de 64 caractères avec `openssl rand -hex 32`. Sauvegardez toujours l'intégralité de la liste `secrets.keys` : la perte des clés rend irrécupérables les identifiants Git chiffrés, les variables d'exécution et les abonnements push.

**Pour effectuer une rotation des clés** : ajoutez en tête de `secrets.keys` une nouvelle clé portant un numéro de version supérieur tout en conservant les anciennes en dessous, exécutez `pnpm nocobase secrets rotate` pour rechiffrer les données historiques, puis ne supprimez les anciennes clés qu'une fois la rotation terminée. Notez que le changement de clé principale active invalide toutes les sessions en cours et impose aux membres de se reconnecter.

## Authentification, messagerie et push

| Champ | Description |
| --- | --- |
| `users.initialAdmin` | `username`, `email` et `password` de l'administrateur initial ; appliqués uniquement lorsque la table des utilisateurs est vide — toute modification ultérieure ne réinitialise pas les comptes existants |
| `users.invitations.mailer` | Nom du mailer utilisé pour les e-mails d'invitation ; se rabat sur `mailers.default` si omis |
| `auth.emailAndPassword` | Définissez `enabled: true` pour la connexion par e-mail et mot de passe ; pour les déploiements en équipe, définissez `disableSignUp: true` et `autoSignIn: false` |
| `auth.passwordReset` | Définissez `enabled: true` pour la réinitialisation de mot de passe, avec un `mailer` facultatif ; nécessite `app.publicOrigin` et une entrée `mailers` fonctionnelle |
| `auth.session.storeSessionInDatabase` | Définissez `true` pour persister les sessions de connexion en base de données |
| `mailers.default` / `mailers.<name>` | Configure SMTP (`provider: smtp`, `host`, `port`, `secure`, `auth.user`, `auth.pass`, `from`) ou Resend (`provider: resend`, `apiKey`, `from`) |
| `notification.channels` | Déclare les canaux de notification : `type: in-app` intégré, plus `type: email`, `feishu-webhook` et `dingtalk-webhook` en option. Configurer `mailers` seul ne crée pas de canal de notification par e-mail |
| `push.privateKey` / `push.contact` / `push.proxyUrl` | Clé privée VAPID P-256 de 32 octets, contact d'exploitation (`mailto:` ou `https://`) et proxy HTTP/HTTPS/SOCKS5 facultatif pour le Web Push |

Pour des exemples complets prêts à l'emploi de configuration SMTP, Resend et Web Push ainsi que les étapes de vérification, consultez [Notifications](../admin/notifications.md).

<span id="previews-and-release-artifacts"></span>

## Stockage de fichiers et environnements hébergés

### Stockage des fichiers et artefacts

| Champ | Description |
| --- | --- |
| `drive.default` / `drive.disks.<name>` | Disque de téléversement par défaut (`local` par défaut) et pilotes de stockage (`fs`, `s3`, `oss`) |
| `drive.disks.<name>.maxFileSizeMb` | Limite de taille par fichier téléversé sur ce disque, en Mio (entier positif ; `20` par défaut), appliquée aux pièces jointes des tâches, commentaires et conversations |
| `agents.skills.disk` | Disque hébergeant les fichiers de Skills (par défaut `drive.default`) ; copiez `skills/blobs/` manuellement avant de changer de disque |
| `releases.artifact` | Stockage des artefacts de build des versions (par défaut `/app/storage/releases/artifacts`, indépendant de `drive.default`) ; peut référencer un disque privé `fs` ou `s3` |
| `releases.maxArtifactSizeMB` | Taille maximale d'un artefact de build de version, en Mio (`256` par défaut) |

Consultez [Configuration du stockage](storage.md) pour les exemples de pilotes et les étapes de migration vers un stockage objet.

### Aperçus et environnements hébergés

| Champ | Description |
| --- | --- |
| `releases.host.enabled` | Active le service local d'aperçus hébergés |
| `releases.host.memoryBudget` | Budget mémoire pour l'admission et le démarrage à froid : `targetRatio` (`0.85` par défaut), `appMemoryMb` (`320` par défaut), `reserveMb` (`0` par défaut) ; `restartHeapRatio` pilote le recyclage proactif (`0.7` par défaut) |
| `releases.host.artifactRead` | Délais de téléchargement des artefacts : `idleTimeoutMs` (`60000` ms par défaut) et `timeoutMs` (`600000` ms par défaut) |
| `releases.host.artifactWorker.timeoutMs` | Délai maximal des workers de vérification et d'extraction d'archives (`120000` ms par défaut) |
| `releases.host.maxActiveApps` | Plafond facultatif d'applications exécutées simultanément (toujours borné par le budget mémoire) |
| `releases.host.launchPrefix` | Préfixe de commande pour les processus d'aperçu, par exemple pour basculer vers un utilisateur système isolé qui ne peut pas lire les fichiers de configuration de Studio |
| `releases.docker` | Définissez `enabled: true` pour les environnements hébergés sous Docker lorsque vous avez besoin de ports d'entrée fixes et d'une isolation par conteneur |
| `studio.releases.previewPublicUrl` | Modèle de domaine dédié pour les applications d'aperçu, tel que `https://studio-preview.example.com/{appId}/` |
| `studio.releases.previewEnvironment` | Définissez `false` pour ne pas créer automatiquement l'environnement d'aperçu par défaut à l'initialisation |

Pour les bonnes pratiques d'exploitation des aperçus hébergés et des environnements Docker, consultez [Environnements hébergés](../admin/environments.md).

<span id="html-file-previews"></span>

## Aperçus HTML en bac à sable

Les fichiers `.html` et `.htm` téléversés dans les tâches, les commentaires, les conversations ou la base de connaissances peuvent être consultés en ligne en vue **Page** comme en vue **Source** (les fichiers de plus de 10 Mo sont uniquement téléchargeables).

- **Mode statique par défaut** : lorsque `studio.htmlPreview.origin` n'est pas défini, Studio affiche le HTML en **mode statique** — tous les scripts sont désactivés, seuls les styles en ligne et les médias `data:`/`blob:` sont autorisés, et la navigation par liens est bloquée.
- **Origine bac à sable dédiée pour les scripts** : afin que des prototypes interactifs ou des rapports HTML puissent exécuter des scripts en ligne en toute sécurité tout en isolant totalement les cookies de session, le stockage local et l'accès API de Studio, attribuez une origine d'aperçu dédiée dont le nom d'hôte diffère de `app.publicOrigin` (un domaine racine distinct tel que `https://preview.studio-usercontent.com` est recommandé ; un sous-domaine distinct sous le même domaine racine ne convient que si aucun cookie générique n'est émis sur le domaine parent) :

```yaml
studio:
  htmlPreview:
    origin: https://preview.studio-usercontent.com   # Surcharge via STUDIO_HTML_PREVIEW_ORIGIN
    ticketTtlSeconds: 300                            # Durée de vie d'un ticket d'aperçu en secondes (par défaut : 300)
    allowExternalResources: false                    # Surcharge via STUDIO_HTML_PREVIEW_ALLOW_EXTERNAL
```

| Champ | Par défaut | Description |
| --- | --- | --- |
| `studio.htmlPreview.origin` | Vide (mode statique) | Origine dédiée au bac à sable d'aperçu (schéma, nom d'hôte, port facultatif) ; le nom d'hôte doit être différent de `app.publicOrigin` |
| `studio.htmlPreview.ticketTtlSeconds` | `300` | Durée de vie en secondes des tickets d'aperçu signés à usage unique. **Open in new tab** et **Copy link** partagent l'URL de fichier Studio et réémettent un ticket selon les droits du lecteur à chaque ouverture |
| `studio.htmlPreview.allowExternalResources` | `false` | Lorsque défini sur `true`, autorise les pages isolées à charger des scripts, feuilles de style, images, polices et médias externes depuis un CDN en `https:`. Les ressources en `http:` en clair, les requêtes réseau (`fetch`/XHR/WebSocket) et les soumissions de formulaire restent bloqués |

### Exigences du proxy inverse

Acheminez le domaine d'aperçu dédié vers le même processus serveur Studio en respectant deux règles :

1. **Conserver l'en-tête `Host` d'origine** afin que Studio distingue les requêtes d'aperçu du trafic du site principal dès l'entrée.
2. **Transférer la racine et tous les sous-chemins** : les URL d'aperçu sont toujours servies à la racine `GET /preview/<ticket>`, sans le préfixe `/main`. Sur le nom d'hôte d'aperçu, Studio répond **uniquement à `GET /preview/<ticket>`** ; tous les autres chemins et demandes de mise à niveau WebSocket renvoient `404` et ne déposent jamais de cookies.

Exemple Nginx (en supposant que Studio écoute sur `127.0.0.1:13000`) :

```nginx
server {
  listen 443 ssl;
  server_name preview.studio-usercontent.com;
  # ssl_certificate ...;
  location / {
    proxy_pass http://127.0.0.1:13000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

## Maintenance planifiée et services en arrière-plan

### Exécutions d'agents, répartition et surcharges Git

| Champ | Description |
| --- | --- |
| `studio.agents.queuedExpiryHours` | Délai d'expiration des tâches en file d'attente (`24` heures par défaut ; `0` attend indéfiniment) |
| `studio.agents.managerIdleMinutes` | Seuil de reprise en cas d'inactivité de l'Agent coordinateur (`15` minutes par défaut ; `0` désactive la reprise automatique) |
| `studio.agents.managerIdleSweepMinutes` | Fréquence de contrôle des Agents coordinateurs inactifs (`5` minutes par défaut ; doit être positif) |
| `agents.runs.retentionDays` | Durée de conservation des événements d'exécution terminés et des instantanés de prompts (`14` jours par défaut ; `0` conserve indéfiniment) |
| `agents.conversations.archivedRetentionDays` | Durée de conservation des conversations archivées (`30` jours par défaut ; `0` conserve indéfiniment) |
| `studio.git.apiBaseUrls` | Surcharge les URL de base d'API REST par nom d'hôte pour les plateformes Git auto-hébergées ; omettez ce champ lorsque les chemins par défaut fonctionnent |

### Tâches en arrière-plan, événements temps réel et journalisation

- **Tâches internes en arrière-plan (`jobs`)** : utilise par défaut un moteur en mémoire monoprocessus (`memory`) synchronisé avec `storage/jobs` au démarrage et à l'arrêt. Les déploiements multi-instances doivent basculer sur Redis (`jobs.default: redis`, avec `adapter: redis`, les paramètres de connexion et `namespace` sous `jobs.backends.redis`, la persistance Redis AOF/RDB activée et `maxmemory-policy` défini sur `noeviction`).
- **Diffusion d'événements temps réel (`realtime`)** : diffusion en mémoire dans le processus par défaut pour une instance unique. Les déploiements multi-instances doivent configurer `realtime.broker` (`adapter: redis`) en partageant le même `namespace` entre toutes les instances.
- **Journalisation serveur (`logging`)** : contrôle la persistance des journaux et le périmètre des exports de diagnostic via `logging.level` (`info` par défaut), `logging.file` (`enabled: true`, `retentionDays: 7`, `maxFileSizeMB: 10`, `maxTotalSizeMB: 500`), `logging.loggers.request.file.name` (`request` par défaut) et `logging.console` (`enabled`, `pretty`). Consultez [Journaux de diagnostic](../admin/logs.md) pour les détails d'export et d'anonymisation.
