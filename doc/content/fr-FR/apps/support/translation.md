---
title: "Traduction"
description: "NocoSupport traduit les messages clients dans votre langue et vos réponses dans celle du client, identifie la langue utilisée par chaque client et rédige les accusés de réception, brouillons et réponses automatiques dans la langue du client."
---

Les clients de NocoSupport peuvent écrire dans n’importe quelle langue. **Translation** permet à votre équipe de travailler dans sa propre langue tout en répondant aux clients dans la leur. La traduction nécessite que l’Agent et cette capacité soient activés ; consultez la [page Agent](agents.md#capabilities).

## Lire les messages clients

Cliquez sur l’icône de traduction à côté d’un message client ou du titre du ticket : le message est traduit dans la langue de votre interface et affiché sous l’original. Vous pouvez également sélectionner **Choose a language to translate into** pour choisir une autre langue. Le message d’origine n’est jamais modifié et vous pouvez cliquer sur **Hide translation** à tout moment. Lorsqu’un message est déjà dans votre langue, le système vous indique qu’il n’y a rien à traduire.

Les contenus rédigés par l’Agent, tels que les résumés, brouillons, réponses automatiques et descriptions des groupes de tickets similaires, peuvent être traduits de la même manière.

## Répondre dans la langue du client

Lorsqu’un client utilise une autre langue, la zone de réponse peut traduire ce que vous rédigez dans la langue du client. Une fois la traduction effectuée, le message « Traduit en … : vérifiez avant l’envoi » s’affiche, et vous envoyez votre réponse après l’avoir relue.

Le client ne reçoit que la version traduite de la réponse. La chronologie conserve votre texte d’origine, visible uniquement par votre équipe.

## Langue du client

Chaque ticket enregistre la **Customer's language**, qui provient de l’une des trois sources suivantes :

- **From the customer's messages** : détectée à partir de ce que le client a écrit ;
- **Asked for by the customer** : le client a demandé à recevoir des réponses dans une langue précise ;
- **Chosen by a colleague** : un agent support l’a définie manuellement.

La langue du client détermine la langue dans laquelle les réponses sont traduites, ainsi que celle utilisée pour rédiger les [accusés de réception](settings.md#acknowledgements), les [brouillons de réponse](summary-and-drafts.md#draft-a-reply) et les [réponses automatiques](auto-reply.md).

<span id="the-language-of-acknowledgements"></span>
## La langue des accusés de réception

L’accusé de réception des nouveaux tickets est préconfiguré en 12 langues et envoyé dans la langue du client. Pour les accusés de réception par e-mail et formulaire web, le système commence par détecter localement la langue du client. S’il n’y parvient pas et que la traduction est activée, il demande à l’Agent de l’identifier ; si la langue reste impossible à déterminer, ou si le client n’a rédigé aucun texte, il utilise la version correspondant à la langue de travail de l’Agent. Pour les accusés de réception sur les canaux de messagerie, il utilise la version anglaise lorsque la langue ne peut pas être déterminée. Consultez [Accusés de réception](settings.md#acknowledgements).

## Ce que l’équipe rédige pour l’équipe

Les résumés, raisons de tri, notes d’investigation et synthèses hebdomadaires, qui sont destinés à votre équipe, utilisent la **Agent working language** définie sur la page Agent, quelle que soit la langue du client.
