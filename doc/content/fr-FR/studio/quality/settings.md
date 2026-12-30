---
title: Paramètres qualité
metaDescription: Configurez les déclencheurs automatiques de tests et leurs responsables, la langue des scénarios clés, les dimensions qualité actives et les standards personnalisés d'un projet.
---

Les chefs de projet utilisent **Quality › Settings** pour définir quand les tests se déclenchent automatiquement, quelles dimensions sont exécutées, dans quelle langue sont rédigés les nouveaux scénarios clés et quels standards personnalisés s'appliquent au projet.

![Sélectionnez un responsable après avoir activé les tests quotidiens automatiques](https://static-docs.nocobase.com/studio-en-quality-20261126-038f8c97d6.webp)

<span id="settings-by-test-type"></span>

## Déclencheurs automatiques de tests

Ouvrez l'onglet **Quality › Settings** du projet pour configurer les règles de déclenchement et les dimensions par défaut de chaque type de test (consultez [Quatre types de tests](overview.md#test-types) pour le détail des périmètres) :

| Type de test | Options configurables |
| --- | --- |
| Quotidien (Daily) | Activation, heure d'exécution quotidienne, nombre minimal de tâches terminées requis pour déclencher, dimensions incluses |
| Version (Release) | Activation du déclenchement automatique, nombre de nouvelles tâches en attente requis pour déclencher, dimensions incluses |
| Projet (Project) | Fréquence de planification (Off / Weekly / Monthly), jour de la semaine ou du mois, heure d'exécution, dimensions incluses |
| Personnalisé (Custom) | Dimensions présélectionnées par défaut (toujours modifiables lors de chaque lancement manuel) |

Les tests automatiques sont désactivés par défaut sur les nouveaux projets. Lorsque vous activez un déclencheur automatique, sélectionnez un **Owner** sur la même ligne et enregistrez. Par défaut, il s'agit du chef de projet, mais vous pouvez désigner tout membre ayant accès au projet et disposant des permissions de créer des tâches et de lancer des tests qualité. Les tests Custom appartiennent toujours au membre qui les déclenche.

Si le compte du responsable configuré est désactivé ou perd l'accès au projet, les exécutions automatiques de ce type de test se mettent en pause et la vue d'ensemble Qualité affiche une alerte explicative accompagnée d'une action **Change owner**.

<span id="scenario-language"></span>

## Langue des scénarios

Configurez **Scenario language** dans **Quality › Settings** pour choisir la langue utilisée lors de la génération des nouvelles descriptions de scénarios clés. Laissez le champ vide pour hériter de la langue par défaut de l'instance Studio.

Pour savoir où sont stockés les scénarios clés et comment ils restent à jour, consultez [Maintenir les scénarios clés](overview.md#maintain-core-scenarios).

## Gérer les dimensions

Les critères par défaut des six dimensions intégrées sont documentés dans [Six dimensions](overview.md#six-dimensions). Dans **Quality › Settings**, adaptez les dimensions à votre projet :

- **Activer et configurer les dimensions intégrées** : la dimension Fonctionnel est toujours activée. Pour les autres dimensions (Permissions, Sécurité, Performances, Qualité du code et Expérience utilisateur), choisissez quels types de tests les incluent et consultez ou remplacez leur [Skill](../project/skills.md) associé.
- **Ajouter des dimensions personnalisées** : cliquez pour ajouter une nouvelle dimension, donnez-lui un nom, sélectionnez un Skill dans votre bibliothèque et choisissez les types de tests applicables — idéal pour des audits propres au projet tels que des listes de conformité ou des normes sectorielles.

<span id="customize-dimension-standards"></span>

## Personnaliser les standards d'une dimension

Les Skills intégrés fournis par le plugin Qualité sont en lecture seule. Pour ajuster les seuils de réussite ou les listes de contrôle d'une dimension :

1. Créez un Skill standard contenant les règles de votre équipe dans **Agent management › Skills** (voir [Skills](../project/skills.md) pour la rédaction et le versionnage).
2. Ouvrez **Quality › Settings** sur le projet, associez votre Skill personnalisé à la dimension cible et enregistrez.

Par exemple, les budgets par défaut de la dimension Performances figurent dans le fichier `budgets.json` de son Skill (où la latence API P95 est fixée par défaut à ≤ 500 ms). Clonez le Skill, portez le seuil à 800 ms et associez-le à la dimension Performances de votre projet : toutes les exécutions futures évalueront désormais ce critère par rapport à 800 ms.

Le remplacement du Skill d'une dimension s'applique uniquement aux nouveaux tests lancés ensuite. Les tests déjà créés restent verrouillés sur la version du Skill active au moment de leur création, et les résultats historiques ne sont jamais réécrits. Consultez [Six dimensions](overview.md#six-dimensions) pour les valeurs par défaut intégrées.
