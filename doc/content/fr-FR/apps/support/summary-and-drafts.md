---
title: "Résumés et brouillons de réponse"
description: "Le résumé de ticket de NocoSupport indique en deux phrases ce que demande le client, qui est attendu et la prochaine étape ; le brouillon de réponse est rédigé à partir de la base de connaissances, des notes internes et des conclusions de l’investigation, pour être envoyé, modifié ou rejeté par votre équipe."
---

<span id="ticket-summary"></span>
## Résumé du ticket

Le résumé du ticket s’affiche en bas de la chronologie, au-dessus de la zone de réponse. En deux phrases, il indique ce que demande le client et qui est attendu sur le ticket, suivi d’une dernière phrase commençant par « Next: » qui précise la seule action à entreprendre ensuite, par exemple répondre au client, lui demander des précisions, assurer le suivi d’une tâche liée ou lancer une validation.

- Lorsque la chronologie change, le résumé est régénéré : immédiatement si quelqu’un a le ticket ouvert, sinon à la prochaine ouverture du ticket.
- Cliquez sur **Regenerate summary** pour l’actualiser manuellement.
- Le résumé pouvant s’appuyer sur des notes internes, seule votre équipe peut le voir ; les clients n’y ont pas accès.

Le résumé est rédigé dans la [langue de travail de l’Agent](agents.md#basics) et peut être traduit dans votre langue.

![Le résumé du ticket en bas de la chronologie, indiquant ce que demande le client et la prochaine étape](https://static-docs.nocobase.com/v3/apps/support/ticket-page.webp)

<span id="draft-a-reply"></span>
## Rédiger un brouillon de réponse

Cliquez sur **Draft a reply** à côté de la zone de réponse pour que l’Agent prépare un brouillon de réponse pour le ticket :

1. Il détermine d’abord à partir du ticket quoi rechercher, puis interroge la base de connaissances et les documents externes avec vos droits.
2. Il rédige le brouillon à partir des articles trouvés, des notes internes du ticket, des conclusions de [l’investigation](investigation.md) et des réponses issues de tickets similaires résolus.
3. Le brouillon est rédigé dans la langue du client, avec les articles utilisés listés sous **Sources:**.

Sur la carte du brouillon, vous pouvez :

- **Use and send** : envoyer le brouillon tel quel au client.
- **Edit** : le placer dans la zone de réponse pour le modifier avant envoi.
- **Reject** : ne pas utiliser ce brouillon.

Quelques cas particuliers s’accompagnent d’une mention dédiée :

- Lorsque la base de connaissances ne corrobore pas la réponse, le brouillon affiche « The knowledge base does not back this, so check it before sending. », et la question est également enregistrée comme un [Knowledge gap](knowledge-gaps.md).
- Si le client envoie un nouveau message après la rédaction du brouillon, celui-ci est signalé comme obsolète.
- Les articles internes peuvent servir de référence, mais le brouillon n’en recopie jamais le texte à l’intention du client et ne mentionne jamais de collègues, de tâches internes ni de numéros d’autres tickets.

Lorsque la réponse cite un article du Help center, le lien vers l’article est ajouté à la fin de la réponse ; consultez [Help center](knowledge.md#help-center).

Un brouillon n’est généré que sur demande, lorsque quelqu’un clique ; l’Agent n’en rédige pas spontanément. Pour que l’Agent prépare une réponse dès qu’un client écrit, consultez [Réponse automatique](auto-reply.md).

<span id="rules-for-writing-to-customers"></span>
## Règles de rédaction à destination des clients

Les brouillons de réponse et les réponses automatiques suivent les mêmes règles, définies dans le skill `customer-voice` : comment formuler une réponse, ce qui peut être communiqué et ce qui doit rester interne à l’équipe (notes internes, articles internes, noms des collègues, tâches et validations). Pour ajuster le ton des réponses, modifiez ce skill dans **System settings › AI › Skills**.

## Taux d’acceptation

Sur la [page Agent](agents.md#runs-and-acceptance), la carte des brouillons de réponse indique combien ont été utilisés tels quels, utilisés après modification et rejetés. Si beaucoup sont modifiés ou rejetés, vérifiez d’abord s’il manque du contenu dans la base de connaissances, puis envisagez d’ajuster le skill.
