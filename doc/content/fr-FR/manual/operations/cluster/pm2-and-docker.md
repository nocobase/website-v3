---
title: PM2 cluster et Docker Compose
metaDescription: "Exécutez plusieurs instances d'une application NocoBase 3 Enterprise adaptée au cluster en mode PM2 cluster ou avec des réplicas Docker Compose, exécutez des migrations uniques, ajustez la mise à l'échelle et raccordez la répartition de charge."
---

Une fois la base de données partagée, Redis (et RabbitMQ si nécessaire), le stockage objet, l'enregistrement des plugins distribués Enterprise et la désactivation de `migrations.autoRun` et `seeds.autoRun` configurés dans votre `config.yml` de production (voir [Vue d'ensemble du déploiement en cluster](overview.md)), vous pouvez lancer plusieurs réplicas applicatifs avec le **mode cluster de PM2** ou **Docker Compose**.

> [!NOTE]
> Exécuter des workers PM2 en mode cluster ou des réplicas Docker Compose sur un même hôte permet d'exploiter plusieurs cœurs CPU et de résister aux redémarrages de processus isolés, mais ne protège pas contre une panne complète du serveur. Pour une tolérance aux pannes multi-hôtes, déployez sur des serveurs distincts derrière un répartiteur de charge hautement disponible ou utilisez le [Déploiement avec Kubernetes et Helm](kubernetes.md).

## Éléments partagés vs éléments propres à chaque instance

Les deux outils gèrent les processus différemment mais reposent exactement sur les mêmes frontières d'exécution (les exemples ci-dessous utilisent deux instances servies sur `https://apps.example.com/main/`) :

| Élément | Relation entre les instances |
| --- | --- |
| **Build applicatif / image** | Exécute exactement la même version compilée, les mêmes plugins et le même code métier |
| **Base de données, Redis et RabbitMQ** | Connexion aux mêmes services partagés avec des namespaces, `keyPrefix` et vhost identiques |
| **Fichiers métier** | Stockés dans un stockage objet partagé (S3, OSS) ou un système de fichiers partagé ; le dossier `storage/` propre à chaque instance n'est pas un dossier de téléversement partagé |
| **Configuration de production et secrets** | Partagent un même `config.yml` (`secrets.keys`, `app.publicOrigin`, `APP_BASE_PATH`) |
| **Paramètres locaux à l'instance** | Répertoire de travail local distinct (`APP_STORAGE_DIR`) et identifiant de nœud ; Snowflake automatique (`mode: auto`) ou `SNOWFLAKE_WORKER_ID` unique par instance |

## Déployer en mode PM2 cluster

Installez Node.js 24+ et PM2 en global (`npm install -g pm2`) sur le serveur Linux, et exécutez toutes les commandes sous le même compte de service. Le mode `cluster` de PM2 partage un seul port local (`127.0.0.1:13000`) entre tous les workers, si bien que la cible de votre reverse proxy reste inchangée lorsque vous augmentez ou réduisez le nombre de workers.

### Répertoire, point d'entrée et configuration ecosystem

Compilez et transférez l'archive adaptée à la cible depuis votre machine de développement (voir [Déployer avec PM2](../deployment/pm2.md)), puis extrayez-la sur le serveur :

```bash
mkdir -p /srv/my-app
cd /srv/my-app
tar -xzf /tmp/my-app.tar.gz
mkdir -p storage/cli logs
```

Placez votre `config.yml` de production (avec les backends partagés configurés et les migrations automatiques désactivées) dans `/srv/my-app/config.yml` et restreignez ses permissions (`chmod 600 config.yml`).

Créez `pm2-entry.cjs` afin d'isoler `APP_STORAGE_DIR` et `APP_CONFIG_NODE_ID` pour chaque worker à l'aide de la variable `NODE_APP_INSTANCE` de PM2 :

