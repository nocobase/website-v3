---
title: Utilisation et coûts
metaDescription: Suivez les coûts estimés, la consommation de tokens et les taux de succès du cache, analysez les dépenses par tâche et par utilisateur, et configurez les tarifs des modèles sur 22 outils de code.
---

Le tableau de bord **Utilisation** (**Usage**) agrège les dépenses estimées, la consommation de tokens et les performances du cache de prompts sur l'ensemble des exécutions d'agents. Il aide les équipes à piloter leur investissement par projet, runtime, modèle et personne, à repérer les tâches coûteuses et à optimiser la consommation.

![Comparaison des coûts moyens et médians par tâche regroupés par date de clôture](https://static-docs.nocobase.com/studio-en-usage-20261220-5fe0d0c787.webp)

## Indicateurs généraux

Ouvrez **Insights › Usage** depuis la barre latérale. Studio agrège les journées calendaires selon votre fuseau horaire local et vous permet de combiner les filtres **Date range**, **Project**, **Runtime**, **Agent** et **Person** (la personne ayant déclenché l'exécution).

Quatre cartes de synthèse s'affichent en haut :

- **Estimated total cost** : coût total estimé sur le périmètre sélectionné, accompagné du nombre total d'exécutions.
- **Avg. cost per task** : coût moyen et médian des tâches terminées.
- **Input + output tokens** : volume total de tokens en entrée et en sortie, avec la moyenne par tâche.
- **Cache reads** : volume total de tokens lus depuis le cache, moyenne par tâche et **taux de succès du cache** (**cache hit rate**).

Le graphique de tendance situé dessous permet de basculer entre **Cost per task**, **Daily cost** et **Daily tokens**.

## Analyse du coût par tâche

Dans **Cost and usage per task**, sélectionnez **Average / median per task** pour comparer les coûts, la consommation de tokens et le nombre d'exécutions par **Period**, **Runtime**, **Project** ou **Person**.

Studio regroupe les tâches par **date de clôture** et comptabilise uniquement celles qui se sont terminées dans la période choisie, restent à l'état **Done** et ont connu au moins une exécution d'agent. La consommation complète d'une tâche — de sa création à sa clôture — est imputée au jour de sa clôture.

Par exemple, si une tâche consomme 3 $ le 29 novembre puis 2 $ le 2 décembre avant de se terminer le 3 décembre, la vue par tâche de décembre affiche 5 $ au 3 décembre, tandis que la vue **Totals** de décembre ne compte que les 2 $ effectivement engagés en décembre.

- Si une tâche a tourné sur plusieurs runtimes ou a été déclenchée par plusieurs personnes, Studio l'attribue au runtime ou à la personne totalisant le plus d'exécutions (et tranche les égalités en faveur de l'exécution la plus récente).
- Les exécutions dépourvues de rapport de consommation restent comptabilisées dans le total des exécutions. Si aucune consommation n'est remontée pour l'ensemble d'une tâche, Studio omet son coût et l'exclut des moyennes de tokens.

## Détail de la consommation

1. Ouvrez l'onglet **Totals**, qui regroupe par défaut les dépenses, les tokens et les exécutions par **Model**.
2. Passez le regroupement sur **Woken by** et dépliez n'importe quel membre pour consulter le nombre d'exécutions, la durée et le coût estimé de chaque tâche qu'il a déclenchée sur la période.
3. Ouvrez l'onglet **Runs** d'une tâche pour examiner la consommation réelle par modèle, exécution par exécution.

![Dépliez un membre dans Woken by pour examiner l'utilisation et le coût par tâche sur la période](https://static-docs.nocobase.com/studio-en-usage-detail-20261220-7d665c58fd.webp)

Les indicateurs **Cache reads** et **hit rate** reflètent l'efficacité de réutilisation du cache de prompts. Maintenir un taux de succès du cache élevé lors des allers-retours de révision ou sur les tâches à contexte long réduit sensiblement le coût par tâche.

Les appels de modèles hors tâches — comme l'indexation de la base de connaissances — apparaissent séparément sous **Other model usage** afin de ne pas fausser les métriques des tâches.

## Configurer les tarifs des modèles

Les membres disposant de la permission de tarification des modèles peuvent cliquer sur **Set prices** pour tenir à jour les prix unitaires des modèles sur les **22 outils de code pris en charge** :

- Renseignez les prix d'entrée, de sortie, de lecture du cache et d'écriture du cache par million de tokens, ou appliquez des règles en masse par correspondance de motifs.
- Cliquez sur **Save** pour recalculer les coûts estimés sur la base des nouveaux tarifs.
- Pour les outils de code en forfait mensuel ou abonnement fixe, cochez **Flat-rate / subscription (non-billable)**.

Les modèles sans tarif configuré affichent `—` comme coût. Les montants présentés sur cette page sont des estimations internes destinées aux comparaisons d'équipe ; référez-vous toujours à la facture de votre fournisseur de modèles pour la facturation réelle.
