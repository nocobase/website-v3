---
title: "Inbox"
description: "Consultez et traitez les notifications envoyées par NocoSupport, découvrez quels événements les déclenchent et choisissez vos canaux de réception."
---

Les événements qui requièrent votre attention, comme un ticket qui vous est attribué ou un SLA proche de son échéance, arrivent dans **Inbox**.

![L’Inbox, avec la liste des notifications à gauche et le ticket concerné par une notification à droite](https://static-docs.nocobase.com/v3/apps/support/inbox.webp)

## Lire et traiter les notifications

Le bouton Inbox en haut à droite indique le nombre de notifications non lues ; cliquez dessus pour un aperçu rapide. Sur la page complète, vous pouvez basculer entre **Unread** et **All**, filtrer par type ou cliquer sur **Mark all as read**.

Sélectionnez une notification pour afficher son contexte à côté de la liste : pour un ticket, son statut, sa priorité, son entreprise, son responsable, son SLA et son activité récente. **Open ticket** vous amène directement au ticket. Vous pouvez marquer à nouveau une notification comme non lue ou la supprimer. Les touches J et K permettent de parcourir la liste, et Entrée ouvre la notification.

## Ce qui déclenche une notification

| Type | Vous recevez une notification lorsque |
| --- | --- |
| Tickets | un ticket vous est attribué ; un client écrit sur un ticket dont vous êtes responsable ou auquel vous participez ; un client n’a pas répondu depuis plusieurs jours ; un objectif SLA approche de son échéance ou est dépassé ; une tâche liée à votre ticket est terminée ; votre réponse n’a pas pu être distribuée |
| Tâches | une tâche vous est attribuée ; quelqu’un vous @mentionne dans une tâche ; une tâche ne parvient plus à lire son issue liée |
| Validations | une validation attend votre décision ; une validation que vous avez demandée est validée, refusée ou renvoyée |
| Agent | l’Agent n’a pas pu fonctionner ; l’Agent transmet un ticket à un humain |
| Canaux et documents | un groupe de discussion attend d’être associé ; la synchronisation de documents externes a échoué |

À l’exception des nouveaux messages clients, les notifications liées aux tickets ne sont envoyées qu’au responsable du ticket : pensez donc à attribuer ou prendre en charge rapidement les tickets sans responsable.

<span id="choose-the-channels-you-receive-on"></span>
## Choisir vos canaux de réception

Les notifications arrivent toujours dans l’Inbox. Une fois qu’un administrateur a configuré d’autres canaux, tels que l’e-mail, chacun peut choisir dans **Personal settings › Notifications** lesquels utiliser pour chaque type de notification.

Les canaux, les modèles de notification et le journal d’envoi se trouvent dans **System settings › Notifications**.

## Envoyer des alertes dans le groupe de votre équipe

Les nouveaux tickets, les tickets hors SLA et les tickets non attribués peuvent également être poussés dans le groupe de votre équipe sur Slack, Discord ou Lark / Feishu afin que toute l’équipe les voie ; consultez [Ticket push](ticket-push.md).