```js title="pm2-entry.cjs"
const { mkdirSync } = require('node:fs');
const path = require('node:path');

const worker = process.env.NODE_APP_INSTANCE ?? '0';
process.env.APP_STORAGE_DIR = path.join(__dirname, 'storage', `worker-${worker}`);
process.env.APP_CONFIG_NODE_ID = process.env.APP_CONFIG_NODE_ID || `worker-${worker}`;
mkdirSync(process.env.APP_STORAGE_DIR, { recursive: true });

import('./dist/server/standalone.js')
  .then(({ startServer }) => startServer())
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

Créez `ecosystem.config.cjs` avec votre domaine et votre chemin de montage réels :

```js title="ecosystem.config.cjs"
module.exports = {
  apps: [
    {
      name: 'my-app',
      cwd: __dirname,
      script: './pm2-entry.cjs',
      exec_mode: 'cluster',
      instances: 2,
      autorestart: true,
      kill_timeout: 60000,
      time: true,
      out_file: './logs/app.out.log',
      error_file: './logs/app.err.log',
      env: {
        NODE_ENV: 'production',
        NOCOBASE_STRICT_STARTUP: 'true',
        APP_CONFIG_FILE: `${__dirname}/config.yml`,
        APP_SERVER_HOST: '127.0.0.1',
        APP_SERVER_PORT: '13000',
        APP_PUBLIC_ORIGIN: 'https://apps.example.com',
        APP_BASE_PATH: '/main',
        APP_SAMPLE_DATA: 'false',
      },
    },
  ],
};
```

> [!TIP]
> `NODE_APP_INSTANCE` de PM2 sépare uniquement les répertoires temporaires locaux et les libellés de nœuds — il ne définit **pas** le `workerId` Snowflake. Activez `@nocobase/app-plugin-snowflake-worker` (`mode: auto`) pour que chaque worker obtienne automatiquement un identifiant unique.

### Vérifier la configuration, migrer une seule fois et démarrer

Dans le répertoire de déploiement, exportez les variables d'exécution correspondantes, validez la connectivité et exécutez la migration de base de données une seule fois :

```bash
export NODE_ENV=production
export APP_CONFIG_FILE="$PWD/config.yml"
export APP_STORAGE_DIR="$PWD/storage/cli"
export APP_PUBLIC_ORIGIN=https://apps.example.com
export APP_BASE_PATH=/main
export APP_SAMPLE_DATA=false

node dist/cli/index.js config check --connect
node dist/cli/index.js db apply --connection main --json
```

Démarrez le cluster PM2 puis vérifiez l'état des processus et la sonde de santé :

```bash
pm2 start ecosystem.config.cjs
pm2 status
curl --fail http://127.0.0.1:13000/main/api/healthz
```

Confirmez que les deux workers `my-app` sont `online` et que `/api/healthz` retourne `ok: true`, puis raccordez votre reverse proxy.

### Mise à l'échelle et persistance au redémarrage

Ajustez le nombre de workers à chaud avec `pm2 scale` :

```bash
pm2 scale my-app 4
pm2 status
```

Mettez à jour `instances` dans `ecosystem.config.cjs` en conséquence et exécutez `pm2 save`. Pour la relance au démarrage du serveur, exécutez `pm2 startup` une fois, lancez la commande système qu'il affiche, puis exécutez `pm2 save`. Réduire le nombre de workers ferme les connexions WebSocket sur les processus arrêtés ; les clients doivent se reconnecter et recharger leur état automatiquement.

## Exécuter des réplicas avec Docker Compose

Assurez-vous que Docker et Docker Compose (avec prise en charge de `--wait`) sont installés sur le serveur. Tous les réplicas démarrent depuis une seule image et montent le même `config.yml` en lecture seule.

### Image, configuration de production et stockage partagé

Après avoir enregistré les plugins distribués Enterprise, construisez et transférez l'image de production (voir [Déployer avec Docker](../deployment/docker.md)) :

```bash
pnpm build --target linux-x64 --node-version 24
docker build --platform linux/amd64 --build-arg DIST=prebuilt -t my-app:cluster .
```

Préparez `/srv/my-app` sur le serveur et attribuez la propriété de `config.yml` à l'utilisateur du conteneur (UID `1000`) :

```bash
mkdir -p /srv/my-app
cd /srv/my-app
sudo chown 1000:1000 config.yml
sudo chmod 600 config.yml
```

`/app/storage` à l'intérieur de chaque conteneur est un espace de travail local éphémère. Les téléversements, exports d'audit et pièces jointes de tâches doivent utiliser un stockage objet partagé (ou un volume partagé multi-nœuds explicitement monté).

### Définition Compose évolutive

Créez `compose.yml` dans `/srv/my-app` :

```yaml title="compose.yml"
services:
  app:
    image: my-app:cluster
    init: true
    restart: unless-stopped
    stop_grace_period: 60s
    environment:
      APP_CONFIG_FILE: /app/config.yml
      APP_STORAGE_DIR: /app/storage
      APP_SERVER_HOST: 0.0.0.0
      APP_SERVER_PORT: '13000'
      APP_PUBLIC_ORIGIN: https://apps.example.com
      APP_BASE_PATH: /main
      APP_SAMPLE_DATA: 'false'
      NOCOBASE_STRICT_STARTUP: 'true'
    ports:
      - target: 13000
        host_ip: 127.0.0.1
    volumes:
      - ./config.yml:/app/config.yml:ro
