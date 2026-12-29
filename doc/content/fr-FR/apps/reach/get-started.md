---
title: Prise en main
description: Installez NocoReach, créez un projet, configurez les modèles d’IA et les sources de données, connectez un agent local et terminez votre première tâche.
---

Pour découvrir l’application sans rien installer, ouvrez la [démo en ligne](https://solutions.nocobase.com/reach/). Vous êtes connecté automatiquement à un compte de démonstration et les données sont fictives. Pour utiliser NocoReach vous-même, installez-le comme indiqué ci-dessous. NocoReach est une application NocoBase 3 open source, dont le code est sur [GitHub](https://github.com/nocobase/NocoReach).

<span id="install"></span>
## Installer

### Installer avec Docker

C’est la méthode recommandée, aussi bien pour un essai que pour un usage réel. Sur un ordinateur ou un serveur disposant de Docker (Linux, macOS ou Windows sous WSL), une seule commande lance NocoReach avec PostgreSQL :

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh
```

Pour faire d’abord un essai, utilisez plutôt cette commande, qui ajoute les [données de démonstration](demo-data.md). Le premier démarrage prend quelques minutes, le temps de les générer. Ces données ne peuvent pas être supprimées : n’utilisez pas ce système pour un travail réel.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoReach/main/scripts/get-nocoreach/install.sh | sh -s -- --sample-data
```

Pour les autres options, l’accès depuis d’autres ordinateurs, la mise à jour et la désinstallation, consultez [Déployer avec Docker](docker.md).

<span id="run-from-the-source-code"></span>
### Exécuter depuis le code source

Exécutez NocoReach depuis son code source lorsque vous souhaitez modifier le code. Vous avez besoin de Node.js 24 ou version ultérieure et de pnpm 11 (exécutez `corepack enable`). Par défaut, les données sont stockées dans un fichier SQLite.

**Confier l’installation à un agent de code** : ouvrez Claude Code, Codex, Cursor ou un autre agent de code dans le dossier qui accueillera NocoReach, puis demandez-lui :

```text
Installe NocoReach depuis https://github.com/nocobase/NocoReach, définis la langue par défaut sur l’anglais, démarre-le avec les données de démonstration et suis ses fichiers AGENTS.md et README.
```

**Installer manuellement** : exécutez ces commandes dans un terminal, l’une après l’autre :

```bash
git clone https://github.com/nocobase/NocoReach.git
cd NocoReach
pnpm install
pnpm nocobase config init --dialect sqlite
APP_DEFAULT_LOCALE=en-US APP_SAMPLE_DATA=true pnpm dev
```

`APP_DEFAULT_LOCALE=en-US` définit la langue par défaut sur l’anglais, et `APP_SAMPLE_DATA=true` ajoute les données de démonstration au premier démarrage ; omettez cette variable pour démarrer sur une base de données neuve sans données de démonstration. Chacun peut passer l’interface en français dans le menu du compte.

Pour déployer sur un serveur depuis le code source, ou pour utiliser PostgreSQL ou MySQL, consultez [Déployer depuis le code source](deploy-from-source.md).

## Se connecter

- **Docker** : ouvrez l’adresse affichée à la fin par l’installateur, en général `http://127.0.0.1:13000/`, et connectez-vous avec le compte et le mot de passe indiqués : `admin` et un mot de passe généré.
- **Code source** : l’adresse figure sur la ligne du terminal commençant par `Local:`, en général `http://127.0.0.1:13000/main/`. Le nom d’utilisateur et le mot de passe se trouvent sous `users.initialAdmin` dans `config.yml` ; le nom d’utilisateur par défaut est `nocobase`.

Si le port 13000 est occupé, un autre port est utilisé automatiquement.

## Créer un projet

Un projet correspond à un site web ou à un produit, avec ses propres sources de données, son analyse quotidienne, ses opportunités et ses tâches.

1. Cliquez sur le nom du projet en haut de la page et choisissez **Ajouter un projet**.
2. Saisissez le **Nom du projet** et l’**URL du site web**, puis choisissez la **Langue du contenu généré par l’IA**. L’analyse quotidienne, les opportunités, les documents des tâches et la mémoire du projet sont tous rédigés dans cette langue.
3. Cliquez sur **Créer et connecter les données**.

![La boîte de dialogue d’ajout d’un projet, avec son nom, l’URL du site et la langue du contenu généré par l’IA](https://static-docs.nocobase.com/v3/apps/reach/en/new-project.webp)

## Configurer les modèles d’IA

L’analyse quotidienne, l’édition et les suggestions, ainsi que le panneau de conversation utilisent des modèles cloud, que vous payez à l’usage auprès de leur fournisseur.

1. Ouvrez **Équipe d’agents IA › Agent** et cliquez sur **Connecter un service de modèles**.
2. Choisissez un fournisseur, collez la clé API et enregistrez une fois le test réussi.

Les trois fonctionnent aussitôt. Pour attribuer un autre modèle à l’un d’eux, cliquez sur **Paramètres** à côté ; consultez [Gestion des agents](agents.md#model-services).

<span id="connect-your-first-data-source"></span>
## Connecter votre première source de données

Ouvrez **Paramètres › Sources de données**. Il y a trois façons de commencer :

- **Trouver des sources de données sur votre site web** : saisissez l’adresse de votre site et cliquez sur **Découvrir des données**. NocoReach lit la page d’accueil et ses liens, répertorie le site de documentation, le dépôt GitHub et le forum qu’il trouve, puis les connecte après votre confirmation.
- **Utiliser un agent sur votre ordinateur** : cliquez sur **Copier les instructions pour votre agent** et collez-les dans Claude Code ou Codex sur votre ordinateur. L’agent présente un plan de connexion et connecte le tout après votre confirmation. Les autorisations et les jetons restent à saisir par vous-même dans le navigateur.
- **Une par une** : choisissez une source de données sur la page et cliquez sur **Connecter**.

Commencez par **Contenu du site** et [Google](google.md). La première ne demande qu’une adresse ; la seconde fournit les données de trafic et de recherche, base de la plupart des analyses. Pour les autres, consultez [Vue d’ensemble des sources de données](connections.md).

Une fois les données synchronisées, cliquez sur **Actualiser l’analyse** dans **Enseignements** pour lancer la première analyse. Elle s’exécute ensuite chaque jour à 09:00.

## Connecter un agent local

Les tâches comme rédiger un article ou modifier le site sont réalisées par Claude Code ou Codex sur votre ordinateur ou votre serveur, avec le compte qui y est connecté.

1. Sur un ordinateur qui reste allumé et en ligne, installez Claude Code ou Codex et connectez-vous.
2. Ouvrez **Équipe d’agents IA › Agent**, cliquez sur **Ajouter un environnement d’exécution** et exécutez la commande affichée sur cet ordinateur.
3. Lorsque l’environnement d’exécution est en ligne, activez l’agent local et définissez-le comme agent par défaut du projet.

Pour que les agents puissent modifier votre site, connectez aussi **Code source du site (dépôt Git)** dans **Sources de données** ; pour publier des articles dans un CMS, connectez **CMS du blog**. Consultez [Destinations de publication](publishing-targets.md).

## Terminer votre première tâche

1. Ouvrez **Opportunités**, choisissez-en une et lisez son potentiel de croissance et ses éléments probants.
2. Cliquez sur **Confier à l’agent**. NocoReach crée la tâche et ouvre sa page, où le cahier des charges et les éléments probants sont déjà remplis.
3. Vérifiez le cahier des charges, la procédure et les pages à modifier, puis cliquez sur **Démarrer**.
4. Lorsque l’agent a terminé, la tâche passe à **À confirmer** et vous recevez une notification. Vérifiez le résultat, puis modifiez-le directement, demandez des modifications ou approuvez-le.
5. Une fois approuvées, les modifications sont fusionnées et mises en ligne, ou l’article est enregistré comme brouillon dans votre CMS. NocoReach compare les données avant et après aux jours 7 et 28 ; consultez [Résultats](results.md).
