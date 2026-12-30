---
title: Enseignements
description: Consultez chaque jour les variations, les opportunités et les points à traiter que l’IA a trouvés dans vos sources de données, vérifiez les éléments probants et posez des questions sur l’analyse.
---

Enseignements est la page à ouvrir en premier chaque jour. Elle résume en quelques constats les variations de la veille dans toutes vos sources de données et répertorie les opportunités à trancher et les tâches qui vous attendent. Vous n’avez pas à ouvrir les rapports un par un.

![La page Enseignements, avec l’analyse du jour et les opportunités à gauche et la situation actuelle à droite](https://static-docs.nocobase.com/v3/apps/reach/en/insights.webp)

## Le point du jour

En haut figurent les principaux chiffres des 7 derniers jours comparés aux 7 jours précédents : clics et impressions de recherche, visites, événements clés et nouvelles étoiles. Seuls les chiffres des sources connectées sont affichés. Cliquez sur l’un d’eux pour ouvrir le rapport correspondant.

En dessous se trouve l’analyse du jour :

- le constat **À voir en priorité aujourd’hui**, suivi des autres points ;
- les opportunités du jour, chacune rattachée à l’un des [quatre types](opportunities.md#four-types-of-opportunity), que vous pouvez aussitôt **Confier à l’agent** ou **Ignorer** ;
- les tâches qui vous attendent, comme les articles à relire et les modifications à publier.

Vous pouvez aussi revenir sur les constats de chaque jour précédent. Pour en savoir plus sur l’analyse du jour, utilisez la zone de saisie en bas de la page ; consultez [Agent conversationnel](assistant.md).

À droite, **Situation actuelle** répertorie les problèmes présents depuis un certain temps et l’état de vos chiffres, comme les pages au faible taux de clics, les sujets de forum sans réponse et les variations de position de la semaine. Cette partie lit directement les données synchronisées, sans IA, et chaque problème reste affiché jusqu’à sa résolution.

## Variations et éléments probants

Chaque constat indique sa source, les périodes comparées et les chiffres. Cliquez sur une opportunité pour voir tous ses éléments probants sur la page [Opportunités](opportunities.md#check-the-evidence), avec les pages, mots-clés, discussions ou concurrents concernés.

L’IA attribue à chaque variation l’un de ces trois avis :

- **Agir** : la variation devient une opportunité dans **Opportunités › À faire** ;
- **À observer** : les données ne suffisent pas encore pour juger, le suivi continue ;
- **Aucune action nécessaire** : l’élément est replié avec sa raison. Si vous n’êtes pas d’accord, vous pouvez tout de même le confier à un agent.

Les éléments probants proviennent des données synchronisées. Lorsqu’une source ne se synchronise pas, ses variations manquent ; vérifiez-la dans [État des données](connections.md#data-health).

## Variations en observation

**Opportunités › En observation** répertorie les variations que l’IA suggère d’observer, avec les conditions pour en faire une opportunité ou arrêter l’observation. L’analyse de chaque jour les réexamine : celle qui remplit sa condition devient une opportunité, celle qui s’est estompée est close. À l’échéance, l’IA doit choisir entre agir et ne rien faire. Par défaut, une variation est observée pendant 14 jours au maximum, une durée modifiable dans les [règles d’analyse](daily-analysis.md#adjust-the-rules).

Si vous préférez ne pas attendre, confiez directement une variation en observation à un agent.

<span id="run-the-analysis-again"></span>
## Relancer l’analyse

Cliquez sur le bouton d’actualisation en haut à droite pour relancer l’analyse aussitôt. C’est utile après avoir connecté une source de données, complété des données manquantes ou modifié les règles d’analyse. Les opportunités et les tâches existantes sont conservées.

Une nouvelle analyse appelle le modèle d’IA et entraîne le coût correspondant. Pour savoir quand s’exécute l’analyse quotidienne et ce qui se passe en cas d’échec, consultez [Quand elle s’exécute](daily-analysis.md#when-it-runs).
