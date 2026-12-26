---
title: "Validations"
description: "Demandez à un superviseur de valider un remboursement, une remise, une prolongation de service ou toute autre exception avant de vous engager auprès d’un client, et traitez les validations qui vous sont adressées."
---

Lorsqu’un client demande quelque chose que vous ne pouvez pas décider seul, comme un remboursement ou une remise, demandez une validation avant de vous engager. Un superviseur tranche et la décision est consignée sur le ticket.

![La liste des validations, affichant les demandes en attente de décision](https://static-docs.nocobase.com/v3/apps/support/approvals.webp)

## Demander une validation

Dans **Approvals**, dans le volet droit du ticket, cliquez sur **New approval**. Vous pouvez également en créer une depuis la page **Approvals** en y sélectionnant le ticket concerné.

1. Choisissez le motif : **Refund**, **Discount**, **Service extension**, **Out-of-scope support** ou **Other**.
2. Décrivez ce que vous demandez et pourquoi. Ajoutez un **Amount** et des pièces jointes si cela est utile.
3. Cliquez sur **Submit for approval**, ou sur **Save draft** pour soumettre la demande plus tard.

Vous ne choisissez pas de valideur : chaque superviseur est notifié et n’importe lequel d’entre eux peut trancher.

Tant qu’une validation est en attente, elle ne peut pas être modifiée, mais vous pouvez la retirer via **Withdraw**. Une validation retirée ne peut pas être soumise à nouveau ; créez-en une nouvelle si vous en avez toujours besoin. Une validation est rattachée à un seul ticket, qui ne peut plus être changé par la suite.

L’Agent ne demande jamais de validation. Lorsqu’un client sollicite un remboursement ou une remise, il transmet le ticket à un membre de l’équipe support.

## Traiter les validations

Le nombre affiché à côté de **Approvals** dans le menu indique combien de validations vous attendent. La page comporte trois vues : **Assigned to me**, **Created by me** et **All**. Par défaut, seuls les superviseurs ont accès à **All**.

Ouvrez une validation et choisissez :

- **Approve** : le commentaire est facultatif.
- **Reject** : précisez le motif du refus.
- **Return** : indiquez ce qui doit être modifié. Le demandeur ajuste alors la validation et la soumet à nouveau.

Le demandeur est notifié de la décision, et une entrée est ajoutée à la chronologie du ticket.

> [!NOTE]
> Valider une demande ne fait que consigner la décision. Cela n’effectue ni remboursement ni remise : la personne en charge réalise ensuite l’opération, puis répond au client.

Vous pouvez commenter une validation à n’importe quelle étape. Les commentaires ne prennent pas en charge les pièces jointes ; le demandeur ajoute des fichiers lorsqu’il modifie un brouillon ou une validation renvoyée.

## Statuts

| Statut | Signification |
| --- | --- |
| **Draft** | Pas encore soumise. Seul le demandeur peut la voir, la modifier ou la supprimer ; les superviseurs et administrateurs ne peuvent pas l’ouvrir |
| **Pending** | En attente d’un superviseur |
| **Returned** | Renvoyée au demandeur pour modification et nouvelle soumission |
| **Approved**, **Rejected** | Tranchée |
| **Withdrawn** | Retirée par le demandeur |
| **Terminated** | Clôturée par un administrateur |

Seuls les brouillons peuvent être supprimés. Un ticket associé à une validation, même à l’état de brouillon, ne peut pas être supprimé.

## Qui peut valider

Toute personne disposant du rôle **Supervisor** est valideur. Un administrateur attribue ce rôle dans **System settings › Users** ; consultez [Rôles et permissions](roles-and-permissions.md#assign-roles). Tant que personne ne détient ce rôle, aucune validation ne peut être soumise.

Un superviseur peut également demander une validation. La demande est adressée à tous les superviseurs, y compris celui qui l’a créée.

<span id="pause-approvals-and-resolve-stuck-ones"></span>
## Mettre les validations en pause et débloquer celles qui sont bloquées

Ces deux actions sont réservées aux administrateurs, dans **System settings › Approvals** :

- **Mettre en pause les validations** : désactivez **Business approval** dans la liste des flux. Aucune nouvelle validation ne peut alors être soumise, tandis que celles en cours vont à leur terme.
- **Débloquer une validation bloquée** : **Needs attention** indique le nombre de validations qui ne peuvent plus avancer, par exemple parce qu’il n’y a plus aucun valideur. Attribuez le rôle **Supervisor** à une personne, ou ouvrez la validation sous **Items** et choisissez **Terminate** dans son menu.
