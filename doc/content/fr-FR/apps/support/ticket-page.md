---
title: "Traiter un ticket"
description: "Sur la page d’un ticket NocoSupport, consultez la chronologie, répondez au client, rédigez des notes internes, consultez le résumé et les tickets similaires, et fusionnez des tickets."
---

Lorsque vous ouvrez un ticket, la liste des tickets apparaît à gauche, la chronologie et la zone de réponse au centre, et les propriétés ainsi que les éléments liés à droite. Dans une fenêtre étroite, le panneau de droite est replié ; cliquez sur **Details** dans la barre supérieure pour l’ouvrir.

![Un ticket : la chronologie et le résumé au centre, et les propriétés, le client, les tickets similaires et le SLA à droite](https://static-docs.nocobase.com/v3/apps/support/ticket-page.webp)

## Chronologie

La chronologie liste par ordre chronologique tout ce qui s’est passé sur le ticket : les messages du client, les réponses de votre équipe, les notes internes et l’activité (comme un changement de statut, un nouveau propriétaire ou une tâche liée). Choisissez **Only messages with the customer** pour n’afficher que les messages du client et les réponses. Vous pouvez copier un lien vers n’importe quel message et l’envoyer à un collègue pour l’y conduire directement.

Seule votre équipe voit les notes internes. Seul l’auteur peut modifier ou supprimer une note, et une note supprimée laisse une ligne dans la chronologie.

Lorsqu’un client écrit dans une autre langue, cliquez sur l’icône de traduction à côté du message pour le traduire dans votre langue. L’original reste intact ; consultez [Traduction](translation.md).

## Résumé

Lorsque le [résumé de ticket](summary-and-drafts.md#ticket-summary) est activé, le résumé du ticket s’affiche en bas de la chronologie, au-dessus de la zone de réponse : ce que demande le client et qui doit agir, suivi d’une dernière phrase commençant par « Next: » qui précise la prochaine action à mener. Le résumé est régénéré lorsque la chronologie évolue, et vous pouvez également cliquer sur **Regenerate summary**.

## Réponses et notes

La zone de réponse propose deux modes :

- **Reply** : le client la voit. Elle repart par le canal d’origine du ticket, par exemple le fil d’e-mails ou le groupe de discussion initial.
- **Internal note** : seule votre équipe la voit. Utilisez-la pour consigner vos vérifications ou demander de l’aide à un collègue.

Le bouton d’envoi permet simplement d’envoyer (**Reply**), ou de choisir **Reply & Waiting on customer**, **Reply & resolve** ou **Reply & close** pour répondre et changer le statut en une seule opération.

À côté de la zone de réponse figurent deux entrées d’IA :

- **Draft a reply** : l’Agent rédige un brouillon à partir de la base de connaissances, des notes internes et des résultats de l’investigation. Vous pouvez l’utiliser directement (**Use and send**), le modifier avant envoi (**Edit**) ou le rejeter (**Reject**) ; consultez [Rédiger un brouillon de réponse](summary-and-drafts.md#draft-a-reply).
- **Ticket assistant** : posez des questions à l’Agent à propos de ce ticket et demandez-lui de faire des recherches, de rédiger des notes ou de préparer des tâches ; consultez [Assistant de ticket](ticket-assistant.md).

Lorsqu’un client écrit dans une autre langue, la zone de réponse peut traduire ce que vous rédigez dans la langue du client. Vérifiez la traduction avant d’envoyer.

Certains canaux restreignent l’envoi. Par exemple, au-delà de la fenêtre de 24 heures, WhatsApp n’autorise que les messages modèles, et le service client WeChat n’autorise plus aucune réponse 48 heures après le dernier message du client. Lorsqu’une réponse ne peut pas être remise, la zone de réponse en explique la raison ; vous pouvez alors rédiger une note interne ou joindre le client par un autre moyen ; consultez [Plateformes de messagerie](chat-platforms.md).

## Panneau de droite

| Section | Contenu affiché |
| --- | --- |
| Propriétés | Statut, priorité, tags, propriétaire, participants, service, SLA et tickets éventuellement fusionnés dans celui-ci |
| Client | L’entreprise, le contact et le service utilisé par ce ticket. Cliquez sur **Choose service** pour utiliser un autre service ; lorsque le service a expiré, le SLA continue tout de même de le suivre |
| Tickets similaires | **The tickets that report it** et **Possibly related**, identifiés par [Trouver le même problème](triage-and-grouping.md#find-the-same-problem) |
| Tâches | Tâches liées et issues externes : créez une tâche, liez une tâche existante ou ajoutez un élément sur GitHub, Linear, Jira ou NocoBase Studio via **From an integration** ; consultez [Tâches et issues externes](tasks-and-approvals.md) |
| Validations | Les validations liées à ce ticket. Vous pouvez créer une nouvelle validation (**New approval**), par exemple pour un remboursement ou une prolongation de service ; consultez [Validations](approvals.md) |

Le SLA indique le temps restant ou la durée de retard, et précise si la première réponse, la réponse suivante et la résolution ont chacune été respectées ; consultez [Services et SLA](services-and-sla.md).

<span id="merge-tickets"></span>
## Fusionner des tickets

Lorsqu’un même client ouvre deux tickets pour le même sujet, vous pouvez fusionner l’un dans l’autre : choisissez **Merge ticket** dans le menu d’actions du ticket, puis sélectionnez le ticket cible. Les deux tickets doivent appartenir à la même entreprise et au même contact.

Après la fusion :

- Le ticket fusionné est fermé automatiquement et passe en lecture seule ; vous ne pouvez plus qu’y ajouter des notes. Ses messages antérieurs y restent conservés.
- Les e-mails ou messages de groupe que le client envoie par la suite sur le ticket d’origine arrivent dans le ticket cible.
- Lorsque vous répondez sur le ticket cible, la réponse repart par défaut par le canal sur lequel le client a écrit en dernier. Vous pouvez choisir le canal d’envoi d’un ticket dans **Send to**.
- Si le client envoie un message au ticket fusionné depuis le portail ou via l’API, le message est refusé et le ticket dans lequel il a été fusionné lui est indiqué.

Par défaut, les agents support comme les superviseurs peuvent fusionner des tickets.

## Tickets similaires

[Trouver le même problème](triage-and-grouping.md#find-the-same-problem) regroupe les tickets qui signalent le même problème, et chaque ticket d’un groupe apparaît dans **Similar tickets** dans le panneau de droite des autres. Trouvez la cause une seule fois, puis répondez à tous les clients concernés.

Si un ticket a été regroupé à tort, vous pouvez le marquer **Not the same problem**, ou retirer ce ticket du groupe. Pour les tickets **Possibly related**, vous pouvez confirmer s’il s’agit du même problème. Les problèmes principaux (**Top issues**) dans [Insights](insights.md) sont également comptabilisés à partir de ces groupes.
