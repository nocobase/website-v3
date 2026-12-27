---
title: "Ticket push"
description: "Transférez les nouveaux tickets de NocoSupport, les tickets ayant dépassé leur SLA et les tickets non assignés vers les canaux et groupes de votre équipe sur Slack, Discord ou Lark / Feishu."
---

**Ticket push** publie les tickets qui nécessitent l’attention de votre équipe dans vos propres canaux de messagerie, comme votre groupe d’astreinte. Contrairement aux canaux des [plateformes de messagerie](chat-platforms.md), les messages poussés sont destinés à votre équipe, et non aux clients.

## Événements poussés

| Événement | Moment d’envoi |
| --- | --- |
| **New ticket** | Lorsqu’un ticket est créé |
| **SLA breached** | Lorsqu’un ticket non terminé dépasse l’un de ses objectifs |
| **Unassigned** | Lorsqu’un ticket non terminé n’a toujours pas de responsable après un délai défini en minutes suivant sa création ; de 5 à 1 440 minutes, 60 par défaut |

Le message poussé contient le titre du ticket, ses informations clés ainsi qu’un bouton permettant d’ouvrir directement le ticket.

![Règles Ticket push, poussant les événements de dépassement de SLA, de nouveau ticket et de ticket non assigné vers un canal Slack](https://static-docs.nocobase.com/v3/apps/support/ticket-push.webp)

## Préparer un bot

Les notifications sont envoyées par un bot ; les bots Discord, Lark / Feishu et Slack sont pris en charge. Connectez le bot dans le groupe **Ticket push** de **System settings › Connections**, puis activez sa fonctionnalité **Notifications** sur la page de la connexion (activée par défaut). Un même bot peut servir à la fois de [canal de tickets](chat-platforms.md) et pour les notifications push.

Le bot doit d’abord être invité dans le canal ou le groupe cible et disposer de l’autorisation d’y envoyer des messages.

## Configurer les règles de push

Ajoutez des règles dans **System settings › Ticket push** :

1. Choisissez l’**Event** ; pour **Unassigned**, indiquez également le nombre de minutes.
2. Choisissez le bot, puis le canal (Discord, Slack) ou le groupe (Lark / Feishu) dans lequel il publie.
3. Enregistrez.

Chaque règle peut être activée ou désactivée individuellement, et vous pouvez envoyer un message de test pour vérifier sa bonne réception. Il ne peut y avoir qu’une seule règle pour un même événement et un même canal. Lorsque la connexion d’un bot est supprimée, ses règles sont supprimées avec elle.

Par défaut, seuls les superviseurs peuvent gérer **Ticket push**.
