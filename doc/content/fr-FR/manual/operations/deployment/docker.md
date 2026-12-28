---
title: Déployer avec Docker
metaDescription: "Construisez une image Docker NocoBase 3, transférez-la via un registre ou une archive tar, et utilisez Docker Compose pour le premier déploiement, les vérifications de persistance, les mises à jour et les retours arrière."
---

Avec le déploiement Docker, votre machine de développement (ou votre CI) construit une image de production à partir du code source, puis le serveur l'exécute avec Docker Compose en montant `config.yml` et le stockage persistant. Ce guide suppose que vous disposez déjà d'un répertoire applicatif testé (sinon, consultez [Créer et démarrer une application](../../start/create-and-start.md)).

## Avant de commencer

> [!WARNING]
> Les exemples ci-dessous utilisant une IP serveur directe et HTTP servent uniquement à des vérifications sur un réseau interne de confiance. Avant d'exposer votre application sur Internet, configurez un nom de domaine, HTTPS et un reverse proxy selon [Configurer le reverse proxy et HTTPS](reverse-proxy.md).

- **Machine de build** : Node.js 24+, pnpm 11, Docker, ainsi que les fichiers `Dockerfile`, `Dockerfile.dockerignore`, `config.example.yml` et `pnpm-lock.yaml` du modèle conservés intacts.
- **Serveur cible** : Docker et un plugin Docker Compose prenant en charge `--wait`.

Vérifiez Docker sur les deux machines :

```bash
docker version
docker compose version
```

Les exemples ci-dessous utilisent **Linux x64, SQLite mono-instance**, le nom de projet `my-app` et le port `13000`. Pour PostgreSQL, MySQL ou d'autres bases de données externes, ajoutez le paquet pilote correspondant (par exemple `pnpm add @nocobase/db-postgres`) avant de construire l'image. Attribuez à chaque application hébergée sur un même serveur un nom de projet, un répertoire de déploiement et un port distincts.

## Déployer avec un agent

Si vous utilisez un agent de code local, assurez-vous qu'il dispose d'un accès SSH et des droits Docker sur le serveur (ainsi que d'une authentification au registre si vous poussez l'image vers un registre). Fournissez les mots de passe par des canaux sécurisés ou des variables d'environnement — ne collez jamais de secrets dans les prompts. Le fichier `AGENTS.md` et le Skill de déploiement de votre projet guident automatiquement l'agent à travers les vérifications adaptées à votre version.

### Premier déploiement

```prompt
Déploie l'application actuelle sur mon serveur avec Docker pour un premier déploiement.

Serveur : <utilisateur SSH et hôte>
Répertoire de déploiement : <chemin absolu sur le serveur, ex. /srv/nocobase/my-app>
URL d'accès : <URL complète incluant le chemin de montage, ex. https://apps.example.com/main/>
Base de données : nouvelle base SQLite sans importer de données de développement ni d'exemple
Transfert d'image : exporter une archive tar de l'image et la transférer via SSH

Initialise le fichier config.yml de production, définis le mot de passe administrateur initial de manière sécurisée, et monte la configuration et le stockage persistant sur l'hôte afin qu'une recréation du conteneur préserve toutes les données.
Après le démarrage, vérifie la connexion, une lecture/écriture métier clé et une recréation du conteneur pour confirmer la persistance, puis communique-moi l'URL et les résultats.
```

Si vous utilisez un registre de conteneurs, remplacez la ligne de transfert par « Pousser vers `<registry>` et tirer l'image sur le serveur ».

### Déployer une nouvelle release

```prompt
Déploie une nouvelle release de l'application actuelle sur le serveur existant avec Docker en remplaçant la version en cours.

Serveur : <utilisateur SSH et hôte>
Répertoire de déploiement existant : <chemin absolu sur le serveur>
Nom de projet Compose : <nom de projet existant>
Nouveau tag d'image : <ex. my-app:2>
Interruption autorisée : <fenêtre de maintenance>

Réutilise la méthode de transfert, l'URL d'accès, config.yml, secrets.keys et les données métier existants — ne réinitialise rien.
Vérifie les migrations de base de données en attente et réalise d'abord une sauvegarde à froid, puis change d'image et vérifie les données existantes, les permissions et les nouvelles fonctionnalités. En cas d'échec, précise la sûreté du retour arrière et l'impact sur les données.
```

## Premier déploiement manuel

### Construire et transférer l'image

