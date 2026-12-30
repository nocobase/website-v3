---
title: Lancer des tests
metaDescription: Vérifiez les prérequis, lancez des tests qualité manuels ou planifiés selon quatre types de tests, suivez l'exécution parallèle des dimensions et gérez les blocages ou annulations.
---

Les tests qualité peuvent s'exécuter automatiquement selon la planification ou le seuil de tâches d'un projet, ou être déclenchés manuellement à tout moment — par exemple avant une mise en version ou après la livraison d'une fonctionnalité critique. Une fois le test lancé, toutes les dimensions sélectionnées s'exécutent en parallèle sur les Runners disponibles et remontent leur progression en temps réel dans la tâche de test.

## Avant de commencer

Assurez-vous que les prérequis suivants sont réunis avant de lancer un test :

- Le projet dispose d'un dépôt de code connecté et fonctionne sous Studio Enterprise Edition.
- Au moins un agent activé et un [runtime](../configure/runtimes.md) en ligne sont disponibles.
- Pour un lancement manuel, l'initiateur a accès au projet ainsi que les permissions de créer des tâches, lancer des tests qualité et téléverser des pièces jointes. Les exécutions planifiées et automatiques héritent des permissions du [responsable configuré pour ce type de test](settings.md#settings-by-test-type).

## Démarrer un test

Pour le périmètre et les règles de déclenchement par défaut des quatre types de tests, consultez [Quatre types de tests](overview.md#test-types). La prise en charge du lancement manuel est résumée ci-dessous :

| Type de test | Lancement manuel |
| --- | --- |
| Quotidien (Daily) | Planifié uniquement ; pour tester immédiatement certaines tâches précises, lancez un test Personnalisé (Custom) |
| Version (Release) | Disponible à tout moment dès que des tâches attendent une mise en version |
| Projet (Project) | Disponible à tout moment, couvrant tous les scénarios clés et la base de code complète |
| Personnalisé (Custom) | Permet de sélectionner des tâches terminées précises ou l'ensemble du code du projet, avec choix des dimensions par exécution |

Pour lancer un test manuellement :

1. Ouvrez l'onglet **Quality** du projet (ou sélectionnez le projet via **Develop › Quality** dans la barre latérale).
2. Cliquez sur **Run test** puis choisissez **Release**, **Project** ou **Custom**.
3. Pour un test Custom, sélectionnez les tâches terminées à couvrir (ou choisissez la base de code complète du projet) et ajustez les dimensions actives si nécessaire.
4. Validez puis ouvrez la tâche de test nouvellement créée pour suivre l'exécution.

![Sélectionnez le périmètre et les dimensions lors du lancement d'un test qualité](https://static-docs.nocobase.com/studio-en-quality-new-20261111-normal-2x.webp)

Studio verrouille le périmètre du test et la version du Skill de chaque dimension au moment de la création du test. Les modifications ultérieures apportées aux paramètres qualité du projet n'affectent pas les tests déjà en cours ; lancez un nouveau test pour appliquer le périmètre ou les standards mis à jour.

## Suivre l'avancement d'un test

Une fois la tâche de test créée, Studio orchestre l'exécution en quatre étapes :

1. Identifie le commit à tester et ignore automatiquement les dimensions non impactées par les changements.
2. Affecte un agent à chaque dimension active et les exécute en parallèle sur les Runners.
3. Chaque dimension démarre son propre environnement isolé et ses données de test, exécute ses outils et soumet ses résultats bruts et preuves.
4. Une fois toutes les dimensions terminées, le serveur Studio agrège les sorties en un rapport de livraison unique.

Points clés à retenir pendant l'exécution :

- **Préparation des données de test** : pour les applications qui prennent en charge des jeux de données prédéfinis, l'agent charge le jeu approprié via `APP_TEST_DATA` avant de démarrer l'application isolée (par exemple `quality` pour les contrôles de permissions et métier, ou `perf` pour les tests de charge).
- **Périmètre des tests fonctionnels** : les tests Daily, Release et Custom ciblés sur des tâches exécutent uniquement les fichiers de test automatisés ajoutés ou modifiés par les PR associées (en consignant une vérification manuelle si aucun fichier de test n'a changé). Les tests Project et Custom sur la base de code complète exécutent l'intégralité de la suite de tests.
- **Lecture seule sur le code produit** : les tests qualité ne modifient jamais le code produit. Les attentes métier ambiguës sont consignées en tant que **Questions**, et les contrôles bloqués par un environnement, un compte ou un jeu de données manquant sont explicitement marqués **Unverified** avec leur motif.

Suivez en temps réel le statut par dimension, le nombre d'éléments vérifiés et la durée de chaque étape depuis **Quality › Testing issues** ou [Mes tâches](../use/my-tasks.md). Dans la carte des enregistrements de test de la vue d'ensemble Qualité, cliquez sur **View all** pour afficher la liste complète correspondant au filtre actif.

![Liste des tâches de test affichant l'état d'exécution en temps réel par dimension](https://static-docs.nocobase.com/studio-en-quality-runs-20261111-normal-2x.webp)

## Gérer les blocages et les annulations

- **Lever un blocage** : si un test se met en pause faute de runtime en ligne, de permission projet ou de compte de test, fournissez l'élément manquant et répondez dans les commentaires de la tâche de test pour reprendre. Les questions portant sur les attentes métier peuvent être traitées directement par le responsable depuis [Mes tâches](../use/my-tasks.md) ou [Suivre l'avancement](../use/follow-progress.md).
- **Annuler un test** : si une exécution en cours n'est plus nécessaire, annulez directement la tâche de test. Les résultats déjà soumis par les dimensions terminées sont conservés, tandis que les dimensions inachevées passent à **Cancelled**.

Une fois l'exécution achevée, ouvrez [Rapports de test](reports.md) pour examiner les preuves et piloter les corrections.
