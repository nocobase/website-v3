---
title: "Revue des validations"
description: "L’agent Approval review vérifie les demandes de validation au regard des critères de validation et rédige une recommandation ainsi qu’un brouillon de commentaire de décision pour le valideur."
---

Lorsqu’une personne soumet une demande de validation, l’agent **Approval review** l’analyse au regard de vos critères de validation et rédige une recommandation pour le valideur. Seuls les valideurs destinataires de la demande peuvent la voir : ni le demandeur, ni un administrateur qui n’est pas valideur n’y ont accès. Elle attend également sur leur page [To decide](inbox.md).

![Une demande de validation accompagnée d’une carte Approval review pour le valideur](https://static-docs.nocobase.com/v3/apps/crm/approval-detail.webp)

## Quand il s’exécute

Il s’exécute automatiquement dès qu’une demande de validation est soumise (déclencheur **An approval is submitted**). Pour relancer l’analyse, cliquez sur **Run Approval review** sur la demande. Pour l’interrupteur correspondant, voir [Gérer les agents](agents.md#automatic-triggers).

## Carte de recommandation

| Section | Contenu |
| --- | --- |
| Recommandation | **Approve**, **Approve on conditions**, **Reject** ou **Ask for more** |
| **Why** | Le raisonnement en quelques phrases |
| **Asked vs standard** | Ce qui est demandé par rapport au standard, et l’impact sur le montant |
| **Conditions** | Les conditions dont une validation devrait être assortie |
| **Grounds** | Les faits sur lesquels repose la recommandation |
| **Taken together** | Les autres validations de l’opportunité, examinées dans leur ensemble |
| **Earlier requests** | Les demandes similaires déjà tranchées |
| **Risks** et **To add** | Ce qui pourrait poser problème et ce qui manque à la demande |
| **Decision comment** | Un brouillon de commentaire prêt pour votre décision |

**Approve as advised** et **Reject as advised** enregistrent la décision avec le commentaire rédigé. Vous pouvez également trancher directement sur la page de la demande. Pour **Ignore**, **Adjust** et **Discuss**, voir [Traiter les suggestions](agents.md#handle-suggestions).

Si la demande est tranchée par ailleurs ou retirée, la recommandation est marquée comme n’étant plus applicable. Pour savoir comment soumettre et traiter des demandes, voir [Validations](approvals.md).

<span id="approval-standards"></span>
## Critères de validation

Les critères de validation figurent dans deux [skills](agents.md#skills) : `approval-review` et `opportunity-follow-up`. L’agent **Opportunity follow-up** les utilise pour déterminer quelles conditions nécessitent une validation. Les skills intégrés contiennent les critères d’exemple ci-dessous. Adaptez-les aux règles de votre entreprise :

| Condition | Dans le standard | Validation requise |
| --- | --- | --- |
| Remise | Jusqu’à 10 % | Au-delà de 10 % |
| Conditions de paiement | Paiement intégral sous 30 jours | Toute autre modalité |
| Clauses contractuelles | Contrat standard | Clauses non standard |
| Engagements de livraison | Aucun | Date de mise en production garantie ou fonctionnalités sur mesure |

Lorsque vous les modifiez, appliquez exactement les mêmes changements dans les deux skills.
