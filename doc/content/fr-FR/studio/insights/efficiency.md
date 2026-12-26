---
title: Efficacité de livraison
metaDescription: Suivez les tâches terminées, le temps d'exécution des agents, le temps d'attente humain, le taux de reprise et les temps en file d'attente par projet, runtime ou personne pour repérer les goulots d'étranglement.
---

Le tableau de bord **Efficacité de livraison** (**Delivery efficiency**) mesure le délai de livraison de bout en bout, du démarrage d'une tâche jusqu'à sa réception, et distingue le temps d'exécution effectif des agents du temps d'attente humain. Vous repérez ainsi immédiatement les engorgements en file d'attente, les taux de reprise élevés ou les validations en suspens.

![Comparaison quotidienne des tâches terminées, du temps d'exécution des agents, du temps d'attente humain et du temps de cycle total](https://static-docs.nocobase.com/studio-en-dashboard-20261220-f68d2cc9d2.webp)

## Filtrer le périmètre

Ouvrez **Insights › Delivery efficiency** dans la barre latérale et combinez une période avec des filtres :

- **Période** : choisissez **Today**, **Last 7 days**, **Last 30 days** ou **Last 90 days**. Les cartes de synthèse en haut comparent automatiquement les résultats à la période précédente de même durée.
- **Dimensions** : filtrez par **Project**, **Runtime** ou **Person** pour isoler un domaine produit, une machine d'exécution ou un membre de l'équipe.

## Indicateurs clés d'efficacité

### Cartes de synthèse

| Indicateur | Définition et calcul |
| --- | --- |
| Tâches terminées (avec part des agents) | Nombre de tâches terminées sur la période qui restent à l'état **Done** (chaque tâche est comptée une fois à sa dernière date de clôture) ; la part des agents correspond au pourcentage de tâches menées à bien par des agents |
| Temps médian d'agent | Temps médian d'exécution active des agents par tâche terminée ; l'attente en file et les exécutions annulées sont exclues, et les exécutions parallèles qui se chevauchent ne sont comptées qu'une fois. La même carte affiche également **Median waiting for people** (temps cumulé passé en **Blocked** et **In Review**) et **Median cycle time** (temps écoulé entre le premier passage à **In Progress** et la clôture ; les tâches terminées sans avoir démarré sont exclues) |
| Exécutions moyennes par tâche | Nombre moyen d'exécutions sur toute la durée de vie des tâches terminées par des agents sur la période (hors exécutions annulées), avec le détail des exécutions de l'Agent coordinateur (**Lead Agent runs**) |
| Taux de réussite des exécutions (avec taux de reprise) | Parmi les exécutions mises en file sur la période, rapport entre les exécutions réussies et la somme des exécutions réussies et échouées. Le **Rework rate** (taux de reprise) correspond à la part des tâches terminées par des agents sur la période qui sont revenues d'**In Review** à **In Progress** ou ont été rouvertes après clôture (le passage d'**In Review** à **Blocked** ne compte pas comme une reprise) |

### Tendances et tableau de répartition

- **Tasks and time** : les barres indiquent le nombre quotidien de tâches terminées ; les courbes suivent le temps médian d'agent, le temps d'attente humain et le temps de cycle total.
- **Runs per task** : les barres indiquent le nombre quotidien de tâches terminées par des agents ; la courbe suit le nombre médian quotidien d'exécutions par tâche (tandis que la carte de synthèse en haut affiche la moyenne).
- **Queue wait** : mesure la durée d'attente entre l'entrée en file et le début effectif de l'exécution. P50 signifie que la moitié des exécutions démarrent dans ce délai ; P90 signifie que 90 % démarrent dans ce délai.
- **Tableau de répartition** : basculez entre **By project**, **By runtime** et **By period** sous les graphiques. La colonne **Runs** comptabilise toutes les exécutions mises en file sur la période, y compris les exécutions de l'Agent coordinateur et celles portant sur des tâches encore en cours.

## Diagnostiquer les goulots d'étranglement

Appuyez-vous sur ces signaux pour identifier ce qui ralentit la livraison :

- **Le temps de cycle augmente alors que le temps d'agent reste stable** : vérifiez si **Median waiting for people** a augmenté. Si c'est le cas, consultez l'activité des tâches pour repérer les questions bloquantes sans réponse ou les livraisons en attente dans **In Review**.
- **Le temps d'attente en file s'allonge** : passez le tableau de répartition sur **By runtime** pour repérer les machines saturées, puis consultez les motifs d'attente dans la [file d'attente des agents](../use/my-tasks.md#agent-queue). Vérifiez si un runner a épuisé ses emplacements de concurrence ou s'il a suspendu la prise de nouvelles tâches en raison de la [protection contre la surcharge](../configure/runtimes.md).
- **Le temps d'agent et le taux de reprise augmentent ensemble** : comparez les motifs de renvoi avec les journaux d'exécution dans [Suivre l'avancement](../use/follow-progress.md) afin d'identifier les points de blocage récurrents, puis précisez les critères d'acceptation des besoins ou formalisez les conventions d'équipe dans les [Skills](../project/skills.md) du projet.
