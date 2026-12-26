---
title: "Démarrer"
description: "Démarrez avec NocoITAM : essayez la démo en ligne, installez-le avec Docker ou depuis le code source, puis configurez-le pour votre équipe IT."
---

Pour découvrir NocoITAM sans rien installer, ouvrez la [démo en ligne](https://solutions.nocobase.com/itam/). Elle vous connecte à un compte de démonstration ; les données sont fictives et ne peuvent pas être modifiées. Pour héberger vous-même NocoITAM, installez-le comme indiqué ci-dessous. NocoITAM est une application NocoBase 3 open source dont le code est disponible sur [GitHub](https://github.com/nocobase/NocoITAM).

<span id="install"></span>
## Installer

### Installer avec Docker

C’est la méthode recommandée, aussi bien pour essayer NocoITAM que pour l’utiliser en production. Sur un ordinateur ou un serveur disposant de Docker (Linux, macOS ou Windows sous WSL), une seule commande lance NocoITAM avec PostgreSQL :

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh
```

Pour faire un essai, ajoutez plutôt les données de démonstration : une entreprise fictive d’une quarantaine de collaborateurs avec ses équipements, son stock, ses licences, ses bons de commande, réparations, audits et mises au rebut, ainsi que des plateformes Intune et Jamf de démonstration ; consultez [Données de démonstration](demo-data.md). Ces données ne peuvent pas être supprimées : n’utilisez pas cette installation pour un usage réel.

```bash
curl -fsSL https://raw.githubusercontent.com/nocobase/NocoITAM/main/scripts/get-nocoitam/install.sh | sh -s -- --sample-data
```

Pour les autres options, l’accès depuis d’autres ordinateurs, la mise à jour et la désinstallation, consultez [Déployer avec Docker](docker.md).

<span id="run-from-the-source-code"></span>
### Exécuter depuis le code source

Exécutez NocoITAM depuis son code source lorsque vous souhaitez modifier le code. Vous avez besoin de Node.js 24 ou version ultérieure et de pnpm 11 (exécutez `corepack enable`) ; par défaut, les données sont stockées dans un fichier SQLite.

**Confier l’installation à un agent de code** : ouvrez Claude Code, Codex, Cursor ou un autre agent de code dans le dossier qui accueillera NocoITAM, puis demandez-lui :

```text
Installe NocoITAM depuis https://github.com/nocobase/NocoITAM, définis la langue par défaut sur l’anglais, démarre-le avec les données de démonstration et suis ses fichiers AGENTS.md et README.
```

Il clone le dépôt, installe les dépendances, génère la configuration et démarre NocoITAM avec les données de démonstration.

**Installer manuellement** : exécutez ces commandes dans un terminal, l’une après l’autre :

```bash
git clone https://github.com/nocobase/NocoITAM.git
cd NocoITAM
pnpm install
pnpm nocobase config init --dialect sqlite
pnpm nocobase config set i18n.defaultLocale=en-US
APP_SAMPLE_DATA=true pnpm dev
```

`i18n.defaultLocale=en-US` définit la langue par défaut sur l’anglais : les catégories, emplacements, départements, consignes métier et données de démonstration initiaux sont rédigés en anglais, avec le dollar américain et le fuseau horaire de la côte est des États-Unis. Ce réglage ne s’applique que lors de la création de la base de données, au premier démarrage. `APP_SAMPLE_DATA=true` charge les données de démonstration au premier démarrage ; omettez cette variable pour démarrer sur une base de données vierge sans données de démonstration.

Pour le déployer sur un serveur depuis le code source, ou l’exécuter avec PostgreSQL ou MySQL, consultez [Déployer depuis le code source](deploy-from-source.md).

## Se connecter

- **Docker** : ouvrez l’adresse affichée à la fin par l’installateur, en général `http://127.0.0.1:13000/`, et connectez-vous avec le compte et le mot de passe indiqués : `admin` et un mot de passe généré.
- **Code source** : l’agent de code vous indique l’adresse ; si vous avez effectué l’installation manuellement, elle figure sur la ligne du terminal commençant par `Local:`, en général `http://127.0.0.1:13000/main/`. Connectez-vous avec le nom d’utilisateur `nocobase` et le mot de passe `admin123`.

Si le port 13000 est occupé, un autre port est utilisé. Avec les données de démonstration, vous pouvez également vous connecter avec l’un des comptes de démonstration de l’équipe IT pour voir le système du point de vue de chaque rôle ; consultez [Données de démonstration](demo-data.md).

## Configurer les modèles d’IA

Asset Steward et les Agents en arrière-plan ont besoin d’un service de modèle ; le reste de l’application fonctionne sans. Une nouvelle installation n’en comporte aucun : commencez donc par ajouter un service de modèle avec sa clé dans **System settings › AI › Model services**, par exemple DeepSeek, OpenAI, Claude, Gemini ou Qwen.

Asset Steward, les Agents en arrière-plan et les assistants IA de l’application utilisent le modèle de conversation par défaut du système, tant que vous ne choisissez pas un autre modèle pour l’un d’entre eux sur sa page dans **Agents**. La recherche web nécessite un modèle qui prend en charge la recherche, tel que DeepSeek, OpenAI, Claude, Gemini ou Qwen via l’adresse officielle du fournisseur ; consultez [Modèles, compétences et instructions](agents.md#models-skills-and-instructions).

## Avant de passer en utilisation réelle

Une installation destinée à un usage réel s’exécute sur un serveur avec une base de données neuve et sans données de démonstration. Ce que vous avez configuré sur votre ordinateur personnel n’est pas transféré : effectuez donc les étapes suivantes sur le serveur.

### Décrire votre activité

1. Dans **System settings › Business settings**, définissez la devise, le fuseau horaire, la langue de travail de l’IA et les personnes autorisées à valider les bons de commande et les mises au rebut (par défaut, l’IT Asset Manager). Ajustez les seuils de rappel et les règles de numérotation si nécessaire. Consultez [Paramètres métier](settings.md).
2. Dans **System settings › AI › Business guidance**, décrivez les règles de votre entreprise : sa taille et ses bureaux, la dotation standard pour chaque rôle, les cycles de renouvellement, les budgets et ce qui nécessite une validation. Asset Steward et chaque Agent s’appuient sur ces consignes ; consultez [Consignes métier](agents.md#business-guidance).
3. Dans **Reference data**, complétez les catégories, modèles, fournisseurs, emplacements et départements, puis configurez les dotations d’intégration pour les départements et postes ; consultez [Données de référence](master-data.md) et [Collaborateurs, arrivées et départs](people.md#onboarding-kits-and-preparing-joiners).

### Ajouter des membres

L’auto-inscription est désactivée par défaut. Dans **System settings › Users**, créez des comptes ou envoyez des invitations aux membres de l’équipe IT et attribuez-leur le rôle **IT Asset Manager** ou **IT Support** ; consultez [Rôles et permissions](roles-and-permissions.md). Les employés n’ont pas besoin de compte : ils sont enregistrés dans **Reference data › People**.

### Connecter les plateformes de gestion d’appareils

Si vous gérez vos ordinateurs et téléphones avec Microsoft Intune ou Jamf Pro, connectez-les dans **System settings › Business settings › MDM**. Une fois la connexion établie, le système synchronise la liste des appareils chaque nuit et la rapproche du registre des actifs par numéro de série ; les appareils en écart apparaissent dans **MDM review** ; consultez [Connecter Intune et Jamf](device-sync.md).

### Importer des données

Pour intégrer votre registre des actifs existant, [importez des fichiers CSV](import-and-export.md) dans chaque liste. Les fiches liées étant saisies par nom, importez d’abord les données de référence (emplacements, départements, collaborateurs et modèles), puis les équipements, le stock et les licences.

Les collaborateurs dont la date d’embauche est antérieure de plus de 30 jours à leur saisie sont enregistrés comme employés déjà en poste et ne passent pas par le parcours d’intégration. Une fois vos actifs importés, les risques tels que les dates d’expiration, la surattribution et le stock bas apparaissent dans **Needs attention** sur le [Poste de travail](workbench-and-reports.md#needs-attention).
