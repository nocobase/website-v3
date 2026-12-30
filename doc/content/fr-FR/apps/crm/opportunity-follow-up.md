---
title: "Suivi des opportunités"
description: "L’agent Opportunity follow-up analyse les opportunités et suggère la prochaine étape. Il vérifie également les conditions demandées et suggère les validations à soumettre."
---

L’agent **Opportunity follow-up** lit l’ensemble des informations d’une opportunité : ses champs, son entreprise, ses contacts, ses tâches, ses commentaires, ses validations, ses e-mails et ses messages WhatsApp. Il suggère ensuite la prochaine étape. Il consulte également les [signaux d’entreprise](company-signals.md) des 30 derniers jours. Il ne modifie jamais rien de lui-même. La suggestion apparaît sous forme de carte dans la chronologie de l’opportunité et attend sur la page [To decide](inbox.md) de son responsable.

![Une carte Opportunity follow-up avec recommandation, conditions et prochaine étape](https://static-docs.nocobase.com/v3/apps/crm/opportunity-detail.webp)

## Quand il s’exécute

| Déclencheur | Description |
| --- | --- |
| **An opportunity is opened** | Une opportunité est créée directement ou par conversion d’un lead |
| **The daily check** | Opportunités à l’arrêt, opportunités dont la date de clôture prévue approche ou est dépassée, opportunités en pause devant reprendre, et opportunités dont l’entreprise a une actualité |
| **A task is completed** | Une tâche associée à l’opportunité est terminée |
| **Its approvals are decided** | Toutes les validations soumises ensemble ont reçu une décision |
| **The customer writes** | L’e-mail du client est synchronisé dans la chronologie de l’opportunité, ou 30 minutes se sont écoulées après son dernier message WhatsApp |

Les délais en jours proviennent de [Délais](settings.md#time-limits). Les opportunités gagnées ou perdues ne font plus l’objet d’un suivi. Pour lancer un suivi manuellement, cliquez sur **Run Opportunity follow-up** en haut de la fiche de l’opportunité. Pour les interrupteurs et les règles de la vérification quotidienne, voir [Gérer les agents](agents.md#automatic-triggers).

<span id="opportunity-card"></span>
## Carte d’opportunité

| Section | Contenu |
| --- | --- |
| Recommandation | **Advance** vers une étape, **Keep at it**, **Pause** (avec une tâche de reprise) ou **Mark lost** (avec un motif) |
| Niveau de confiance | **Likely**, **Possible** ou **Unlikely** |
| **Risks** | Ce qui pourrait faire échouer l’opportunité |
| **Terms** | Chaque condition demandée par le client, annotée **Within the standard**, **Approved**, **Awaiting approval**, **Rejected** ou **Needs approval** |
| **Approvals to request** | Conditions hors des [critères de validation](approval-review.md#approval-standards) ; accepter les soumet aux responsables commerciaux |
| **Contacts and roles** | Les interlocuteurs côté client et leur rôle dans la décision |
| **Suggested changes** | Le montant, la devise, la date de clôture prévue et d’autres champs |
| **Next step** | Une tâche ou un e-mail, comme sur la [carte de lead](lead-follow-up.md#lead-card) |

Si le profil de l’entreprise associée à l’opportunité est incomplet (site web, secteur, taille, localisation ou présentation manquant) et qu’il n’a pas fait l’objet d’une recherche au cours des 90 derniers jours, l’agent Opportunity follow-up utilise son modèle pour rechercher l’entreprise sur le web avant de proposer la relance. La carte affiche **Looked the company up on the web**, et vous pouvez cocher les valeurs trouvées pour les enregistrer sur la fiche de l’entreprise. Pour les modèles compatibles avec la recherche web, voir [Recherche web](agents.md#web-search).

Tant qu’une condition nécessite une validation ou reste en attente de validation, l’agent ne fait pas avancer l’opportunité vers **Contract** ou **Won**.

Pour la gestion générale d’une carte, voir [Traiter les suggestions](agents.md#handle-suggestions). **Accept and submit** soumet les demandes de validation listées. Ne promettez pas ces conditions au client tant qu’elles n’ont pas été validées.

## Ajuster le suivi

- Modifiez le délai à partir duquel une opportunité est considérée comme à l’arrêt et le moment où vérifier la date de clôture prévue dans [Délais](settings.md#time-limits).
- Indiquez ce que vous vendez, à quel tarif et quand une validation est nécessaire dans les [consignes métier](agents.md#business-guidance).
- La méthode elle-même est définie dans le skill `opportunity-follow-up`, y compris les étapes commerciales et les preuves attendues à chaque étape ; voir [Skills](agents.md#skills).
