---
title: "Démarrer"
description: "Démarrez avec NocoCRM : essayez la démo en ligne, installez-le avec Docker ou depuis le code source, puis configurez-le pour votre équipe."
---

Pour découvrir NocoCRM sans rien installer, ouvrez la [démo en ligne](https://solutions.nocobase.com/crm/). Elle vous connecte à un compte de démonstration ; les données sont fictives et ne peuvent pas être modifiées. Pour héberger vous-même NocoCRM, installez-le comme indiqué ci-dessous. NocoCRM est une application NocoBase 3 open source dont le code est disponible sur [GitHub](https://github.com/nocobase/NocoCRM).

<span id="install"></span>
## Installer

### Installer avec Docker

C’est la méthode recommandée, aussi bien pour essayer NocoCRM que pour l’utiliser en production. Sur un ordinateur ou un serveur disposant de Docker (Linux, macOS ou Windows sous WSL), une seule commande lance NocoCRM avec PostgreSQL :

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoCRM/main/scripts/get-nococrm/install.sh | sh
```

Pour faire un essai, ajoutez plutôt les données de démonstration : une équipe commerciale fictive avec ses clients, opportunités, tâches et validations ; consultez [Données de démonstration](demo-data.md). Ces données ne peuvent pas être supprimées : n’utilisez pas cette installation pour un usage réel.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoCRM/main/scripts/get-nococrm/install.sh | sh -s -- --sample-data
```

Pour les autres options, l’accès depuis d’autres ordinateurs, la mise à jour et la désinstallation, consultez [Déployer avec Docker](docker.md).

<span id="run-from-the-source-code"></span>
### Exécuter depuis le code source

Exécutez NocoCRM depuis son code source lorsque vous souhaitez modifier le code. Vous avez besoin de Node.js 24 ou version ultérieure et de pnpm 11 (exécutez `corepack enable`) ; par défaut, les données sont stockées dans un fichier SQLite.

**Confier l’installation à un agent de code** : ouvrez Claude Code, Codex, Cursor ou un autre agent de code dans le dossier qui accueillera NocoCRM, puis demandez-lui :

```text
Installe NocoCRM depuis https://github.com/nocobase/NocoCRM, définis la langue par défaut sur l’anglais, démarre-le avec les données de démonstration et suis ses fichiers AGENTS.md et README.
```

Il clone le dépôt, installe les dépendances, génère la configuration et démarre NocoCRM avec les données de démonstration.

**Installer manuellement** : exécutez ces commandes dans un terminal, l’une après l’autre :

```bash
git clone https://github.com/nocobase/NocoCRM.git
cd NocoCRM
pnpm install
pnpm nocobase config init --dialect sqlite
APP_DEFAULT_LOCALE=en-US APP_SAMPLE_DATA=true pnpm dev
```

`APP_DEFAULT_LOCALE=en-US` définit la langue par défaut sur l’anglais, et `APP_SAMPLE_DATA=true` charge les données de démonstration au premier démarrage ; omettez cette variable pour démarrer sur une base de données vierge sans données de démonstration.

Pour le déployer sur un serveur depuis le code source, ou l’exécuter avec PostgreSQL ou MySQL, consultez [Déployer depuis le code source](deploy-from-source.md).

## Se connecter

- **Docker** : ouvrez l’adresse affichée à la fin par l’installateur, en général `http://127.0.0.1:13000/`, et connectez-vous avec le compte et le mot de passe indiqués : `admin` et un mot de passe généré.
- **Code source** : l’agent de code vous indique l’adresse ; si vous avez effectué l’installation manuellement, elle figure sur la ligne du terminal commençant par `Local:`, en général `http://127.0.0.1:13000/main/`. Connectez-vous avec le nom d’utilisateur `nocobase` et le mot de passe `admin123`.

Si le port 13000 est occupé, un autre port est utilisé. Avec les données de démonstration, vous pouvez également vous connecter en tant que l’un des quatre commerciaux de démonstration ; consultez [Données de démonstration](demo-data.md).

<span id="set-up-ai-models"></span>
## Configurer les modèles d’IA

Les fonctionnalités d’IA de NocoCRM nécessitent un service de modèle. Une nouvelle installation n’en comporte aucun : commencez donc par en ajouter un dans **System settings › AI › Model services**.

![La page Model services avec un service DeepSeek configuré](https://static-docs.nocobase.com/v3/apps/crm/models.webp)

Ouvrez ensuite **AI › Agents** :

- Dans **Settings** du **Sales Expert**, sélectionnez les **Available models**. Au moins un modèle est requis, faute de quoi personne ne pourra démarrer de conversation.
- Un Agent en arrière-plan sans modèle sélectionné utilise le premier modèle des services de modèles. Pour en utiliser un autre, choisissez-le dans **Settings** sur la page de cet Agent.

## Avant de passer en utilisation réelle

Une installation destinée à un usage réel s’exécute sur un serveur avec une base de données neuve et sans données de démonstration. Ce que vous avez configuré sur votre ordinateur personnel n’est pas transféré : effectuez donc les étapes suivantes sur le serveur.

### Décrire votre activité

1. Dans **System settings › Business settings**, définissez la devise, le fuseau horaire métier et la langue de travail de l’IA, et ajustez si nécessaire les délais de rappel et d’inactivité des fiches ; consultez [Paramètres métier](settings.md).
2. Dans **System settings › AI › Business guidance**, décrivez votre entreprise : ce que vous vendez, vos éditions et tarifs, ainsi que vos clients cibles. Les Agents n’annoncent jamais à un client un prix qui ne figure pas ici ; consultez [Consignes métier](agents.md#business-guidance).
3. Pour enregistrer des informations clients pour lesquelles NocoCRM ne dispose pas de champ natif, ajoutez des [champs personnalisés](custom-fields.md).

### Ajouter des membres

Dans **System settings › Users**, créez ou invitez des membres et attribuez-leur le rôle **Salesperson** ou **Sales manager**. Les responsables commerciaux tranchent les validations, il vous en faut donc au moins un ; consultez [Rôles et permissions](roles-and-permissions.md#add-members-and-assign-roles).

### Connecter les boîtes mail

Chaque membre connecte sa propre boîte mail dans **Communication › Mailboxes**. Une fois connectée, les e-mails échangés avec les clients apparaissent sur les fiches concernées et les Agents les consultent lorsqu’ils assurent le suivi ; consultez [Messagerie](mail.md).

### Importer des données

Pour intégrer vos clients existants, [importez des fichiers CSV](import-and-export.md) de leads, entreprises, contacts et opportunités.

Dès que les membres commencent à créer des leads et à consigner leur activité, les suggestions de [Lead follow-up](lead-follow-up.md) et [Opportunity follow-up](opportunity-follow-up.md) apparaissent dans [To decide](inbox.md).