Exécutez la commande à la racine de l'application sur votre machine de build (le `Dockerfile` installe les dépendances et compile à l'intérieur du build — inutile de lancer `pnpm build` au préalable) :

```bash
docker build --platform linux/amd64 -t my-app:1 .
```

Utilisez `linux/arm64` pour les serveurs ARM64. Pour empaqueter plutôt un dossier `dist/` compilé localement, lancez d'abord `pnpm build --target linux-x64`, puis passez `--build-arg DIST=prebuilt`.

> L'image ne contient que le code et les dépendances de production ; `Dockerfile.dockerignore` exclut les configurations locales, bases de développement et fichiers téléversés — ne le supprimez pas.

Ignorez le transfert si vous construisez directement sur le serveur ; sinon choisissez l'une des deux méthodes :

**Option A : Registre de conteneurs (recommandé)**

```bash
# Machine de build
docker tag my-app:1 registry.example.com/team/my-app:1
docker login registry.example.com
docker push registry.example.com/team/my-app:1

# Serveur
docker login registry.example.com
docker pull registry.example.com/team/my-app:1
docker tag registry.example.com/team/my-app:1 my-app:1
```

**Option B : Archive tar d'image via SSH**

```bash
# Machine de build
docker save -o my-app-1.tar my-app:1
scp my-app-1.tar deploy@server:/tmp/my-app-1.tar

# Serveur
docker load -i /tmp/my-app-1.tar
```

### Préparer le répertoire et initialiser la configuration

Exécutez ces commandes sur le **serveur**. Créez un répertoire neuf appartenant à l'utilisateur `node` par défaut du conteneur (UID `1000`) :

```bash
mkdir -p "$HOME/my-app-deploy/storage"
cd "$HOME/my-app-deploy"
sudo chown 1000:1000 . storage
```

Générez `config.yml` et définissez le mot de passe administrateur initial sans le laisser dans l'historique du shell :

```bash
docker run --rm \
  --mount "type=bind,src=$PWD,dst=/config" \
  my-app:1 \
  node dist/cli/index.js config init \
  --dialect sqlite \
  --config /config/config.yml

read -r -s -p 'Initial admin password: ' MY_APP_ADMIN_PASSWORD
export MY_APP_ADMIN_PASSWORD

docker run --rm \
  -e MY_APP_ADMIN_PASSWORD \
  -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" \
  my-app:1 \
  node dist/cli/index.js config set \
  --from-env users.initialAdmin.password=MY_APP_ADMIN_PASSWORD

unset MY_APP_ADMIN_PASSWORD
```

L'identifiant administrateur par défaut est `nocobase` (créé uniquement si la table utilisateurs est vide). Restreignez l'accès à `config.yml` et sauvegardez ses `secrets.keys` avec votre base de données ; ne relancez jamais `config init` lors des mises à jour.

### Configurer Docker Compose et démarrer

Créez `docker-compose.yml` dans le répertoire de déploiement (remplacez `YOUR_SERVER_IP`) :

```bash
sudo tee docker-compose.yml > /dev/null <<'YAML'
services:
  app:
    image: my-app:1
    init: true
    restart: unless-stopped
    ports:
      - '13000:13000'
    environment:
      APP_BASE_PATH: /main
      APP_PUBLIC_ORIGIN: http://YOUR_SERVER_IP:13000
      APP_SAMPLE_DATA: 'false'
    volumes:
      - type: bind
        source: ./config.yml
        target: /app/config.yml
        read_only: true
        bind:
          create_host_path: false
      - type: bind
        source: ./storage
        target: /app/storage
        bind:
          create_host_path: false
YAML
```

- `config.yml` est monté en lecture seule tandis que `storage/` persiste les données SQLite et les téléversements ; `create_host_path: false` provoque un échec immédiat si un chemin manque au lieu de créer silencieusement un répertoire vide.
- `APP_PUBLIC_ORIGIN` attend le schéma, l'hôte et le port sans `/main`. Derrière un reverse proxy local, liez `127.0.0.1:13000:13000` et suivez [Configurer le reverse proxy et HTTPS](reverse-proxy.md).

Validez la configuration et la connectivité, puis démarrez et attendez la validation des sondes de santé :

```bash
docker compose -p my-app config --quiet

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect

docker compose -p my-app up -d --wait --wait-timeout 180
docker compose -p my-app ps
```

### Vérifier l'accès et la persistance

Confirmez que `/main/api/healthz` retourne `ok: true` :

