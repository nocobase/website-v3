---
title: Déployer depuis le code source
description: Compilez NocoReach depuis son code source et déployez-le sur un serveur, définissez l’administrateur, les clés de chiffrement et l’adresse d’accès, et utilisez PostgreSQL ou MySQL.
---

Déployez depuis le code source lorsque vous avez modifié le code de NocoReach. Sinon, [Déployer avec Docker](docker.md) est plus simple.

## Compiler et déployer

NocoReach se déploie comme toute autre application NocoBase ; consultez [Vue d’ensemble du déploiement en production](../../manual/operations/deployment/overview.md). La méthode recommandée est [Déployer avec PM2 (app-installer)](../../manual/operations/deployment/pm2.md) ; derrière Nginx ou un autre proxy, consultez [Configurer le reverse proxy et HTTPS](../../manual/operations/deployment/reverse-proxy.md). Vous pouvez aussi confier ce travail à un agent de code.

Un système destiné à un usage réel démarre sur une base de données neuve sans données de démonstration : ne définissez donc pas `APP_SAMPLE_DATA`.

NocoReach s’exécute dans un seul processus d’application. Ne démarrez pas plusieurs processus sur une même base de données, même avec PostgreSQL ou MySQL.

## Configurer avant la mise en service

Définissez ces éléments dans le fichier `config.yml` de l’application ou par les variables d’environnement correspondantes :

- **Administrateur initial** (`users.initialAdmin`, ou `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` et `INITIAL_ADMIN_PASSWORD`) : le compte utilisé pour la première connexion. Remplacez le mot de passe d’exemple.
- **Clés de chiffrement** (`secrets.keys`, ou `SECRETS_KEYS`) : NocoReach s’en sert pour chiffrer les identifiants qu’il stocke, comme les clés de modèles, l’autorisation Google et les jetons des sources de données. Définissez-les avant la mise en service et conservez-les telles quelles lors des mises à niveau.
- **Adresse d’accès** (`APP_PUBLIC_ORIGIN` et `APP_BASE_PATH`) : le domaine et le chemin réellement utilisés. L’adresse de rappel de l’autorisation Google en est déduite, et les agents locaux se connectent par elle.

Le serveur doit pouvoir joindre les sources de données que vous connectez. S’il doit passer par un proxy, consultez [Proxy et accès sortant](projects-network-schedules.md#proxy-and-outbound-access).

## Utiliser PostgreSQL ou MySQL

NocoReach stocke ses données dans SQLite par défaut et fonctionne aussi avec PostgreSQL et MySQL. Les tests de base de données du dépôt utilisent PostgreSQL 16 et MySQL 8.4. Choisissez la base avant le premier démarrage : en changer plus tard ne déplace pas les données, et la nouvelle base est vide.

1. Créez une base de données vide et un compte autorisé à y créer des tables. Pour MySQL, utilisez le jeu de caractères `utf8mb4`.
2. Dans le répertoire de NocoReach, générez la configuration pour cette base :

   ```bash
   pnpm nocobase config init --dialect postgres   # ou mysql
   ```

   Si `config.yml` existe déjà, ne le générez pas de nouveau : changez uniquement la connexion à la base et gardez les `secrets.keys` d’origine.
3. Renseignez la connexion dans `config.yml` comme indiqué dans [Configuration de la connexion à la base de données](../../develop/app/database/connections-and-dialects.md#postgresql), puis vérifiez-la avec `pnpm nocobase config check`. Sur un serveur, les variables d’environnement `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` et `DB_SSL` remplacent les valeurs de `config.yml`.
4. Démarrez NocoReach, ou compilez-le et déployez-le. Les tables sont créées au premier démarrage.

La version compilée comprend les pilotes SQLite et PostgreSQL. Pour MySQL, vérifiez avant la compilation que `@nocobase/db-mysql` figure sous `dependencies` dans `package.json`, et pas seulement sous `devDependencies`.
