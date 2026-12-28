---
title: Déployer avec PM2 (app-installer)
metaDescription: "Construisez une archive de déploiement NocoBase 3 et installez-la sur un serveur Linux avec @nocobase/app-installer pour gérer les processus PM2, le démarrage au boot, les mises à niveau sûres et les retours arrière."
---

Avec le déploiement PM2, `@nocobase/app-installer` décompresse votre archive de déploiement dans un répertoire dédié, initialise la configuration et les migrations, gère les bascules atomiques de releases, les sauvegardes et les retours arrière, et exécute l'application sous PM2. Le code source reste sur votre machine de build tandis que la configuration et les données vivent en dehors des répertoires de release.

## Avant de commencer

> [!WARNING]
> Les exemples ci-dessous utilisant une IP serveur directe et HTTP servent uniquement à des vérifications sur un réseau interne de confiance. Configurez un nom de domaine, HTTPS et un reverse proxy selon [Configurer le reverse proxy et HTTPS](reverse-proxy.md) avant d'ouvrir l'accès au public.

- **Machine de build** : Node.js 24+, pnpm 11, avec des tests au vert (voir [Créer et démarrer une application](../../start/create-and-start.md) si vous partez de zéro).
- **Serveur cible** : Linux (ou macOS ; utilisez WSL sous Windows), Node.js 24+, et PM2 4.3+ installé globalement (`npm install -g pm2` ; n'utilisez pas `npx pm2`, car `pm2 startup` nécessite un binaire global persistant).

Les exemples ci-dessous utilisent **Linux x64/glibc, SQLite mono-instance**, la cible SSH `deploy@server`, le répertoire d'installation `/srv/nocobase/my-app`, le nom PM2 `nocobase-my-app`, le port `13000` et le chemin de montage `/main`. Installez les pilotes de base de données hors SQLite (comme `pnpm add @nocobase/db-postgres`) avant de construire l'archive.

> **Installer des applications npm publiées (`--app`)** : outre les archives locales `--archive`, `app-installer` peut installer et mettre à niveau directement sur le serveur une application publiée sur un registre npm public ou privé via `npx --yes @nocobase/app-installer install /srv/nocobase/crm --app @acme/crm --origin https://crm.example.com` (nécessite pnpm 11+ ainsi que la mémoire et l'espace disque de build sur le serveur).

## Déployer avec un agent

Donnez à votre agent de code local un accès SSH sous le compte de service et fournissez les secrets en dehors des prompts.

### Premier déploiement

```prompt
Compile, empaquette et transfère l'application actuelle depuis cette machine, puis exécute @nocobase/app-installer sur le serveur pour une première installation PM2.

Serveur : <utilisateur SSH et hôte>
Répertoire d'installation : <chemin absolu sur le serveur, ex. /srv/nocobase/my-app>
URL d'accès : <URL complète incluant le chemin de montage, ex. https://apps.example.com/main/>
Base de données : nouvelle base SQLite sans importer de données de développement ni d'exemple

Définis le mot de passe administrateur initial de façon sécurisée et garde la configuration et les données séparées des répertoires de release.
Après installation, vérifie la connexion, une lecture/écriture métier clé et un redémarrage PM2 pour confirmer la persistance ; communique-moi l'URL, la sortie de statut et indique si le démarrage automatique au boot est configuré.
```

### Déployer une nouvelle release

```prompt
Compile, empaquette et transfère une nouvelle release du projet actuel, puis exécute @nocobase/app-installer upgrade sur le serveur existant.

Serveur : <utilisateur SSH et hôte>
Répertoire d'installation existant : <chemin absolu sur le serveur>
Interruption autorisée : <fenêtre de maintenance>

Préserve l'URL, config.yml, secrets.keys, la base de données et les fichiers téléversés existants — ne réinitialise rien.
Prévisualise d'abord le plan de mise à niveau et le périmètre de sauvegarde, puis applique la mise à niveau et vérifie les données existantes, les permissions et les nouvelles fonctionnalités. En cas d'échec, précise l'état du retour arrière et l'impact sur les données.
```

## Première installation manuelle

Utilisez deux terminaux : votre **machine de build** se charge de l'empaquetage et du transfert, tandis que le **terminal serveur** (toujours sous le même compte de service) exécute toutes les commandes `@nocobase/app-installer` et `pm2`.

### Construire l'archive et préparer le serveur

Compilez pour l'architecture et la version majeure de Node du serveur sur votre **machine de build** :

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

Cette commande génère `storage/exports/dist.tar.gz`, contenant le code compilé, les dépendances de production et les modèles de configuration (sans base de développement, clés ni fichiers téléversés) — le serveur n'a pas besoin de `pnpm install`. Utilisez `linux-arm64` pour les serveurs ARM64 ou la cible musl correspondante pour Alpine.

Transférez l'archive :

```bash
scp storage/exports/dist.tar.gz deploy@server:/tmp/my-app.tar.gz
```

Sur le **serveur**, vérifiez Node et PM2 puis créez un répertoire cible neuf et vide :

```bash
node --version
node -p "process.platform + '-' + process.arch"
command -v pm2 || npm install -g pm2

sudo mkdir -p /srv/nocobase/my-app
sudo chown "$(id -u):$(id -g)" /srv/nocobase/my-app
```

### Exécuter app-installer et configurer l'adresse d'accès

Dans le même terminal **serveur**, exportez le mot de passe administrateur initial, lancez `install`, puis effacez immédiatement la variable (remplacez `YOUR_SERVER_IP`) :

```bash
read -r -s -p 'Initial admin password: ' MY_APP_ADMIN_PASSWORD
export MY_APP_ADMIN_PASSWORD

npx --yes @nocobase/app-installer install /srv/nocobase/my-app \
  --archive /tmp/my-app.tar.gz \
  --origin http://YOUR_SERVER_IP:13000 \
  --base-path /main \
  --host 0.0.0.0 \
  --port 13000 \
  --name nocobase-my-app \
  --dialect sqlite \
  --set app.sampleData=false \
  --set-from-env users.initialAdmin.password=MY_APP_ADMIN_PASSWORD \
  --json

unset MY_APP_ADMIN_PASSWORD
```

*(Pendant des tests de pré-version, ajoutez `@beta` ou une version épinglée à `@nocobase/app-installer`. Passez toujours les secrets via `--set-from-env`, jamais en clair dans `--set`.)*

- **Bases de données externes (ex. PostgreSQL)** : passez `--dialect` à `postgres` et renseignez `--set database.connections.main.host=...`, `--set database.connections.main.username=...` et `--set-from-env database.connections.main.password=...`.
- **Derrière un reverse proxy HTTPS local** : passez `--origin https://apps.example.com --base-path /main --host 127.0.0.1 --port 13000` et suivez [Configurer le reverse proxy et HTTPS](reverse-proxy.md).

### Vérifier l'état, activer le démarrage au boot et valider la persistance

```bash
npx --yes @nocobase/app-installer status --dir /srv/nocobase/my-app --json
curl --fail http://127.0.0.1:13000/main/api/healthz
```

Confirmez que `result.health.ok` vaut `true`, que `result.process.status` est `online` et que `result.pending` vaut `null`. Configurez ensuite le démarrage au boot (exécutez la commande système affichée par `pm2 startup`, puis `pm2 save`) :

```bash
pm2 startup
pm2 save
```

L'installation sépare proprement la configuration et les données en dehors de `releases/` :

```text
/srv/nocobase/my-app/
├── installer.json    # Métadonnées d'installation et source
├── app.env           # Port, origine publique et chemin de montage
├── config.yml        # Configuration applicative et secrets.keys
├── storage/          # Base SQLite et fichiers téléversés
├── logs/             # Journaux des processus
├── backups/          # Sauvegardes automatiques pré-mise à niveau
├── current -> releases/<release>/app
└── releases/
```

Connectez-vous dans le navigateur, créez un enregistrement et téléversez un fichier, exécutez `pm2 restart nocobase-my-app`, puis reconnectez-vous pour vérifier la persistance.

## Mise à jour manuelle d'une release

### Construire, transférer et prévisualiser le plan de mise à niveau

Recompilez et transférez depuis la **machine de build** (mettez d'abord de côté l'ancienne archive `storage/exports/dist.tar.gz` si vous souhaitez la conserver) :

```bash
pnpm build --target linux-x64 --node-version 24 --tar
scp storage/exports/dist.tar.gz deploy@server:/tmp/my-app-new.tar.gz
```

Sur le **serveur**, vérifiez le statut et prévisualisez la mise à niveau sans le `--yes` final (ne répétez pas les options de première installation comme `--origin`, `--port` ou `--set`) :

```bash
npx --yes @nocobase/app-installer status --dir /srv/nocobase/my-app --json

npx --yes @nocobase/app-installer upgrade \
  --dir /srv/nocobase/my-app \
  --archive /tmp/my-app-new.tar.gz --json
```

Lorsque des changements sont nécessaires, la prévisualisation retourne `CONFIRMATION_REQUIRED` en détaillant l'interruption prévue, le périmètre de sauvegarde et les migrations en attente, pendant que la version courante continue de servir.

### Confirmer le périmètre de sauvegarde et lancer la mise à niveau

- **Sauvegardé automatiquement** : les fichiers SQLite configurés, `config.yml` et `app.env` sont sauvegardés après l'arrêt de l'application.
- **À sauvegarder séparément** : les fichiers téléversés (`storage/`), les bases externes (PostgreSQL / MySQL) et le stockage objet doivent être sauvegardés au préalable ; passez `--backup-done` une fois votre sauvegarde de base externe terminée.
- **Changements d'empreinte (checksum) de migration** : si la prévisualisation retourne `CHECKSUM_REPAIR_REQUIRED`, consultez les notes de version avant de passer le jeton `--repair-checksums <token>` du plan — un simple `--yes` ne le contourne pas.

Après vérification, lancez la mise à niveau avec le `--yes` final (`npx --yes` ne confirme que le téléchargement de la CLI ; le `--yes` en fin de commande confirme l'application de la mise à niveau) :

```bash
npx --yes @nocobase/app-installer upgrade \
  --dir /srv/nocobase/my-app \
  --archive /tmp/my-app-new.tar.gz --yes --json
```

Relancez `status` puis vérifiez les données existantes, les permissions et les nouvelles fonctionnalités dans le navigateur. L'installeur conserve les 3 dernières releases par défaut (ajustable via `--keep`).

### Échec de mise à niveau et retour arrière

Si une mise à niveau échoue, lancez d'abord `status` et ne réinitialisez jamais : le code de sortie `3` indique que l'installeur est revenu automatiquement à la release précédente ; le code de sortie `4` signifie que le retour arrière a également échoué et que l'application est arrêtée — suivez les `error.suggestions` de la sortie JSON.

Pour revenir manuellement à la release précédente, prévisualisez d'abord puis confirmez :

```bash
# 1. Inspecter le plan de retour arrière et l'impact sur les données
npx --yes @nocobase/app-installer rollback --dir /srv/nocobase/my-app --json

# 2. Exécuter le retour arrière après confirmation
npx --yes @nocobase/app-installer rollback --dir /srv/nocobase/my-app --yes --json
```

> Revenir sur une release ayant appliqué des migrations restaure la sauvegarde SQLite pré-mise à niveau et supprime les écritures effectuées après cette sauvegarde. Les bases externes et fichiers téléversés nécessitent leurs propres procédures de restauration. N'utilisez `--no-restore` que lorsque vous êtes certain que l'ancien code est compatible avec le schéma actuel.

## Exploitation quotidienne et dépannage

Exécutez ces commandes sous le même compte de service sur le **serveur** :

```bash
pm2 status nocobase-my-app
pm2 logs nocobase-my-app --lines 100
pm2 restart nocobase-my-app
pm2 stop nocobase-my-app
```

Pour modifier le port, le chemin de montage ou `APP_PUBLIC_ORIGIN`, éditez `app.env` dans le répertoire d'installation (ne modifiez jamais les fichiers à l'intérieur de `releases/` et n'écrasez pas manuellement le lien symbolique `current`), redémarrez PM2 et mettez à jour votre reverse proxy.

| Symptôme | Prochaine étape |
| --- | --- |
| `PORT_IN_USE` | Choisissez un port libre et mettez à jour `--origin` ainsi que la configuration proxy |
| `DRIVER_MISSING` | Ajoutez le pilote de base de données requis dans `dependencies` de production et reconstruisez l'archive |
| `START_FAILED` | Consultez le chemin de journal retourné dans le JSON ou le dossier `logs/` dans le répertoire d'installation |
| `status` est sain, mais le navigateur ne charge pas | Vérifiez l'adresse d'écoute, le pare-feu, le DNS, le reverse proxy et le chemin de montage (par ex. `/main/`) |

## Documentation associée

- Vue d'ensemble et comparaison des méthodes : [Vue d'ensemble du déploiement en production](overview.md)
- Domaine, HTTPS et proxy WebSocket : [Configurer le reverse proxy et HTTPS](reverse-proxy.md)
- Couches de configuration, store dynamique et clés maîtresses : [Configuration de l'application](../configuration.md)
- Mises à niveau du framework et passage à l'échelle : [Mise à niveau de version](../upgrade.md) et [Vue d'ensemble du déploiement en cluster](../cluster/overview.md)
