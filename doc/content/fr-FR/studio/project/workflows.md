---
title: Workflows
metaDescription: Définissez le workflow de développement par défaut, le responsable par défaut et les Skills résidents d'un projet, changez de workflow pour une tâche ou créez des workflows personnalisés en éditions Pro et Enterprise.
---

Les **Workflows** d'un projet définissent le parcours complet d'une tâche — du lancement humain jusqu'à la réception et la fusion, en passant par la planification, l'implémentation, la revue indépendante et les contrôles automatisés réalisés par les agents. Vous pouvez choisir un workflow par défaut pour chaque projet, associer des Skills résidents à l'échelle de l'équipe, remplacer le workflow sur une tâche précise et créer des workflows personnalisés en éditions Pro et Enterprise.

## Workflows intégrés

Ouvrez l'onglet **Workflows** du projet pour visualiser le canevas de workflow. Les jalons humains (démarrer une tâche, valider et fusionner) figurent sur les côtés, tandis que le chemin d'exécution des agents traverse le centre. Studio inclut deux workflows polyvalents prêts à l'emploi :

| Workflow | Adapté pour | Exécution par les agents |
| --- | --- | --- |
| Standard | Modifications impliquant des règles métier, une logique inter-modules ou plusieurs fichiers | Évalue le plan si nécessaire, implémente le code, le soumet à un autre modèle pour revue indépendante, vérifie les contrôles et livre |
| Simple | Modifications bien ciblées et à faible risque, comme une retouche de libellé ou un renommage de champ | Un seul agent réalise l'implémentation et soumet directement pour validation |

En édition Enterprise, le canevas affiche également le workflow **Quality testing** dédié aux tâches de test automatisé du module Qualité (voir [Lancer des tests](../quality/runs.md)).

![Canevas de workflow en édition Community montrant le démarrage par le responsable, l'exécution du workflow Standard par l'agent et la fusion par le responsable](https://static-docs.nocobase.com/studio-guide-en-ce-20261127-89ea19f5c5bb.webp)

<span id="project-default-workflow"></span>

## Workflow par défaut du projet

**Définir le workflow par défaut du projet** : sélectionnez un workflow sur le canevas **Workflows** et cliquez sur **Set as project default**. Toutes les tâches configurées sur **Follow project default** adopteront ce workflow dès leur prochaine exécution.

![Définissez le workflow Standard par défaut pour le projet depuis le canevas Workflows](https://static-docs.nocobase.com/studio-guide-en-project-default-20261127-a99ce048f522.webp)

<span id="default-owner"></span>

**Définir le responsable par défaut** : les chefs de projet peuvent cliquer sur **Change** à côté du nœud de démarrage du responsable sur le canevas, choisir le créateur de la tâche, le chef de projet ou un membre spécifique, puis enregistrer. Les nouvelles tâches créées sans responsable explicite héritent de ce réglage, tout en permettant à l'auteur de le remplacer à la création. Pour le fonctionnement conjoint des demandeurs et responsables en éditions Pro et Enterprise, consultez [Collaboration multi-rôles](../use/multi-role-workflow.md#requester).

![Configurez le responsable par défaut des nouvelles tâches sur le canevas de workflow](https://static-docs.nocobase.com/studio-guide-en-owner-20261127-fc6c92c9ec8e.webp)

## Skills résidents du projet

Lorsque votre équipe souhaite que certaines conventions de code, règles d'API ou consignes de revue soient chargées automatiquement à chaque exécution d'agent, associez des Skills standards dans la section **Resident skills** sous le canevas :

1. Choisissez la portée : l'ensemble du projet ou un dépôt de code spécifique du projet.
2. Cliquez sur **Add skills**, sélectionnez les Skills standards souhaités et enregistrez.

Les changements prennent effet dès la prochaine exécution d'agent. Pour créer ou importer des Skills d'équipe, ou les associer automatiquement aux nouveaux projets, consultez [Skills](skills.md).

## Changer de workflow pour une seule tâche

Au sein d'un même projet, les tâches n'ont pas toutes le même niveau de complexité. Ouvrez la fiche d'une tâche et utilisez le sélecteur **Workflow** dans la barre latérale droite pour conserver **Follow project default** ou choisir un autre workflow uniquement pour cette tâche — par exemple, passer un simple renommage de champ sur **Simple** alors que le projet utilise **Standard** par défaut.

![Sélectionnez le workflow Simple sur une tâche dédiée au renommage d'un champ](https://static-docs.nocobase.com/studio-guide-en-task-switch-20261127-69c705cd8150.webp)

Le changement de workflow s'applique à partir de l'exécution suivante ; toute exécution déjà en cours se termine avec son workflow initial. La barre d'étapes en haut de la tâche indique l'étape active en temps réel.

<span id="create-a-bug-fix-workflow"></span>

## Créer un workflow personnalisé

L'édition Community inclut les workflows intégrés Standard et Simple ainsi que les Skills résidents de projet. Les éditions Pro et Enterprise ajoutent les règles de collaboration multi-rôles et permettent aux membres disposant des droits de gestion des Skills de créer des workflows de développement personnalisés via une conversation avec un agent.

Vous pouvez partir d'un canevas vierge ou dupliquer un workflow existant. Par exemple, si votre équipe veut que chaque correction d'anomalie commence par un test de reproduction en échec avant le correctif et la revérification, créez un workflow **Bug fix** :

1. Dans l'onglet **Workflows** du projet, cliquez sur **New workflow** puis choisissez **Blank workflow** (ou dupliquez un workflow existant).
2. Décrivez les étapes et règles attendues dans la conversation avec l'agent :

   ```prompt
   Crée un workflow « Bug fix ». Écris d'abord un test en échec qui reproduit le bug, identifie ensuite la cause racine et corrige-la. Relance le même test après correction et, une fois qu'il passe, soumets le changement à un autre agent pour revue. Inclus les résultats des tests dans le rapport de livraison.
   ```

3. Relisez le brouillon de workflow proposé par l'agent et confirmez la création. De retour dans l'onglet **Workflows** du projet, sélectionnez **Bug fix** pour visualiser ses cinq étapes au centre du canevas — reproduire le bug, diagnostiquer et corriger, vérifier la non-régression, revue indépendante et livraison. Cliquez sur **View rules** pour consulter les instructions détaillées de chaque étape (comme poursuivre le débogage si la vérification de non-régression échoue et n'envoyer en revue indépendante qu'après réussite).

![Workflow personnalisé Bug fix sur le canevas du projet présentant ses cinq étapes de développement](https://static-docs.nocobase.com/studio-guide-en-bug-fix-canvas-20261127-3f753bb7b5c0.webp)

Une fois créé, vous pouvez définir un workflow personnalisé par défaut pour le projet ou le choisir tâche par tâche depuis la liste déroulante **Workflow**.
