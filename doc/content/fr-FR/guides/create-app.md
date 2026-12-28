---
title: Créer l'application
metaDescription: "Demandez à l'agent de créer une application NocoBase avec SQLite dans un répertoire vide, connectez-vous, découvrez les fichiers AGENTS.md, rules, skills et App foundation fournis, puis effectuez le premier commit Git."
---

Cette page crée l'application ITAM `itam-lite`. Toutes les étapes suivantes poursuivent le développement sur cette base.

## 1. Installer la Skill de création d'applications

```bash
npx skills@latest add nocobase/skills-v3 --skill nocobase-create-app -g
```

Sélectionnez l'outil de code que vous utilisez lorsque cela vous est demandé. Cette Skill sert uniquement à créer l'application ; une fois celle-ci créée, les Skills de développement livrées avec le projet prennent le relais.

## 2. Demander à l'agent de créer l'application

Créez un répertoire vide `itam-lite` et ouvrez-y une session avec votre agent de code :

```prompt
Crée une application NocoBase 3 dans le répertoire courant avec SQLite comme base de données. Une fois démarrée, donne-moi l'URL et le compte de connexion.
```

L'agent vérifie les versions de Node.js et de pnpm, crée le projet, installe les dépendances, génère la configuration, puis démarre l'application et vous communique l'URL (par exemple `http://127.0.0.1:13000/main/`) ainsi que le compte de connexion. Pour créer l'application manuellement ou en cas de difficulté, consultez [Créer et démarrer l'application](../getting-started/develop-your-first-app.md#create-and-start-the-application) dans la documentation Core.

Connectez-vous avec `nocobase` / `admin123` pour afficher la page d'accueil.

![La page d'accueil après connexion](https://static-docs.nocobase.com/20261030-itam-lite-create-app-home.webp)

## 3. Quatre éléments clés dans le projet

| Emplacement | Rôle | Maintenu par |
| --- | --- | --- |
| `AGENTS.md` | Les règles et l'index que l'agent lit avant d'entreprendre tout travail : où placer le code, quelles capacités réutiliser directement depuis les plugins | Humains et agents ; à garder concis |
| `.agents/rules/` | Les conventions propres à cette application, telles que les règles métier et le nommage | Humains et agents ; committé avec le code |
| `.agents/skills/` | Les Skills de développement synchronisées depuis les dépendances, alignées sur les versions installées | Synchronisé automatiquement ; ne pas modifier manuellement |
| App foundation | La page **System settings › App foundation**, qui recense les capacités Core utilisées par l'application | NocoBase |

Ouvrez maintenant **App foundation** : vous y retrouvez des capacités telles que la modélisation de données, les utilisateurs et organisations, les permissions, les notifications ainsi que les workflows et validations. Lorsque vous construirez le registre des équipements, les demandes d'équipement avec approbation puis les rôles et permissions, l'agent s'appuiera directement dessus au lieu de tout réécrire.

![App foundation](https://static-docs.nocobase.com/20261030-itam-lite-create-app-foundation.webp)

## 4. Premier commit

```prompt
Initialise un dépôt Git et effectue le premier commit.
```

`config.yml` (qui contient des secrets), la base de données SQLite, `node_modules/` et `.agents/skills/` sont déjà exclus par `.gitignore`. À partir de maintenant, l'agent effectuera un commit après chaque étape.

**Terminé lorsque** : vous affichez la page d'accueil après vous être connecté en tant qu'administrateur et `git log` montre le premier commit.
