---
title: "Opportunités"
description: "Suivez vos opportunités à travers leurs étapes dans NocoCRM, avec le montant, la date de clôture prévue, les contacts et leurs rôles, et marquez-les comme gagnées, perdues ou en pause."
---

Une opportunité est une affaire commerciale confirmée : une entreprise a exprimé un besoin clair et échange avec vous autour d’un projet précis. Faites-la avancer étape par étape jusqu’à ce qu’elle soit gagnée ou perdue. Vous pouvez créer une opportunité directement ou lorsque vous [convertissez un lead](leads.md#convert-a-lead).

![Le tableau des opportunités, avec une colonne pour chaque étape](https://static-docs.nocobase.com/v3/apps/crm/opportunities.webp)

## Étapes

Chaque étape est associée à une probabilité de gain, utilisée pour calculer le pipeline pondéré dans [Reports](overview-and-reports.md#reports).

| Étape | Probabilité de gain | Une opportunité se trouve à cette étape lorsque |
| --- | --- | --- |
| **Initial contact** | 10 % | Un contact est identifié et manifeste un premier intérêt. |
| **Qualification** | 25 % | Le client a précisé son besoin, l’envergure du projet et le mode de déploiement ou l’édition souhaitée. |
| **Validation** | 45 % | Une démonstration, un POC ou un essai a eu lieu, et des retours ont été recueillis. |
| **Proposal** | 60 % | Un devis formel a été envoyé. |
| **Negotiation** | 75 % | Le prix, les modalités de paiement, les licences ou les clauses contractuelles sont en cours de négociation. |
| **Contract** | 90 % | Les conditions sont arrêtées, les conditions non standard sont validées et le contrat est chez le client pour signature. |
| **Won** | 100 % | Le contrat signé a été retourné. |
| **Lost** | 0 % | L’opportunité est perdue. |
| **Paused** | 0 % | L’opportunité est mise en pause pour le moment. |

L’Agent [Opportunity follow-up](opportunity-follow-up.md#opportunity-card) propose des étapes selon ces critères. Tant que certaines conditions nécessitent encore une validation, il ne suggère ni Contract ni Won.

Marquer une opportunité comme perdue requiert un motif de perte ; la mettre en pause requiert un motif de mise en pause, et vous pouvez renseigner une date de reprise prévue. Gagner une opportunité fait passer le statut de son entreprise à **Customer**.

## Contacts et rôles

Les contacts d’une opportunité proviennent de l’entreprise à laquelle elle appartient. Chacun est qualifié selon son rôle dans la décision : décideur (**Decision maker**), champion (**Champion**), évaluateur (**Evaluator**), influenceur (**Influencer**), utilisateur final (**End user**), bloqueur (**Blocker**) ou autre (**Other**).

![La page d’une opportunité, avec la carte de suivi, les onglets et les détails](https://static-docs.nocobase.com/v3/apps/crm/opportunity-detail.webp)

## Validations

Lorsque le client demande une remise, des modalités de paiement ou d’autres conditions sortant de vos standards, soumettez une demande de validation depuis l’onglet **Approvals** de l’opportunité ; consultez [Validations](approvals.md).

## Rappels de date de clôture

Les opportunités dont la date de clôture prévue est proche ou dépassée apparaissent dans [Overview](overview-and-reports.md#overview), et le passage quotidien en assure le suivi. Le nombre de jours considéré comme proche est défini dans [Délais](settings.md#time-limits) (7 par défaut).
