---
title: Analyse quotidienne et ses règles
description: Découvrez quand s’exécute l’analyse quotidienne, choisissez ce que l’IA examine grâce aux configurations de règles, ajustez et ajoutez des règles, et sélectionnez les compétences utilisées.
---

L’analyse quotidienne commence par repérer, à l’aide de règles, les variations notables dans les données ; l’IA vérifie ensuite les éléments probants et juge si chacune mérite une action. Vous pouvez ajuster les règles pour que les résultats correspondent aux priorités de votre équipe.

![La page Règles d’analyse, avec les règles et leurs interrupteurs par type d’opportunité](https://static-docs.nocobase.com/v3/apps/reach/en/analysis-rules.webp)

<span id="when-it-runs"></span>
## Quand elle s’exécute

Par défaut, l’analyse quotidienne s’exécute chaque jour à 09:00 et traite tous les projets l’un après l’autre. La plupart des sources de données ont alors terminé la synchronisation du jour. Vous pouvez changer l’heure, la lancer maintenant ou la mettre en pause dans **Paramètres › Exécutions automatiques** ; consultez [Horaires des exécutions automatiques](projects-network-schedules.md#automatic-run-times).

Une exécution en échec est relancée automatiquement, jusqu’à 3 fois. Si une nouvelle tentative risque d’être facturée deux fois, NocoReach s’arrête et laisse un administrateur décider. En cas d’échec définitif, les administrateurs sont prévenus.

Si vous avez besoin d’un résultat tout de suite, relancez l’analyse depuis [Enseignements](insights.md#run-the-analysis-again).

## Configurations de règles

Une configuration est un ensemble de règles et de leurs paramètres. Chaque projet peut en avoir jusqu’à 5 et en utilise une à la fois : par exemple celle par défaut la plupart du temps, et une autre plus attentive aux discussions des communautés pendant un lancement de produit.

Copiez une configuration, modifiez-la, puis cliquez sur **Utiliser cette configuration** : elle s’applique dès l’analyse suivante. L’originale reste inchangée et vous pouvez y revenir à tout moment.

<span id="adjust-the-rules"></span>
## Ajuster les règles

Les règles sont regroupées selon les [quatre types d’opportunités](opportunities.md#four-types-of-opportunity) et **Situation actuelle**. Chacune peut être activée ou désactivée, et **Modifier les paramètres** permet de changer ses seuils :

| Groupe | Exemples de règles |
| --- | --- |
| **Tendance du moment** | Sujet plus discuté, vidéo populaire, recherches en hausse, nouveau projet GitHub |
| **Nouveau contenu** | Recherché mais sans page, question récurrente, marché dans une autre langue, recherché sur le site sans page |
| **Écarts avec la concurrence** | Les concurrents l’ont et pas vous, l’IA recommande des concurrents, classements qui ne citent que des concurrents, lancement d’un concurrent |
| **Optimisation du contenu** | Proche de la première page, beaucoup d’impressions mais peu de clics, positions en baisse, contenu obsolète, problème technique de page |
| **Situation actuelle** | Faits affichés directement à droite de la page Enseignements, sans avis de l’IA |

Lorsqu’une source de données nécessaire à une règle n’est pas connectée, la règle indique laquelle manque.

La période d’observation des signaux fixe le nombre maximal de jours pendant lesquels une variation est observée, 14 par défaut.

Si vous ne savez pas quoi changer, cliquez sur **Ajuster les règles avec l’IA** et dites ce que vous voulez, par exemple « Signaler moins de pages à faible trafic. » L’IA examine ce que chaque règle a trouvé récemment et propose des changements, qui ne s’appliquent qu’après votre confirmation.

## Règles personnalisées

Pour ce que les règles intégrées ne couvrent pas, cliquez sur **Ajouter une règle** et indiquez son nom, sa source de données, quand elle mérite l’attention et les éléments probants nécessaires. Une configuration peut en contenir jusqu’à 20.

![Le formulaire d’ajout d’une règle personnalisée](https://static-docs.nocobase.com/v3/apps/reach/en/custom-rule.webp)

Les règles personnalisées n’utilisent que des données déjà synchronisées. Leurs résultats apparaissent dans **Situation actuelle** et ne créent pas directement d’opportunités.

<span id="skills-for-the-analysis"></span>
## Compétences pour l’analyse

En plus des règles, l’analyse quotidienne peut chercher des opportunités avec les méthodes des [compétences](skills.md), par exemple trouver des sujets avec une méthode de stratégie de contenu, ou des écarts avec une méthode de comparaison des concurrents. Choisissez jusqu’à 5 compétences par configuration. Chaque compétence propose jusqu’à 3 opportunités par jour et écarte celles dont le potentiel de croissance ne peut pas être calculé.

Chaque compétence ajoute un appel au modèle par jour. Lorsqu’une opportunité trouvée par une compétence est confiée à un agent, la compétence est transmise avec elle.
