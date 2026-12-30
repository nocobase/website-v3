---
title: "Déployer avec Docker"
description: "Installez NocoITAM avec son installateur Docker, choisissez son adresse et son port, retrouvez ses fichiers, et mettez-le à jour ou désinstallez-le."
---

L’installateur Docker exécute NocoITAM avec PostgreSQL 16 sur Linux, macOS ou Windows sous WSL. Il nécessite Docker avec Docker Compose v2.

## Commande d’installation et options

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh
```

Les options se placent après `sh -s --`, par exemple `| sh -s -- --origin https://itam.example.com` :

| Option | Rôle |
| --- | --- |
| `--origin <url>` | L’adresse utilisée pour ouvrir NocoITAM, par exemple `https://itam.example.com`. Par défaut `http://127.0.0.1:<port>`. |
| `--port <port>` | Le port sur le serveur. Par défaut 13000, ou le port libre suivant si 13000 est occupé. |
| `--host <address>` | L’adresse sur laquelle le port est publié. Par défaut `127.0.0.1`, afin que seul le serveur lui-même puisse y accéder ; `0.0.0.0` l’ouvre au réseau. |
| `--lang zh-CN` | Utilise le chinois simplifié pour la sortie de l’installateur et la langue par défaut de NocoITAM : les catégories, emplacements, départements et consignes métier initiaux sont rédigés en chinois, avec le yuan et l’heure de Shanghai. Anglais par défaut, avec le dollar américain et le fuseau horaire de la côte est des États-Unis. |
| `--sample-data` | Ajoute les [données de démonstration](demo-data.md) au premier démarrage pour essayer NocoITAM. À ne pas utiliser en production. |
| `--version <version>` | Exécute cette version au lieu de la dernière, par exemple `1.0.0-beta.61`. |
| `--dry-run` | Affiche ce qui serait fait sans rien modifier. |

La langue par défaut ne s’applique que lors de la création de la base de données, au moment de la première installation.

Une fois terminé, l’installateur affiche l’adresse, le compte administrateur (`admin`, ou `admin@example.com`) et un mot de passe généré. Ce mot de passe est également enregistré dans `~/.nocoitam/.env` ; changez-le après votre connexion. L’installateur génère aussi le mot de passe de la base de données et les clés de chiffrement qui protègent les clés de modèles et les identifiants MDM stockés par NocoITAM : aucun autre réglage n’est nécessaire avant la mise en service.

## Y accéder depuis d’autres ordinateurs

Par défaut, seul le serveur lui-même peut ouvrir NocoITAM. Pour que votre équipe puisse y accéder, placez un proxy inverse comme Nginx devant le port et indiquez votre nom de domaine dans `--origin` ; consultez [Configurer le reverse proxy et HTTPS](../../manual/operations/deployment/reverse-proxy.md). Sans proxy, utilisez `--host 0.0.0.0 --origin http://<server address>:<port>`.

## Fichiers et données

Tout se trouve dans `~/.nocoitam` :

- `compose.yml` : les deux conteneurs, réécrits à chaque exécution de l’installateur.
- `.env` : les paramètres de l’installateur et les mots de passe générés. Pour modifier un paramètre, relancez l’installateur avec l’option correspondante.
- `config/config.yml` : la configuration de NocoITAM, y compris les clés de chiffrement. Ce fichier est créé une seule fois et vous pouvez ensuite le modifier ; après toute modification, exécutez `docker compose -f ~/.nocoitam/compose.yml restart nocoitam`.
- `data/` : la base de données et les fichiers téléversés.
- `backups/` : des copies de `data/` effectuées avant le démarrage d’une nouvelle version (les trois plus récentes sont conservées).

Conservez `.env` et `config/config.yml` avec `data/` : ils contiennent le mot de passe de la base de données et les clés de chiffrement.

## Commandes courantes

```bash
docker compose -f ~/.nocoitam/compose.yml logs -f nocoitam   # suivre les journaux
docker compose -f ~/.nocoitam/compose.yml down               # arrêter
docker compose -f ~/.nocoitam/compose.yml up -d              # redémarrer
```

<span id="upgrade"></span>
## Mettre à jour

Relancez la même commande d’installation :

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh
```

Elle télécharge la dernière version, sauvegarde `~/.nocoitam/data/` dans `~/.nocoitam/backups/` et démarre la nouvelle version, qui met à jour la base de données au démarrage. Vos réglages, votre configuration et vos données sont conservés, tout comme les options fournies lors de la première installation.

Pour passer plutôt à une version précise, ajoutez `--version`, par exemple `| sh -s -- --version 1.0.0-beta.61`. L’installation reste alors sur cette version jusqu’à ce que vous relanciez l’installateur avec une autre option `--version` ; `--version latest` reprend le suivi des dernières versions.

Si vous avez modifié le code de NocoITAM, mettez à jour en suivant la procédure décrite dans [Mettre à jour et fusionner les évolutions amont](upgrading.md).

## Désinstaller

Exécutez la commande d’installation avec `--uninstall`. Cela supprime les conteneurs tout en conservant `~/.nocoitam` ; ajoutez `--purge` pour supprimer également les données et les réglages.
