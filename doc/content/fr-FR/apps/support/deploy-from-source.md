---
title: "Déployer depuis le code source"
description: "Compilez NocoSupport depuis son code source et déployez-le sur un serveur, configurez l’administrateur, les clés de chiffrement et l’adresse publique, et exécutez-le sur PostgreSQL ou MySQL."
---

Déployez depuis le code source lorsque vous avez modifié le code de NocoSupport. Sinon, [Déployer avec Docker](docker.md) est plus simple.

## Compiler et déployer

Déployez NocoSupport comme n’importe quelle autre application NocoBase ; consultez [Vue d'ensemble du déploiement en production](../../manual/operations/deployment/overview.md). La méthode recommandée est [Déployer avec PM2 (app-installer)](../../manual/operations/deployment/pm2.md) ; derrière Nginx ou un autre proxy, consultez [Configurer le reverse proxy et HTTPS](../../manual/operations/deployment/reverse-proxy.md). Vous pouvez également confier cette opération à un agent de code.

Une installation destinée à un usage réel démarre sur une base de données neuve sans données de démonstration : ne définissez donc pas `APP_SAMPLE_DATA`. Pour fonctionner sur PostgreSQL ou MySQL, configurez la base avant de compiler ; consultez [Utiliser PostgreSQL ou MySQL](#use-postgresql-or-mysql).

<span id="configure-before-going-live"></span>
## Configurer avant la mise en service

Avant le premier démarrage, définissez ces paramètres dans le fichier `config.yml` de l’application ou via les variables d’environnement correspondantes :

- **Langue par défaut** (`i18n.defaultLocale`, ou `APP_DEFAULT_LOCALE`) : la langue affichée par défaut aux nouveaux membres. Elle est réglée sur l’anglais sauf indication contraire, par exemple `zh-CN` pour le chinois simplifié.
- **Administrateur initial** (`users.initialAdmin`, ou `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` et `INITIAL_ADMIN_PASSWORD`) : le compte utilisé lors de la première connexion. Remplacez le mot de passe d’exemple.
- **Clés de chiffrement** (`secrets.keys`, ou `SECRETS_KEYS`) : NocoSupport les utilise pour chiffrer les clés de modèles, les mots de passe de boîtes mail et les identifiants de connexion aux plateformes qu’il enregistre. Définissez-les avant la mise en service, sauvegardez-les en lieu sûr et conservez-les inchangées lors des mises à jour. En cas de perte, ces identifiants devront être saisis de nouveau.
- **Adresse publique** (`app.publicOrigin`, ou `APP_PUBLIC_ORIGIN`) : l’adresse à laquelle les utilisateurs accèdent au système, sans chemin. Sans ce paramètre, l’enregistrement depuis le navigateur est refusé ; les liens vers les articles du Help center dans les réponses et les adresses de rappel de chaque plateforme en dépendent également.

La récupération de mot de passe sur le portail client, les e-mails de notification et les fonctionnalités similaires nécessitent un service de messagerie capable d’envoyer des e-mails, configuré sous `mail.providers` dans `config.yml`.

<span id="use-postgresql-or-mysql"></span>
## Utiliser PostgreSQL ou MySQL

NocoSupport stocke ses données dans SQLite par défaut et fonctionne également avec PostgreSQL et MySQL (MariaDB utilise le pilote MySQL). Choisissez la base de données avant le premier démarrage : la changer par la suite ne transfère pas les données, et la nouvelle base démarre vide.

1. Créez une base de données vide et un compte autorisé à y créer des tables. Pour MySQL, utilisez le jeu de caractères `utf8mb4`.
2. Dans le dossier NocoSupport, générez la configuration pour cette base de données :

   ```bash
   pnpm nocobase config init --dialect postgres   # ou mysql
   ```

   Une compilation embarque les pilotes SQLite et PostgreSQL ; pour MySQL, cette commande déplace également son pilote dans les dépendances embarquées par la compilation. Si `config.yml` existe déjà, `--force` le remplace ainsi que ses clés de chiffrement : effectuez donc cette étape avant d’enregistrer des clés.
3. Renseignez la connexion dans `config.yml` comme indiqué dans [Connexions et dialectes de base de données](../../develop/app/database/connections-and-dialects.md#postgresql), puis vérifiez-la avec `pnpm nocobase config check`. Sur un serveur, les variables d’environnement `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` et `DB_PASSWORD` prévalent sur `config.yml`.
4. Démarrez NocoSupport, ou compilez-le et déployez-le. Le premier démarrage crée les tables.
