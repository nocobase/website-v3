---
title: "Démarrer"
description: "Démarrez avec NocoSupport : essayez la démo en ligne, installez-le avec Docker ou depuis le code source, puis configurez-le pour votre équipe support."
---

Pour découvrir NocoSupport sans rien installer, ouvrez la [démo en ligne](https://solutions.nocobase.com/support/). Elle vous connecte à un compte de démonstration ; les données sont fictives et ne peuvent pas être modifiées. Pour héberger vous-même NocoSupport, installez-le en suivant les instructions ci-dessous. NocoSupport est une application NocoBase 3 open source dont le code est disponible sur [GitHub](https://github.com/nocobase/NocoSupport).

<span id="install"></span>
## Installer

### Installer avec Docker

C’est la méthode recommandée, aussi bien pour essayer NocoSupport que pour l’utiliser en production. Sur un ordinateur ou un serveur disposant de Docker (Linux, macOS ou Windows sous WSL), une seule commande lance NocoSupport avec PostgreSQL :

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh
```

Pour faire un essai, ajoutez plutôt les données de démonstration : l’équipe support d’un éditeur de logiciels fictif avec ses clients, des tickets issus de chaque canal, des tâches, des validations et des articles de base de connaissances ; consultez [Données de démonstration](demo-data.md). Ces données ne peuvent pas être supprimées : n’utilisez pas cette installation pour un usage réel.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoSupport/main/scripts/get-nocosupport/install.sh | sh -s -- --sample-data
```

La langue par défaut est l’anglais, y compris pour les données de démonstration. Ajoutez `--lang zh-CN` pour le chinois simplifié. Pour les autres options, l’accès depuis d’autres ordinateurs, la mise à jour et la désinstallation, consultez [Déployer avec Docker](docker.md).

<span id="run-from-the-source-code"></span>
### Exécuter depuis le code source

Exécutez NocoSupport depuis son code source lorsque vous souhaitez modifier le code. Vous avez besoin de Node.js 24 ou version ultérieure et de pnpm 11 (exécutez `corepack enable`) ; par défaut, les données sont stockées dans un fichier SQLite.

**Confier l’installation à un agent de code** : ouvrez Claude Code, Codex, Cursor ou un autre agent de code dans le dossier qui accueillera NocoSupport, puis demandez-lui :

```text
Installe NocoSupport depuis https://github.com/nocobase/NocoSupport, définis la langue par défaut sur l’anglais, démarre-le avec les données de démonstration et suis ses fichiers AGENTS.md et README.
```

Il clone le dépôt, installe les dépendances, génère la configuration et démarre NocoSupport avec les données de démonstration.

**Installer manuellement** : exécutez ces commandes dans un terminal, l’une après l’autre :

```bash
git clone https://github.com/nocobase/NocoSupport.git
cd NocoSupport
pnpm install
pnpm nocobase config init --dialect sqlite
APP_SAMPLE_DATA=true pnpm dev
```

`APP_SAMPLE_DATA=true` ajoute les données de démonstration au premier démarrage ; omettez cette variable pour démarrer sur une base de données vierge sans données de démonstration. La langue par défaut est l’anglais, et les données de démonstration sont rédigées en anglais. Pour le chinois simplifié, exécutez `pnpm nocobase config set i18n.defaultLocale=zh-CN` avant votre premier lancement de `pnpm dev` : ce paramètre ne prend effet qu’au premier démarrage, et les données de démonstration sont alors générées en chinois simplifié.

Pour le déployer sur un serveur depuis le code source, ou l’exécuter avec PostgreSQL ou MySQL, consultez [Déployer depuis le code source](deploy-from-source.md).

## Se connecter

- **Docker** : ouvrez l’adresse affichée à la fin par l’installateur, en général `http://127.0.0.1:13000/`, et connectez-vous avec le compte et le mot de passe indiqués : `admin` et un mot de passe généré.
- **Code source** : l’agent de code vous indique l’adresse ; si vous avez effectué l’installation manuellement, elle figure sur la ligne du terminal commençant par `Local:`, en général `http://127.0.0.1:13000/main/`. Connectez-vous avec le nom d’utilisateur `nocobase` et le mot de passe `admin123`.

Si le port 13000 est occupé, un autre port est utilisé. Avec les données de démonstration, vous pouvez également vous connecter en tant que membre de l’équipe support de démonstration, ou ouvrir le portail client en tant que client ; consultez [Données de démonstration](demo-data.md).

<span id="set-up-ai-models"></span>
## Configurer les modèles d’IA

L’Agent nécessite un service de modèle. Aucun autre composant n’en a besoin.

1. Dans **System settings › AI › Models**, ajoutez un service de modèle et saisissez sa clé, par exemple DeepSeek, OpenAI, Claude, Gemini ou Qwen.
2. Ouvrez **Agent** dans la barre latérale, choisissez un modèle et enregistrez.

L’Agent est activé par défaut et commence à travailler dès que vous sélectionnez un modèle. Le contenu des tickets est envoyé au fournisseur du modèle choisi. Pour connaître le rôle de chaque capacité, consultez [La page Agent](agents.md).

## Avant de passer en utilisation réelle

Une installation destinée à un usage réel s’exécute sur un serveur avec une base de données neuve et sans données de démonstration. Ce que vous avez configuré sur votre ordinateur personnel n’est pas transféré : effectuez donc les étapes suivantes sur le serveur, après y avoir [configuré les modèles d’IA](#set-up-ai-models).

### Configurer les services et les règles

1. Dans **System settings › Service catalog**, définissez les horaires ouvrés et les objectifs pour chaque priorité en fonction des services que vous vendez, puis choisissez un service par défaut ; consultez [Services et SLA](services-and-sla.md).
2. Créez les tags que vous utilisez souvent dans **Tags**, et définissez à qui sont attribués les nouveaux tickets dans **Assignment rules** ; consultez [Configuration métier](settings.md).
3. Dans **System settings › Ticket rules**, ajustez le délai de réouverture ainsi que le rappel et la fermeture automatique des tickets en attente du client ; consultez [Règles de tickets](ticket-rules.md).
4. Dans **Agent** dans la barre latérale, rédigez **Background** : votre entreprise, vos produits et éditions, vos politiques de service, etc. L’Agent s’y réfère lorsqu’il travaille pour votre équipe ; consultez [La page Agent](agents.md#basics).

### Ajouter des membres

NocoSupport ne propose pas d’auto-inscription. Dans **System settings › Users**, créez des comptes pour votre équipe support ou envoyez des invitations, et attribuez à chacun le rôle **Agent** ou **Supervisor** ; consultez [Rôles et permissions](roles-and-permissions.md).

### Enregistrer vos clients

Créez les entreprises et les contacts dans **Customers** dans la barre latérale, puis enregistrez les services souscrits par chaque entreprise et leur période de validité dans l’onglet **Services** de l’entreprise ; consultez [Entreprises et contacts](customers.md). Pour permettre aux clients de soumettre et suivre leurs tickets en ligne, activez **Portal sign-in** sur le contact ; consultez [Portail client](customer-portal.md).

### Connecter les canaux

Dans **System settings › Connections**, connectez votre boîte mail de support, le formulaire web, chaque plateforme de messagerie et l’API ; consultez [Canaux et liaison de groupes](channels.md). Un groupe ou une discussion sur une plateforme de messagerie doit être lié à une entreprise avant que ses messages ne deviennent des tickets de cette entreprise.

### Préparer la base de connaissances

Rédigez des articles d’aide dans **Knowledge** dans la barre latérale, ou importez la documentation produit dont vous disposez déjà dans **External documents** ; consultez [Base de connaissances](knowledge.md). Les brouillons de réponse comme les réponses automatiques s’appuient sur ce contenu.
