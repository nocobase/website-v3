---
title: "Règles de tickets"
description: "Définissez au bout de combien de temps un ticket en attente du client est clôturé automatiquement, et pendant combien de temps un ticket terminé peut être rouvert."
---

Deux actions s'appliquent automatiquement aux tickets : un ticket qui reste trop longtemps en attente du client est clôturé, et un ticket terminé est rouvert si le client répond dans le délai imparti. Configurez le nombre de jours pour ces deux règles dans **System settings › Ticket rules**. Par défaut, seuls les superviseurs peuvent accéder à cette page.

![La page Ticket rules, présentant les paramètres d'attente du client et de réouverture](https://static-docs.nocobase.com/v3/apps/support/ticket-rules.webp)

## En attente du client

Lorsqu'un ticket reste au statut **Waiting on customer**, NocoSupport commence par envoyer un rappel à son responsable, puis le clôture :

| Paramètre | Effet | Plage | Valeur par défaut |
| --- | --- | --- | --- |
| **Enabled** | Active ou désactive conjointement le rappel et la clôture | | Activé |
| **Remind the owner after** | Notifie le responsable du ticket (**Customer has not replied**) | 1 à 60 jours | 3 jours |
| **Close after** | Clôture le ticket ; doit être supérieur au délai de rappel | 2 à 90 jours | 7 jours |

Il s'agit de jours calendaires, décomptés à partir du moment où le ticket passe en attente du client. Tout changement de statut réinitialise le compteur.

## Réouverture

**Days after a ticket ends that it can be reopened** est compris entre 1 et 90 jours, avec 7 jours par défaut. Durant cette période, une réponse du client à un ticket résolu le rouvre automatiquement.

Passé ce délai, un nouveau message ne rouvre plus le ticket. Un e-mail, par exemple, arrive dans les [e-mails en attente](mail.md#waiting-mail), où un agent support peut le rattacher au ticket d'origine ou créer un nouveau ticket.

## Prise d'effet d'une modification

Une modification ne s'applique qu'aux tickets créés après son enregistrement. Les tickets existants conservent les délais en vigueur lors de leur création.
