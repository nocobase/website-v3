---
title: Gérer les projets
metaDescription: Suivez l'avancement d'un projet et gérez les membres, les dépôts de code, l'attribution par défaut des commits, les variables d'exécution des agents ainsi que la suppression ou la restauration de projet.
---

Le projet est l'unité centrale de Studio pour organiser les dépôts de code, les tâches, les workflows, les connaissances et les identifiants d'exécution des agents. Depuis l'espace d'un projet, vous suivez en un coup d'œil l'avancement des tâches et des versions tout en cloisonnant les accès membres, l'attribution des commits et les variables d'environnement par projet.

<span id="project-overview"></span>

## Vue d'ensemble du projet

L'onglet **Overview** synthétise le nombre de tâches, leur répartition par statut et l'avancement des versions. Les étapes de configuration encore inachevées — comme la connexion d'un dépôt ou le paramétrage des contrôles et aperçus — apparaissent dans **Next steps**.

![Vue d'ensemble du projet synthétisant les tâches et l'avancement des livraisons](https://static-docs.nocobase.com/studio-en-project-overview-20261111-normal-2x.webp)

Les chefs de projet et administrateurs peuvent ouvrir **Settings › General** pour modifier le nom du projet, sa description et **Default commit attribution** (attribuer les commits uniquement au membre ou mentionner l'agent comme co-auteur ; les préférences individuelles définies dans le profil d'un membre priment sur la valeur par défaut du projet). Vous pouvez également mettre à jour le statut, la priorité ainsi que les dates de début et de fin dans les propriétés du projet.

- Comparez les tâches terminées et les temps de cycle entre projets dans [Efficacité de livraison](../insights/efficiency.md).
- Inspectez le statut et les journaux d'exécution d'une tâche individuelle dans [Suivre l'avancement](../use/follow-progress.md).
- Passez en revue les changements fusionnés et l'état des mises en version dans [Versions](../release/overview.md).
- Dans les projets Enterprise Edition, les tâches de test qualité apparaissent aussi dans la liste **Tasks** ; consultez la couverture et les constats depuis l'onglet **Quality** du projet (voir [Présentation de la qualité](../quality/overview.md)).
- Configurez le workflow de développement par défaut, le responsable par défaut et les Skills résidents du projet dans l'onglet **Workflows** (voir [Workflows](workflows.md)).

## Membres du projet

Ouvrez l'onglet **Members** du projet pour rechercher et ajouter des membres déjà présents dans l'espace de travail. Les nouveaux utilisateurs doivent d'abord rejoindre l'espace de travail (voir [Membres et rôles](../admin/members-and-roles.md)), ou peuvent être affectés directement à un projet lors de l'envoi de leur invitation.

![Paramètres des membres et du chef de projet](https://static-docs.nocobase.com/studio-en-project-members-20261111-normal-2x.webp)

- **Everyone** : tous les membres de l'espace de travail peuvent consulter le projet.
- **Project members only** : l'accès est limité aux membres du projet et aux administrateurs.
- **Project lead** : choisi parmi les membres actuels du projet. Avant de retirer le chef de projet en place, désignez un autre membre pour prendre le relais.

<span id="connect-an-existing-repository"></span>

## Paramètres des dépôts

Gérez les dépôts Git connectés sous **Settings › Code repositories**. Un projet peut relier plusieurs dépôts, le premier de la liste faisant office de dépôt principal. Dissocier un dépôt le déconnecte simplement du projet sans jamais le supprimer sur votre plateforme Git. Chaque carte de dépôt configure indépendamment ses sources de contrôles, ses règles de branches et ses builds d'aperçu — voir [Contrôles](../configure/checks.md) et [Aperçus de PR](../configure/pr-previews.md).

![Configurez les contrôles, les règles de branches et les aperçus sur une carte de dépôt](https://static-docs.nocobase.com/studio-guide-en-repository-20261127-ef8757adea8b.webp)

**Connecter un dépôt existant** : dans **New project**, sélectionnez **Existing repository** puis choisissez un dépôt accessible via la connexion Git de votre espace de travail :

- Pour une application déjà en place, choisissez **Do not initialize**.
- Pour ajouter une structure de départ, choisissez **NocoBase application** ou initialisez à partir d'un prompt. L'agent préserve tous les fichiers existants et ouvre une nouvelle branche ainsi qu'une PR contenant les changements d'initialisation pour validation par le responsable.
- Si aucun dépôt n'est encore prêt, sélectionnez **Add later**. Pour partir d'une application vierge, consultez [Créer votre premier projet](../setup/new-project.md).

<span id="agent-run-variables"></span>

## Variables d'exécution des agents

Configurez les variables d'environnement et secrets destinés aux tâches de développement sous **Settings › Agent run variables**. Les variables peuvent être portées au niveau du projet entier ou d'un dépôt précis. En cas de noms identiques, la portée la plus spécifique l'emporte selon l'ordre **Projet → Dépôt → Agent** :

- Les valeurs sont masquées immédiatement après l'enregistrement, et toute révélation d'un secret journalise qui l'a consulté et quand.
- Lorsque vous choisissez **Read from runtime**, la valeur reste sur l'hôte Runner au lieu d'être stockée dans la base de données de Studio. Les équipes d'exploitation la fournissent directement sur le Runner via `nocobase-runner env set NAME` (voir la [CLI nocobase-runner](../reference/runner.md#environment-variables)).
- Activez **Shared runtimes only** pour garantir que les tâches manipulant des variables sensibles soient ordonnancées exclusivement sur des runtimes partagés et jamais sur des runtimes personnels.

> [!NOTE] Variables d'exécution des agents vs variables d'application hébergée
> Les connexions de base de données et configurations tierces nécessaires à l'exécution des applications d'aperçu ou de test doivent être définies dans [Environnements](../admin/environments.md) ou dans les variables propres à chaque application, et non dans les variables d'exécution des agents.

## Supprimer et restaurer un projet

Les administrateurs peuvent supprimer un projet qui n'est plus maintenu depuis son menu contextuel. La suppression d'un projet retire uniquement le regroupement projet : les tâches existantes restent intactes en dehors du projet et les dépôts sur la plateforme Git ne sont pas touchés.

Pour reconstituer la vue collaborative d'un projet supprimé, créez un nouveau projet, reconnectez le dépôt Git d'origine et rattachez-y les tâches conservées. La mémoire de projet enregistrée dans `.nb-studio/memory/` au sein du dépôt redevient automatiquement disponible dès la reconnexion.