```

Ne pas fixer de port hôte permet à Docker d'attribuer à chaque réplica son propre port de bouclage sur `127.0.0.1` pour la répartition de charge par le reverse proxy local. Validez le fichier :

```bash
docker compose -p my-app config --quiet
```

### Migration unique, démarrage des réplicas et mise à l'échelle

Exécutez les contrôles de configuration et les migrations de base de données une seule fois dans un conteneur temporaire :

```bash
docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect
docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db apply --connection main --json
```

Démarrez deux réplicas et attendez que tous deux réussissent leurs contrôles de santé :

```bash
docker compose -p my-app up -d --scale app=2 --wait --wait-timeout 180
docker compose -p my-app ps
```

Consultez la colonne `PORTS` de `docker compose ps` pour relever le port de bouclage attribué à chaque réplica. Passez à quatre réplicas ou revenez à deux en relançant `up -d` avec `--scale app=<count>`.

## Raccorder un reverse proxy et vérifier

- **Upstream du répartiteur de charge** : pointez Nginx ou votre reverse proxy vers `127.0.0.1:13000` en mode PM2 cluster, ou listez le port de bouclage de chaque réplica dans un bloc `upstream` pour Docker Compose (ou placez le proxy sur le même réseau Docker). Après une mise à l'échelle ou une recréation de conteneurs Compose, mettez à jour la liste des ports upstream et rechargez le proxy. Préservez le préfixe `/main` et activez la mise à niveau WebSocket (voir [Configurer le reverse proxy et HTTPS](../deployment/reverse-proxy.md)).
- **Vérification à deux instances** : ouvrez `https://apps.example.com/main/settings/distributed` pour confirmer qu'aucun point **Must fix** ne subsiste, puis déroulez chaque étape de la [liste de contrôle de recette à deux instances](overview.md#two-instance-acceptance-checklist).

## Documentation associée

- Contrôles de préparation au cluster, choix des backends distribués et vérification à deux instances : [Vue d'ensemble du déploiement en cluster](overview.md)
- Orchestration de conteneurs multi-nœuds et Charts Helm : [Déploiement avec Kubernetes et Helm](kubernetes.md)
- Bases mono-instance et configuration reverse proxy : [Déployer avec PM2 (app-installer)](../deployment/pm2.md), [Déployer avec Docker](../deployment/docker.md), [Configurer le reverse proxy et HTTPS](../deployment/reverse-proxy.md)
