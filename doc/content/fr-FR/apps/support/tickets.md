---
title: "Tickets et statuts"
description: "Les vues, filtres et tris de tickets dans NocoSupport, les cinq statuts de ticket et leur évolution, ainsi que la priorité, le canal et l’attribution automatique."
---

Les tickets sont au cœur de NocoSupport : toute question envoyée par un client depuis n’importe quel canal devient un ticket, auquel se rattache tout ce qui suit — messages, notes, tâches et validations. Pour traiter un ticket, consultez [Traiter un ticket](ticket-page.md).

![La liste des tickets avec un ticket ouvert à droite, dont la chronologie affiche les modifications de tri, une note d’investigation et le résumé](https://static-docs.nocobase.com/v3/apps/support/tickets.webp)

## Vues de tickets

Le groupe **Support** de la barre latérale propose deux listes de tickets :

- **My tickets** : les tickets dont vous êtes propriétaire ou auxquels vous participez. La colonne **My role** indique **Owner** ou **Participant**. Vous pouvez basculer entre **Not done**, **Done** et **All**.
- **All tickets** : se déplie en **Unassigned** et **Awaiting reply** ; **Breached** et **At risk** sous **SLA risk** ; ainsi que **Open**, **Waiting on customer**, **Postponed**, **Resolved** et **Closed** sous **Status** (replié par défaut). Le sélecteur de vue au-dessus de la liste propose également **Not done**, **My tickets** et **All tickets**.

**Tags**, en bas de la barre latérale, classe les tickets par tag et est replié par défaut.

Vous pouvez rechercher dans la liste par mot-clé et la filtrer par **Status**, **Priority**, **Owner**, **Company**, **Service**, **Tags**, **Channel** et **Created**. Les options de tri sont **Needs attention first**, **Recently updated**, **Newest first**, **Highest priority first** et **SLA due soonest**.

Chaque ligne affiche le numéro du ticket, son titre, le client, le SLA et le propriétaire. Les tickets pour lesquels le client attend votre réponse portent la mention **Awaiting reply**, et les tickets associés à une tâche ou une validation inachevée sont également signalés. Le SLA n’affiche que l’unité de temps la plus grande, par exemple « 9 days overdue ».

> [!NOTE]
> Lorsque vous recherchez par numéro, le ticket correspondant exactement à ce numéro apparaît en premier. Vous pouvez aussi rechercher un ticket directement depuis n’importe quelle page en appuyant sur ⌘K (Ctrl+K sous Windows).

<span id="statuses"></span>
## Statuts

Un ticket dispose de cinq statuts fixes :

| Statut | Signification | Ce que voit le client sur le portail |
| --- | --- | --- |
| **Open** | C’est au tour de l’équipe support d’agir | In progress |
| **Waiting on customer** | En attente d’une réponse ou d’informations du client ; le ticket repasse en Open dès que le client répond | Waiting for you |
| **Postponed** | Mis de côté pour le moment ; il repasse automatiquement en Open à l’échéance **Postpone until** | In progress |
| **Resolved** | Le problème est résolu ; une réponse du client pendant le délai de réouverture rouvre le ticket | Resolved |
| **Closed** | Le ticket est terminé et ne peut plus être rouvert | Closed |

Pour reporter un ticket, choisissez l’échéance **Postpone until**. Vous pouvez ajouter un motif (**Reason**) visible uniquement par votre équipe.

Les statuts évoluent principalement à travers ces actions :

- Lorsque vous répondez, choisissez **Reply & Waiting on customer**, **Reply & resolve** ou **Reply & close** pour répondre et changer le statut en une seule opération.
- Lorsque le client répond alors que le ticket est en attente de sa réponse, le ticket repasse automatiquement en Open.
- Le client clique sur **Mark as resolved** dans le portail.
- Lorsqu’un ticket résolu reçoit une réponse du client pendant le délai de réouverture, il se rouvre automatiquement.
- Lorsqu’un ticket reste trop longtemps en attente du client, le système envoie d’abord un rappel au propriétaire, puis le ferme automatiquement.

Le délai de réouverture ainsi que le nombre de jours avant le rappel et avant la fermeture automatique se configurent dans [Règles de tickets](ticket-rules.md). Ils sont respectivement de 7, 3 et 7 jours par défaut.

<span id="priority"></span>
## Priorité

La priorité peut être **Urgent**, **High**, **Normal** ou **Low** ; elle est réglée sur Normal par défaut. Elle détermine quels objectifs du service s’appliquent au SLA du ticket ; consultez [Services et SLA](services-and-sla.md).

Lorsque des clients soumettent un ticket sur le portail (ou en créent un via l’API), ils peuvent choisir un niveau d’**Impact** : **Only me**, **Some of my colleagues**, **Our business has stopped** ou **Not sure**. Le système définit la priorité initiale à partir de la correspondance configurée dans **Priority by impact**. Par défaut, Only me et Not sure correspondent à Normal, Some of my colleagues à High, et Our business has stopped à Urgent. Le [tri des tickets](triage-and-grouping.md) peut ensuite relever la priorité, mais ne l’abaisse jamais en dessous de la priorité associée à l’impact choisi par le client.

## Canal

Chaque ticket enregistre son **Channel** : **Entered by staff**, **Customer portal**, **Email**, **Web form**, **Discord**, **Slack**, **Microsoft Teams**, **WhatsApp**, **Lark / Feishu**, **WeChat** ou **API**. Les réponses repartent par le canal d’origine du ticket ; consultez [Canaux et liaison de groupes](channels.md).

Seuls les tickets saisis par l’équipe (**Entered by staff**) et ne comportant aucune validation peuvent être supprimés, et seuls les superviseurs disposent par défaut de ce droit. Lorsque les autres tickets ne sont plus nécessaires, passez-les en Closed.

## Propriétaire et participants

- **Propriétaire** : la personne responsable du ticket. Lorsqu’un ticket n’a pas de propriétaire, n’importe quel agent support peut cliquer sur **Claim** pour le prendre en charge. Les superviseurs peuvent attribuer des tickets à d’autres membres.
- **Participants** : les personnes qui travaillent ensemble sur le ticket. Lorsque vous répondez ou rédigez une note sur un ticket appartenant à un collègue, vous devenez automatiquement participant ; vous pouvez aussi ajouter ou retirer des participants manuellement. Une personne qui devient propriétaire est retirée des participants.

Les agents support peuvent intervenir sur tous les tickets, pas uniquement sur ceux dont ils sont propriétaires.

## Attribution automatique

Un ticket créé sans propriétaire est attribué automatiquement selon **System settings › Assignment rules** : les règles activées sont évaluées dans l’ordre, et la première règle qui correspond décide du destinataire.

- **Conditions** : service, tag, canal, priorité et plage horaire d’application de la règle (jours de la semaine et horaires, pouvant chevaucher minuit).
- **Méthode** : une personne précise, une rotation au sein d’un groupe, ou le membre ayant le moins de tickets ouverts.

L’interrupteur **Auto-assignment** sur la page permet de désactiver globalement l’attribution automatique ; elle est activée par défaut. Consultez [Configuration métier](settings.md#assignment-rules).