```bash
curl --fail http://YOUR_SERVER_IP:13000/main/api/healthz
```

Connectez-vous sur `http://YOUR_SERVER_IP:13000/main/` en tant que `nocobase`, créez un enregistrement et téléversez un fichier, puis forcez la recréation du conteneur pour vérifier que rien n'est perdu :

```bash
docker compose -p my-app up -d --force-recreate --wait --wait-timeout 180
```

Reconnectez-vous et vérifiez que votre enregistrement, votre fichier et vos permissions sont toujours intacts.

## Mise à jour manuelle d'une release

### Construire la nouvelle image et sauvegarder les données

Construisez la nouvelle version d'image (par exemple `my-app:2`) et transférez-la sur le serveur. Arrêtez le conteneur actif et sauvegardez la configuration ainsi que le stockage local (sauvegardez les bases externes et le stockage objet au même instant) :

```bash
cd "$HOME/my-app-deploy"
docker compose -p my-app stop

mkdir -p "$HOME/my-app-backups"
chmod 700 "$HOME/my-app-backups"

sudo tar -czf \
  "$HOME/my-app-backups/my-app-$(date +%Y%m%d-%H%M%S).tar.gz" \
  config.yml storage docker-compose.yml
```

### Vérifier les migrations et basculer de version

Remplacez `image: my-app:1` par `image: my-app:2` dans `docker-compose.yml` (en conservant les montages et `config.yml` existants), exécutez les vérifications et migrations en simulation (`--dry-run`), puis démarrez :

```bash
docker compose -p my-app config --quiet

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db apply --dry-run --json

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db repair --dry-run --json
```

Une fois le plan de migration validé (consultez toujours les notes de version avant d'exécuter `db repair` sans `--dry-run`), démarrez la nouvelle release et inspectez les journaux :

```bash
docker compose -p my-app up -d --wait --wait-timeout 180
docker compose -p my-app ps
docker compose -p my-app logs --tail=100 app
```

### Retour arrière et récupération des données

Rétablir `image` vers `my-app:1` ne remplace que le code — cela n'annule pas les migrations de base de données. Si la nouvelle release a modifié le schéma ou écrit des données incompatibles, arrêtez le conteneur et restaurez conjointement la base de données, les fichiers, la configuration pré-release et l'ancienne image (les écritures effectuées après la sauvegarde seront perdues).

## Exploitation quotidienne et dépannage

```bash
# Arrêter et supprimer les conteneurs tout en conservant config.yml et storage/ sur l'hôte
docker compose -p my-app down

# Redémarrer
docker compose -p my-app up -d --wait --wait-timeout 180

# Appliquer des modifications de config.yml ou des variables Compose en recréant le conteneur
docker compose -p my-app up -d --force-recreate --wait --wait-timeout 180
```

> Un simple `docker restart` n'applique pas les variables d'environnement Compose modifiées et peut conserver l'ancien inode d'un fichier monté après remplacement — utilisez toujours `up -d --force-recreate` après avoir modifié la configuration.

| Symptôme | Points à vérifier |
| --- | --- |
| `permission denied` / `EACCES` | Vérifiez que le répertoire de déploiement hôte et `storage/` sont accessibles en lecture/écriture par l'UID `1000` |
| Fichier de configuration ou dossier storage manquant | Vérifiez que `config.yml` a été initialisé et que `storage/` existe dans le répertoire de déploiement |
| Conteneur `unhealthy` ou timeout | Consultez `docker compose -p my-app logs --tail=100 app` pour détecter une erreur de connexion BDD, de pilote ou de migration |
| Mauvaise redirection ou erreur d'origine à la connexion | Alignez `APP_PUBLIC_ORIGIN` et `APP_BASE_PATH` sur l'URL du navigateur puis recréez le conteneur |
| Port hôte déjà utilisé | Modifiez la partie gauche de `ports` et mettez à jour `APP_PUBLIC_ORIGIN` en cas d'accès direct |

## Documentation associée

- Vue d'ensemble et comparaison des méthodes : [Vue d'ensemble du déploiement en production](overview.md)
- Domaine, HTTPS et proxy WebSocket : [Configurer le reverse proxy et HTTPS](reverse-proxy.md)
- Couches de configuration, store dynamique et clés maîtresses : [Configuration de l'application](../configuration.md)
- Montée en charge multi-instances et Kubernetes : [Vue d'ensemble du déploiement en cluster](../cluster/overview.md)
