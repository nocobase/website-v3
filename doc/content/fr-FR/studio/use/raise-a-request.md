---
title: Soumettre une demande
metaDescription: Créez des tâches Studio par conversation avec un agent ou via le formulaire manuel, avec des règles métier claires, des prototypes HTML, des critères d'acceptation et des dépendances entre tâches.
---

Donnez à Studio des objectifs métier, des règles et des critères d'acceptation clairs, et l'Agent coordinateur se charge de répartir le développement et la vérification entre les Agents d'exécution adaptés. Lorsqu'une demande reste à affiner, précisez-la d'abord par conversation ; lorsque le périmètre est déjà arrêté, remplissez le formulaire et lancez directement.

## Créer depuis une conversation

Utilisez une conversation avec un agent lorsque les exigences méritent encore d'être discutées ou que des cas limites restent à clarifier :

1. Cliquez sur **New task** dans **My Tasks**, la liste des tâches ou un projet — ou appuyez sur <kbd>C</kbd> depuis n'importe quelle vue liste.
2. Décrivez le problème métier à résoudre et joignez des captures d'écran ou des fichiers de référence si nécessaire.
3. Répondez aux questions de clarification de l'agent, puis relisez le titre, les exigences et les critères d'acceptation structurés qu'il propose.
4. Cliquez sur **Start** pour confier la tâche à l'équipe d'agents, ou sélectionnez **Not now** pour la laisser dans **Backlog**.

![Créer une tâche via une conversation avec un agent](https://static-docs.nocobase.com/studio-en-new-task-20261111-normal-2x.webp)

```prompt
Affiche la note et le niveau de chaque fournisseur dans la liste des fournisseurs. Les acheteurs doivent pouvoir filtrer par niveau, et les fournisseurs suspendus ne doivent pas pouvoir recevoir de nouvelles commandes.
```

Si vous avez déjà cadré le plan dans une session dédiée, vous pouvez convertir directement cette discussion en tâches — consultez [Mes sessions](../join/runner-agent.md).

## Créer manuellement

Lorsque le périmètre est déjà parfaitement défini, basculez sur **Fill in manually** dans la boîte de dialogue de création de tâche :

1. Saisissez un titre et une description, puis confirmez le projet cible et le responsable.
2. Choisissez **Start now** ou **Later**.
3. Cliquez sur **Create and start** ou **Create**.

![Renseigner directement le titre, les exigences et l'option de démarrage d'une tâche](https://static-docs.nocobase.com/studio-en-manual-task-20261111-normal-2x.webp)

En éditions Professional et Enterprise, lorsqu'un référent métier valide les exigences et réceptionne la livraison tandis qu'un développeur lance l'exécution et fusionne le code, désignez séparément le demandeur (Requester) et le responsable de développement (Development Owner) lors de la création de la tâche. Consultez [Collaboration multi-rôles](multi-role-workflow.md#requester).

## Rédiger des exigences claires

Inutile de prescrire l'implémentation technique — concentrez-vous sur des faits métier sans ambiguïté et des limites précises :

| Élément | Exemple |
| --- | --- |
| Objectif | Les acheteurs doivent repérer rapidement les fournisseurs à risque |
| Règle métier | Toutes les commandes auprès de fournisseurs de niveau C exigent une approbation, quel que soit le montant |
| Scénario d'acceptation | Passer une petite commande chez un fournisseur de niveau C déclenche une approbation |
| Périmètre | S'applique uniquement aux nouvelles commandes ; les commandes historiques ne sont pas renvoyées en approbation |
| Références | Suivre la Grille de notation fournisseurs dans la base de connaissances, ou joindre un prototype HTML validé |

**Prototypez d'abord les changements d'interface en HTML** : la mise en page, l'ordre des colonnes et les interactions de formulaire sont difficiles à cadrer uniquement par écrit. Demandez à un agent dans [Mes sessions](../join/runner-agent.md) de générer un prototype HTML en un seul fichier, affinez-le grâce à la **Page preview** de Studio (voir [Base de connaissances](../project/knowledge-base.md)), puis joignez le prototype validé à la tâche afin de réduire les reprises. Lorsque plusieurs approches sont envisageables, demandez à l'agent d'exposer les options et leurs compromis avant de lancer l'implémentation.

## Sous-tâches et dépendances

Une fois une tâche démarrée, l'Agent coordinateur planifie automatiquement la conception, le développement, la revue et la vérification — inutile de découper manuellement chaque étape technique. Découpez une demande en sous-tâches uniquement lorsque certains volets d'un sujet plus vaste nécessitent une réception indépendante ou une livraison par phases :

- Ajoutez des sous-tâches manuellement depuis la page de la tâche, ou demandez à un agent de proposer un découpage en sous-tâches à partir de la tâche parente.
- Les sous-tâches séquencées par phases attendent automatiquement la fin des phases précédentes.
- Définissez des **Predecessors** dans les propriétés de la tâche afin qu'elle attende que ses dépendances soient terminées ou annulées avant de démarrer.

La priorité influe sur l'ordre de prise en charge dans la file. Pour suivre l'exécution ou intervenir après le démarrage d'une tâche, consultez [Suivre l'avancement](follow-progress.md).
