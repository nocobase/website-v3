---
title: "Validations"
description: "Demandez une validation pour des remises, modalités de paiement ou autres conditions particulières sur une opportunité, et traitez les demandes qui vous sont adressées."
---

Lorsqu’un client demande une condition sortant de vos standards, comme une remise plus importante ou un délai de paiement plus long, demandez une validation avant de vous engager. Le valideur tranche en s’appuyant sur une analyse préparée par l’IA.

![L’onglet To approve de la liste des validations](https://static-docs.nocobase.com/v3/apps/crm/approvals.webp)

## Demander une validation

Depuis l’onglet **Approvals** de l’opportunité, ou via **New approval** sur la page **Approvals**, indiquez ce qui nécessite une validation et décrivez les conditions demandées ainsi que les raisons du client. Seul le responsable d’une opportunité peut soumettre une demande de validation à son sujet. Vous pouvez d’abord cliquer sur **Save draft**, puis soumettre la demande lorsque vous êtes prêt.

Vous ne choisissez pas de valideur : la demande est envoyée à tous les responsables commerciaux, et n’importe lequel d’entre eux peut trancher.

L’Agent [Opportunity follow-up](opportunity-follow-up.md#opportunity-card) recense également les validations nécessaires sur une opportunité, et **Accept and submit** permet de les envoyer immédiatement.

Une fois soumise, une demande ne peut plus être modifiée, mais seulement retirée ; après retrait, vous pouvez l’ajuster puis la soumettre à nouveau. Une demande validée ou refusée ne peut pas être soumise une seconde fois ; pour formuler une nouvelle demande, créez-en une autre.

## Traiter les demandes

Le nombre de demandes qui vous attendent s’affiche à côté de **Approvals** dans le menu. La page comporte quatre onglets :

| Onglet | Ce qu’il affiche |
| --- | --- |
| **All** | Toutes les validations auxquelles vous avez accès |
| **My requests** | Les demandes et brouillons que vous avez créés |
| **To approve** | Les demandes en attente de votre décision |
| **Decided by me** | Les demandes sur lesquelles vous avez tranché |

Les deux derniers onglets n’apparaissent que pour les valideurs.

Ouvrez une demande et choisissez **Approve** ou **Reject**. Un commentaire est facultatif lorsque vous validez ; en cas de refus, précisez-en la raison afin que le demandeur sache quoi ajuster. La décision est définitive et le demandeur est averti. Sur la demande, [Approval review](approval-review.md) propose une décision et rédige un projet de commentaire que vous pouvez utiliser tel quel, ou bien trancher par vous-même.

<span id="who-can-approve"></span>
## Qui peut valider

Toute personne disposant du rôle **Sales manager** est valideur. Un administrateur attribue ce rôle dans **System settings › Users** ; consultez [Rôles et permissions](roles-and-permissions.md#add-members-and-assign-roles). Tant que personne ne détient ce rôle, aucune demande ne peut être soumise.

La demande d’un responsable commercial est tranchée par les autres responsables commerciaux ; il ne tranche lui-même que s’il est le seul.

Dans **System settings › Approvals**, un administrateur peut désactiver le circuit de validation commerciale ou débloquer une demande bloquée. Une fois désactivé, aucune nouvelle demande ne peut être soumise, tandis que celles déjà en cours vont à leur terme.

## Critères de validation

Ce qui nécessite une validation est défini dans un skill. Le skill intégré fournit un jeu de critères d’exemple : remises supérieures à 10 %, paiement autre que comptant sous 30 jours, clauses contractuelles non standard et engagements sur des dates de mise en production ou des fonctionnalités sur mesure. Adaptez-les aux règles de votre entreprise ; consultez [Critères de validation](approval-review.md#approval-standards).
