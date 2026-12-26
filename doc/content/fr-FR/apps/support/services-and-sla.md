---
title: "Services et SLA"
description: "Dans le catalogue de services de NocoSupport, définissez les horaires ouvrés ainsi que les objectifs de première réponse, de réponse suivante et de résolution par priorité, et découvrez comment sont calculées et rappelées les échéances d’un ticket."
---

Les échéances dans NocoSupport suivent les services souscrits par les clients. Le catalogue de services définit les horaires ouvrés et les objectifs de chaque service, tandis que le service souscrit par une entreprise et ses dates de validité sont enregistrés sur la fiche de l’[entreprise](customers.md#services-a-company-buys). Les échéances de chaque ticket en découlent.

## Catalogue de services

Gérez les services dans **System settings › Service catalog**. Chaque service comporte les réglages suivants :

| Paramètre | Description |
| --- | --- |
| **Name**, **Description** | Le nom et la description du service. Les clients voient leurs propres services sur la page d’accueil du portail |
| **Enabled** | Un service désactivé ne peut plus être attribué à une entreprise |
| **Default** | Lorsqu’un client n’a aucun service actif, le ticket suit le service par défaut. Il doit y avoir exactement un service par défaut |
| **Working hours** | **24×7**, ou des jours ouvrés, horaires de début et de fin et un fuseau horaire personnalisés. Les objectifs ne décomptent que les horaires ouvrés |
| **Targets** | Chaque priorité comporte trois objectifs : **First response**, **Next response** et **Resolution**, en minutes, heures ou jours. Laissez un objectif vide pour ne pas le suivre |
| **At risk** | Lorsque le temps restant passe sous ce seuil, le ticket est marqué comme à risque |

Une nouvelle installation ne contient aucun service ; le premier que vous créez devient le service par défaut. Créez-les en fonction des offres que vous vendez, par exemple :

| Service | Horaires ouvrés | Objectifs pour les tickets urgents (première réponse / réponse suivante / résolution) |
| --- | --- | --- |
| **Support standard** (par défaut) | Lundi au vendredi, 9 h 00–18 h 00 | 1 heure / 2 heures / 1 jour ouvré |
| **Support premium** | 24×7 | 30 minutes / 1 heure / 4 heures |

La modification des objectifs n’affecte que les tickets créés par la suite ; la modification du seuil **At risk** s’applique immédiatement aux tickets non terminés.

![Le catalogue de services, listant trois services avec leurs horaires ouvrés et le nombre d’entreprises qui les utilisent](https://static-docs.nocobase.com/v3/apps/support/services.webp)

## Les trois objectifs

- **Première réponse** : de la création du ticket jusqu’à la première réponse de votre équipe au client.
- **Réponse suivante** : de chaque réponse du client jusqu’à la réponse suivante de votre équipe.
- **Résolution** : de la création du ticket jusqu’à sa résolution ou sa fermeture.

Les deux objectifs de réponse continuent de décompter lorsque le ticket est en pause (en attente du client ou reporté) et s’arrêtent lorsque le ticket est terminé. L’objectif de résolution ne décompte que lorsque le ticket n’est pas terminé, et se met en pause lorsque le ticket est en attente, reporté ou terminé. Le temps de résolution dans les rapports exclut également le temps passé en attente du client.

## Où le SLA s’affiche

- **Liste des tickets** : chaque ligne indique le temps restant avant l’échéance la plus proche, ou la durée de retard, uniquement dans l’unité de temps la plus grande. **Breached** et **At risk** sous **All tickets › SLA risk** dans la barre latérale listent les tickets concernés.
- **Page d’un ticket** : le bloc SLA dans le panneau de droite affiche l’état de chaque objectif — **On track**, **At risk**, **Breached** ou **Not tracked** — et indique s’il a été respecté ou dépassé.
- **Listes de clients** : le nombre de tickets ouverts d’une entreprise ou d’un contact est coloré selon le ticket le plus critique.
- **Insights** : les rapports incluent le taux de respect des SLA et les tickets en dépassement de SLA ; consultez [Insights](insights.md).

## Rappels

Lorsqu’un ticket est à risque ou en retard, le système notifie son propriétaire (**SLA due soon**, **SLA overdue**). Les tickets en retard peuvent aussi être poussés dans le groupe de messagerie de votre équipe ; consultez [Ticket push](ticket-push.md).

Les tickets qui attendent trop longtemps une réponse du client disposent de leur propre rappel : lorsqu’un ticket reste en statut Waiting on customer au-delà du nombre de jours configuré, son propriétaire reçoit un rappel, puis le ticket est fermé automatiquement quelques jours plus tard ; consultez [Règles de tickets](ticket-rules.md).
