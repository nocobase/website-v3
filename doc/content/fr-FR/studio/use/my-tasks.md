---
title: Mes tâches
metaDescription: Triez vos tâches selon la personne attendue dans My Tasks, basculez entre quatre vues dont la file d'attente des agents, et suivez toute l'activité via la boîte de réception et les tâches suivies.
---

**My Tasks** rassemble au même endroit toutes les tâches dont vous êtes responsable, exécutant ou abonné et les regroupe selon la personne qui a la main — pour vous concentrer immédiatement sur les décisions, réponses et réceptions tout en gardant la visibilité sur la file et les travaux en cours de l'équipe d'agents.

![Liste de tâches groupée à gauche avec traitement direct dans le panneau de détail à droite](https://static-docs.nocobase.com/studio-en-my-issues-20261111-normal-2x.webp)

## Groupes de tâches

Les tâches sont regroupées automatiquement selon leur étape en cours et la personne attendue :

| Groupe | Ce qui y apparaît |
| --- | --- |
| Following | Tâches que vous suivez, avec les nouvelles activités de vos collègues |
| Waiting for you | Éléments qui attendent votre décision, du plus ancien au plus récent |
| In progress | Tâches activement traitées par des agents ou des membres de l'équipe |
| Waiting for others | Tâches en attente de réponse ou de réception par un autre responsable |
| Backlog | Tâches qui n'ont pas encore démarré |
| Done | Tâches terminées au cours des sept derniers jours (replié par défaut) |

Chaque tâche n'apparaît que dans un seul groupe. Les tâches annulées sont masquées par défaut et accessibles via le filtre de statut. Le compteur affiché dans la barre latérale indique le nombre de tâches et de plans de tâches nécessitant votre attention — et non votre total de tâches.

**Waiting for you** centralise tout ce qui est bloqué sur vous, avec une indication claire de l'action attendue :

| Indicateur | Étape suivante |
| --- | --- |
| Needs your acceptance | [Examiner le rapport de livraison et fusionner](accept.md) |
| Needs your reply | [Répondre à la question bloquante](follow-progress.md#answer-blocking-questions) |
| Run failed | [Inspecter la cause de l'échec et décider de relancer](follow-progress.md#run-failures) |
| Plan awaiting confirmation | Vérifier le brouillon du plan et l'approuver ou demander des ajustements |
| Ownership handoff | Accepter ou refuser le transfert de responsabilité |

Une fois un élément traité, il reste brièvement en place afin que vous puissiez annuler votre action ou passer directement au suivant. En éditions Professional et Enterprise avec workflows multi-rôles, filtrez par **My role** pour afficher les tâches où vous êtes demandeur (Requester) ou responsable de développement (Development Owner). Consultez [Collaboration multi-rôles](multi-role-workflow.md#requester).

<span id="agent-queue"></span>
<span id="views"></span>

## Changer de vue

**My Tasks** et **Development › Tasks** proposent tous deux quatre vues, et Studio mémorise votre dernier choix :

- **Split** : liste et détails côte à côte — idéal pour traiter votre file élément par élément. Lorsqu'une tâche parente reste en **Backlog** tandis qu'une sous-tâche a démarré, la vue **Split** remonte directement cette sous-tâche active sous **In progress** avec un lien vers sa tâche parente.
- **Table** : déploie les tâches parentes et enfants en arborescence avec leurs propriétés clés — idéal pour auditer la structure et l'avancement en masse.
- **Board** : organise les cartes en colonnes de statut ; glissez-déposez les cartes pour changer de statut.
- **Agent queue** : regroupe par Agent d'exécution les tâches en cours, en file d'attente, en attente de réponse et non démarrées.

![Visualiser les tâches en cours, en file d'attente et en attente organisées par agent](https://static-docs.nocobase.com/studio-en-agent-queue-20261111-normal-2x.webp)

Dépliez n'importe quelle tâche en file dans **Agent queue** pour connaître la raison de son attente. Pour voir les tâches des autres membres de l'équipe, ouvrez **Development › Tasks** et passez en vue **Agent queue** (seules les tâches auxquelles vous avez accès s'affichent). Si les tâches patientent souvent faute de créneaux libres, demandez à un administrateur de vérifier la capacité et les limites de concurrence des [Runtimes](../configure/runtimes.md) ; si un agent précis est rarement sélectionné, vérifiez la description de ses capacités et son statut d'activation dans [Agents](../configure/agents.md).

## Filtrer les tâches

Affinez rapidement la liste grâce à la barre de recherche et aux filtres de projet, statut, priorité, libellé et **My role**. Le filtrage par demandeur ou responsable de développement remonte également directement les sous-tâches correspondantes.

Lorsque votre curseur n'est pas dans un champ texte, utilisez les raccourcis clavier pour naviguer plus vite :

| Raccourci | Action |
| --- | --- |
| <kbd>J</kbd> / <kbd>K</kbd> ou touches fléchées | Passer à la tâche suivante / précédente |
| <kbd>S</kbd> | Suivre ou ne plus suivre la tâche sélectionnée |
| <kbd>/</kbd> | Placer le curseur dans la recherche |
| <kbd>C</kbd> | Créer une nouvelle tâche |

<span id="inbox"></span>

## Boîte de réception

Cliquez sur l'icône de boîte de réception en haut à droite pour retrouver au même endroit les commentaires de vos collègues, mentions, affectations et notifications système. Chacun des trois points d'entrée principaux a un rôle distinct :

| Point d'entrée | Ce qui s'y trouve |
| --- | --- |
| My Tasks | Réceptions, questions bloquantes, échecs d'exécution et transferts de responsabilité |
| My Sessions | Réponses d'agents, questions de session et demandes d'autorisation |
| Inbox | Commentaires d'équipe, mentions, affectations, notifications système et décisions en attente |

![Consulter les notifications et ouvrir les tâches associées depuis la boîte de réception](https://static-docs.nocobase.com/studio-en-inbox-20261111-normal-2x.webp)

La boîte de réception (**Inbox**) propose trois vues :

- **All** : l'ensemble des messages ainsi que les décisions en attente de votre action.
- **Decisions** : les éléments qui attendent votre arbitrage. Les demandeurs peuvent basculer **All types** sur **Requester decisions** afin de [confirmer les exigences, répondre aux questions et réceptionner les livraisons](multi-role-workflow.md#requester) depuis un seul endroit.
- **Notifications** : les mises à jour informatives et messages système.

Vous pouvez aussi parcourir la boîte de réception avec <kbd>J</kbd> / <kbd>K</kbd>. Marquer un message comme lu ou le supprimer n'affecte que votre propre boîte de réception — cela ne clôture pas la tâche sous-jacente.

## Suivre des tâches

Cliquez sur l'icône d'étoile en haut à droite de toute tâche que vous pouvez consulter (ou appuyez sur <kbd>S</kbd>) pour l'ajouter à votre groupe **Following** (jusqu'à 100 tâches). Vous pouvez ainsi suivre son avancement en haut de **My Tasks** même sans en être responsable.

Pour être notifié des nouveaux commentaires ou changements de statut, activez l'abonnement aux notifications dans les propriétés de la tâche. Configurez vos canaux d'alerte personnels (son, notifications de bureau et push mobile) sous **Account settings › Notifications** (voir [Membres et rôles](../admin/members-and-roles.md)) ; pour la configuration serveur et le dépannage du push navigateur, consultez [Notifications](../admin/notifications.md).
