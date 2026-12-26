---
title: "Réponse automatique"
description: "La réponse automatique de NocoSupport répond aux questions que la base de connaissances permet de traiter lorsqu’un client écrit, et transmet le reste à votre équipe. Elle fonctionne d’abord à l’essai, et ne peut envoyer directement qu’une fois que la part de réponses envoyées telles quelles atteint le seuil défini."
---

La fonction **Automatic reply** s’adresse directement au client : lorsqu’un client envoie un message, l’Agent détermine s’il peut y répondre directement. Si oui, il prépare une réponse ; sinon, il transmet le ticket à un agent support en précisant la raison. Elle comporte trois niveaux :

| Niveau | Comportement |
| --- | --- |
| **Off** | Valeur par défaut. Aucune réponse automatique |
| **On trial** | Rédige uniquement des brouillons de réponse, qu’un agent support confirme avant l’envoi |
| **Send directly** | Répond directement au client. Ne peut être activé qu’une fois le seuil de la période d’essai atteint |

Choisissez le niveau sur la carte **Automatic reply** de la [page Agent](agents.md#capabilities).

## Ce à quoi elle répond

La réponse automatique traite uniquement les cas suivants :

- les réponses sourcées ;
- les formules de politesse, par exemple lorsqu’un client dit merci ;
- une demande d’informations complémentaires au client, une seule fois par ticket.

Tout le reste est transmis à un agent support, par exemple lorsque le client demande à parler à un humain, qu’il est mécontent, que le sujet porte sur des tarifs, des contrats ou la sécurité, qu’il ne s’agit pas d’une demande de support, que le client repose sans cesse la même question, que la base de connaissances ne permet pas de répondre ou qu’une validation est nécessaire. Lorsqu’elle transmet le ticket à un humain, elle en inscrit la raison sur le ticket et notifie le responsable (**Agent hands over**).

La réponse automatique consulte uniquement le **Help center** (tant que celui-ci est ouvert) et les [documents externes](knowledge.md#external-documents). Elle ne lit ni les articles internes ni le contexte défini sur la page Agent : tout ce qu’elle écrit aux clients provient donc exclusivement de contenus publics.

Dès qu’un agent support a répondu en personne sur un ticket, ce ticket ne reçoit plus aucune réponse automatique ; il en va de même dès que le client demande à parler à un humain.

## À l’essai

En mode **On trial**, la réponse préparée par l’Agent apparaît sur le ticket sous la forme d’une carte **Automatic reply · On trial**. Un agent support peut l’utiliser et l’envoyer, la modifier puis l’envoyer, ou la rejeter, comme pour les [brouillons de réponse](summary-and-drafts.md#draft-a-reply). La carte indique également si, dans l’hypothèse où l’envoi direct était activé, cette réponse aurait été envoyée automatiquement ou laissée à un humain pour une raison précise — par exemple l’absence de source ou le fait que le client ait déjà été relancé une fois.

![Réponse préparée par la réponse automatique à l’essai au-dessus de la zone de réponse, accompagnée de l’article du Help center auquel elle fait référence](https://static-docs.nocobase.com/v3/apps/support/reply-draft.webp)

## Activer l’envoi direct

Pour activer l’envoi direct, le seuil requis doit d’abord être atteint. La colonne **Sending directly** indique où vous en êtes :

- **Replies decided** : le nombre de réponses à l’essai récentes qu’un agent support a utilisées ou modifiées ; par défaut, au moins 30 ;
- **Sent as drafted** : la part de ces réponses envoyées telles quelles ; par défaut, au moins 90 %.

Vous pouvez ajuster ces deux paramètres : de 20 à 500 réponses, et de 70 % à 100 %. Ce n’est qu’une fois le seuil atteint que vous pouvez sélectionner **Send directly**.

Une fois l’envoi direct activé, chaque réponse est de nouveau vérifiée avant d’être envoyée, et si le seuil n’est plus atteint, le système repasse automatiquement en mode **On trial**. Les réponses sans source, ou celles qui poseraient une question au client une deuxième fois, restent confiées à un humain même lorsque l’envoi direct est activé.

**Sender name** définit le nom affiché sur la chronologie du ticket pour les réponses envoyées directement ; par défaut, il affiche « Agent ».

## Après l’envoi

Les réponses envoyées directement apparaissent sur la chronologie du ticket. Lorsqu’un agent support estime qu’une réponse est erronée, il peut choisir **Mark as wrong** dans les actions de ce message ; cela est alors pris en compte dans les indicateurs d’envoi direct.

Le taux **without problems** sur la carte **Automatic reply** mesure la proportion de réponses envoyées directement qui n’ont pas été marquées comme erronées, aux côtés du nombre total de réponses envoyées, marquées comme erronées et transmises à un humain.
