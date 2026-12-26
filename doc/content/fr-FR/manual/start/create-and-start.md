---
title: Créer et démarrer une application
metaDescription: Installez Node.js 24+, pnpm, Git et l'agent de code de votre choix, puis créez et démarrez localement votre première application NocoBase en quelques minutes.
---

Les étapes ci-dessous créent une application NocoBase locale à partir du modèle Community par défaut et de SQLite. Pour utiliser PostgreSQL, MySQL ou une autre base de données, demandez-le simplement à votre agent de code ; pour les éditions Professional ou Enterprise, connectez-vous d'abord au **NocoBase Customer Portal** afin de récupérer vos identifiants de licence.

## Prérequis

Vous avez besoin de **Node.js 24+**, **pnpm 11.11+**, **Git** et de n'importe quel **agent de code** connecté. Exécutez toutes les commandes dans un shell de type Unix.

### Windows (WSL)

NocoBase ne prend pas en charge le développement directement dans Windows PowerShell ou cmd. Installez WSL depuis une fenêtre PowerShell ouverte en tant qu'administrateur, redémarrez lorsque cela vous est demandé, puis ouvrez **Ubuntu**. Conservez l'ensemble de vos outils, commandes, dépôts et sessions d'agent de code dans WSL :

```powershell
wsl --install
```

### Node.js, pnpm et Git

Installez Node.js 24 avec [nvm](https://github.com/nvm-sh/nvm) ou [fnm](https://github.com/Schniz/fnm), puis installez pnpm :

```bash
nvm install 24
npm install -g pnpm@11.11
```

Installez Git (`git --version` sur macOS, ou `sudo apt install git` sur Linux / WSL) et configurez votre identité d'auteur :

```bash
git config --global user.name "Votre nom"
git config --global user.email "vous@example.com"
```

### Agent de code

Utilisez l'agent de code dont vous avez déjà l'habitude — Claude Code, Codex, OpenCode, Cursor ou tout autre outil. NocoBase ne vous lie à aucun outil ni modèle particulier : chaque agent lit automatiquement le fichier `AGENTS.md` et les Skills du projet.

## Créer et démarrer

Choisissez l'une des deux méthodes ci-dessous.

### Avec un agent de code (recommandé)

Ouvrez votre agent de code dans un répertoire vide et envoyez-lui ce prompt (vous pouvez au préalable installer la Skill globale de création via `npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g`) :

```prompt
Lis https://docs.nocobase.com/fr-FR/manual/start/create-and-start/ et crée une application NocoBase 3 locale dans ce répertoire avec le modèle par défaut et SQLite. Démarre-la puis partage l'URL locale et les identifiants de connexion initiaux.
```

L'agent vérifie votre environnement, initialise le projet et sa configuration, lance le serveur et vous renvoie l'URL locale ainsi que les identifiants de connexion.

### Avec la CLI

Exécutez ces commandes dans le répertoire parent de votre projet :

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

- Tant que NocoBase 3 est en bêta, `PNPM_CONFIG_MINIMUM_RELEASE_AGE=0` ne s'applique qu'à cette commande afin d'autoriser pnpm à installer les versions fraîchement publiées. Passez `--template pro` ou `--template enterprise` pour les modèles commerciaux.
- `config init` crée `config.yml` ainsi que votre clé de chiffrement (exclue de Git) ; `config check` valide la configuration ; `pnpm dev` démarre le serveur de développement et affiche l'URL locale.

## Première connexion

Ouvrez l'URL affichée dans votre navigateur (par défaut `http://127.0.0.1:13000/main/` — **conservez bien le `/main/` final**) et connectez-vous avec le compte administrateur initial :

- Nom d'utilisateur : `nocobase`
- Mot de passe : `admin123`

![Écran d'accueil par défaut de l'application après la première connexion](https://static-docs.nocobase.com/v3/manual/start/home-v2.webp)

> [!TIP] Avant de partager ou de déployer
> Modifiez le mot de passe administrateur par défaut dans **Personal settings** avant d'exposer l'application à d'autres utilisateurs, et conservez `secrets.keys` dans `config.yml` en lieu sûr.

**Terminé lorsque** : vous êtes connecté avec succès et vous voyez la page d'accueil ainsi que la barre de navigation gauche.

## Étapes suivantes

- Découvrez les quatre zones de l'interface applicative : [Interface de l'application](app-interface.md)
- Développez votre première fonctionnalité métier avec un agent de code : [Développer votre première fonctionnalité métier](first-feature.md)
